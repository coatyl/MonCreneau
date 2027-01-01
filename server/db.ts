import mysql from 'mysql2/promise';
import type { ResultSetHeader } from 'mysql2/promise';

type Values = (string | number)[];

// garde des connexions MySQL ouvertes pour ne pas en recréer une à chaque requête
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  // garde les dates en texte, sinon l'heure peut changer avec le fuseau horaire
  dateStrings: true
});

// pour les SELECT, les valeurs remplacent les ? et ça évite les injections SQL
export async function select<Row>(sql: string, values: Values = []) {
  const [rows] = await pool.execute(sql, values);
  return rows as Row[];
}

// pour INSERT, UPDATE et DELETE, renvoie l'id créé ou le nombre de lignes touchées
export async function execute(sql: string, values: Values) {
  const [result] = await pool.execute<ResultSetHeader>(sql, values);
  return result;
}
