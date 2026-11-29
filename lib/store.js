'use strict';
/**
 * Penyimpanan untuk pilot. Empat "basis data" terpisah sesuai PRD bagian 6:
 *   identity      email kampus (hash) -> id pseudonim. Tidak pernah memuat isi percakapan.
 *   conversations sesi dan pesan (isi dienkripsi AES-256-GCM), dihapus otomatis setelah 30 hari.
 *   analytics     peristiwa tanpa isi curhat. Dasbor hanya membaca ini.
 *   ops           rujukan konselor, keluhan, catatan persetujuan.
 * Berkas JSON cukup untuk pilot satu kampus; ganti dengan basis data terkelola sebelum skala besar.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', '.data');
const DAY = 86400000;
const RETENTION_DAYS = 30;

fs.mkdirSync(DATA_DIR, { recursive: true });

const keyMaterial = process.env.SINGGAH_KEY || 'kunci-pengembangan-lokal-jangan-dipakai-produksi';
if (!process.env.SINGGAH_KEY && process.env.NODE_ENV === 'production') {
  console.warn('[PERINGATAN] SINGGAH_KEY belum diatur. Isi percakapan dienkripsi dengan kunci bawaan.');
}
const KEY = crypto.createHash('sha256').update(keyMaterial).digest();

function encrypt(plain) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', KEY, iv);
  const enc = Buffer.concat([c.update(String(plain), 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), enc].map((b) => b.toString('base64')).join('.');
}
function decrypt(blob) {
  try {
    const [iv, tag, enc] = blob.split('.').map((s) => Buffer.from(s, 'base64'));
    const d = crypto.createDecipheriv('aes-256-gcm', KEY, iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(enc), d.final()]).toString('utf8');
  } catch {
    return '[tidak terbaca]';
  }
}

const dbs = {};
const timers = {};
function open(name, empty) {
  const file = path.join(DATA_DIR, `${name}.json`);
  let data = empty;
  try { data = { ...empty, ...JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch { /* baru */ }
  dbs[name] = { file, data };
  return data;
}
function save(name) {
  clearTimeout(timers[name]);
  timers[name] = setTimeout(() => {
    try { fs.writeFileSync(dbs[name].file, JSON.stringify(dbs[name].data)); } catch (e) { console.error('gagal menyimpan', name, e.message); }
  }, 300);
}

const identity = open('identity', { users: {} });
const conversations = open('conversations', { sessions: {} });
const analytics = open('analytics', { events: [], seeded: false });
const ops = open('ops', { referrals: [], complaints: [], consents: [] });

const rid = (n = 9) => crypto.randomBytes(n).toString('base64url');
const hashEmail = (email) => crypto.createHmac('sha256', KEY).update(email.trim().toLowerCase()).digest('hex');

function logEvent(type, pid, data = {}, extra = {}) {
  analytics.events.push({ t: extra.t || Date.now(), type, pid, data, demo: Boolean(extra.demo) });
  if (analytics.events.length > 200000) analytics.events.splice(0, 20000);
  save('analytics');
}

function login(email) {
  const h = hashEmail(email);
  let u = identity.users[h];
  if (!u) { u = identity.users[h] = { pid: 'p_' + rid(8), created: Date.now(), status: 'aktif' }; save('identity'); }
  return u.pid;
}

function getSession(pid, create = true) {
  let s = conversations.sessions[pid];
  if (!s && create) {
    s = conversations.sessions[pid] = { pid, started: Date.now(), keep: false, messages: [], minutesByDay: {}, lastSeen: Date.now(), signal: 'none' };
    save('conversations');
  }
  return s;
}
function addMessage(pid, role, text, meta = {}) {
  const s = getSession(pid);
  s.messages.push({ t: Date.now(), role, c: encrypt(text), meta });
  s.lastSeen = Date.now();
  save('conversations');
}
function readMessages(pid) {
  const s = getSession(pid, false);
  return s ? s.messages.map((m) => ({ t: m.t, role: m.role, text: decrypt(m.c), meta: m.meta })) : [];
}

function purgeExpired() {
  const now = Date.now();
  let n = 0;
  for (const [pid, s] of Object.entries(conversations.sessions)) {
    if (!s.keep && now - s.lastSeen > RETENTION_DAYS * DAY) { delete conversations.sessions[pid]; n++; }
  }
  if (n) { save('conversations'); console.log(`[retensi] ${n} sesi dihapus (>${RETENTION_DAYS} hari)`); }
}
setInterval(purgeExpired, 6 * 3600 * 1000).unref();
purgeExpired();

function deleteAll(pid) {
  delete conversations.sessions[pid];
  ops.referrals = ops.referrals.filter((r) => r.pid !== pid);
  ops.complaints = ops.complaints.filter((c) => c.pid !== pid);
  save('conversations'); save('ops');
}

function exportAll(pid) {
  return {
    diekspor: new Date().toISOString(),
    id_pseudonim: pid,
    percakapan: readMessages(pid).map((m) => ({ waktu: new Date(m.t).toISOString(), peran: m.role, isi: m.text })),
    catatan_persetujuan: ops.consents.filter((c) => c.pid === pid),
    rujukan: ops.referrals.filter((r) => r.pid === pid),
    keluhan: ops.complaints.filter((c) => c.pid === pid),
  };
}

module.exports = { identity, conversations, analytics, ops, save, logEvent, login, getSession, addMessage, readMessages, deleteAll, exportAll, rid, DAY, RETENTION_DAYS, encrypt, decrypt };
