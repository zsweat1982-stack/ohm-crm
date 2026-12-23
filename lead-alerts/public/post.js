import { $, api, picker, fail } from './common.js';
let photo = null, photoWork = Promise.resolve();
api('/config').then(c => $('trades').append(...picker('radio', 'trade', c.trades))).catch(e => fail($('err'), e));

// Shrinks the photo and drops its hidden data, including where it was taken.
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const s = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.8);
  } finally { URL.revokeObjectURL(url); }
}
$('photo').onchange = () => {
  photo = null; $('preview').hidden = true; fail($('err'));
  const file = $('photo').files[0];
  if (file) photoWork = shrink(file).then(d => { photo = d; $('preview').src = d; $('preview').hidden = false; })
    .catch(() => { $('photo').value = ''; fail($('err'), new Error('That photo could not be used. Try another one.')); });
};
$('form').onsubmit = async e => {
  e.preventDefault();
  const btn = e.submitter || document.querySelector('.btn');
  btn.disabled = true; fail($('err'));
  try {
    await photoWork;
    const { token } = await api('/jobs', {
      trade: document.querySelector('[name=trade]:checked')?.value, details: $('details').value, zip: $('zip').value,
      name: $('name').value, phone: $('phone').value, consent: $('consent').checked, photo,
    });
    location.href = '/job/' + token;
  } catch (x) { fail($('err'), x); btn.disabled = false; }
};
