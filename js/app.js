import { db, auth } from './firebase-config.js';
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { ref, onValue, push, set, update, remove, get } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";

const $ = s => document.querySelector(s);
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const days = (f, t) => { const r = []; let d = new Date(f + 'T00:00:00Z'); const e = new Date(t + 'T00:00:00Z'); while (d <= e) { r.push(d.toISOString().slice(0, 10)); d = new Date(d.getTime() + 864e5); } return r; };
const ph = c => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><rect width="300" height="400" fill="${c}"/><path d="M130 70h40l10 60 40 220H80l40-220z" fill="#fff" opacity=".85"/></svg>`);
const toList = v => Object.entries(v || {}).map(([id, x]) => ({ id, ...x })).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

let page = 'shop', cat = 'All', dresses, books = [], err = '', tmpImg = '', cur = null, user = null, isAdmin = false, adminUnsub = null;

/* ---------- Live data (Realtime Database) ---------- */
const CONTACT_DEFAULT = { phone: '081-234-5678', line: '@blushdress', instagram: '@blush.dress.rental', hours: 'Daily 10:00 – 19:00', address: '123 Sample Road, Phuket' };
let contact = null, ctMsg = '';
onValue(ref(db, 'settings/contact'), s => { contact = s.val(); refresh(); }, () => {});

onValue(ref(db, 'dresses'),
  s => { dresses = toList(s.val()); err = ''; refresh(); },
  e => { dresses = []; err = 'Could not load dresses (' + e.code + '). Check Realtime Database rules.'; refresh(); });

onAuthStateChanged(auth, async u => {
  user = u; isAdmin = false; books = [];
  if (adminUnsub) { adminUnsub(); adminUnsub = null; }
  if (u) { try { isAdmin = (await get(ref(db, 'admins/' + u.uid))).exists(); } catch (e) {} }
  render();
});

function startAdmin() {
  if (adminUnsub) return;
  adminUnsub = onValue(ref(db, 'bookings'), s => { books = toList(s.val()); refresh(); }, e => { err = 'Could not load bookings (' + e.code + ').'; refresh(); });
}

/* ---------- Views ---------- */
function refresh() { if (page === 'admin' && !isAdmin) return; if (/^ct_/.test(document.activeElement?.id || '')) return; if (!$('#modal').innerHTML) render(); else if (page !== 'admin') render(); }
function render() {
  ['shop', 'contact'].forEach(k => $('#n-' + k).className = page === k ? 'on' : '');
  if (page === 'admin' && isAdmin) startAdmin();
  $('#app').innerHTML = page === 'contact' ? contactView() : page === 'admin' ? adminView() : shopView();
}

function shopView() {
  if (dresses === undefined) return '<p class="meta">Loading…</p>';
  const vis = dresses.filter(d => d.visible);
  const cats = ['All', ...new Set(vis.map(d => d.cat))];
  const list = vis.filter(d => cat === 'All' || d.cat === cat);
  return `<div class="hero"><h1>Find your perfect dress</h1><p>Browse our collection and send a booking request in seconds.</p></div>
  ${err ? `<div class="err">${E(err)}</div>` : ''}
  <div class="filters">${cats.map(c => `<button class="chip ${c === cat ? 'on' : ''}" data-act="cat" data-c="${E(c)}">${E(c)}</button>`).join('')}</div>
  <div class="grid">${list.map(d => `<div class="card"><img src="${d.img}" alt="${E(d.name)}"><div class="b"><span class="tag">${E(d.cat)}</span><h3>${E(d.name)}</h3><div class="meta">Size ${E(d.size)}</div><div class="price">฿${Number(d.price)} / day</div><button class="btn sm" data-act="book" data-id="${d.id}">Book now</button></div></div>`).join('') || '<p class="meta">No dresses available yet.</p>'}</div>`;
}

function contactView() {
  const c = { ...CONTACT_DEFAULT, ...(contact || {}) };
  const tel = String(c.phone || '').replace(/[^\d+]/g, '');
  return `<div class="hero" style="text-align:center"><h1>Contact us</h1><p>We'd love to help you find the right dress.</p></div>
  <div class="card" style="max-width:480px;margin:0 auto;text-align:center"><div class="b" style="padding:24px 20px">
  <p><b>Phone</b><br>${tel ? `<a href="tel:${E(tel)}" style="color:inherit">${E(c.phone)}</a>` : E(c.phone)}</p>
  <p><b>LINE</b><br>${E(c.line)}</p><p><b>Instagram</b><br>${E(c.instagram)}</p>
  <p><b>Hours</b><br>${E(c.hours)}</p><p><b>Address</b><br>${E(c.address)}</p></div></div>`;
}

function adminView() {
  if (!user) return `<div class="card" style="max-width:380px;margin:40px auto"><div class="b"><h3>Admin login</h3>
    <label>Email</label><input id="em" type="email" autocomplete="username"><label>Password</label><input id="pw" type="password" autocomplete="current-password">
    <div id="le" class="err"></div><button class="btn" style="margin-top:14px;width:100%" data-act="login">Sign in</button></div></div>`;
  if (!isAdmin) return `<div class="card" style="max-width:480px;margin:40px auto"><div class="b"><h3>No admin access</h3>
    <p class="meta">You are signed in as ${E(user.email)}, but this account is not on the admin list. In Realtime Database add <code>admins</code> &rarr; key = this User ID, value = <code>true</code>:</p><p><code>${E(user.uid)}</code></p>
    <button class="btn ghost" data-act="logout">Log out</button></div></div>`;
  const all = dresses || [];
  return `<div class="top"><h2 style="margin:0">Dashboard</h2><div><span class="live"><i></i>Live: changes show to customers instantly</span> <button class="btn ghost sm" data-act="logout">Log out</button></div></div>
  ${err ? `<div class="err">${E(err)}</div>` : ''}
  <h2>Dresses <button class="btn sm" data-act="edit" data-id="">+ Add dress</button> ${all.length ? '' : '<button class="btn ghost sm" data-act="seed">Add 3 sample dresses</button>'}</h2>
  <div class="wrap"><table class="rt dr"><tr><th></th><th>Name</th><th>Category</th><th>Size</th><th>Price</th><th>Visible</th><th></th></tr>
  ${all.map(d => `<tr><td><img src="${d.img}"></td><td>${E(d.name)}</td><td>${E(d.cat)}</td><td>${E(d.size)}</td><td>฿${Number(d.price)}</td><td>${d.visible ? 'Yes' : 'Hidden'}</td><td><button class="btn ghost sm" data-act="edit" data-id="${d.id}">Edit</button></td></tr>`).join('') || '<tr><td colspan="7">No dresses yet.</td></tr>'}</table></div>
  <h2>Booking requests</h2><div class="wrap"><table class="rt bk"><tr><th>Dress</th><th>Customer</th><th>Phone</th><th>Dates</th><th>Status</th><th></th></tr>
  ${books.map(b => `<tr><td>${E(b.dressName)}</td><td>${E(b.name)}</td><td>${E(b.phone)}</td><td>${E(b.from)} → ${E(b.to)}</td><td><span class="tag">${E(b.status)}</span></td><td>${b.status === 'Confirmed' ? `<a class="btn sm" href="tel:${E(String(b.phone || '').replace(/[^\d+]/g, ''))}" style="text-decoration:none;display:inline-block">📞 Call</a> ` : ''}${b.status === 'Pending' ? `<button class="btn ghost sm" data-act="st" data-id="${b.id}" data-s="Confirmed">Confirm</button> ` : ''}${b.status !== 'Cancelled' ? `<button class="btn ghost sm" data-act="st" data-id="${b.id}" data-s="Cancelled">Cancel</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="6">No bookings yet.</td></tr>'}</table></div>
  <h2>Contact page</h2>
  <div class="card" style="max-width:480px"><div class="b">
    ${[['phone', 'Phone'], ['line', 'LINE'], ['instagram', 'Instagram'], ['hours', 'Hours'], ['address', 'Address']].map(([k, l]) => `<label>${l}</label><input id="ct_${k}" maxlength="200" value="${E({ ...CONTACT_DEFAULT, ...(contact || {}) }[k])}">`).join('')}
    <div style="margin-top:14px"><button class="btn" data-act="saveContact">Save contact info</button> <span class="live">${E(ctMsg)}</span></div>
  </div></div>`;
}

/* ---------- Modal ---------- */
const modal = h => { $('#modal').innerHTML = h ? `<div class="modal" data-act="backdrop"><div class="sheet">${h}</div></div>` : ''; if (!h) render(); };

async function openBook(id) {
  const d = (dresses || []).find(x => x.id === id); if (!d) return;
  modal('<p class="meta">Loading…</p>');
  let taken = [];
  try { taken = Object.keys((await get(ref(db, 'blocks/' + id))).val() || {}).filter(x => x >= today()).sort(); } catch (e) {}
  cur = { id, name: d.name, taken };
  modal(`<h3 style="margin:0">Book: ${E(d.name)}</h3><div class="meta">฿${Number(d.price)} / day</div>
  ${taken.length ? `<div class="ok" style="font-size:13px"><b>Already booked:</b> ${taken.map(E).join(', ')}</div>` : ''}
  <label>Your name</label><input id="bn" maxlength="80"><label>Phone</label><input id="bp" maxlength="30">
  <div class="row"><div><label>Pick-up</label><input type="date" id="bf" min="${today()}"></div><div><label>Return</label><input type="date" id="bt" min="${today()}"></div></div>
  <div id="be" class="err"></div><div class="row" style="margin-top:16px"><button class="btn ghost" data-act="close">Cancel</button><button class="btn" id="sb" data-act="sendBook">Send request</button></div>`);
}

async function sendBook() {
  const n = $('#bn').value.trim(), p = $('#bp').value.trim(), f = $('#bf').value, t = $('#bt').value, say = m => $('#be').textContent = m;
  if (!n || !p || !f || !t) return say('Please fill in all fields.');
  if (t < f) return say('Return date must be after pick-up.');
  if (f < today()) return say('Pick-up date cannot be in the past.');
  const ds = days(f, t);
  if (ds.length > 14) return say('Maximum rental is 14 days.');
  if (ds.some(x => cur.taken.includes(x))) return say('Sorry, those dates are already booked.');
  $('#sb').disabled = true;
  try {
    // One atomic write: the booking + one lock per day. The rules reject the whole write if any day is already locked.
    const key = push(ref(db, 'bookings')).key, u = {};
    u['bookings/' + key] = { dress: cur.id, dressName: cur.name, name: n, phone: p, from: f, to: t, status: 'Pending', createdAt: Date.now() };
    ds.forEach(x => u['blocks/' + cur.id + '/' + x] = key);
    await update(ref(db), u);
    modal(`<h3 style="margin:0">Request sent ✓</h3><div class="ok">Thank you, ${E(n)}! We will contact you at ${E(p)} to confirm.</div><button class="btn" style="margin-top:16px" data-act="close">Close</button>`);
  } catch (e) { $('#sb').disabled = false; say('Those dates may have just been taken, or the request failed. Please pick other dates.'); }
}

function editDress(id) {
  const d = (dresses || []).find(x => x.id === id) || { name: '', cat: 'Evening', size: '', price: 1000, img: ph('#f9dde7'), visible: true };
  cur = { id }; tmpImg = d.img;
  modal(`<h3 style="margin:0">${id ? 'Edit' : 'Add'} dress</h3>
  <img id="pv" src="${d.img}" style="width:90px;border-radius:10px;margin-top:10px"><label>Photo (auto-resized)</label><input type="file" id="file" accept="image/*">
  <label>Name</label><input id="en" value="${E(d.name)}"><div class="row"><div><label>Category</label><input id="ec" value="${E(d.cat)}"></div><div><label>Size</label><input id="es" value="${E(d.size)}"></div></div>
  <div class="row"><div><label>Price / day (฿)</label><input type="number" id="ep" min="0" value="${Number(d.price)}"></div><div><label>Visible</label><select id="ev"><option value="1" ${d.visible ? 'selected' : ''}>Yes</option><option value="0" ${d.visible ? '' : 'selected'}>Hidden</option></select></div></div>
  <div id="ee" class="err"></div>
  <div class="row" style="margin-top:16px">${id ? '<button class="btn ghost" data-act="del">Delete</button>' : ''}<button class="btn ghost" data-act="close">Cancel</button><button class="btn" id="sv" data-act="save">Save</button></div>`);
}

function resize(file) {
  return new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => { const i = new Image(); i.onload = () => {
      const k = Math.min(1, 600 / Math.max(i.width, i.height)), c = document.createElement('canvas');
      c.width = Math.round(i.width * k); c.height = Math.round(i.height * k);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
      ok(c.toDataURL('image/jpeg', .75)); }; i.onerror = no; i.src = r.result; };
    r.onerror = no; r.readAsDataURL(file);
  });
}

/* ---------- Actions ---------- */
const actions = {
  go: d => { page = d.p; location.hash = d.p; render(); },
  cat: d => { cat = d.c; render(); },
  book: d => openBook(d.id),
  close: () => modal(''),
  backdrop: (d, ev) => { if (ev.target.classList.contains('modal')) modal(''); },
  sendBook,
  login: async () => {
    try { await signInWithEmailAndPassword(auth, $('#em').value.trim(), $('#pw').value); }
    catch (e) { const le = $('#le'); if (le) le.textContent = 'Incorrect email or password.'; }
  },
  logout: async () => { await signOut(auth); page = 'shop'; location.hash = 'shop'; render(); },
  saveContact: async () => {
    const o = {}; ['phone', 'line', 'instagram', 'hours', 'address'].forEach(k => o[k] = $('#ct_' + k).value.trim());
    try { await set(ref(db, 'settings/contact'), o); ctMsg = 'Saved ✓'; }
    catch (e) { ctMsg = 'Save failed (' + (e.code || e.message) + ')'; }
    render(); setTimeout(() => { ctMsg = ''; if (page === 'admin') render(); }, 2500);
  },
  edit: d => editDress(d.id),
  save: async () => {
    const o = { name: $('#en').value.trim() || 'Untitled', cat: $('#ec').value.trim() || 'Other', size: $('#es').value.trim(), price: Number($('#ep').value) || 0, visible: $('#ev').value === '1', img: tmpImg };
    $('#sv').disabled = true;
    try {
      if (cur.id) await update(ref(db, 'dresses/' + cur.id), o);
      else await set(push(ref(db, 'dresses')), { ...o, createdAt: Date.now() });
      modal('');
    } catch (e) { $('#sv').disabled = false; $('#ee').textContent = 'Save failed: ' + (e.code || e.message); }
  },
  del: async () => { if (!confirm('Delete this dress?')) return; await remove(ref(db, 'dresses/' + cur.id)); modal(''); },
  st: async d => {
    const b = books.find(x => x.id === d.id); const u = { ['bookings/' + d.id + '/status']: d.s };
    if (d.s === 'Cancelled' && b) days(b.from, b.to).forEach(x => u['blocks/' + b.dress + '/' + x] = null); // free the dates
    await update(ref(db), u);
  },
  seed: async () => {
    const S = [['Rose Satin Gown', 'Evening', 'S–M', 1200, '#f9dde7'], ['Pearl White Bridal', 'Wedding', 'M', 2500, '#fff0f5'], ['Blush Lace Midi', 'Cocktail', 'S', 800, '#f4c3d3']];
    for (const [name, c, size, price, col] of S) await set(push(ref(db, 'dresses')), { name, cat: c, size, price, img: ph(col), visible: true, createdAt: Date.now() });
  }
};
document.addEventListener('click', ev => { const t = ev.target.closest('[data-act]'); if (t) actions[t.dataset.act]?.(t.dataset, ev); });
document.addEventListener('change', async ev => {
  if (ev.target.id !== 'file' || !ev.target.files[0]) return;
  try { tmpImg = await resize(ev.target.files[0]); if (tmpImg.length > 600000) { $('#ee').textContent = 'Image too large, try a smaller one.'; return; } $('#pv').src = tmpImg; $('#ee').textContent = ''; }
  catch (e) { $('#ee').textContent = 'Could not read that image.'; }
});

document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.id === 'pw') actions.login(); });

const h = location.hash.slice(1); if (['shop', 'contact', 'admin'].includes(h)) page = h;
render();