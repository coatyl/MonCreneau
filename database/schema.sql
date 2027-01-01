CREATE DATABASE IF NOT EXISTS rendez_vous_medicaux
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE rendez_vous_medicaux;

-- tous les comptes, le rôle dit si c'est un patient, un médecin ou un admin
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(60) NOT NULL,
  role ENUM('patient', 'doctor', 'admin') NOT NULL DEFAULT 'patient'
);

-- les infos en plus pour les médecins
CREATE TABLE doctors (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  specialty VARCHAR(100) NOT NULL,
  bio VARCHAR(500),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- les horaires ajoutés par les médecins
CREATE TABLE slots (
  id INT AUTO_INCREMENT PRIMARY KEY,
  doctor_id INT NOT NULL,
  starts_at DATETIME NOT NULL,
  ends_at DATETIME NOT NULL,
  UNIQUE (doctor_id, starts_at),
  FOREIGN KEY (doctor_id) REFERENCES doctors(id)
);

-- un rendez-vous relie un patient à un créneau
CREATE TABLE appointments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  patient_id INT NOT NULL,
  -- UNIQUE pour qu'un créneau ne soit réservé qu'une fois
  slot_id INT NOT NULL UNIQUE,
  reason VARCHAR(500) NOT NULL,
  status ENUM('booked', 'completed') NOT NULL DEFAULT 'booked',
  FOREIGN KEY (patient_id) REFERENCES users(id),
  FOREIGN KEY (slot_id) REFERENCES slots(id)
);
