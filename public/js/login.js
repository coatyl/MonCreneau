import { api, goToUserPage, onSubmit, readForm } from './common.js';

const loginForm = document.querySelector('#login-form');
const registerForm = document.querySelector('#register-form');

// affiche un seul formulaire à la fois, connexion ou inscription
function showForm(form) {
  loginForm.hidden = form !== loginForm;
  registerForm.hidden = form !== registerForm;
}

// envoie le formulaire puis ouvre la page du patient, du médecin ou de l'admin
async function send(url, form) {
  const { user } = await api('POST', url, readForm(form));
  goToUserPage(user);
}

onSubmit(loginForm, () => send('/auth/login', loginForm));
onSubmit(registerForm, () => send('/auth/register', registerForm));
document.querySelector('#show-register').addEventListener('click', () => showForm(registerForm));
document.querySelector('#show-login').addEventListener('click', () => showForm(loginForm));

// déjà connecté : on ouvre directement sa page, sinon on reste sur la connexion
api('GET', '/auth/me').then(({ user }) => goToUserPage(user)).catch(() => {});
