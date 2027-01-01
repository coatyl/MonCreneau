import { api, attempt, openPage, showNumbers } from './common.js';

async function loadStats() {
  const { stats } = await api('GET', '/admin/stats');
  showNumbers(stats);
  const bar = document.querySelector('#share');
  // au moins 1, parce qu'une barre ne peut pas avoir 0 comme maximum
  bar.max = Math.max(stats.appointments, 1);
  bar.value = stats.upcoming;
  document.querySelector('#share-text').textContent =
    `${stats.upcoming} rendez-vous à venir sur ${stats.appointments} au total`;
}

if (await openPage('admin')) {
  attempt(loadStats);
}
