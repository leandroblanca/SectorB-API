import { createHmac, timingSafeEqual } from "node:crypto";
import connectDB from "../config/db.js";
import Appointment from "../models/appointment.js";
import { reconcileDeposit, sendApprovedDepositEmail } from "../services/bookingDeposit.js";

export function validOrderSignature(orderId, requestId, signature, secret) {
  if (typeof orderId !== "string" || !requestId || !signature || !secret) return false;
  const parts = Object.fromEntries(signature.split(",").map((part) => part.trim().split("=")));
  const { ts, v1 } = parts;
  if (!/^\d+$/.test(ts ?? "") || !/^[a-f0-9]{64}$/i.test(v1 ?? "")) return false;

  const manifest = `id:${orderId.toLowerCase()};request-id:${requestId};ts:${ts};`;
  const expected = createHmac("sha256", secret).update(manifest).digest();
  return timingSafeEqual(expected, Buffer.from(v1, "hex"));
}

export default async function mercadoPagoWebhook(req, res) {
  const secret = process.env.MP_WEBHOOK_SECRET;
  if (!secret) return res.sendStatus(503);
  const orderId = req.query["data.id"];
  if (!validOrderSignature(orderId, req.get("x-request-id"), req.get("x-signature"), secret)) {
    return res.sendStatus(401);
  }
  if (!/^ORDTST[A-Z0-9]+$/.test(orderId)) return res.sendStatus(200);

  try {
    await connectDB();
    const appointment = await Appointment.findOne({ "deposit.orderId": orderId });
    if (!appointment) return res.sendStatus(200);
    await reconcileDeposit(appointment);
    await sendApprovedDepositEmail(appointment.id);
    return res.sendStatus(200);
  } catch (error) {
    console.error("Webhook Mercado Pago:", error.message);
    return res.sendStatus(503);
  }
}
