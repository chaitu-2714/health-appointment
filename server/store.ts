import { v4 as uuid } from "uuid";
import bcrypt from "bcryptjs";
import type { Role } from "./middleware/auth";

export type Specialization =
  | "Cardiology"
  | "Dermatology"
  | "Neurology"
  | "Pediatrics"
  | "General Medicine";

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}

export interface DoctorProfile {
  id: string; // same as user id
  specialization: Specialization;
  location: string;
  bio: string;
  slots: string[]; // ISO times (upcoming)
}

export interface AppointmentRecord {
  id: string;
  doctorId: string;
  patientId: string;
  time: string; // ISO
  status: "pending" | "approved" | "declined" | "cancelled";
  createdAt: string;
}

export const db = {
  users: new Map<string, UserRecord>(),
  doctors: new Map<string, DoctorProfile>(),
  appointments: new Map<string, AppointmentRecord>(),
};

export function createUser(
  name: string,
  email: string,
  password: string,
  role: Role,
): UserRecord {
  const id = uuid();
  const passwordHash = bcrypt.hashSync(password, 10);
  const user: UserRecord = { id, name, email: email.toLowerCase(), passwordHash, role };
  db.users.set(id, user);
  // Seed doctor profile for doctors
  if (role === "doctor") {
    const profile: DoctorProfile = {
      id,
      specialization: sample(["Cardiology", "Dermatology", "Neurology", "Pediatrics", "General Medicine"]) as Specialization,
      location: sample(["New York, NY", "San Francisco, CA", "Austin, TX", "Seattle, WA"])!,
      bio: "Experienced physician dedicated to patient-centered care.",
      slots: generateSlots(),
    };
    db.doctors.set(id, profile);
  }
  return user;
}

export function findUserByEmail(email: string) {
  email = email.toLowerCase();
  for (const u of db.users.values()) if (u.email === email) return u;
  return null;
}

function sample<T>(arr: T[]): T | undefined {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateSlots(): string[] {
  // Generate the next 7 days, 9am-5pm on the hour
  const slots: string[] = [];
  const now = new Date();
  for (let d = 0; d < 7; d++) {
    for (let h = 9; h <= 17; h++) {
      const time = new Date(now);
      time.setDate(now.getDate() + d);
      time.setHours(h, 0, 0, 0);
      if (time > now) slots.push(time.toISOString());
    }
  }
  return slots;
}

// Seed initial admin and sample doctors/patients for convenience
(function seed() {
  if (db.users.size > 0) return;
  const admin = createUser("Admin", "admin@carelink.test", "admin123", "admin");
  // Doctors
  for (let i = 1; i <= 6; i++) {
    const u = createUser(
      `Dr. Alex ${i}`,
      `doctor${i}@carelink.test`,
      "doctor123",
      "doctor",
    );
    // tweak specialization/location variability
    const doc = db.doctors.get(u.id)!;
    const specs: Specialization[] = ["Cardiology", "Dermatology", "Neurology", "Pediatrics", "General Medicine"];
    doc.specialization = specs[i % specs.length];
    const cities = ["New York, NY", "San Francisco, CA", "Austin, TX", "Seattle, WA", "Chicago, IL"];
    doc.location = cities[i % cities.length];
  }
  // Patients
  for (let i = 1; i <= 3; i++) {
    createUser(`Pat ${i}`, `patient${i}@carelink.test`, "patient123", "patient");
  }
})();
