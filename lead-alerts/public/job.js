import { $, api, el, phone, contact, ago } from './common.js';
const path = '/jobs/' + location.pathname.split('/').pop();
async function load() {
  try {
    const j = await api(path), n = j.responses.length, open = j.status === 'open';
    $('view').replaceChildren(
      el('h1', { textContent: !open ? 'This job is closed' : n ? `${n} ${n === 1 ? 'business' : 'businesses'} responded` : 'Your job is posted' }),
      el('p', { className: 'mute', textContent: !open ? 'No new businesses can respond.' : n ? 'They have your number and may call or text you.' : 'Businesses that respond will show up here. Keep this page open or save the link.' }),
      ...j.responses.map(r => el('div', { className: 'card' }, el('h2', { textContent: r.business }), el('div', { className: 'mute', textContent: `${phone(r.phone)}, ${ago(r.created).toLowerCase()}` }), contact(r.phone))),
      el('div', { className: 'card job' }, el('h2', { textContent: `${j.trade} in ${j.place}` }), el('p', { textContent: j.details })),
      open && el('button', { className: 'btn alt', textContent: 'Close this job', onclick: async () => { if (confirm('Close this job? No new businesses will be able to respond.')) { try { await api(path + '/close', {}); load(); } catch (e) { alert(e.message); } } } }) || '',
    );
  } catch (e) { if (e.status === 404 || !document.querySelector('h1')) $('view').replaceChildren(el('p', { className: 'err', textContent: e.message })); }
}
load(); setInterval(() => { if (!document.hidden) load(); }, 10000);
