let messageTimer;

// envoie une requête à l'API et renvoie la réponse, ou une erreur avec le message du serveur
export async function api(method, url, body) {
  let response;
  try {
    response = await fetch(`/api${url}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  } catch {
    throw new Error('Le serveur ne répond pas.');
  }
  // la session a expiré pendant qu'on utilisait la page
  if (response.status === 401 && location.pathname !== '/') {
    location.href = '/';
  }
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error);
  }
  return data;
}

// chaque page a le nom de son rôle : patient.html, doctor.html, admin.html
export function goToUserPage(user) {
  location.href = `/${user.role}.html`;
}

// renvoie vers la connexion si on n'est pas connecté, ou vers la page de son rôle
export async function openPage(role) {
  try {
    const { user } = await api('GET', '/auth/me');
    if (user.role !== role) {
      goToUserPage(user);
      return false;
    }
    document.querySelector('#user-name').textContent = user.name;
  } catch {
    location.href = '/';
    return false;
  }

  // avec le bouton retour, le navigateur peut remontrer l'ancienne page après la déconnexion
  addEventListener('pageshow', event => {
    if (event.persisted) location.reload();
  });

  document.querySelector('#logout').addEventListener('click', () => attempt(async () => {
    await api('POST', '/auth/logout');
    location.href = '/';
  }));
  return true;
}

// affiche un message pendant 4 secondes, ou 10 si c'est une erreur
export function showMessage(text, isError = false) {
  const message = document.querySelector('#message');
  message.textContent = text;
  message.classList.toggle('error', isError);
  message.hidden = false;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => { message.hidden = true; }, isError ? 10000 : 4000);
}

// lance une action et affiche le message si elle échoue
export async function attempt(action) {
  try {
    await action();
  } catch (error) {
    showMessage(error.message, true);
  }
}

// bloque le bouton pendant l'envoi, pour qu'un double clic n'envoie pas le formulaire deux fois
export function onSubmit(form, action) {
  const button = form.querySelector('button');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    button.disabled = true;
    await attempt(action);
    button.disabled = false;
  });
}

export function readForm(form) {
  return Object.fromEntries(new FormData(form));
}

// copie un <template> de la page et remplit ses cases avec textContent, pas de HTML
export function fillTemplate(templateId, fields) {
  const template = document.querySelector(templateId);
  const element = template.content.firstElementChild.cloneNode(true);
  for (const [name, text] of Object.entries(fields)) {
    element.querySelector(`[data-field="${name}"]`).textContent = text;
  }
  return element;
}

export function formatDay(value) {
  const day = new Date(value.replace(' ', 'T'));
  return day.toLocaleDateString('fr-FR', { dateStyle: 'full' });
}

export function formatTime(value) {
  return value.slice(11, 16);
}

// range les créneaux par jour pour mettre un titre au-dessus de chaque jour
export function groupByDay(items) {
  return Map.groupBy(items, item => formatDay(item.starts_at));
}

// remplit le bandeau du prochain rendez-vous, en haut de la page
export function showNext(item, details, emptyText) {
  const date = document.querySelector('#next-date');
  const text = document.querySelector('#next-details');
  if (item) {
    // \u00a0 est un espace qui garde « à 10:00 » sur la même ligne
    date.textContent = `${formatDay(item.starts_at)} à\u00a0${formatTime(item.starts_at)}`;
    text.textContent = details;
  } else {
    date.textContent = emptyText;
    text.textContent = '';
  }
}

// met chaque chiffre dans la case qui a le même nom comme id
export function showNumbers(numbers) {
  for (const [name, total] of Object.entries(numbers)) {
    document.querySelector(`#${name}`).textContent = total;
  }
}

// réservé et pas encore commencé
export function isUpcoming(item) {
  return item.status === 'booked' && new Date(item.starts_at) > new Date();
}

export function fillDayTable(tableBody, items, createRow, emptyText) {
  tableBody.replaceChildren();
  for (const [day, dayItems] of groupByDay(items)) {
    const dayRow = tableBody.insertRow();
    dayRow.className = 'day';
    dayRow.innerHTML = '<th colspan="5"></th>';
    dayRow.firstChild.textContent = day;
    tableBody.append(...dayItems.map(createRow));
  }
  if (items.length === 0) {
    const cell = tableBody.insertRow().insertCell();
    cell.colSpan = 5;
    cell.textContent = emptyText;
  }
}
