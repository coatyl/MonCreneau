USE rendez_vous_medicaux;

-- comptes de démonstration, le mot de passe est password pour tous
INSERT INTO users (id, full_name, email, password_hash, role) VALUES
  (1, 'Patient Démonstration', 'patient@cabinet.test', '$2b$10$U3gOhTg5QrrKCSIH2LjYFOLoDlakMvXgOkrwwv01wy2F2cRut.GiK', 'patient'),
  (2, 'Samira Benali', 'doctor@cabinet.test', '$2b$10$U3gOhTg5QrrKCSIH2LjYFOLoDlakMvXgOkrwwv01wy2F2cRut.GiK', 'doctor'),
  (3, 'Youssef Amrani', 'cardiologue@cabinet.test', '$2b$10$U3gOhTg5QrrKCSIH2LjYFOLoDlakMvXgOkrwwv01wy2F2cRut.GiK', 'doctor'),
  (4, 'Lina El Idrissi', 'dermatologue@cabinet.test', '$2b$10$U3gOhTg5QrrKCSIH2LjYFOLoDlakMvXgOkrwwv01wy2F2cRut.GiK', 'doctor'),
  (5, 'Administrateur', 'admin@cabinet.test', '$2b$10$U3gOhTg5QrrKCSIH2LjYFOLoDlakMvXgOkrwwv01wy2F2cRut.GiK', 'admin');

INSERT INTO doctors (id, user_id, specialty, bio) VALUES
  (1, 2, 'Médecine générale', 'Consultations de médecine générale et suivi préventif.'),
  (2, 3, 'Cardiologie', 'Consultations de cardiologie et prévention cardiovasculaire.'),
  (3, 4, 'Dermatologie', 'Consultations de dermatologie générale.');

-- cinq créneaux par médecin pour demain
INSERT INTO slots (doctor_id, starts_at, ends_at)
SELECT doctors.id,
       TIMESTAMP(CURDATE() + INTERVAL 1 DAY, hours.start_time),
       TIMESTAMP(CURDATE() + INTERVAL 1 DAY, hours.end_time)
FROM doctors
CROSS JOIN (
  SELECT '09:00:00' AS start_time, '09:30:00' AS end_time
  UNION SELECT '10:00:00', '10:30:00'
  UNION SELECT '11:00:00', '11:30:00'
  UNION SELECT '14:00:00', '14:30:00'
  UNION SELECT '15:00:00', '15:30:00'
) AS hours;

-- un rendez-vous d'hier, pour pouvoir montrer le bouton Terminer du médecin
INSERT INTO slots (doctor_id, starts_at, ends_at) VALUES
  (1, TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '09:00:00'), TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '09:30:00'));
INSERT INTO appointments (patient_id, slot_id, reason) VALUES (1, LAST_INSERT_ID(), 'Contrôle annuel');
