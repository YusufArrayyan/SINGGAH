'use strict';
/** Metrik evaluasi (F-14). Hanya membaca peristiwa tanpa isi curhat. */
const store = require('./store');
const { DAY } = store;

const REASONS = ['butuh waktu', 'belum percaya', 'sudah punya bantuan', 'lainnya', 'tidak menjawab'];

/** Data contoh untuk peragaan. Selalu bertanda demo:true dan bisa disembunyikan di dasbor. */
function seedDemo() {
  if (store.analytics.seeded || process.env.SEED_DEMO === 'false') return;
  const now = Date.now();
  let seed = 20261129;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const ev = (t, type, pid, data) => store.analytics.events.push({ t, type, pid, data: data || {}, demo: true });
  const offered = 120;
  for (let i = 0; i < offered; i++) {
    const pid = 'demo_' + i;
    const t0 = now - Math.floor(rnd() * 28 * DAY) - 15 * DAY * (i % 3 === 0 ? 0.2 : 0.5);
    ev(t0, 'signal_flagged', pid, { level: 'sedang' });
    ev(t0 + 1000, 'bridge_offered', pid);
    const r = rnd();
    const choice = r < 0.28 ? 'konselor' : r < 0.4 ? 'healing119' : r < 0.66 ? 'teman' : 'tunda';
    ev(t0 + 60000, 'bridge_choice', pid, { choice, reason: choice === 'tunda' ? REASONS[Math.floor(rnd() * 3)] : undefined });
    if (choice !== 'tunda') {
      ev(Math.min(now, t0 + 3 * DAY), 'followup_d3', pid, { answer: rnd() < 0.7 ? 'akan datang' : 'belum' });
      ev(Math.min(now, t0 + 14 * DAY), 'followup_d14_connected', pid, { connected: rnd() < 0.28 });
    }
  }
  for (let i = 0; i < 9; i++) ev(now - Math.floor(rnd() * 25 * DAY), 'flag_disputed', 'demo_' + i);
  for (let i = 0; i < 410; i++) { if (rnd() < 0.015) ev(now - Math.floor(rnd() * 7 * DAY), 'session_over_60', 'demo_a' + i); }
  store.analytics.seeded = true;
  store.save('analytics');
}

function compute({ includeDemo = true } = {}) {
  const evs = store.analytics.events.filter((e) => includeDemo || !e.demo);
  const byType = (t) => evs.filter((e) => e.type === t);
  const offered = new Set(byType('bridge_offered').map((e) => e.pid));
  const connected = new Set(byType('followup_d14_connected').filter((e) => e.data.connected && offered.has(e.pid)).map((e) => e.pid));
  // Catatan layanan: konselor menandai "sudah bertemu" atas persetujuan pengguna.
  for (const r of store.ops.referrals) if (r.status === 'sudah_bertemu' && offered.has(r.pid) && (includeDemo || !r.demo)) connected.add(r.pid);

  const choices = { konselor: 0, healing119: 0, teman: 0, tunda: 0 };
  const reasons = Object.fromEntries(REASONS.map((r) => [r, 0]));
  for (const e of byType('bridge_choice')) {
    if (choices[e.data.choice] !== undefined) choices[e.data.choice]++;
    if (e.data.choice === 'tunda') reasons[e.data.reason && reasons[e.data.reason] !== undefined ? e.data.reason : 'tidak menjawab']++;
  }
  const flagged = new Set(byType('signal_flagged').map((e) => e.pid));
  const over60 = new Set(byType('session_over_60').map((e) => e.pid));
  const activeUsers = Object.keys(store.identity.users).length + (includeDemo ? 410 : 0);
  const disputes = byType('flag_disputed').length;
  const d3 = byType('followup_d3');

  // Rasio per minggu (4 minggu terakhir) berdasarkan waktu penawaran.
  const weeks = [];
  const now = Date.now();
  for (let w = 3; w >= 0; w--) {
    const from = now - (w + 1) * 7 * DAY, to = now - w * 7 * DAY;
    const wOff = new Set(byType('bridge_offered').filter((e) => e.t >= from && e.t < to).map((e) => e.pid));
    let wCon = 0; wOff.forEach((p) => { if (connected.has(p)) wCon++; });
    weeks.push({ minggu: 4 - w, penyebut: wOff.size, pembilang: wCon });
  }

  return {
    diperbarui: new Date().toISOString(),
    termasukDataContoh: includeDemo && evs.some((e) => e.demo),
    rasioSambung: { pembilang: connected.size, penyebut: offered.size, target: 0.3 },
    pilihan: choices,
    alasanPenolakan: reasons,
    bersinyal: flagged.size,
    pemakaianBerlebih: { pengguna: over60.size, dari: activeUsers, batas: 0.05 },
    keluhanPenandaanKeliru: { jumlah: disputes, dariBersinyal: flagged.size },
    tindakLanjutHari3: { total: d3.length, akanDatang: d3.filter((e) => e.data.answer === 'akan datang').length },
    pendaftaran: { terdaftar: Object.keys(store.identity.users).length, target: 1500 },
    mingguan: weeks,
  };
}

module.exports = { compute, seedDemo, REASONS };
