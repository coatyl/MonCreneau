import { Router } from 'express';
import { execute, select } from '../db.ts';
import { hasCode, httpError } from '../errors.ts';
import { sendConfirmation } from '../pdf.ts';
import { requireLogin, requireRole } from '../session.ts';
import { readId, readText } from '../validation.ts';
import type { Appointment, User } from '../types.ts';

// on joint users deux fois, une pour le nom du médecin et une pour le patient
const SELECT_APPOINTMENTS = `
  SELECT appointments.id, appointments.patient_id, appointments.reason, appointments.status,
         slots.starts_at, slots.ends_at,
         doctors.user_id AS doctor_user_id, doctors.specialty,
         doctor_users.full_name AS doctor_name,
         patients.full_name AS patient_name
  FROM appointments
  JOIN slots ON slots.id = appointments.slot_id
  JOIN doctors ON doctors.id = slots.doctor_id
  JOIN users AS doctor_users ON doctor_users.id = doctors.user_id
  JOIN users AS patients ON patients.id = appointments.patient_id`;

// cherche le rendez-vous et vérifie que la personne a le droit de le voir
async function findAppointment(id: unknown, user: User) {
  const [appointment] = await select<Appointment>(
    `${SELECT_APPOINTMENTS} WHERE appointments.id = ?`,
    [readId(id)]
  );
  if (!appointment) {
    throw httpError(404, 'Rendez-vous introuvable.');
  }

  const isPatient = appointment.patient_id === user.id;
  const isDoctor = appointment.doctor_user_id === user.id;
  if (!isPatient && !isDoctor && user.role !== 'admin') {
    throw httpError(403, 'Ce rendez-vous ne vous concerne pas.');
  }
  return appointment;
}

const router = Router();

router.use(requireLogin);

// les rendez-vous du patient connecté
router.get('/', requireRole('patient'), async (req, res) => {
  const appointments = await select<Appointment>(
    `${SELECT_APPOINTMENTS} WHERE appointments.patient_id = ? ORDER BY slots.starts_at DESC`,
    [req.user.id]
  );
  res.json({ appointments });
});

// réserver un créneau
router.post('/', requireRole('patient'), async (req, res) => {
  const slotId = readId(req.body?.slotId);
  const reason = readText(req.body?.reason, 'Motif', 4, 500);

  const [slot] = await select<{ starts_at: string; ends_at: string }>(
    'SELECT starts_at, ends_at FROM slots WHERE id = ? AND starts_at > NOW()',
    [slotId]
  );
  if (!slot) {
    throw httpError(404, 'Créneau introuvable ou déjà passé.');
  }

  // un patient ne peut pas être chez deux médecins à la même heure
  const [overlap] = await select(
    `SELECT appointments.id FROM appointments
     JOIN slots ON slots.id = appointments.slot_id
     WHERE patient_id = ? AND starts_at < ? AND ends_at > ?`,
    [req.user.id, slot.ends_at, slot.starts_at]
  );
  if (overlap) {
    throw httpError(409, 'Vous avez déjà un rendez-vous à cette heure.');
  }

  try {
    const result = await execute(
      'INSERT INTO appointments (patient_id, slot_id, reason) VALUES (?, ?, ?)',
      [req.user.id, slotId, reason]
    );
    res.status(201).json({ id: result.insertId, message: 'Rendez-vous confirmé.' });
  } catch (error) {
    // slot_id est UNIQUE, donc si deux patients réservent en même temps le deuxième est refusé
    if (hasCode(error, 'ER_DUP_ENTRY')) {
      throw httpError(409, 'Ce créneau vient d’être réservé. Choisissez-en un autre.');
    }
    // le médecin a supprimé le créneau juste avant
    if (hasCode(error, 'ER_NO_REFERENCED_ROW_2')) {
      throw httpError(404, 'Ce créneau n’existe plus.');
    }
    throw error;
  }
});

// le médecin marque le rendez-vous comme terminé
router.put('/:id', requireRole('doctor'), async (req, res) => {
  const appointment = await findAppointment(req.params.id, req.user);
  if (req.body?.status !== 'completed') {
    throw httpError(400, 'Le seul changement possible est « completed ».');
  }
  if (new Date(appointment.starts_at) > new Date()) {
    throw httpError(400, 'Ce rendez-vous n’a pas encore commencé.');
  }
  await execute('UPDATE appointments SET status = ? WHERE id = ?', ['completed', appointment.id]);
  res.json({ message: 'Rendez-vous terminé.' });
});

// annuler supprime le rendez-vous, donc le créneau redevient libre
router.delete('/:id', async (req, res) => {
  const appointment = await findAppointment(req.params.id, req.user);
  if (appointment.status === 'completed' || new Date(appointment.starts_at) <= new Date()) {
    throw httpError(400, 'Un rendez-vous passé ou terminé ne peut pas être annulé.');
  }
  await execute('DELETE FROM appointments WHERE id = ?', [appointment.id]);
  res.json({ message: 'Rendez-vous annulé. Le créneau est de nouveau libre.' });
});

router.get('/:id/confirmation.pdf', async (req, res) => {
  const appointment = await findAppointment(req.params.id, req.user);
  sendConfirmation(res, appointment);
});

export default router;
