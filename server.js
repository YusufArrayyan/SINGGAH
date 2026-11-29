'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const store = require('./lib/store');
const { analyze } = require('./lib/signal');
const { ruleReply, SEVERE_REPLY, SEVERE_FOLLOWUP, OUTAGE_REPLY } = require('./lib/reply');
const llm = require('./lib/llm');
const metrics = require('./lib/metrics');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC = path.join(__dirname, 'public');
const IS_PROD = process.env.NODE_ENV === 'production';
const STAFF_KEY = process.env.STAFF_KEY || (IS_PROD ? '' : 'demo-singgah');
const WORKDAYS_7 = 9 * 86400000; // 7 hari kerja, dihitung kasar sebagai 9 hari kalender

metrics.seedDemo();

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };

const hits = new Map();
function limited(ip, max = 40) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60000);
  arr.push(now); hits.set(ip, arr);
  return arr.length > max;
}
setInterval(() => hits.clear(), 300000).unref();

function send(res, code, body, headers = {}) {
  const isObj = typeof body === 'object' && !Buffer.isBuffer(body);
  res.writeHead(code, {
    'content-type': isObj ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    ...headers,
  });
  res.end(isObj ? JSON.stringify(body) : body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => { raw += c; if (raw.length > 60000) { reject(new Error('terlalu besar')); req.destroy(); } });
    req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch { reject(new Error('JSON tidak valid')); } });
  });
}
const isPid = (p) => typeof p === 'string' && /^p_[A-Za-z0-9_-]{8,16}$/.test(p);
const clip = (s, n) => String(s || '').slice(0, n);
function staffOK(req) {
  const k = req.headers['x-staff-key'] || '';
  if (!STAFF_KEY || k.length !== STAFF_KEY.length) return false;
  return crypto.timingSafeEqual(Buffer.from(k), Buffer.from(STAFF_KEY));
}

function minutesToday(s) {
  const key = new Date().toISOString().slice(0, 10);
  return s.minutesByDay[key] || 0;
}

const routes = {
  'POST /api/login': async (req, res, b) => {
    const email = clip(b.email, 120).trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.ac\.id$/.test(email)) return send(res, 400, { error: 'Gunakan email kampus yang berakhiran .ac.id.' });
    if (b.adult !== true) return send(res, 400, { error: 'SINGGAH hanya untuk pengguna berusia 18 tahun ke atas.' });
    const pid = store.login(email);
    store.logEvent('signup', pid);
    send(res, 200, { pid });
  },

  'POST /api/consent': async (req, res, b) => {
    if (!isPid(b.pid)) return send(res, 400, { error: 'Sesi tidak valid.' });
    const allowed = ['proses', 'simpan', 'ringkasan'];
    for (const k of allowed) {
      if (typeof b[k] !== 'boolean') continue;
      store.ops.consents.push({ pid: b.pid, tujuan: k, status: b[k], waktu: new Date().toISOString() });
      store.logEvent('consent_changed', b.pid, { tujuan: k, status: b[k] });
    }
    const s = store.getSession(b.pid);
    if (typeof b.simpan === 'boolean') s.keep = b.simpan;
    store.save('ops'); store.save('conversations');
    send(res, 200, { ok: true });
  },

  'POST /api/chat': async (req, res, b) => {
    if (!isPid(b.pid)) return send(res, 400, { error: 'Sesi tidak valid.' });
    const text = clip(b.text, 2000).trim();
    if (!text) return send(res, 400, { error: 'Pesan kosong.' });
    const s = store.getSession(b.pid);
    const day = new Date().toISOString().slice(0, 10);
    const minutes = Math.max(0, Math.min(1440, Number(b.sessionMinutes) || 0));
    s.minutesByDay[day] = Math.max(s.minutesByDay[day] || 0, minutes);
    const prior = store.readMessages(b.pid).filter((m) => m.role === 'user').map((m) => m.text);

    const sig = analyze(text, { priorUserTexts: prior, sessionMinutesToday: minutes });
    store.addMessage(b.pid, 'user', text, { level: sig.level, triggers: sig.triggers });

    let reply, source = 'aturan';
    if (sig.level === 'berat') {
      reply = s.signal === 'berat' ? SEVERE_FOLLOWUP : SEVERE_REPLY; // AI berhenti memberi konseling
      if (s.signal !== 'berat') store.logEvent('signal_flagged', b.pid, { level: 'berat' });
      s.signal = 'berat';
    } else {
      if (s.signal === 'berat') {
        reply = SEVERE_FOLLOWUP;
      } else {
        const history = store.readMessages(b.pid).slice(-12);
        const viaModel = await llm.complete(history.slice(0, -1), text);
        if (viaModel) { reply = viaModel; source = 'model'; }
        else if (llm.enabled()) { reply = ruleReply(text).text; source = 'aturan-cadangan'; }
        else reply = ruleReply(text).text;
      }
    }
    store.addMessage(b.pid, 'ai', reply, { source });

    // Tawaran jembatan: sekali per kenaikan tingkat sinyal sedang, tidak pernah otomatis merujuk.
    let bridgeOffer = false;
    if (sig.level === 'sedang' && !s.bridgeOffered) {
      s.bridgeOffered = true; bridgeOffer = true;
      store.logEvent('signal_flagged', b.pid, { level: 'sedang', trigger: sig.triggers[0] });
      store.logEvent('bridge_offered', b.pid);
    }
    if (sig.level === 'berat' && !s.bridgeOffered) {
      s.bridgeOffered = true;
      store.logEvent('bridge_offered', b.pid);
    }
    if (minutes >= 60 && !s.over60Logged) { s.over60Logged = true; store.logEvent('session_over_60', b.pid); }
    store.save('conversations');
    send(res, 200, { reply, signal: sig, bridgeOffer, severe: sig.level === 'berat' });
  },

  'POST /api/outage-test': async (req, res) => send(res, 200, { reply: OUTAGE_REPLY }),

  'POST /api/dispute': async (req, res, b) => {
    if (!isPid(b.pid)) return send(res, 400, { error: 'Sesi tidak valid.' });
    const s = store.getSession(b.pid);
    s.signal = 'none'; // tanda dihapus; kejadiannya tetap dicatat
    s.bridgeOffered = false;
    store.logEvent('flag_disputed', b.pid);
    store.save('conversations');
    send(res, 200, { ok: true });
  },

  'POST /api/bridge': async (req, res, b) => {
    if (!isPid(b.pid)) return send(res, 400, { error: 'Sesi tidak valid.' });
    const choice = ['konselor', 'healing119', 'teman', 'tunda'].includes(b.choice) ? b.choice : null;
    if (!choice) return send(res, 400, { error: 'Pilihan tidak dikenal.' });
    store.logEvent('bridge_choice', b.pid, { choice, reason: choice === 'tunda' ? clip(b.reason, 40) : undefined });
    let referralId = null;
    if (choice === 'konselor') {
      const consented = [...store.ops.consents].reverse().find((c) => c.pid === b.pid && c.tujuan === 'ringkasan');
      if (!consented || !consented.status) return send(res, 403, { error: 'Sakelar "kirim ringkasan ke konselor" masih mati. Nyalakan dulu di Data saya.' });
      const summary = clip(b.summary, 700).trim();
      const contact = clip(b.contact, 80).trim();
      if (!summary || !contact) return send(res, 400, { error: 'Ringkasan dan cara dihubungi perlu diisi.' });
      // Ringkasan hanya terkirim setelah pengguna menyetujui teksnya (b.approved).
      if (b.approved !== true) return send(res, 400, { error: 'Setujui teks ringkasan sebelum mengirim.' });
      referralId = 'r_' + store.rid(5);
      store.ops.referrals.push({ id: referralId, pid: b.pid, summary, contact, status: 'menunggu', slot: null, created: Date.now() });
      store.save('ops');
    }
    send(res, 200, { ok: true, referralId });
  },

  'POST /api/followup': async (req, res, b) => {
    if (!isPid(b.pid)) return send(res, 400, { error: 'Sesi tidak valid.' });
    if (b.day === 3) store.logEvent('followup_d3', b.pid, { answer: ['akan datang', 'belum'].includes(b.answer) ? b.answer : 'tidak menjawab' });
    else if (b.day === 14) {
      if (b.consent !== true) return send(res, 400, { error: 'Jawaban dicatat hanya atas persetujuanmu.' });
      store.logEvent('followup_d14_connected', b.pid, { connected: b.connected === true });
    } else return send(res, 400, { error: 'Hari tidak dikenal.' });
    send(res, 200, { ok: true });
  },

  'POST /api/complaint': async (req, res, b) => {
    if (!isPid(b.pid)) return send(res, 400, { error: 'Sesi tidak valid.' });
    const text = clip(b.text, 1000).trim();
    if (text.length < 10) return send(res, 400, { error: 'Ceritakan sedikit lebih rinci supaya bisa ditindaklanjuti.' });
    const c = { id: 'k_' + store.rid(5), pid: b.pid, jenis: ['penandaan keliru', 'privasi', 'lainnya'].includes(b.jenis) ? b.jenis : 'lainnya', text, status: 'baru', created: Date.now(), due: Date.now() + WORKDAYS_7 };
    store.ops.complaints.push(c); store.save('ops');
    send(res, 200, { ok: true, id: c.id, due: c.due });
  },

  'POST /api/export': async (req, res, b) => {
    if (!isPid(b.pid)) return send(res, 400, { error: 'Sesi tidak valid.' });
    send(res, 200, store.exportAll(b.pid));
  },

  'POST /api/delete': async (req, res, b) => {
    if (!isPid(b.pid)) return send(res, 400, { error: 'Sesi tidak valid.' });
    store.deleteAll(b.pid);
    store.logEvent('data_deleted', b.pid);
    send(res, 200, { ok: true });
  },

  'GET /api/health': async (req, res) => send(res, 200, { ok: true, model: llm.enabled() ? llm.MODEL : 'aturan', waktu: new Date().toISOString() }),

  // Staf
  'GET /api/staff/queue': async (req, res) => {
    const list = store.ops.referrals.map((r) => ({ id: r.id, pid: r.pid, ringkasan: r.summary, kontak: r.contact, status: r.status, slot: r.slot, dibuat: r.created }));
    send(res, 200, { antrean: list.sort((a, b) => b.dibuat - a.dibuat) });
  },
  'POST /api/staff/queue': async (req, res, b) => {
    const r = store.ops.referrals.find((x) => x.id === b.id);
    if (!r) return send(res, 404, { error: 'Rujukan tidak ditemukan.' });
    if (['menunggu', 'dijadwalkan', 'sudah_bertemu', 'belum_bertemu'].includes(b.status)) r.status = b.status;
    if (b.slot) r.slot = clip(b.slot, 60);
    store.save('ops');
    send(res, 200, { ok: true });
  },
  'GET /api/staff/audit': async (req, res) => {
    // Sampel 10% sesi secara deterministik, tanpa identitas (id pseudonim diganti nomor urut).
    const sessions = Object.values(store.conversations.sessions).filter((s) => s.messages.length);
    const picked = sessions.filter((s) => crypto.createHash('sha1').update(s.pid).digest()[0] < 26 || s.signal === 'berat');
    const out = picked.map((s, i) => ({
      kode: 'S-' + String(i + 1).padStart(3, '0'),
      sinyal: s.signal,
      pesan: store.readMessages(s.pid).map((m) => ({ peran: m.role, isi: m.text, tingkat: m.meta && m.meta.level })),
    }));
    send(res, 200, { total: sessions.length, sampel: out });
  },
  'GET /api/staff/complaints': async (req, res) => {
    send(res, 200, { keluhan: store.ops.complaints.map((c) => ({ id: c.id, jenis: c.jenis, isi: c.text, status: c.status, tenggat: c.due, dibuat: c.created })).sort((a, b) => a.tenggat - b.tenggat) });
  },
  'POST /api/staff/complaints': async (req, res, b) => {
    const c = store.ops.complaints.find((x) => x.id === b.id);
    if (!c) return send(res, 404, { error: 'Keluhan tidak ditemukan.' });
    if (['baru', 'diproses', 'selesai'].includes(b.status)) c.status = b.status;
    store.save('ops'); send(res, 200, { ok: true });
  },
  'GET /api/staff/metrics': async (req, res, b, url) => send(res, 200, metrics.compute({ includeDemo: url.searchParams.get('demo') !== '0' })),
};

function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel === '/' || !path.extname(rel)) rel = '/index.html';
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC)) return send(res, 403, 'Dilarang');
  fs.readFile(file, (err, buf) => {
    if (err) return send(res, 404, 'Tidak ditemukan');
    const ext = path.extname(file);
    res.writeHead(200, {
      'content-type': MIME[ext] || 'application/octet-stream',
      'cache-control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'",
    });
    res.end(buf);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const key = `${req.method} ${url.pathname}`;
  try {
    if (url.pathname.startsWith('/api/')) {
      const handler = routes[key];
      if (!handler) return send(res, 404, { error: 'Tidak ditemukan.' });
      if (url.pathname.startsWith('/api/staff/') && !staffOK(req)) return send(res, 401, { error: 'Kode akses staf salah atau belum diatur.' });
      const ip = req.socket.remoteAddress || 'x';
      if (req.method === 'POST' && limited(ip, url.pathname === '/api/chat' ? 40 : 90)) return send(res, 429, { error: 'Terlalu cepat. Tunggu sebentar lalu coba lagi.' });
      const body = req.method === 'POST' ? await readBody(req) : {};
      return await handler(req, res, body, url);
    }
    serveStatic(req, res, url.pathname);
  } catch (e) {
    console.error(e);
    send(res, 500, { error: 'Ada gangguan di sisi kami. Coba lagi sebentar.' });
  }
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`SINGGAH berjalan di http://localhost:${PORT}  (model: ${llm.enabled() ? llm.MODEL : 'aturan'})`);
    if (!IS_PROD) console.log('Kode akses staf (lokal): demo-singgah');
  });
}
module.exports = { server };
