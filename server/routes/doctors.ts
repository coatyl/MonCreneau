import { Router } from 'express';
import { select } from '../db.ts';
import { httpError } from '../errors.ts';
import { requireLogin } from '../session.ts';
import { readId } from '../validation.ts';

const router = Router();

router.use(requireLogin);

router.get('/', async (req, res) => {
  // les % permettent de trouver le mot n'importe où dans le nom ou la spécialité
  const search = `%${req.query.search ?? ''}%`;
  const doctors = await select(
    `SELECT doctors.id, users.full_name AS name, specialty, bio
     FROM doctors
     JOIN users ON users.id = doctors.user_id
     WHERE CONCAT('Dr ', users.full_name) LIKE ? OR specialty LIKE ?
     ORDER BY users.full_name`,
    [search, search]
  );
  res.json({ doctors });
});

router.get('/:id/slots', async (req, res) => {
  const doctorId = readId(req.params.id);
  const [doctor] = await select('SELECT id FROM doctors WHERE id = ?', [doctorId]);
  if (!doctor) {
    throw httpError(404, 'Médecin introuvable.');
  }

  // un créneau est libre s'il n'a aucun rendez-vous, d'où le LEFT JOIN et le IS NULL
  const slots = await select(
    `SELECT slots.id, starts_at, ends_at
     FROM slots
     LEFT JOIN appointments ON appointments.slot_id = slots.id
     WHERE doctor_id = ? AND starts_at > NOW() AND appointments.id IS NULL
     ORDER BY starts_at`,
    [doctorId]
  );
  res.json({ slots });
});

export default router;
