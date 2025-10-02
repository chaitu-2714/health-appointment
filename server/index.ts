import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import { register, login, me } from "./routes/auth";
import { listDoctors, getDoctor } from "./routes/doctors";
import { approve, book, cancel, myAppointments, subscribeAvailability } from "./routes/appointments";
import { authRequired } from "./middleware/auth";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Health
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  // Demo
  app.get("/api/demo", handleDemo);

  // Auth
  app.post("/api/auth/register", register);
  app.post("/api/auth/login", login);
  app.get("/api/auth/me", me);

  // Doctors
  app.get("/api/doctors", listDoctors);
  app.get("/api/doctors/:id", getDoctor);

  // Appointments
  app.get("/api/appointments", authRequired(), myAppointments);
  app.post("/api/appointments", authRequired(["patient"]), book);
  app.delete("/api/appointments/:id", authRequired(), cancel);
  app.post("/api/appointments/:id/approve", authRequired(["doctor", "admin"]), approve);

  // Availability SSE
  app.get("/api/availability/stream", subscribeAvailability);

  return app;
}
