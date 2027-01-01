import {
  api, attempt, fillDayTable, fillTemplate, formatTime, isUpcoming, onSubmit, openPage, readForm,
  showMessage, showNext, showNumbers
} from './common.js';

const STATUS_LABELS = { booked: 'Réservé', completed: 'Terminé' };
const slotForm = document.querySelector('#slot-form');
const planning = document.querySelector('#planning');

// réservé et déjà commencé, donc le médecin peut le terminer
function canComplete(slot) {
  return slot.status === 'booked' && !isUpcoming(slot);
}

// compte les créneaux pour les chiffres en haut de la page
function countSlots(slots) {
  const now = new Date();
  const numbers = { today: 0, upcoming: 0, unfinished: 0, free: 0 };
  for (const slot of slots) {
    const start = new Date(slot.starts_at);
    const isFree = slot.appointment_id === null;
    if (!isFree && start.toDateString() === now.toDateString()) numbers.today++;
    if (isUpcoming(slot)) numbers.upcoming++;
    if (canComplete(slot)) numbers.unfinished++;
    if (isFree && start > now) numbers.free++;
  }
  return numbers;
}

async function loadPlanning() {
  const { slots } = await api('GET', '/planning');
  showNumbers(countSlots(slots));
  const next = slots.find(isUpcoming);
  showNext(next, next && `${next.patient_name}, ${next.reason}`, 'Aucun rendez-vous à venir');
  fillDayTable(planning, slots, createSlotRow, 'Aucun créneau. Ajoutez-en un ci-dessus.');
}

function createSlotRow(slot) {
  const row = fillTemplate('#slot-template', {
    time: `${formatTime(slot.starts_at)} à ${formatTime(slot.ends_at)}`,
    patient: slot.patient_name ?? '',
    reason: slot.reason ?? '',
    status: STATUS_LABELS[slot.status] ?? 'Libre'
  });
  // le CSS choisit la couleur du statut avec data-status
  row.querySelector('.status').dataset.status = slot.status;

  const completeButton = row.querySelector('[data-action="complete"]');
  completeButton.hidden = !canComplete(slot);
  completeButton.addEventListener('click', () => {
    if (!confirm('Terminer ce rendez-vous ? On ne peut pas revenir en arrière.')) return;
    attempt(() => update('PUT', `/appointments/${slot.appointment_id}`, { status: 'completed' }));
  });

  const deleteButton = row.querySelector('[data-action="delete"]');
  deleteButton.hidden = slot.appointment_id !== null;
  deleteButton.addEventListener('click', () => {
    if (!confirm('Supprimer ce créneau ?')) return;
    attempt(() => update('DELETE', `/planning/${slot.id}`));
  });
  return row;
}

// envoie la modification, affiche le message puis recharge le planning
async function update(method, url, body) {
  const { message } = await api(method, url, body);
  showMessage(message);
  await loadPlanning();
}

if (await openPage('doctor')) {
  onSubmit(slotForm, () => update('POST', '/planning', readForm(slotForm)));
  attempt(loadPlanning);
}
