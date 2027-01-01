import { Router } from 'express';
import { select } from '../db.ts';
import { requireLogin, requireRole } from '../session.ts';

const router = Router();

router.get('/stats', requireLogin, requireRole('admin'), async (req, res) => {
  // compte tout en une seule requête SQL
  const [stats] = await select(
    `SELECT
       (SELECT COUNT(*) FROM users) AS users,
       (SELECT COUNT(*) FROM doctors) AS doctors,
       (SELECT COUNT(*) FROM appointments) AS appointments,
       (SELECT COUNT(*) FROM appointments
        JOIN slots ON slots.id = appointments.slot_id
        WHERE starts_at > NOW() AND status = 'booked') AS upcoming`
  );
  res.json({ stats });
});

export default router;
