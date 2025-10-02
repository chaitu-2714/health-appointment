import { RequestHandler } from "express";
import { authRequired } from "../middleware/auth";
import { db } from "../store";
import { v4 as uuid } from "uuid";

export const myAppointments: RequestHandler = (req, res) => {
  const user = req.user!;
  const items = Array.from(db.appointments.values()).filter((a) =>
    user.role === "doctor" ? a.doctorId === user.id : a.patientId === user.id,
  );
  const withMeta = items.map((a) => ({
    ...a,
    doctorName: db.users.get(a.doctorId)?.name,
    patientName: db.users.get(a.patientId)?.name,
  }));
  res.json({ appointments: withMeta });
};

export const book: RequestHandler = (req, res) => {
  const user = req.user!;
  const { doctorId, time } = req.body as { doctorId: string; time: string };
  const d = db.doctors.get(doctorId);
  if (!d) return res.status(404).json({ error: "Doctor not found" });
  if (!d.slots.includes(time)) return res.status(409).json({ error: "Slot unavailable" });
  const id = uuid();
  const appt = { id, doctorId, patientId: user.id, time, status: "pending" as const, createdAt: new Date().toISOString() };
  db.appointments.set(id, appt);
  // remove slot
  d.slots = d.slots.filter((s) => s !== time);
  // notify via SSE
  notifyAvailability(doctorId);
  res.status(201).json({ appointment: appt });
};

export const cancel: RequestHandler = (req, res) => {
  const user = req.user!;
  const { id } = req.params;
  const appt = db.appointments.get(id);
  if (!appt) return res.status(404).json({ error: "Not found" });
  if (user.role !== "admin" && appt.patientId !== user.id && appt.doctorId !== user.id) {
    return res.status(403).json({ error: "Forbidden" });
  }
  appt.status = "cancelled";
  // return slot to doctor schedule if time in future
  const d = db.doctors.get(appt.doctorId);
  if (d && !d.slots.includes(appt.time) && new Date(appt.time) > new Date()) {
    d.slots.push(appt.time);
    d.slots.sort();
  }
  notifyAvailability(appt.doctorId);
  res.json({ ok: true });
};

export const approve: RequestHandler = (req, res) => {
  const user = req.user!;
  if (user.role !== "doctor" && user.role !== "admin") return res.status(403).json({ error: "Forbidden" });
  const { id } = req.params;
  const appt = db.appointments.get(id);
  if (!appt) return res.status(404).json({ error: "Not found" });
  if (user.role === "doctor" && appt.doctorId !== user.id) return res.status(403).json({ error: "Forbidden" });
  appt.status = "approved";
  res.json({ ok: true });
};

// SSE broadcasting
const subscribers = new Map<string, Set<import("express").Response>>();
export const subscribeAvailability: RequestHandler = (req, res) => {
  const { doctorId } = req.query as { doctorId: string };
  if (!doctorId) return res.status(400).end();
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();
  let set = subscribers.get(doctorId);
  if (!set) subscribers.set(doctorId, (set = new Set()));
  set.add(res);
  // send initial
  const d = db.doctors.get(doctorId);
  res.write(`data: ${JSON.stringify({ slots: d?.slots || [] })}\n\n`);
  req.on("close", () => {
    set?.delete(res);
  });
};

export function notifyAvailability(doctorId: string) {
  const d = db.doctors.get(doctorId);
  const set = subscribers.get(doctorId);
  if (!set) return;
  for (const res of set) {
    res.write(`data: ${JSON.stringify({ slots: d?.slots || [] })}\n\n`);
  }
}
