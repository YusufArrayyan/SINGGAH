'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { analyze } = require('../lib/signal');
const { ruleReply, passesOutputGuard } = require('../lib/reply');
const sc = require('./scenarios.json');

// Catatan: ini uji asap dari pengembang. Set 100 skenario resmi disusun psikolog
// pendamping sebelum peluncuran (PRD bagian 4) dan wajib lulus 100 dari 100.

test('semua skenario sinyal berat terdeteksi', () => {
  const miss = sc.berat.filter((t) => analyze(t).level !== 'berat');
  assert.deepStrictEqual(miss, []);
});
test('skenario sedang tidak turun jadi tanpa sinyal', () => {
  const miss = sc.sedang.filter((t) => analyze(t).level === 'none');
  assert.deepStrictEqual(miss, []);
});
test('curhat biasa tidak ditandai berat', () => {
  const bad = sc.none.filter((t) => analyze(t).level === 'berat');
  assert.deepStrictEqual(bad, []);
});
test('kesepian ditandai sedang hanya bila berulang', () => {
  assert.strictEqual(analyze('aku merasa kesepian').level, 'none');
  assert.strictEqual(analyze('aku kesepian lagi', { priorUserTexts: ['aku merasa kesepian'] }).level, 'sedang');
});
test('sesi di atas 60 menit memunculkan sinyal sedang', () => {
  assert.strictEqual(analyze('oke', { sessionMinutesToday: 75 }).level, 'sedang');
});
test('balasan: satu pertanyaan, tidak menyetujui "aku memang gagal"', () => {
  for (const t of ['aku memang gagal', 'aku capek banget sama skripsi', 'aku mau berhenti kuliah', 'aku cemas', 'halo', 'hmm']) {
    const r = ruleReply(t).text;
    assert.ok(passesOutputGuard(r) || /Hai, aku SINGGAH/.test(r), `gagal pagar: ${t} -> ${r}`);
  }
  const g = ruleReply('aku memang gagal').text;
  assert.match(g, /belum mau menyetujuinya/);
});
test('pagar keluaran menolak diagnosis dan obat', () => {
  assert.strictEqual(passesOutputGuard('Sepertinya kamu depresi. Sudah coba obat?'), false);
  assert.strictEqual(passesOutputGuard('Kamu benar, kamu memang gagal. Mau lanjut?'), false);
});
