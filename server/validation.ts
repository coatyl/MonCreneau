import { httpError } from './errors.ts';

// on revérifie tout ici car on peut appeler l'API sans passer par le formulaire
export function readText(value: unknown, label: string, min: number, max: number) {
  // remplace les retours à la ligne et les espaces en trop par un seul espace
  const text = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
  if (text.length < min || text.length > max) {
    throw httpError(400, `${label} : entre ${min} et ${max} caractères.`);
  }
  return text;
}

export function readEmail(value: unknown) {
  const email = readText(value, 'Adresse e-mail', 5, 190).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw httpError(400, 'Adresse e-mail invalide.');
  }
  return email;
}

export function readPassword(value: unknown) {
  // bcrypt ignore ce qui dépasse 72 octets, et une lettre avec accent en prend 2
  if (typeof value !== 'string' || value.length < 8 || Buffer.byteLength(value) > 72) {
    throw httpError(400, 'Mot de passe : entre 8 et 72 caractères.');
  }
  return value;
}

export function readId(value: unknown) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw httpError(400, 'Identifiant invalide.');
  }
  return id;
}

// accepte seulement le format envoyé par le formulaire, comme 2027-01-15T09:00
export function readDate(value: unknown) {
  const text = String(value);
  const isDateTime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(text);
  const date = new Date(`${text}Z`);
  // JavaScript change le 30 février en 1er mars, donc on vérifie que la date n'a pas bougé
  if (!isDateTime || Number.isNaN(date.getTime()) || !date.toISOString().startsWith(text)) {
    throw httpError(400, 'Date invalide.');
  }
  return text;
}
