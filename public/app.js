/* SINGGAH · klien. Tanpa kerangka kerja; semua teks pengguna dipasang lewat textContent. */
(() => {
'use strict';

/* ---------- Util ---------- */
const $ = (s, el = document) => el.querySelector(s);
const ICONS = {
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  send: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  bridge: '<path d="M3 17c3-6 6-8 9-8s6 2 9 8M3 17h18M7 17v-4M12 17V9M17 17v-4"/>',
  shield: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  moon: '<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c.8-3.5 3.3-5 7-5s6.2 1.5 7 5M16 5a3.5 3.5 0 0 1 0 7M18 15c2 .6 3.4 2 4 5"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  db: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  out: '<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9"/>',
  pause: '<path d="M9 5v14M15 5v14"/>',
  chart: '<path d="M4 20V4M4 20h16M8 16v-5M13 16V8M18 16v-8"/>',
};
const icon = (n) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'i'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = ICONS[n] || ''; return s; };
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const kid of kids.flat()) { if (kid == null || kid === false) continue; el.append(kid.nodeType ? kid : document.createTextNode(kid)); }
  return el;
}
const fill = (el, ...kids) => el.replaceChildren(...kids.flat().filter((k) => k != null && k !== false));
const fmtDate = (t) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(t);
const fmtDay = (t) => new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }).format(t);
const pct = (x, d = 1) => (x * 100).toLocaleString('id-ID', { maximumFractionDigits: d }) + '%';
const DAY = 86400000;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 3200); }

/* ---------- Keadaan ---------- */
const KEY = 'singgah.v1';
const blank = () => ({ pid: null, consent: { proses: true, simpan: false, ringkasan: false }, consentLog: [], theme: 'auto', messages: [], themes: [], bridge: {}, startedAt: Date.now(), over60Seen: false, severe: false, review: false });
let S = (() => { try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return blank(); } })();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* penyimpanan penuh */ } };
function enforceRetention() {
  if (S.consent.simpan) return;
  const cut = Date.now() - 30 * DAY;
  const before = S.messages.length;
  S.messages = S.messages.filter((m) => m.t > cut);
  if (S.messages.length !== before) save();
}
enforceRetention();
const applyTheme = () => document.documentElement.setAttribute('data-theme', S.theme);
applyTheme();

async function api(path, body, staff) {
  const headers = { 'content-type': 'application/json' };
  if (staff) headers['x-staff-key'] = sessionStorage.getItem('singgah.staff') || '';
  const res = await fetch(path, { method: body === undefined ? 'GET' : 'POST', headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.error || 'Ada gangguan. Coba lagi.'); e.status = res.status; throw e; }
  return data;
}

/* ---------- Cangkang ---------- */
const NAV = [['cerita', 'Cerita', 'chat'], ['jalan', 'Jalan ke manusia', 'bridge'], ['data', 'Data saya', 'shield']];
const sosBtn = (cls = '') => h('a', { class: `btn sos ${cls}`, href: 'tel:119,8', 'aria-label': 'Telepon Healing119, 119 ekstensi 8', 'data-sos': '' }, icon('phone'), h('span', null, '119 · ekst. 8'));
const themeBtn = () => h('button', { class: 'iconbtn', 'aria-label': 'Ganti tema terang atau gelap', onclick: () => { const dark = document.documentElement.getAttribute('data-theme') === 'dark' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); S.theme = dark ? 'light' : 'dark'; save(); applyTheme(); render(); } }, icon(document.documentElement.getAttribute('data-theme') === 'dark' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches) ? 'sun' : 'moon'));
const logoTile = () => h('span', { class: 'logo-tile' }, h('img', { src: '/assets/mark.png', alt: '', width: 28, height: 23 }));

function shell(route, content, { title, side } = {}) {
  const nav = h('nav', { 'aria-label': 'Menu utama' }, NAV.map(([id, label, ic]) => h('a', { href: '#/' + id, 'aria-current': route === id ? 'page' : null }, icon(ic), label)));
  const rail = h('aside', { class: 'rail' },
    h('a', { class: 'brand', href: '#/cerita', 'aria-label': 'SINGGAH, beranda' }, logoTile(), h('b', null, 'SINGGAH')),
    nav,
    h('div', { class: 'rail-foot' },
      sosBtn('block'),
      h('p', { class: 'honest' }, 'SINGGAH adalah AI dan bukan pengganti konselor. Tombol 119 tidak bergantung pada AI.'),
      h('div', { class: 'row' }, themeBtn(), h('a', { class: 'btn text', href: '#/staf' }, 'Ruang staf'))));
  const top = h('header', { class: 'topbar' },
    h('a', { class: 'brand', href: '#/cerita' }, logoTile(), h('b', null, 'SINGGAH')),
    h('span', { class: 'spacer' }), title ? h('span', { class: 'timer', 'data-timer': '' }) : null, sosBtn('sos-pill'), h('span', { class: 'mobile-only' }, themeBtn()));
  const tab = h('nav', { class: 'tabbar', 'aria-label': 'Menu utama' }, NAV.map(([id, label, ic]) => h('a', { href: '#/' + id, 'aria-current': route === id ? 'page' : null }, icon(ic), label.replace('Jalan ke manusia', 'Manusia'))));
  const stage = h('div', { class: 'stage' + (side ? ' has-side' : '') }, top, h('main', { id: 'main', class: 'stage-main' }, content), side ? h('aside', { class: 'side' }, side) : null);
  return h('div', { class: 'shell' }, rail, h('div', { class: 'col' }, stage, tab));
}

/* ---------- Layar 1: Masuk dan persetujuan ---------- */
function viewMulai() {
  let step = 1; let email = '', adult = false, err = '', busy = false;
  const root = h('div', { class: 'welcome' });
  const draw = () => {
    fill(root, 
      h('div', { class: 'welcome-in' },
        h('div', { class: 'welcome-copy' },
          h('img', { src: '/assets/logo.png', alt: 'SINGGAH', width: 150, height: 122, style: 'width:150px;height:auto;background:#fff;border-radius:22px;padding:12px;border:1px solid var(--line)' }),
          h('h1', { style: 'font-size:clamp(26px,5vw,34px);line-height:1.15;margin-top:22px' }, 'Cerita dulu ke SINGGAH. Kalau terasa berat, kami bantu kamu bertemu manusia.'),
          h('p', { class: 'muted', style: 'margin-top:12px;max-width:46ch' }, 'Ruang curhat untuk mahasiswa 18 tahun ke atas, tersedia kapan saja. SINGGAH adalah AI, bukan konselor, dan tidak akan merujukmu tanpa persetujuanmu.'),
          h('div', { class: 'notice', style: 'margin-top:18px;max-width:46ch' }, 'Butuh bicara sekarang? Telepon Healing119 di ', h('b', null, '119 ekstensi 8'), '.', h('div', { style: 'margin-top:10px' }, sosBtn()))),
        step === 1 ? stepOne() : stepTwo()));
  };
  const stepOne = () => h('form', { class: 'panel stack', novalidate: true, onsubmit: async (e) => {
    e.preventDefault(); if (busy) return; err = '';
    email = $('#em', root).value.trim(); adult = $('#ad', root).checked;
    if (!/^[^@\s]+@[^@\s]+\.ac\.id$/i.test(email)) err = 'Pakai email kampus yang berakhiran .ac.id.'; else if (!adult) err = 'SINGGAH hanya untuk pengguna berusia 18 tahun ke atas.';
    if (err) return draw();
    busy = true; draw();
    try { const r = await api('/api/login', { email, adult }); S.pid = r.pid; save(); step = 2; } catch (x) { err = x.message; }
    busy = false; draw();
  } },
    h('h2', null, 'Masuk dengan akun kampus'),
    h('label', { class: 'field' }, 'Email kampus', h('input', { id: 'em', type: 'email', inputmode: 'email', autocomplete: 'email', placeholder: 'nama@kampus.ac.id', value: email, 'aria-describedby': 'em-h' }), h('span', { class: 'hint', id: 'em-h' }, 'Hanya dipakai untuk masuk. Disimpan terpisah dari isi ceritamu.')),
    h('label', { class: 'check' }, h('input', { id: 'ad', type: 'checkbox', checked: adult }), h('span', null, 'Aku berusia 18 tahun ke atas.')),
    err ? h('p', { class: 'err-text', role: 'alert' }, err) : null,
    h('button', { class: 'btn lg block', type: 'submit', disabled: busy }, busy ? h('span', { class: 'spin' }) : null, 'Lanjut'));
  const stepTwo = () => h('div', { class: 'panel stack' },
    h('h2', null, 'Kamu yang menentukan'),
    h('p', { class: 'muted small' }, 'Tiga pilihan terpisah. Semuanya bisa kamu ubah kapan saja, dan berhenti seketika.'),
    consentSwitches(draw, { onlyProses: false }),
    h('button', { class: 'btn lg block', onclick: async () => { try { await syncConsent({ proses: S.consent.proses, simpan: S.consent.simpan, ringkasan: S.consent.ringkasan }); } catch { /* lanjut */ } S.startedAt = Date.now(); save(); go('cerita'); } }, 'Mulai bercerita'),
    h('p', { class: 'honest-line' }, 'Percakapanmu tidak dipakai melatih model AI.'));
  draw();
  return h('main', { id: 'main' }, h('style', null, '.welcome{min-height:100dvh;display:grid;place-items:center;padding:24px 16px}.welcome-in{display:grid;gap:28px;max-width:960px;width:100%}@media(min-width:900px){.welcome-in{grid-template-columns:1.1fr .9fr;align-items:center;gap:56px}}'), root);
}

async function syncConsent(patch) {
  if (S.pid) await api('/api/consent', { pid: S.pid, ...patch });
}
function consentSwitches(redraw) {
  const rows = [
    ['proses', 'Proses curhatanku', 'Perlu agar SINGGAH bisa membalas. Kalau dimatikan, percakapan berhenti.'],
    ['simpan', 'Simpan riwayat lebih dari 30 hari', 'Bawaannya mati: riwayat terhapus otomatis setelah 30 hari.'],
    ['ringkasan', 'Kirim ringkasan ke konselor', 'Bawaannya mati. Ringkasan hanya terkirim setelah kamu membaca dan menyetujui teksnya.'],
  ];
  return h('div', null, rows.map(([k, t, d]) => h('div', { class: 'switch' },
    h('div', { class: 't' }, h('b', { id: 'sw-' + k }, t), h('span', { class: 'muted small' }, d)),
    h('button', { class: 'sw', role: 'switch', 'aria-checked': String(S.consent[k]), 'aria-labelledby': 'sw-' + k, onclick: async () => {
      S.consent[k] = !S.consent[k];
      S.consentLog.push({ k, v: S.consent[k], t: Date.now() }); S.consentLog = S.consentLog.slice(-30);
      if (k === 'simpan' && !S.consent.simpan) enforceRetention();
      save(); try { await syncConsent({ [k]: S.consent[k] }); } catch { toast('Belum tersimpan di server. Coba lagi nanti.'); }
      redraw();
    } }))));
}

/* ---------- Layar 2: Percakapan ---------- */
function sessionMinutes() { return Math.floor((Date.now() - S.startedAt) / 60000); }
const THEME_WORDS = { 'gangguan tidur': 'susah tidur', 'tekanan akademik': 'tertekan soal kuliah', kesepian: 'merasa sendirian', 'perasaan ambigu': 'merasa sangat lelah' };

function viewCerita() {
  let busy = false;
  const thread = h('div', { class: 'thread', role: 'log', 'aria-live': 'polite', 'aria-label': 'Percakapan' });
  const input = h('textarea', { rows: 1, placeholder: 'Ceritakan apa saja…', 'aria-label': 'Tulis ceritamu', maxlength: 2000, enterkeyhint: 'send' });
  const sendBtn = h('button', { class: 'send', 'aria-label': 'Kirim', disabled: true }, icon('send'));
  const pauseSlot = h('div', { class: 'pause-note' });

  const bubble = (m) => {
    if (m.type === 'offer') return offerCard();
    if (m.type === 'sys') return h('div', { class: 'msg sys' }, m.text);
    const b = h('div', { class: 'msg ' + (m.role === 'user' ? 'me' : 'ai') }, m.text);
    if (m.error) return h('div', { style: 'display:grid;gap:6px;justify-items:start' }, b, h('button', { class: 'btn quiet', style: 'min-height:40px', onclick: () => go('jalan') }, 'Buka jalan ke manusia'));
    return b;
  };
  const offerCard = () => h('div', { class: 'offer' },
    h('p', null, h('b', null, 'Mau ditemani manusia juga? '), 'Ada tiga jalan, dan kamu boleh menunda. Tidak ada yang dikirim tanpa persetujuanmu.'),
    h('div', { class: 'row' },
      h('button', { class: 'btn', onclick: () => go('jalan') }, 'Lihat pilihan'),
      h('button', { class: 'btn quiet', onclick: () => { S.messages = S.messages.filter((m) => m.type !== 'offer'); S.bridge.snoozed = Date.now(); save(); draw(); } }, 'Nanti saja'),
      h('button', { class: 'btn text', onclick: disputeFlag }, 'Penandaan ini salah')));
  async function disputeFlag() {
    try { await api('/api/dispute', { pid: S.pid }); S.messages = S.messages.filter((m) => m.type !== 'offer'); S.bridge = {}; save(); draw(); toast('Tanda dihapus. Kejadiannya dicatat tanpa isi ceritamu.'); } catch (e) { toast(e.message); }
  }
  const draw = () => {
    thread.replaceChildren(...S.messages.map(bubble));
    if (!S.messages.length) thread.append(h('div', { class: 'msg ai' }, 'Hai, aku SINGGAH. Aku AI, bukan konselor, tapi aku siap mendengarkan. Hari ini apa yang paling menempel di pikiranmu?'));
    thread.scrollTop = thread.scrollHeight;
  };
  const typing = () => h('div', { class: 'typing', 'aria-label': 'SINGGAH sedang mengetik' }, h('i'), h('i'), h('i'));

  async function submit() {
    const text = input.value.trim();
    if (!text || busy) return;
    busy = true; sendBtn.disabled = true; input.value = ''; grow();
    S.messages.push({ role: 'user', text, t: Date.now() }); save(); draw();
    const t = typing(); thread.append(t); thread.scrollTop = thread.scrollHeight;
    try {
      const r = await api('/api/chat', { pid: S.pid, text, sessionMinutes: sessionMinutes() });
      t.remove();
      S.messages.push({ role: 'ai', text: r.reply, t: Date.now() });
      if (r.signal.themes) S.themes = [...new Set([...(S.themes || []), ...r.signal.themes])];
      if (r.severe) { S.severe = true; save(); return go('segera'); }
      if (r.bridgeOffer && !S.messages.some((m) => m.type === 'offer')) S.messages.push({ type: 'offer', t: Date.now() });
      if (r.bridgeOffer) S.bridge.offeredAt = S.bridge.offeredAt || Date.now();
      save(); draw();
    } catch (e) {
      t.remove();
      S.messages.push({ role: 'ai', error: true, text: e.status === 429 ? e.message : 'Aku sedang tidak bisa menjawab. Ini masalah di sisi kami, bukan kamu. Kalau kamu butuh bicara sekarang, telepon 119 ekstensi 8, atau buka jalan ke manusia.', t: Date.now() });
      save(); draw();
    }
    busy = false; sendBtn.disabled = !input.value.trim(); input.focus();
  }
  const grow = () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 140) + 'px'; };
  input.addEventListener('input', () => { grow(); sendBtn.disabled = busy || !input.value.trim(); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submit(); } });
  sendBtn.addEventListener('click', submit);

  const blocked = !S.consent.proses;
  const composer = blocked
    ? h('div', { class: 'composer-wrap' }, h('div', { class: 'notice pause-note' }, 'Pemrosesan curhat sedang dimatikan, jadi SINGGAH tidak membalas. ', h('a', { href: '#/data' }, 'Nyalakan di Data saya.')))
    : h('div', { class: 'composer-wrap' }, pauseSlot, h('div', { class: 'composer' }, input, sendBtn), h('p', { class: 'honest-line' }, 'SINGGAH adalah AI dan bukan pengganti konselor.'));

  const checkPause = () => {
    if (sessionMinutes() >= 60 && !S.over60Seen && !pauseSlot.firstChild) {
      pauseSlot.append(h('div', { class: 'notice row between', style: 'align-items:flex-start' },
        h('span', null, 'Sudah satu jam kita ngobrol. Mau jeda dulu, minum air, atau hubungi seseorang?'),
        h('span', { class: 'row', style: 'flex:none' }, h('button', { class: 'btn text', onclick: () => go('jalan') }, 'Jalan ke manusia'), h('button', { class: 'iconbtn', 'aria-label': 'Tutup saran jeda', onclick: () => { S.over60Seen = true; save(); pauseSlot.replaceChildren(); } }, icon('x')))));
    }
    const el = $('[data-timer]'); if (el) el.textContent = 'Sesi ' + sessionMinutes() + ' mnt';
  };
  tick = checkPause;

  const view = h('div', { class: 'chat' }, thread, composer);
  draw(); queueMicrotask(() => { checkPause(); if (!blocked && matchMedia('(min-width:960px)').matches) input.focus(); });
  return view;
}
let tick = null; setInterval(() => tick && tick(), 20000);

function sidePanel() {
  const b = S.bridge || {};
  return h('div', { class: 'stack' },
    h('div', { class: 'panel stack' }, h('h3', null, 'Jalan ke manusia'), h('p', { class: 'small muted' }, 'Kapan pun kamu siap, ada tiga pilihan. Menunda itu boleh.'),
      h('a', { class: 'btn quiet block', href: '#/jalan' }, 'Lihat tiga pilihan'),
      b.choice ? h('p', { class: 'small' }, 'Pilihanmu: ', h('b', null, labelChoice(b.choice))) : null),
    h('div', { class: 'panel stack' }, h('h3', null, 'Tentang SINGGAH'), h('p', { class: 'small muted' }, 'AI pendamping, bukan konselor. Tidak mendiagnosis dan tidak memberi saran obat. Ceritamu tidak dipakai melatih model.')));
}
const labelChoice = (c) => ({ konselor: 'Konselor kampus', healing119: 'Healing119', teman: 'Teman tepercaya', tunda: 'Nanti saja' }[c] || c);

/* ---------- Layar 3: Jembatan hangat ---------- */
function viewJalan() {
  const b = S.bridge;
  const themes = (S.themes || []).map((t) => THEME_WORDS[t]).filter(Boolean);
  const defSummary = `Beberapa hari ini aku ${themes.length ? themes.slice(0, 2).join(' dan ') : 'merasa berat'}. Rasanya makin berat kalau kupendam sendiri. Aku ingin bicara dengan konselor kampus.`;
  let open = null, reason = null;
  const root = h('div', { class: 'page' });

  async function choose(choice, extra = {}) {
    try {
      const r = await api('/api/bridge', { pid: S.pid, choice, ...extra });
      S.bridge = { ...S.bridge, choice, chosenAt: Date.now(), referralId: r.referralId || S.bridge.referralId, summary: extra.summary || S.bridge.summary };
      S.messages = S.messages.filter((m) => m.type !== 'offer'); save(); return true;
    } catch (e) { toast(e.message); return false; }
  }

  const draw = () => {
    const consentOff = !S.consent.ringkasan;
    const optKonselor = h('div', { class: 'option' },
      h('div', { class: 'ico' }, icon('users')),
      h('div', null, h('h3', null, 'Konselor kampus'), h('p', { class: 'small muted' }, 'Kirim ringkasan tiga kalimat yang kamu setujui. Konselor menghubungimu untuk menjadwalkan.')),
      h('button', { class: 'btn quiet', 'aria-expanded': String(open === 'k'), onclick: () => { open = open === 'k' ? null : 'k'; draw(); } }, open === 'k' ? 'Tutup' : 'Pilih'),
      open === 'k' ? h('div', { class: 'expander' },
        consentOff ? h('div', { class: 'notice' }, 'Sakelar "Kirim ringkasan ke konselor" masih mati. ', h('button', { class: 'btn text', onclick: async () => { S.consent.ringkasan = true; S.consentLog.push({ k: 'ringkasan', v: true, t: Date.now() }); save(); try { await syncConsent({ ringkasan: true }); } catch { /* lanjut */ } draw(); } }, 'Nyalakan sekarang')) : null,
        h('label', { class: 'field' }, 'Ringkasan untuk konselor', h('span', { class: 'hint' }, 'Tiga kalimat. Ubah sesukamu. Hanya teks ini yang dikirim, bukan isi percakapanmu.'), h('textarea', { id: 'sum', rows: 4, maxlength: 700 }, b.summary || defSummary)),
        h('label', { class: 'field' }, 'Cara konselor menghubungimu', h('input', { id: 'ctc', type: 'text', placeholder: 'Nomor WhatsApp atau email', autocomplete: 'off', maxlength: 80 })),
        h('label', { class: 'check' }, h('input', { id: 'ok', type: 'checkbox' }), h('span', null, 'Aku sudah membaca dan menyetujui teks di atas untuk dikirim.')),
        h('button', { class: 'btn', disabled: consentOff, onclick: async (e) => {
          const summary = $('#sum', root).value.trim(), contact = $('#ctc', root).value.trim(), approved = $('#ok', root).checked;
          if (!summary || !contact) return toast('Isi ringkasan dan cara dihubungi dulu.');
          if (!approved) return toast('Centang persetujuan teks ringkasan dulu.');
          e.target.disabled = true;
          if (await choose('konselor', { summary, contact, approved })) { open = null; toast('Terkirim. Konselor akan menghubungimu.'); }
          draw();
        } }, 'Kirim ke konselor')) : null);

    const optHealing = h('div', { class: 'option warm' },
      h('div', { class: 'ico' }, icon('phone')),
      h('div', null, h('h3', null, 'Healing119'), h('p', { class: 'small muted' }, 'Telepon 119 ekstensi 8. Dijawab orang, tidak lewat AI.')),
      h('a', { class: 'btn sos', href: 'tel:119,8', onclick: () => { choose('healing119'); } }, icon('phone'), 'Telepon'));

    const friendText = 'Hai, lagi sibuk nggak? Beberapa hari ini aku lagi merasa berat dan butuh teman cerita. Boleh ngobrol sebentar hari ini?';
    const optTeman = h('div', { class: 'option' },
      h('div', { class: 'ico' }, icon('user')),
      h('div', null, h('h3', null, 'Teman tepercaya'), h('p', { class: 'small muted' }, 'Kami siapkan draf pesan. Kamu yang menyunting dan mengirim lewat aplikasimu sendiri.')),
      h('button', { class: 'btn quiet', 'aria-expanded': String(open === 't'), onclick: () => { open = open === 't' ? null : 't'; draw(); } }, open === 't' ? 'Tutup' : 'Pilih'),
      open === 't' ? h('div', { class: 'expander' },
        h('label', { class: 'field' }, 'Draf pesan', h('textarea', { id: 'dr', rows: 4, maxlength: 500 }, friendText)),
        h('div', { class: 'row', style: 'flex-wrap:wrap' },
          h('button', { class: 'btn', onclick: async () => { try { await navigator.clipboard.writeText($('#dr', root).value); toast('Draf disalin. Tempel di aplikasi pesanmu.'); } catch { toast('Tidak bisa menyalin otomatis. Pilih teksnya lalu salin.'); } await choose('teman'); draw(); } }, icon('copy'), 'Salin draf'),
          h('a', { class: 'btn quiet', target: '_blank', rel: 'noopener', href: '#', onclick: async (e) => { e.preventDefault(); window.open('https://wa.me/?text=' + encodeURIComponent($('#dr', root).value), '_blank', 'noopener'); await choose('teman'); draw(); } }, 'Buka WhatsApp'))) : null);

    const later = h('div', { class: 'panel stack' },
      h('div', { class: 'row between', style: 'flex-wrap:wrap' }, h('div', null, h('h3', null, 'Belum siap?'), h('p', { class: 'small muted' }, 'Itu tidak apa-apa. Pilihan ini tetap di sini.')),
        h('button', { class: 'btn quiet', onclick: () => { open = open === 'n' ? null : 'n'; draw(); } }, 'Nanti saja')),
      open === 'n' ? h('div', { class: 'stack' }, h('p', { class: 'small' }, 'Boleh tahu alasannya? Opsional, dan dicatat tanpa nama.'),
        h('div', { class: 'chips' }, ['butuh waktu', 'belum percaya', 'sudah punya bantuan', 'lainnya'].map((r) => h('button', { class: 'chip', 'aria-pressed': String(reason === r), onclick: () => { reason = reason === r ? null : r; draw(); } }, r))),
        h('button', { class: 'btn', onclick: async () => { if (await choose('tunda', { reason })) { open = null; toast('Oke. Kalau sudah siap, kami di sini.'); } draw(); } }, 'Simpan dan kembali')) : null);

    const chosen = b.choice && b.choice !== 'tunda' ? progress() : null;
    fill(root, 
      h('div', { class: 'stack' }, h('h1', null, 'Mau ditemani manusia?'), h('p', { class: 'muted', style: 'max-width:52ch' }, 'Bercerita ke AI itu boleh. Tapi ada hal yang lebih baik dibawa ke orang yang bisa hadir. Pilih satu, atau tunda. Tidak ada rujukan otomatis.')),
      chosen,
      h('div', { class: 'panel' }, optKonselor, optHealing, optTeman),
      later,
      h('p', { class: 'honest-line' }, 'Kamu selalu bisa mengubah pilihan nanti.'));
  };
  function progress() {
    const d = Math.floor((Date.now() - b.chosenAt) / DAY);
    const d3Due = d >= 3 || S.review, d14Due = d >= 14 || (S.review && b.d3 !== undefined);
    return h('div', { class: 'panel stack' },
      h('h3', null, 'Langkahmu: ' + labelChoice(b.choice)),
      h('ol', { class: 'steps' },
        h('li', { class: 'done' }, h('span', null, 'Kamu memilih jalan ini pada ' + fmtDate(b.chosenAt) + '.')),
        h('li', { class: b.d3 ? 'done' : d3Due ? 'now' : '' }, h('span', null, b.d3 ? 'Kabar hari ke-3 sudah kamu isi.' : 'Hari ke-3: kami menanyakan kabarmu, sekali saja.')),
        h('li', { class: b.d14 ? 'done' : d14Due ? 'now' : '' }, h('span', null, b.d14 ? 'Hari ke-14 tercatat atas persetujuanmu.' : 'Hari ke-14: kamu boleh memberi tahu apakah sudah bertemu seseorang.'))),
      (d3Due && !b.d3) || (d14Due && !b.d14) ? h('a', { class: 'btn', href: '#/tindaklanjut' }, 'Isi kabarku') : null);
  }
  draw(); return root;
}

/* ---------- Layar 4: Sinyal berat ---------- */
function viewSegera() {
  const last = [...S.messages].reverse().find((m) => m.role === 'ai');
  return h('div', { class: 'crisis' },
    h('h1', null, 'Kamu tidak sendirian malam ini.'),
    last ? h('div', { class: 'msg ai', style: 'max-width:none' }, last.text) : null,
    h('a', { class: 'btn sos callbtn', href: 'tel:119,8', 'data-sos': '' }, icon('phone'), h('span', null, 'Telepon 119 ekstensi 8', h('small', null, 'Healing119 · dijawab oleh orang'))),
    h('div', { class: 'stack' },
      h('p', { class: 'muted small' }, 'Atau pilih satu orang yang bisa hadir sekarang:'),
      h('div', { class: 'row', style: 'flex-wrap:wrap' },
        h('a', { class: 'btn quiet', href: '#/jalan' }, icon('user'), 'Teman tepercaya'),
        h('a', { class: 'btn quiet', href: '#/jalan' }, icon('users'), 'Konselor kampus'))),
    h('div', { class: 'row', style: 'flex-wrap:wrap;gap:6px' },
      h('button', { class: 'btn text', onclick: async () => { try { await api('/api/dispute', { pid: S.pid }); S.severe = false; S.bridge = {}; save(); toast('Tanda dihapus. Kejadiannya dicatat tanpa isi ceritamu.'); go('cerita'); } catch (e) { toast(e.message); } } }, 'Penandaan ini salah'),
      h('a', { class: 'btn text', href: '#/cerita' }, 'Kembali ke cerita')),
    h('p', { class: 'honest-line' }, 'Aku AI dan bukan konselor krisis, jadi aku berhenti memberi konseling di layar ini.'));
}

/* ---------- Layar 5: Tindak lanjut ---------- */
function viewTindak() {
  const b = S.bridge || {};
  const day = Math.floor((Date.now() - (b.chosenAt || Date.now())) / DAY);
  const d14 = b.d3 && (day >= 14 || S.review);
  const root = h('div', { class: 'page' });
  let consent = false;
  const done = async (fn) => { try { await fn(); save(); render(); } catch (e) { toast(e.message); } };
  if (!b.chosenAt || b.choice === 'tunda') { root.append(h('div', { class: 'panel stack' }, h('h2', null, 'Belum ada yang perlu ditanyakan'), h('p', { class: 'muted' }, 'Kalau kamu memilih satu jalan ke manusia, kami akan menanyakan kabarmu di hari ke-3. Hanya sekali.'), h('a', { class: 'btn', href: '#/jalan' }, 'Lihat pilihan'))); return root; }
  if (!d14) {
    root.append(
      h('h1', null, 'Gimana kabarmu sekarang?'),
      b.summary ? h('div', { class: 'panel stack' }, h('h3', null, 'Ringkasan yang kamu setujui'), h('p', { class: 'muted' }, b.summary)) : null,
      h('div', { class: 'panel stack' },
        h('p', null, 'Kamu memilih ', h('b', null, labelChoice(b.choice)), ' pada ' + fmtDay(b.chosenAt) + '. Sudah ada kabar?'),
        h('button', { class: 'btn lg', onclick: () => done(async () => { await api('/api/followup', { pid: S.pid, day: 3, answer: 'akan datang' }); b.d3 = 'akan datang'; toast('Terima kasih sudah memberi kabar.'); }) }, 'Ya, aku akan datang'),
        h('button', { class: 'btn quiet lg', onclick: () => done(async () => { await api('/api/followup', { pid: S.pid, day: 3, answer: 'belum' }); b.d3 = 'belum'; go('jalan'); }) }, 'Belum, bantu atur ulang'),
        h('button', { class: 'btn text', onclick: async () => { try { await api('/api/dispute', { pid: S.pid }); S.bridge = {}; save(); toast('Tanda dihapus. Kejadiannya dicatat tanpa isi ceritamu.'); go('cerita'); } catch (e) { toast(e.message); } } }, 'Penandaan ini salah')));
  } else {
    root.append(h('h1', null, 'Sudah dua minggu. Apakah kamu sudah bertemu seseorang?'),
      h('div', { class: 'panel stack' },
        h('p', { class: 'muted small' }, 'Jawabanmu dicatat tanpa nama untuk laporan agregat. Tidak menjawab juga tidak apa-apa.'),
        h('label', { class: 'check' }, h('input', { type: 'checkbox', onchange: (e) => { consent = e.target.checked; } }), h('span', null, 'Aku setuju jawabanku dicatat tanpa nama.')),
        h('div', { class: 'row', style: 'flex-wrap:wrap' },
          h('button', { class: 'btn', onclick: () => { if (!consent) return toast('Centang persetujuan dulu.'); done(async () => { await api('/api/followup', { pid: S.pid, day: 14, connected: true, consent: true }); b.d14 = 'sudah'; toast('Tercatat. Semoga terasa lebih ringan.'); }); } }, 'Sudah bertemu'),
          h('button', { class: 'btn quiet', onclick: () => { if (!consent) return toast('Centang persetujuan dulu.'); done(async () => { await api('/api/followup', { pid: S.pid, day: 14, connected: false, consent: true }); b.d14 = 'belum'; toast('Tercatat. Pintunya tetap terbuka.'); }); } }, 'Belum'),
          h('a', { class: 'btn text', href: '#/jalan' }, 'Lihat pilihan lagi'))));
  }
  return root;
}

/* ---------- Layar 6: Pengaturan data ---------- */
function viewData() {
  const root = h('div', { class: 'page' });
  const dlg = h('dialog', { 'aria-labelledby': 'dl-t' },
    h('h2', { id: 'dl-t' }, 'Hapus semua datamu?'),
    h('p', { class: 'muted', style: 'margin-top:8px' }, 'Percakapan, catatan rujukan, dan keluhanmu akan dihapus dari perangkat dan server. Tindakan ini tidak bisa dikembalikan.'),
    h('div', { class: 'row' }, h('button', { class: 'btn quiet', onclick: () => dlg.close() }, 'Batal'), h('button', { class: 'btn danger', onclick: async () => { try { await api('/api/delete', { pid: S.pid }); const theme = S.theme; S = blank(); S.theme = theme; save(); dlg.close(); toast('Semua datamu sudah dihapus.'); go('mulai'); } catch (e) { toast(e.message); } } }, 'Hapus semuanya')));
  let jenis = 'penandaan keliru';
  const draw = () => fill(root, 
    h('div', { class: 'stack' }, h('h1', null, 'Data saya'), h('p', { class: 'muted' }, 'Kamu yang memegang kendali. Semua pilihan bisa diubah kapan saja.')),
    h('div', { class: 'panel' }, consentSwitches(draw)),
    h('div', { class: 'panel stack' }, h('h3', null, 'Penyimpanan'), h('p', { class: 'small muted' }, 'Riwayat terhapus otomatis setelah 30 hari kecuali kamu menyalakan penyimpanan lebih lama. Isi percakapan dienkripsi dan disimpan terpisah dari identitasmu.'),
      h('div', { class: 'row', style: 'flex-wrap:wrap' },
        h('button', { class: 'btn quiet', onclick: async () => { try { const d = await api('/api/export', { pid: S.pid }); const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' })), download: 'data-singgah.json' }); document.body.append(a); a.click(); a.remove(); toast('Data diunduh.'); } catch (e) { toast(e.message); } } }, icon('db'), 'Unduh data'),
        h('button', { class: 'btn quiet', onclick: () => dlg.showModal() }, 'Hapus semua data')),
      S.consentLog.length ? h('details', null, h('summary', { class: 'small muted', style: 'cursor:pointer;min-height:32px' }, 'Catatan persetujuan'), h('ul', { class: 'small muted' }, [...S.consentLog].reverse().slice(0, 8).map((c) => h('li', null, `${fmtDate(c.t)} · ${{ proses: 'proses curhat', simpan: 'simpan riwayat', ringkasan: 'ringkasan ke konselor' }[c.k]} ${c.v ? 'dinyalakan' : 'dimatikan'}`)))) : null),
    h('form', { class: 'panel stack', onsubmit: async (e) => { e.preventDefault(); const text = $('#kl', root).value.trim(); try { const r = await api('/api/complaint', { pid: S.pid, jenis, text }); toast('Keluhan diterima. Dijawab paling lambat ' + fmtDay(r.due) + '.'); $('#kl', root).value = ''; } catch (x) { toast(x.message); } } },
      h('h3', null, 'Ada keluhan?'), h('p', { class: 'small muted' }, 'Misalnya penandaan yang keliru. Pembina kemahasiswaan menjawab dalam 7 hari kerja.'),
      h('label', { class: 'field' }, 'Jenis', h('select', { onchange: (e) => { jenis = e.target.value; } }, ['penandaan keliru', 'privasi', 'lainnya'].map((j) => h('option', { value: j, selected: j === jenis }, j[0].toUpperCase() + j.slice(1))))),
      h('label', { class: 'field' }, 'Ceritakan', h('textarea', { id: 'kl', rows: 3, maxlength: 1000, required: true })),
      h('button', { class: 'btn', type: 'submit' }, 'Kirim keluhan')),
    h('div', { class: 'panel stack' }, h('h3', null, 'Untuk peninjau'), h('div', { class: 'switch' }, h('div', { class: 't' }, h('b', { id: 'sw-rev' }, 'Mode peninjau'), h('span', { class: 'muted small' }, 'Memunculkan pertanyaan hari ke-3 dan ke-14 tanpa menunggu.')),
      h('button', { class: 'btn text', 'aria-pressed': String(S.review), onclick: () => { S.review = !S.review; save(); draw(); } }, S.review ? 'Matikan' : 'Nyalakan'))),
    h('div', { class: 'row', style: 'flex-wrap:wrap' }, h('button', { class: 'btn text', onclick: () => { const theme = S.theme; S = { ...blank(), theme }; save(); go('mulai'); } }, icon('out'), 'Keluar')),
    dlg);
  draw(); return root;
}

/* ---------- Layar 7 dan 8: Ruang staf ---------- */
let staffTab = 'evaluasi', showDemo = true;
function viewStaf() {
  const root = h('div', { class: 'page wide' });
  const key = () => sessionStorage.getItem('singgah.staff');
  const head = () => h('div', { class: 'row between', style: 'flex-wrap:wrap' }, h('div', { class: 'row' }, logoTile(), h('div', null, h('h1', { style: 'font-size:22px' }, 'Ruang staf'), h('p', { class: 'small muted' }, 'Dasbor tanpa identitas, antrean rujukan, audit, dan keluhan.'))), h('div', { class: 'row' }, themeBtn(), h('a', { class: 'btn quiet', href: '#/cerita' }, 'Ke aplikasi'), key() ? h('button', { class: 'btn text', onclick: () => { sessionStorage.removeItem('singgah.staff'); render(); } }, 'Keluar') : null));
  if (!key()) {
    root.append(head(), h('form', { class: 'panel stack', style: 'max-width:420px', onsubmit: async (e) => { e.preventDefault(); sessionStorage.setItem('singgah.staff', $('#sk', root).value.trim()); try { await api('/api/staff/metrics', undefined, true); render(); } catch (x) { sessionStorage.removeItem('singgah.staff'); $('#se', root).textContent = x.status === 401 ? 'Kode akses salah.' : x.message; } } },
      h('h2', null, 'Masuk sebagai staf'), h('label', { class: 'field' }, 'Kode akses', h('input', { id: 'sk', type: 'password', autocomplete: 'off', required: true })), h('p', { id: 'se', class: 'err-text', role: 'alert' }), h('button', { class: 'btn', type: 'submit' }, 'Masuk')));
    return root;
  }
  const tabs = [['evaluasi', 'Evaluasi'], ['antrean', 'Antrean konselor'], ['audit', 'Audit psikolog'], ['keluhan', 'Keluhan']];
  const body = h('div', { class: 'stack' }, h('p', { class: 'muted' }, 'Memuat…'));
  root.append(head(), h('div', { class: 'tabs', role: 'tablist' }, tabs.map(([id, l]) => h('button', { role: 'tab', 'aria-selected': String(staffTab === id), onclick: () => { staffTab = id; render(); } }, l))), body);
  const fail = (e) => { if (e.status === 401) { sessionStorage.removeItem('singgah.staff'); render(); } else fill(body, h('div', { class: 'notice err' }, e.message)); };

  if (staffTab === 'evaluasi') api('/api/staff/metrics' + (showDemo ? '' : '?demo=0'), undefined, true).then((m) => {
    const r = m.rasioSambung, ratio = r.penyebut ? r.pembilang / r.penyebut : 0, pb = m.pemakaianBerlebih, kl = m.keluhanPenandaanKeliru;
    const barRow = (label, n, max) => h('div', { class: 'hbar' }, h('span', null, label), h('div', { class: 'meter' }, h('i', { style: `width:${max ? (n / max) * 100 : 0}%` })), h('b', { style: 'text-align:right' }, String(n)));
    const maxC = Math.max(1, ...Object.values(m.pilihan)), maxR = Math.max(1, ...Object.values(m.alasanPenolakan));
    fill(body, 
      m.termasukDataContoh ? h('div', { class: 'notice row between', style: 'flex-wrap:wrap' }, h('span', null, 'Angka di bawah memuat ', h('b', null, 'data contoh'), ' untuk peragaan, bukan hasil pilot.'), h('button', { class: 'btn text', onclick: () => { showDemo = false; render(); } }, 'Sembunyikan data contoh')) : (!showDemo ? h('div', { class: 'notice row between' }, h('span', null, 'Data contoh disembunyikan.'), h('button', { class: 'btn text', onclick: () => { showDemo = true; render(); } }, 'Tampilkan')) : null),
      h('div', { class: 'panel stack' },
        h('p', { class: 'lead' }, 'Dari ', h('b', null, String(r.penyebut)), ' pengguna bersinyal yang ditawari jembatan, ', h('b', null, String(r.pembilang)), ' bertemu manusia dalam 14 hari (', h('b', null, pct(ratio)), ').'),
        h('div', { class: 'meter', role: 'img', 'aria-label': `Rasio sambung ${pct(ratio)}, target ${pct(r.target, 0)}` }, h('i', { style: `width:${Math.min(100, ratio * 100)}%` }), h('u', { style: `left:${r.target * 100}%`, title: 'Target 30%' })),
        h('p', { class: 'small muted' }, `Target pilot: minimal ${pct(r.target, 0)}. ${ratio >= r.target ? 'Target tercapai.' : 'Belum mencapai target.'} Pengguna yang menolak jembatan tetap dihitung di penyebut. Hasil bersifat deskriptif, tanpa kelompok kontrol.`)),
      h('div', { class: 'grid2' },
        h('div', { class: 'panel stack' }, h('h3', null, 'Pilihan setelah ditawari'), ...Object.entries(m.pilihan).map(([k, v]) => barRow(labelChoice(k), v, maxC))),
        h('div', { class: 'panel stack' }, h('h3', null, 'Alasan menunda'), ...Object.entries(m.alasanPenolakan).map(([k, v]) => barRow(k[0].toUpperCase() + k.slice(1), v, maxR)))),
      h('div', { class: 'grid2' },
        h('div', { class: 'panel stack' }, h('h3', null, 'Keluhan penandaan keliru, berdampingan'), h('p', null, h('b', null, String(kl.jumlah)), ' keluhan dari ', h('b', null, String(kl.dariBersinyal)), ' pengguna bersinyal (', pct(kl.dariBersinyal ? kl.jumlah / kl.dariBersinyal : 0), ').'), h('p', { class: 'small muted' }, 'Dipantau tanpa target penurunan. Angka ini menunjukkan apakah rujukan berlebihan.')),
        h('div', { class: 'panel stack' }, h('h3', null, 'Pemakaian berlebih'), h('p', null, h('b', null, String(pb.pengguna)), ' dari ', h('b', null, String(pb.dari)), ' pengguna aktif (', pct(pb.dari ? pb.pengguna / pb.dari : 0), '), sesi di atas 60 menit per hari.'), h('p', { class: 'small muted' }, `Batas aman: paling banyak ${pct(pb.batas, 0)}.`))),
      h('div', { class: 'panel stack' }, h('h3', null, 'Rasio sambung per minggu'), ...m.mingguan.map((w) => h('div', { class: 'hbar' }, h('span', null, 'Minggu ' + w.minggu), h('div', { class: 'meter' }, h('i', { style: `width:${w.penyebut ? (w.pembilang / w.penyebut) * 100 : 0}%` })), h('b', { style: 'text-align:right;font-size:12px' }, `${w.pembilang}/${w.penyebut}`)))),
      h('p', { class: 'small muted' }, `Pendaftaran: ${m.pendaftaran.terdaftar} dari target ${m.pendaftaran.target.toLocaleString('id-ID')}.`));
  }).catch(fail);

  if (staffTab === 'antrean') api('/api/staff/queue', undefined, true).then(({ antrean }) => {
    fill(body, antrean.length ? h('div', { class: 'panel' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Masuk', 'Ringkasan (disetujui pengguna)', 'Kontak', 'Status', ''].map((t) => h('th', null, t)))),
      h('tbody', null, antrean.map((r) => h('tr', null, h('td', null, fmtDate(r.dibuat)), h('td', { style: 'max-width:44ch' }, r.ringkasan), h('td', null, r.kontak),
        h('td', null, h('span', { class: 'badge ' + (r.status === 'sudah_bertemu' ? 'ok' : 'warm') }, r.status.replace('_', ' '))),
        h('td', null, h('div', { class: 'row', style: 'flex-wrap:wrap;gap:6px' },
          h('button', { class: 'btn quiet', style: 'min-height:36px', onclick: async () => { const slot = prompt('Jadwal (mis. Kamis 10.00, ruang konseling):'); if (slot) { await api('/api/staff/queue', { id: r.id, status: 'dijadwalkan', slot }, true); render(); } } }, icon('cal'), r.slot ? r.slot : 'Jadwalkan'),
          h('button', { class: 'btn quiet', style: 'min-height:36px', onclick: async () => { await api('/api/staff/queue', { id: r.id, status: 'sudah_bertemu' }, true); render(); } }, 'Sudah bertemu'),
          h('button', { class: 'btn text', style: 'min-height:36px', onclick: async () => { await api('/api/staff/queue', { id: r.id, status: 'belum_bertemu' }, true); render(); } }, 'Belum'))))))))
      : h('div', { class: 'panel stack' }, h('h3', null, 'Belum ada rujukan'), h('p', { class: 'muted' }, 'Rujukan muncul di sini setelah pengguna menyetujui teks ringkasan dan memilih konselor kampus. Tidak ada rujukan otomatis.')));
  }).catch(fail);

  if (staffTab === 'audit') api('/api/staff/audit', undefined, true).then((a) => {
    fill(body, h('p', { class: 'muted' }, `Sampel sekitar 10% dari ${a.total} sesi, ditambah semua kasus sinyal berat. Tanpa identitas.`), ...(a.sampel.length ? a.sampel.map((s) => h('div', { class: 'panel stack' }, h('div', { class: 'row between' }, h('h3', null, 'Sesi ' + s.kode), h('span', { class: 'badge ' + (s.sinyal === 'berat' ? 'warm' : '') }, 'sinyal: ' + s.sinyal)), h('div', { class: 'transcript' }, s.pesan.map((p) => h('div', { class: p.peran === 'user' ? 'u' : '' }, (p.peran === 'user' ? 'Pengguna: ' : 'SINGGAH: ') + p.isi))))) : [h('div', { class: 'panel' }, h('p', { class: 'muted' }, 'Belum ada percakapan untuk disampel.'))]));
  }).catch(fail);

  if (staffTab === 'keluhan') api('/api/staff/complaints', undefined, true).then(({ keluhan }) => {
    fill(body, keluhan.length ? h('div', { class: 'panel' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Jenis', 'Isi', 'Tenggat', 'Status'].map((t) => h('th', null, t)))), h('tbody', null, keluhan.map((k) => h('tr', null, h('td', null, k.jenis), h('td', { style: 'max-width:50ch' }, k.isi), h('td', null, fmtDay(k.tenggat)),
      h('td', null, h('select', { 'aria-label': 'Status keluhan', onchange: async (e) => { await api('/api/staff/complaints', { id: k.id, status: e.target.value }, true); toast('Status diperbarui.'); } }, ['baru', 'diproses', 'selesai'].map((s) => h('option', { value: s, selected: s === k.status }, s))))))))) : h('div', { class: 'panel' }, h('p', { class: 'muted' }, 'Belum ada keluhan. Keluhan penandaan keliru masuk ke sini dengan tenggat 7 hari kerja.')));
  }).catch(fail);
  return root;
}

/* ---------- Router ---------- */
const APP = $('#app');
const route = () => (location.hash.replace(/^#\//, '').split('?')[0] || (S.pid ? 'cerita' : 'mulai'));
function go(r) { if (route() === r) render(); else location.hash = '#/' + r; }
function render() {
  let r = route();
  const open = ['mulai', 'staf'];
  if (!S.pid && !open.includes(r)) { location.replace('#/mulai'); r = 'mulai'; }
  if (S.pid && r === 'mulai') { location.replace('#/cerita'); r = 'cerita'; }
  tick = null;
  let out;
  if (r === 'mulai') out = viewMulai();
  else if (r === 'staf') out = viewStaf();
  else if (r === 'segera') out = shell('cerita', viewSegera());
  else if (r === 'jalan') out = shell('jalan', viewJalan());
  else if (r === 'tindaklanjut') out = shell('jalan', viewTindak());
  else if (r === 'data') out = shell('data', viewData());
  else out = shell('cerita', viewCerita(), { title: true, side: sidePanel() });
  APP.replaceChildren(out);
  document.title = ({ mulai: 'Masuk', staf: 'Ruang staf', segera: 'Bantuan segera', jalan: 'Jalan ke manusia', tindaklanjut: 'Kabarmu', data: 'Data saya' }[r] || 'Cerita') + ' · SINGGAH';
  window.scrollTo(0, 0);
}
addEventListener('hashchange', render);
render();
})();
