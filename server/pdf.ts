import PDFDocument from 'pdfkit';
import type { Response } from 'express';
import type { Appointment } from './types.ts';

// les mêmes couleurs que le site
const CLAY = '#b04a2b';
const INK = '#3a2521';
const LINE = '#e6d3c1';

function formatDate(value: string) {
  return new Date(value).toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short' });
}

export function sendConfirmation(res: Response, appointment: Appointment) {
  const fileName = `rendez-vous-${appointment.id}.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  // attachment dit au navigateur de télécharger le fichier au lieu de l'ouvrir
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

  const pdf = new PDFDocument({ size: 'A4', margin: 60 });
  // envoie le PDF directement dans la réponse, sans créer de fichier sur le serveur
  pdf.pipe(res);

  // le bandeau de couleur en haut, sur toute la largeur de la page
  pdf.rect(0, 0, pdf.page.width, 130).fill(CLAY);
  pdf.fillColor('white').font('Helvetica-Bold').fontSize(26).text('MonCréneau', 60, 42);
  pdf.font('Helvetica').fontSize(14).text('Confirmation de rendez-vous');

  const rows = [
    ['Référence', String(appointment.id)],
    ['Patient', appointment.patient_name],
    ['Médecin', `Dr ${appointment.doctor_name}`],
    ['Spécialité', appointment.specialty],
    ['Date', formatDate(appointment.starts_at)],
    ['Motif', appointment.reason]
  ];

  // une ligne par information : le titre à gauche, la valeur à droite, un trait en dessous
  pdf.fillColor(INK).fontSize(12);
  pdf.y = 170;
  for (const [label, value] of rows) {
    const top = pdf.y;
    pdf.font('Helvetica-Bold').text(label, 60, top);
    pdf.font('Helvetica').text(value, 170, top, { width: 365 });
    pdf.moveTo(60, pdf.y + 8).lineTo(535, pdf.y + 8).stroke(LINE);
    pdf.y += 20;
  }

  pdf.text('Merci de vous présenter quelques minutes avant l’heure prévue.', 60, pdf.y + 10);
  pdf.end();
}
