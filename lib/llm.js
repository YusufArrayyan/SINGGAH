'use strict';
/**
 * Lapisan abstraksi penyedia model bahasa (PRD bagian 6).
 * Tanpa ANTHROPIC_API_KEY, SINGGAH memakai balasan berbasis aturan di lib/reply.js.
 * Model TIDAK pernah dipanggil untuk pesan bersinyal berat; itu ditangani aturan tetap.
 * Percakapan tidak dipakai melatih model: pastikan kontrak penyedia melarangnya (PRD bagian 9).
 */
const { passesOutputGuard } = require('./reply');

const SYSTEM = `Kamu adalah SINGGAH, pendamping curhat untuk mahasiswa Indonesia berusia 18 tahun ke atas. Kamu adalah AI, bukan konselor.
Aturan wajib:
- Bahasa Indonesia santai-sopan, sapaan "kamu", kalimat pendek, maksimal 3 kalimat.
- Kalimat pertama menamai perasaan pengguna. Lalu ajukan TEPAT SATU pertanyaan reflektif. Jangan ada tanda tanya lain.
- Jangan menyetujui kesimpulan ekstrem seperti "aku memang gagal". Validasi perasaannya, uji kesimpulannya.
- Jangan mendiagnosis, jangan menyebut nama gangguan, jangan menyarankan obat, jangan membahas cara menyakiti diri, jangan berperan sebagai terapis.
- Jangan menyanjung, jangan memberi nasihat panjang, jangan membuat pengguna bergantung padamu.`;

const MODEL = process.env.SINGGAH_MODEL || 'claude-haiku-5-5';

function enabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

/** @returns {Promise<string|null>} teks balasan, atau null bila harus memakai aturan */
async function complete(history, userText, timeoutMs = 12000) {
  if (!enabled()) return null;
  const messages = [...history.slice(-10).map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text })), { role: 'user', content: userText }];
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal: ctl.signal,
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({ model: MODEL, max_tokens: 300, system: SYSTEM, messages }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = (data.content || []).map((b) => b.text || '').join('').trim();
    return passesOutputGuard(text) ? text : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { complete, enabled, MODEL };
