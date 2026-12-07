import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema(
  {
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "El cliente es requerido"],
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: [true, "El servicio es requerido"],
    },
    barber: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Barber",
      required: [true, "el barbero es requerida"],
    },
    date: {
      type: Date,
      required: [true, "La fecha es requerida"],
    },
    time: {
      type: String,
      required: [true, "La hora es requerida"],
    },
    duration: {
      type: Number,
      required: [true, "La duracion es requerida"],
      min: [15, "La duracion es de 15 minutos"],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    activeSlot: String,
    deposit: {
      state: { type: String, enum: ["pending", "approved", "expired"] },
      orderId: String,
      expiresAt: Date,
      slot: String,
      emailText: String,
      emailSentAt: Date,
    },
    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "in_progress",
        "completed",
        "cancelled",
        "rejected",
      ],
      default: "pending",
    },
  },
  {
    timestamps: true,
  },
);

appointmentSchema.index({ "deposit.slot": 1 }, { unique: true, sparse: true });

appointmentSchema.index({ activeSlot: 1 }, { unique: true, sparse: true });

export default mongoose.model("Appointment", appointmentSchema);
