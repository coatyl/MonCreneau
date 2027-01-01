import { Router } from 'express';
import { execute, select } from '../db.ts';
import { hasCode, httpError } from '../errors.ts';
import { requireLogin, requireRole } from '../session.ts';
import { readDate, readId } from '../validation.ts';

const TWO_HOURS = 2 * 60 * 60 * 1000;

// trouve le médecin qui correspond au compte connecté
async function findDoctorId(userId: number) {
  const [doctor] = await select<{ id: number }>('SELECT id FROM doctors WHERE user_id = ?', [userId]);
  if (!doctor) {
    throw httpError(404, 'Profil médecin introuvable.');
  }
  return doctor.id;
}

// le créneau doit être dans le futur et durer 2 heures maximum
function checkSlotTimes(startsAt: string, endsAt: string) {
  const start = new Date(startsAt).getTime();
  const duration = new Date(endsAt).getTime() - start;
  if (start <= Date.now()) {
    throw httpError(400, 'Le créneau doit être dans le futur.');
  }
  if (duration <= 0 || duration > TWO_HOURS) {
    throw httpError(400, 'Le créneau doit durer entre 1 minute et 2 heures.');
  }
}

const router = Router();

// toutes les routes de ce fichier sont réservées aux médecins
router.use(requireLogin, requireRole('doctor'));

// le planning, avec aussi les 7 derniers jours
router.get('/', async (req, res) => {
  const doctorId = await findDoctorId(req.user.id);
  const slots = await select(
    `SELECT slots.id, starts_at, ends_at,
            appointments.id AS appointment_id, reason, status,
            users.full_name AS patient_name
     FROM slots
     LEFT JOIN appointments ON appointments.slot_id = slots.id
     LEFT JOIN users ON users.id = appointments.patient_id
     WHERE doctor_id = ? AND starts_at >= CURDATE() - INTERVAL 7 DAY
     ORDER BY starts_at`,
    [doctorId]
  );
  res.json({ slots });
});

router.post('/', async (req, res) => {
  const doctorId = await findDoctorId(req.user.id);
  const startsAt = readDate(req.body?.startsAt);
  const endsAt = readDate(req.body?.endsAt);
  checkSlotTimes(startsAt, endsAt);

  // ajoute le créneau seulement si aucun autre ne commence avant sa fin et ne finit après son début
  // FOR UPDATE bloque la ligne du médecin, donc deux ajouts en même temps passent l'un après l'autre
  const result = await execute(
    `INSERT INTO slots (doctor_id, starts_at, ends_at)
     SELECT doctors.id, ?, ? FROM doctors
     WHERE doctors.id = ? AND NOT EXISTS (
       SELECT id FROM slots WHERE doctor_id = ? AND starts_at < ? AND ends_at > ?
     )
     FOR UPDATE`,
    [startsAt, endsAt, doctorId, doctorId, endsAt, startsAt]
  );
  if (result.affectedRows === 0) {
    throw httpError(409, 'Ce créneau en chevauche un autre.');
  }
  res.status(201).json({ id: result.insertId, message: 'Créneau ajouté.' });
});

router.delete('/:id', async (req, res) => {
  const doctorId = await findDoctorId(req.user.id);
  try {
    const result = await execute(
      'DELETE FROM slots WHERE id = ? AND doctor_id = ?',
      [readId(req.params.id), doctorId]
    );
    if (result.affectedRows === 0) {
      throw httpError(404, 'Créneau introuvable.');
    }
    res.json({ message: 'Créneau supprimé.' });
  } catch (error) {
    // un rendez-vous utilise ce créneau, la clé étrangère empêche de le supprimer
    if (hasCode(error, 'ER_ROW_IS_REFERENCED_2')) {
      throw httpError(409, 'Ce créneau est réservé par un patient.');
    }
    throw error;
  }
});

export default router;
