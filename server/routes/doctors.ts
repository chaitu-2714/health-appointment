import { RequestHandler } from "express";
import { db } from "../store";

export const listDoctors: RequestHandler = (req, res) => {
  const { q, specialization, location } = req.query as Record<string, string | undefined>;
  let items = Array.from(db.doctors.values()).map((d) => ({
    id: d.id,
    name: db.users.get(d.id)?.name || "Doctor",
    specialization: d.specialization,
    location: d.location,
    bio: d.bio,
    nextSlots: d.slots.slice(0, 5),
  }));
  if (q) {
    const s = q.toLowerCase();
    items = items.filter((d) =>
      d.name.toLowerCase().includes(s) ||
      d.specialization.toLowerCase().includes(s) ||
      d.location.toLowerCase().includes(s),
    );
  }
  if (specialization) items = items.filter((d) => d.specialization === specialization);
  if (location) items = items.filter((d) => d.location.toLowerCase().includes(location.toLowerCase()));
  res.json({ doctors: items });
};

export const getDoctor: RequestHandler = (req, res) => {
  const { id } = req.params;
  const d = db.doctors.get(id);
  if (!d) return res.status(404).json({ error: "Doctor not found" });
  const name = db.users.get(d.id)?.name || "Doctor";
  res.json({
    id: d.id,
    name,
    specialization: d.specialization,
    location: d.location,
    bio: d.bio,
    slots: d.slots,
  });
};
