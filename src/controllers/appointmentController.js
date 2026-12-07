import { randomUUID } from "node:crypto";
import { buildBookingReturnUrl, createTestOrder, depositReady, reconcileDeposit, sendApprovedDepositEmail } from "../services/bookingDeposit.js";
import Appointment from "../models/appointment.js";
import User from "../models/user.js";
import Service from "../models/service.js";
import Barber from "../models/barber.js";
import {
  appointmentSlotKey,
  appointment_duration,
  releasedSlotFields,
  booking_time,
  getBookingDay,
} from "../utils/appointmentUtil.js";
import { getAvailableTimes } from "../services/appointmentService.js";

async function createAppointmentController(req, res) {

  try {
    const { service, barber, date, time, notes } = req.body;
    if (notes !== undefined && (typeof notes !== "string" || notes.trim().length > 500)) {
      return res.status(400).json({
        success: false,
        message: "Las notas deben ser un texto de hasta 500 caracteres",
      });
    }
    const client = req.user.role === "admin" ? req.body.client : req.user.id;
    const user = await User.findById(client);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Cliente no encontrado",
      });
    }
    const serviceData = await Service.findById(service);
    if (!serviceData) {
      return res.status(404).json({
        success: false,
        message: "Servicio no encontrado",
      });
    }

    if (!serviceData.active) {
      return res.status(400).json({
        success: false,
        message: "El servicio no esta disponible",
      });
    }
    const barberData = await Barber.findById(barber);
    if (!barberData) {
      return res.status(404).json({
        success: false,
        message: "Barbero no encontrado",
      });
    }

    if (!barberData.active) {
      return res.status(400).json({
        success: false,
        message: "El barbero no esta disponible",
      });
    }
    const dayStart = getBookingDay(date);

    if (!dayStart || !booking_time.includes(time)) {
      return res.status(400).json({
        success: false,
        message: "La fecha o el horario no son válidos",
      });
    }

    if (dayStart.getUTCDay() === 0) {
      return res.status(400).json({
        success: false,
        message: "SectorB no atiende los domingos.",
      });
    }

    const today = new Date().toLocaleDateString("sv-SE", {
      timeZone: "America/Argentina/Buenos_Aires",
    });
    const withDeposit = req.user.role !== "admin" && date > today;
    if (withDeposit && !depositReady()) {
      return res.status(503).json({ message: "La seña de prueba todavía no está configurada." });
    }

    const availableTimes = await getAvailableTimes(barberData._id, dayStart);

    if (!availableTimes.includes(time)) {
      return res.status(409).json({
        success: false,
        message: "El horario seleccionado no está disponible",
      });
    }

    await Appointment.init();
    const deposit = withDeposit ? {
      state: "pending",
      expiresAt: new Date(Date.now() + 16 * 60 * 1000),
      emailText: [
        "Seña ficticia aprobada por Mercado Pago: ARS 1.000.",
        String(serviceData.title),
        [barberData.name, barberData.lastname].filter(Boolean).join(" "),
        dayStart.toISOString().slice(0, 10) + " " + time + " (Buenos Aires)",
      ].join("\n"),
    } : undefined;

    const appointment = await Appointment.create({
      client,
      service,
      barber,
      date: dayStart,
      time,
      duration: appointment_duration,
      activeSlot: appointmentSlotKey(barberData._id, dayStart, time),
      notes: notes?.trim() || undefined,
      deposit,
    });

    if (withDeposit) {
      try {
        const returnUrl = buildBookingReturnUrl(appointment.id);
        const order = await createTestOrder(appointment.id, randomUUID(), returnUrl);
        const saved = await Appointment.updateOne({
          _id: appointment.id, status: "pending", "deposit.state": "pending",
        }, { $set: { "deposit.orderId": order.id } });
        if (!saved.modifiedCount) throw new Error("El turno ya no está pendiente");
        return res.status(201).json({ checkoutUrl: order.url });
      } catch (error) {
        await Appointment.updateOne({ _id: appointment.id, status: "pending" }, {
          $set: { status: "cancelled", "deposit.state": "expired" },
          $unset: releasedSlotFields,
        });
        console.error("Checkout de prueba:", error.message);
        return res.status(502).json({ message: "No se pudo abrir Mercado Pago de prueba." });
      }
    }

    return res.status(201).json({
      success: true,
      message: "Turno creado correctamente",
      appointment,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "El horario seleccionado ya está reservado." });
    }
    console.error("🔥 ERROR AL CREAR TURNO:", error);
    return res.status(500).json({
      success: false,
      message: "Error al crear el turno",
    });
  }
}

async function getAppointmentsController(req, res) {
  try {
    const appointments = await Appointment.find()
      .populate("client", "name lastname")
      .populate("service", "title price duration")
      .populate("barber", "name lastname")
      .sort({ date: 1, time: 1 });

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Error al obtener los turnos",
    });
  }
}

async function getAppointmentByIdController(req, res) {
  try {
    const { id } = req.params;
    const appointments = await Appointment.findById(id)
      .populate("client", "name lastname")
      .populate("service", "title price duration")
      .populate("barber", "name lastname")
      .sort({ date: 1, time: 1 });

    if (!appointments) {
      return res.status(404).json({
        success: false,
        message: "Turno no encontrado",
      });
    }

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Error al obtener los turnos",
    });
  }
}

async function updateAppointmentStatusController(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatus = [
      "pending",
      "confirmed",
      "in_progress",
      "completed",
      "cancelled",
      "rejected",
    ];

    if (!allowedStatus.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Estado de turno no valido",
      });
    }

    const filter = { _id: id };
    if (status === "in_progress") {
      const today = new Date().toLocaleDateString("sv-SE", {
        timeZone: "America/Argentina/Buenos_Aires",
      });
      const start = new Date(`${today}T00:00:00Z`);
      const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
      filter.date = { $gte: start, $lt: end };
    }

    if (!["cancelled", "rejected"].includes(status)) {
      filter["deposit.state"] = { $nin: ["pending", "expired"] };
      filter.status = { $nin: ["cancelled", "rejected"] };
    }
    const update = ["cancelled", "rejected"].includes(status)
      ? { $set: { status }, $unset: releasedSlotFields }
      : { $set: { status } };
    const appointment = await Appointment.findOneAndUpdate(
      filter,
      update,
      {
        new: true,
        runValidators: true,
      },
    );

    if (!appointment && status === "in_progress" && await Appointment.exists({ _id: id })) {
      return res.status(409).json({
        success: false,
        message: "Solo podés hacer el check-in en la fecha del turno",
      });
    }

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Turno no encontrado",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Estado del turno actualizado correctamente",
      appointment,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Error al actualizar el estado del turno",
    });
  }
}
async function getMyAppointmentsController(req, res) {
  try {
    const appointments = await Appointment.find({
      client: req.user.id,
    })
      .populate("client", "name lastname")
      .populate("service", "title price duration")
      .populate("barber", "name lastname")
      .sort({ date: 1, time: 1 });

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Error al obtener tus turnos",
    });
  }
}
async function getAvailabilityController(req, res) {
  try {
    const { barber, date } = req.query;
    if (typeof barber !== "string" || !/^[a-f0-9]{24}$/i.test(barber)) {
      return res.status(400).json({
        success: false,
        message: "El barbero no es valido",
      });
    }
    const dayStart = getBookingDay(date);
    if (!dayStart) {
      return res.status(400).json({
        success: false,
        message: "La fecha no es valida",
      });
    }
    const barberData = await Barber.findById(barber);
    if (!barberData || !barberData.active) {
      return res.status(404).json({
        success: false,
        message: "Barbero no disponible",
      });
    }
    const availableTimes = await getAvailableTimes(barberData._id, dayStart);

    return res.status(200).json({
      success: true,
      availableTimes,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Error al consultar los horario disponibles.",
    });
  }
}

export async function getDepositStatus(req, res) {
  if (!/^[a-f0-9]{24}$/i.test(req.params.id)) {
    return res.status(400).json({ message: "Turno inválido." });
  }
  const filter = { _id: req.params.id, client: req.user.id, "deposit.state": { $exists: true } };
  const appointment = await Appointment.findOne(filter);
  if (!appointment) return res.status(404).json({ message: "Seña no encontrada." });
  if (appointment.status === "pending" && depositReady()) {
    await reconcileDeposit(appointment).catch((error) => console.error("Seña:", error.message));
  }
  if (process.env.VERCEL && depositReady()) {
    await sendApprovedDepositEmail(appointment.id).catch((error) => console.error("Correo de seña:", error.message));
  }
  const current = await Appointment.findOne(filter).select("status deposit.state");
  return res.json({
    state: ["cancelled", "rejected"].includes(current.status) ? "expired" : current.deposit.state,
  });
}

export {
  createAppointmentController,
  getAppointmentsController,
  getAppointmentByIdController,
  updateAppointmentStatusController,
  getMyAppointmentsController,
  getAvailabilityController
};
