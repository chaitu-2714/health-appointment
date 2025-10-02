// Shared interfaces for client and server
export type Role = "admin" | "doctor" | "patient";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface DoctorCard {
  id: string;
  name: string;
  specialization: string;
  location: string;
  bio: string;
  nextSlots: string[];
}

export interface DoctorDetail {
  id: string;
  name: string;
  specialization: string;
  location: string;
  bio: string;
  slots: string[];
}

export interface AppointmentItem {
  id: string;
  doctorId: string;
  patientId: string;
  doctorName?: string;
  patientName?: string;
  time: string; // ISO
  status: "pending" | "approved" | "declined" | "cancelled";
  createdAt: string;
}

export interface ListDoctorsResponse { doctors: DoctorCard[] }
export interface GetDoctorResponse extends DoctorDetail {}
export interface MyAppointmentsResponse { appointments: AppointmentItem[] }
