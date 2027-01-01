import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { execute, select } from '../db.ts';
import { hasCode, httpError } from '../errors.ts';
import { openSession, closeSession, requireLogin } from '../session.ts';
import { readText, readEmail, readPassword } from '../validation.ts';
import type { Account, User } from '../types.ts';

const router = Router();

// l'inscription crée toujours un patient, même si on envoie un autre rôle
router.post('/register', async (req, res) => {
  const { fullName, email, password } = req.body ?? {};
  const name = readText(fullName, 'Nom complet', 2, 120);
  const address = readEmail(email);
  // on enregistre le mot de passe haché avec bcrypt, jamais le vrai
  const hash = await bcrypt.hash(readPassword(password), 10);

  try {
    const result = await execute(
      'INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)',
      [name, address, hash]
    );
    const user: User = { id: result.insertId, name, role: 'patient' };
    openSession(res, user);
    res.status(201).json({ user });
  } catch (error) {
    // l'e-mail est UNIQUE dans la table, donc MySQL refuse un doublon
    if (hasCode(error, 'ER_DUP_ENTRY')) {
      throw httpError(409, 'Cette adresse e-mail est déjà utilisée.');
    }
    throw error;
  }
});

// compare le mot de passe avec celui haché dans la base, puis ouvre la session
router.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {};
  const address = readEmail(email);
  const [account] = await select<Account>('SELECT * FROM users WHERE email = ?', [address]);

  // même message pour les deux cas, pour ne pas dire quels e-mails existent
  if (!account || !(await bcrypt.compare(String(password), account.password_hash))) {
    throw httpError(401, 'E-mail ou mot de passe incorrect.');
  }

  const user: User = { id: account.id, name: account.full_name, role: account.role };
  openSession(res, user);
  res.json({ user });
});

router.post('/logout', (req, res) => {
  closeSession(res);
  res.json({ message: 'Vous êtes déconnecté.' });
});

// les pages appellent cette route pour savoir qui est connecté
router.get('/me', requireLogin, (req, res) => {
  res.json({ user: req.user });
});

export default router;
