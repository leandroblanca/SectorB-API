
import Appointment from "../models/appointment.js";

const publicBookingUrl = "https://sectorb.vercel.app/book-appointment";

function getBookingReturnUrl() {
  const configuredUrl = process.env.BOOKING_RETURN_URL;
  if (!process.env.VERCEL) return configuredUrl;

  try {
    const url = new URL(configuredUrl);
    const localHost = /^(localhost|.+\.localhost|127\..+|0\.0\.0\.0|\[::1\])$/i;
    if (url.protocol === "https:" && !localHost.test(url.hostname) &&
        url.pathname === "/book-appointment") {
      return url.href;
    }
  } catch {
    // A missing or invalid setting falls back to the public booking page.
  }

  return publicBookingUrl;
}

export function buildBookingReturnUrl(appointmentId) {
  const url = new URL(getBookingReturnUrl());
  url.searchParams.set("test_deposit", appointmentId);
  return url.href;
}

export function depositReady() {
  return Boolean(process.env.MP_TEST_ACCESS_TOKEN && getBookingReturnUrl() &&
    process.env.RESEND_API_KEY && process.env.BOOKING_EMAIL_FROM &&
    (!process.env.VERCEL || process.env.MP_WEBHOOK_SECRET));
}

async function sendDepositEmail(appointment) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + process.env.RESEND_API_KEY,
      "Content-Type": "application/json",
      "Idempotency-Key": "sectorb-test-deposit/" + appointment.id,
    },
    body: JSON.stringify({
      from: process.env.BOOKING_EMAIL_FROM,
      to: [process.env.BOOKING_EMAIL_TO || "ezepiolablank@gmail.com"],
      subject: "[PRUEBA] Seña aprobada — SectorB",
      text: appointment.deposit.emailText,
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error("Resend HTTP " + response.status);
  await Appointment.updateOne({ _id: appointment.id }, {
    $set: { "deposit.emailSentAt": new Date() },
  });
}

export async function sendApprovedDepositEmail(appointmentId) {
  const appointment = await Appointment.findOne({
    _id: appointmentId,
    "deposit.state": "approved",
    "deposit.emailSentAt": { $exists: false },
  });
  if (appointment) await sendDepositEmail(appointment);
}

export async function reconcileDeposit(appointment) {
  if (appointment.status !== "pending" || appointment.deposit.state !== "pending") return;
  const filter = { _id: appointment.id, status: "pending", "deposit.state": "pending" };
  const deposit = appointment.deposit;
  if (deposit.orderId) {
    const order = await getTestOrder(deposit.orderId);
    if (order.id !== deposit.orderId || order.external_reference !== appointment.id ||
        order.currency !== "ARS" || Number(order.total_amount) !== Number(depositAmount)) {
      throw new Error("La orden de prueba no coincide con el turno");
    }
    if (order.status === "processed" && order.status_detail === "accredited" &&
        Number(order.total_paid_amount) === Number(depositAmount)) {
      await Appointment.updateOne(filter, {
        $set: { status: "confirmed", "deposit.state": "approved" },
      });
      return;
    }
  }
  if (deposit.expiresAt <= new Date()) {
    await Appointment.updateOne(filter, {
      $set: { status: "cancelled", "deposit.state": "expired" },
      $unset: { "deposit.slot": "" },
    });
  }
}

let checking = false;

export async function checkBookingDeposits() {
  if (!depositReady() || checking) return;
  checking = true;
  try {
    const pending = await Appointment.find({ status: "pending", "deposit.state": "pending" });
    const unsent = await Appointment.find({
      "deposit.state": "approved",
      "deposit.emailSentAt": { $exists: false },
    });
    await Promise.allSettled([
      ...pending.map(reconcileDeposit),
      ...unsent.map(sendDepositEmail),
    ]).then((results) => {
      for (const result of results) {
        if (result.status === "rejected") console.error("Seña de prueba:", result.reason.message);
      }
    });
  } finally {
    checking = false;
  }
}

export const depositAmount = "1000.00";

async function mercadoPago(path, options = {}) {
  const response = await fetch("https://api.mercadopago.com/v1/orders" + path, {
    ...options,
    headers: {
      Authorization: "Bearer " + process.env.MP_TEST_ACCESS_TOKEN,
      "Content-Type": "application/json",
      ...options.headers,
    },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error("Mercado Pago HTTP " + response.status);
  return response.json();
}

export async function createTestOrder(appointmentId, requestId, returnUrl) {
  const order = await mercadoPago("", {
    method: "POST",
    headers: { "X-Idempotency-Key": requestId },
    body: JSON.stringify({
      type: "online",
      processing_mode: "manual",
      external_reference: appointmentId,
      expiration_time: "PT15M",
      total_amount: depositAmount,
      items: [{ title: "SectorB - Sena de prueba", quantity: 1, unit_price: depositAmount }],
      config: { online: { success_url: returnUrl, failure_url: returnUrl, pending_url: returnUrl, auto_return: "all" } },
    }),
  });
  const url = new URL(order.checkout_url);
  if (!order.id?.startsWith("ORDTST") || url.protocol !== "https:" ||
      url.hostname !== "www.mercadopago.com.ar") {
    throw new Error("Mercado Pago no devolvio un checkout argentino de prueba");
  }
  return { id: order.id, url: url.href };
}

export function getTestOrder(id) {
  if (!/^ORDTST[A-Z0-9]+$/.test(id)) throw new Error("Orden de prueba invalida");
  return mercadoPago("/" + id);
}
