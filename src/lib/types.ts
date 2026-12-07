export type UserRole = "student" | "teacher" | "admin";

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
  avatar_url: string | null;
  apellido_paterno: string | null;
  apellido_materno: string | null;
  ci: string | null;
  fecha_nacimiento: string | null;
  genero: string | null;
  telefono: string | null;
  email_contacto: string | null;
  especialidad: string | null;
  institucion: string | null;
  carrera: string | null;
  created_at: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  deadline: string | null;
  category: string | null;
  max_score: number | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  creator?: Profile;
}

export interface TaskFile {
  id: string;
  task_id: string;
  file_name: string;
  file_url: string;
  file_type: "pdf" | "image" | "link";
  created_at: string;
}

export interface Submission {
  id: string;
  task_id: string;
  student_id: string;
  status: "pending" | "submitted" | "graded" | "late";
  score: number | null;
  feedback: string | null;
  submitted_at: string;
  graded_at: string | null;
  student?: Profile;
  task?: Task;
}

export interface SubmissionFile {
  id: string;
  submission_id: string;
  file_name: string;
  file_url: string;
  file_type: "pdf" | "image";
}

export interface Resource {
  id: string;
  title: string;
  description: string | null;
  category: string;
  resource_type: "pdf" | "image" | "link" | "video";
  url: string;
  file_name: string | null;
  created_by: string;
  created_at: string;
  creator?: Profile;
}

export interface MyStudentSubmission {
  id: string;
  task_id: string;
  task_title: string | null;
  status: string;
  score: number | null;
  feedback: string | null;
  submitted_at: string;
}

export interface MyStudent {
  id: string;
  full_name: string;
  total_submissions: number;
  graded_count: number;
  pending_count: number;
  average_score: number | null;
  last_submission_at: string | null;
  submissions: MyStudentSubmission[];
}

export const TASK_CATEGORIES = [
  "Estadística Descriptiva",
  "Probabilidad",
  "Distribuciones",
  "Inferencia Estadística",
  "Regresión",
  "General",
] as const;

export const RESOURCE_CATEGORIES = [
  "Documentos",
  "Videos",
  "PDF",
  "Imágenes",
  "Enlaces Externos",
  "Apuntes",
  "Ejercicios Resueltos",
  "Formularios",
] as const;
