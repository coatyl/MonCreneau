import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { httpError } from './errors.ts';
import type { Role, User } from './types.ts';

const SECRET = process.env.JWT_SECRET as string;
const COOKIE = 'moncreneau';
const EIGHT_HOURS = 8 * 60 * 60;

export function openSession(res: Response, user: User) {
  // le JWT contient l'id, le nom et le rôle, la signature empêche de les modifier
  const token = jwt.sign(user, SECRET, { expiresIn: EIGHT_HOURS });
  // httpOnly empêche le JavaScript de la page de lire le cookie
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', maxAge: EIGHT_HOURS * 1000 });
}

export function closeSession(res: Response) {
  res.clearCookie(COOKIE);
}

// vérifie le JWT du cookie, renvoie 401 si la personne n'est pas connectée
export function requireLogin(req: Request, res: Response, next: NextFunction) {
  try {
    const { id, name, role } = jwt.verify(req.cookies[COOKIE], SECRET) as User;
    req.user = { id, name, role };
  } catch {
    throw httpError(401, 'Connexion requise.');
  }
  next();
}

// renvoie 403 si la personne est connectée mais n'a pas le bon rôle
export function requireRole(role: Role) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.user.role !== role) {
      throw httpError(403, 'Accès refusé pour ce rôle.');
    }
    next();
  };
}
