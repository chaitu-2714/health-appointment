import { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { createUser, findUserByEmail, db } from "../store";
import type { Role } from "../middleware/auth";

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(["patient", "doctor"]).default("patient"),
});

export const register: RequestHandler = (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { name, email, password, role } = parsed.data;
  if (findUserByEmail(email)) return res.status(409).json({ error: "Email already registered" });
  const user = createUser(name, email, password, role as Role);
  const token = signToken(user.id, user.role, user.email);
  return res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
};

const loginSchema = z.object({ email: z.string().email(), password: z.string().min(6) });
export const login: RequestHandler = (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { email, password } = parsed.data;
  const user = findUserByEmail(email);
  if (!user) return res.status(401).json({ error: "Invalid credentials" });
  const ok = bcrypt.compareSync(password, user.passwordHash);
  if (!ok) return res.status(401).json({ error: "Invalid credentials" });
  const token = signToken(user.id, user.role, user.email);
  return res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
};

export const me: RequestHandler = (req, res) => {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) return res.status(200).json({ user: null });
  try {
    const secret = process.env.JWT_SECRET!;
    const payload = jwt.verify(token, secret) as { id: string };
    const user = db.users.get(payload.id);
    if (!user) return res.json({ user: null });
    return res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch {
    return res.json({ user: null });
  }
};

function signToken(id: string, role: Role, email: string) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("Missing JWT secret");
  return jwt.sign({ id, role, email }, secret, { expiresIn: "7d" });
}
