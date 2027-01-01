export type Role = 'patient' | 'doctor' | 'admin';

// l'utilisateur connecté, c'est ce qu'on met dans le JWT
export type User = {
  id: number;
  name: string;
  role: Role;
};

// une ligne de la table users, avec le mot de passe haché
export type Account = {
  id: number;
  full_name: string;
  password_hash: string;
  role: Role;
};

export type Appointment = {
  id: number;
  patient_id: number;
  patient_name: string;
  doctor_user_id: number;
  doctor_name: string;
  specialty: string;
  starts_at: string;
  ends_at: string;
  reason: string;
  status: 'booked' | 'completed';
};

// dit à TypeScript que req.user existe, car Express ne le connaît pas
declare global {
  namespace Express {
    interface Request {
      user: User;
    }
  }
}
