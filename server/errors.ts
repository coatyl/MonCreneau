import type { NextFunction, Request, Response } from 'express';

// crée une erreur avec son code HTTP, le message ira jusqu'à l'utilisateur
export function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status, userMessage: message });
}

// vérifie si MySQL a refusé pour une raison précise, comme un doublon
export function hasCode(error: unknown, code: string) {
  return error instanceof Error && 'code' in error && error.code === code;
}

export function routeNotFound(req: Request, res: Response) {
  res.status(404).json({ error: 'Route introuvable.' });
}

// toutes les erreurs des routes arrivent ici et repartent en JSON
export function handleError(
  error: Error & { status?: number; userMessage?: string },
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (error.status) {
    // sans userMessage l'erreur vient d'Express, par exemple un JSON mal écrit, et son texte est en anglais
    res.status(error.status).json({ error: error.userMessage ?? 'Requête invalide.' });
    return;
  }
  // erreur pas prévue : on la voit dans le terminal, l'utilisateur reçoit juste un 500
  console.error(error);
  res.status(500).json({ error: 'Erreur du serveur. Réessayez plus tard.' });
}
