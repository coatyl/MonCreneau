import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/auth.ts';
import doctorRoutes from './routes/doctors.ts';
import appointmentRoutes from './routes/appointments.ts';
import planningRoutes from './routes/planning.ts';
import adminRoutes from './routes/admin.ts';
import { handleError, routeNotFound } from './errors.ts';

// sans cette clé on ne peut pas signer les JWT, donc on ne démarre pas
if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET est absent du fichier .env.');
}

const port = Number(process.env.PORT) || 3000;
const app = express();

// à chaque requête : lit le JSON, lit les cookies, puis cherche si c'est une page du dossier public
app.use(express.json());
app.use(cookieParser());
app.use(express.static('public'));

// chaque adresse est gérée par son fichier dans le dossier routes
app.use('/api/auth', authRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/planning', planningRoutes);
app.use('/api/admin', adminRoutes);

// à laisser à la fin, pour les adresses inconnues et les erreurs
app.use('/api', routeNotFound);
app.use(handleError);

app.listen(port, '127.0.0.1', () => {
  console.log(`MonCréneau : http://localhost:${port}`);
});
