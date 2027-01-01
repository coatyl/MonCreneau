import {
  api, attempt, fillDayTable, fillTemplate, formatDay, formatTime, groupByDay, isUpcoming, onSubmit,
  openPage, readForm, showMessage, showNext
} from './common.js';

// on redemande les créneaux au serveur toutes les 15 secondes
const REFRESH_DELAY = 15000;
const searchInput = document.querySelector('#search');
const doctorList = document.querySelector('#doctors');
const bookingSection = document.querySelector('#booking');
const bookingForm = document.querySelector('#booking-form');
const dayList = document.querySelector('#days');
const slotList = document.querySelector('#slots');
const appointmentTable = document.querySelector('#appointments');

let selectedDoctor = null;
let selectedDay = null;
let selectedSlotId = null;

// relancé à chaque lettre tapée dans la recherche
async function loadDoctors() {
  const search = searchInput.value;
  const { doctors } = await api('GET', `/doctors?search=${encodeURIComponent(search)}`);
  // on a continué à taper pendant ce temps, cette réponse est trop vieille
  if (search !== searchInput.value) return;
  doctorList.replaceChildren(...doctors.map(createDoctorCard));
  if (doctors.length === 0) {
    doctorList.textContent = 'Aucun médecin trouvé.';
  }
}

// la première lettre du prénom et celle du nom
function getInitials(name) {
  const words = name.split(' ');
  return words[0][0] + words.at(-1)[0];
}

function createDoctorCard(doctor) {
  const card = fillTemplate('#doctor-template', {
    initials: getInitials(doctor.name),
    name: `Dr ${doctor.name}`,
    specialty: doctor.specialty,
    bio: doctor.bio
  });
  card.classList.toggle('selected', doctor.id === selectedDoctor?.id);
  card.querySelector('button').addEventListener('click', () => {
    markSelected(doctorList, card);
    attempt(() => chooseDoctor(doctor));
  });
  return card;
}

// un seul élément de la liste est choisi à la fois
function markSelected(list, element) {
  list.querySelector('.selected')?.classList.remove('selected');
  element.classList.add('selected');
}

async function chooseDoctor(doctor) {
  selectedDoctor = doctor;
  selectedDay = null;
  selectedSlotId = null;
  document.querySelector('#booking-doctor').textContent = `Dr ${doctor.name}`;
  bookingSection.hidden = false;
  await loadSlots();
  bookingSection.scrollIntoView({ block: 'nearest' });
}

async function loadSlots() {
  const doctor = selectedDoctor;
  if (!doctor) return;
  const { slots } = await api('GET', `/doctors/${doctor.id}/slots`);
  // on a choisi un autre médecin pendant ce temps, ces créneaux ne sont pas les siens
  if (doctor !== selectedDoctor) return;
  // le créneau choisi a disparu de la liste, quelqu'un d'autre l'a réservé
  if (selectedSlotId && !slots.some(slot => slot.id === selectedSlotId)) {
    selectedSlotId = null;
    showMessage('Le créneau choisi n’est plus libre.', true);
  }
  showSlots(slots);
}

// affiche les jours, puis seulement les heures du jour choisi
function showSlots(slots) {
  dayList.replaceChildren();
  if (slots.length === 0) {
    slotList.textContent = 'Aucun créneau libre pour le moment.';
    return;
  }

  const days = groupByDay(slots);
  // au début, ou si le jour choisi n'a plus d'heure libre, on prend le premier jour
  if (!days.has(selectedDay)) {
    selectedDay = formatDay(slots[0].starts_at);
  }
  for (const [day, daySlots] of days) {
    dayList.append(createDayButton(day, daySlots.length, slots));
  }
  slotList.replaceChildren(...days.get(selectedDay).map(createSlotButton));
}

// day est écrit comme « samedi 2 janvier 2027 », on le coupe aux espaces
function createDayButton(day, total, slots) {
  const [weekday, number, month] = day.split(' ');
  const free = total === 1 ? '1 libre' : `${total} libres`;
  const button = fillTemplate('#day-template', { weekday, number, month, free });
  button.classList.toggle('selected', day === selectedDay);
  button.addEventListener('click', () => {
    selectedDay = day;
    // l'heure choisie était sur un autre jour
    selectedSlotId = null;
    showSlots(slots);
    dayList.querySelector('.selected').focus();
  });
  return button;
}

function createSlotButton(slot) {
  const button = document.createElement('button');
  button.textContent = formatTime(slot.starts_at);
  button.classList.toggle('selected', slot.id === selectedSlotId);
  button.addEventListener('click', () => {
    selectedSlotId = slot.id;
    markSelected(slotList, button);
  });
  return button;
}

// envoie la réservation, puis recharge les créneaux même si elle est refusée
async function book() {
  if (!selectedSlotId) {
    throw new Error('Choisissez d’abord un créneau.');
  }
  const { reason } = readForm(bookingForm);
  const slotId = selectedSlotId;
  // vidé avant l'envoi, sinon loadSlots croit que quelqu'un d'autre a pris notre créneau
  selectedSlotId = null;
  try {
    const { message } = await api('POST', '/appointments', { slotId, reason });
    bookingForm.reset();
    showMessage(message);
  } finally {
    await loadSlots();
  }
  await loadAppointments();
}

async function loadAppointments() {
  const { appointments } = await api('GET', '/appointments');
  // la liste va du plus récent au plus ancien, donc le prochain est le dernier à venir
  const next = appointments.findLast(isUpcoming);
  showNext(next, next && `Dr ${next.doctor_name}, ${next.specialty}`, 'Aucun rendez-vous prévu');
  fillDayTable(appointmentTable, appointments, createAppointmentRow, 'Aucun rendez-vous pour le moment.');
}

function createAppointmentRow(appointment) {
  const row = fillTemplate('#appointment-template', {
    time: formatTime(appointment.starts_at),
    doctor: `Dr ${appointment.doctor_name}, ${appointment.specialty}`,
    reason: appointment.reason,
    status: appointment.status === 'completed' ? 'Terminé' : 'Planifié'
  });
  // le CSS choisit la couleur du statut avec data-status
  row.querySelector('.status').dataset.status = appointment.status;
  row.querySelector('a').href = `/api/appointments/${appointment.id}/confirmation.pdf`;

  const cancelButton = row.querySelector('button');
  // on ne peut plus annuler un rendez-vous terminé ou déjà commencé
  cancelButton.hidden = !isUpcoming(appointment);
  cancelButton.addEventListener('click', () => attempt(() => cancelAppointment(appointment.id)));
  return row;
}

async function cancelAppointment(id) {
  if (!confirm('Annuler ce rendez-vous ?')) return;
  const { message } = await api('DELETE', `/appointments/${id}`);
  showMessage(message);
  await loadAppointments();
  await loadSlots();
}

if (await openPage('patient')) {
  searchInput.addEventListener('input', () => attempt(loadDoctors));
  onSubmit(bookingForm, book);
  setInterval(() => attempt(loadSlots), REFRESH_DELAY);
  attempt(loadDoctors);
  attempt(loadAppointments);
}
