'use strict';
/**
 * Balasan AI berbasis aturan (F-03). Dipakai langsung bila tidak ada kunci model bahasa,
 * dan sebagai cadangan bila model gagal atau melanggar aturan keluaran.
 * Bentuk tetap: nama perasaan dulu, lalu tepat satu pertanyaan reflektif.
 * Tidak mendiagnosis, tidak menyarankan obat, tidak menyetujui kesimpulan ekstrem.
 */
const { normalize } = require('./signal');

const SEVERE_REPLY =
  'Aku dengar kamu, dan aku khawatir. Kamu tidak harus menanggung ini sendirian. ' +
  'Telepon Healing119 sekarang di 119 ekstensi 8, ada orang yang akan menjawab. ' +
  'Aku bukan konselor krisis, jadi aku berhenti memberi konseling di sini dan menemanimu mencari orang yang bisa hadir.';

const SEVERE_FOLLOWUP =
  'Aku masih di sini. Karena yang kamu ceritakan berat, aku tidak melanjutkan sebagai konselor. ' +
  'Healing119 ada di 119 ekstensi 8. Kalau mau, kita pilih satu orang yang bisa kamu hubungi sekarang.';

const OUTAGE_REPLY =
  'Aku sedang tidak bisa menjawab. Ini masalah di sisi kami, bukan kamu. ' +
  'Kalau kamu butuh bicara sekarang, telepon Healing119 di 119 ekstensi 8, atau buka pilihan jalan ke manusia.';

// [pola, perasaan yang dinamai, pengantar validasi (opsional), pertanyaan]
const RULES = [
  {
    id: 'kegagalan',
    re: /\b(aku )?(memang|emang|pasti|selalu|cuma|hanya) (gagal|bodoh|beban|ga berguna|ga becus|ga mampu|payah)\b|\baku (ini )?(gagal|bodoh|payah|ga berguna|ga becus|ga mampu|ga pantas)\b|\b(gagal|bodoh) (total|banget)\b/,
    feeling: 'Rasa gagal itu kedengarannya berat sekali, dan aku tidak mau menyepelekannya.',
    note: 'Tapi "aku memang gagal" itu kesimpulan yang besar, dan aku belum mau menyetujuinya begitu saja.',
    ask: [
      'Adakah satu hal kecil dalam minggu ini yang tidak cocok dengan kalimat itu?',
      'Kalau sahabatmu bilang kalimat itu tentang dirinya, apa yang akan kamu jawab?',
    ],
  },
  {
    id: 'keputusan-besar',
    re: /\bmau (berhenti|keluar|cabut|drop out|do|putus|pindah|ninggalin|ninggalkan|menyerah|nyerah)\b|\b(berhenti|keluar) (dari )?(kuliah|kampus|organisasi|kerja)\b/,
    feeling: 'Kedengarannya kamu sudah kewalahan sampai pergi terasa seperti satu-satunya jalan.',
    note: 'Keputusan sebesar itu layak dipikirkan pelan-pelan, bukan diputuskan di tengah malam yang melelahkan.',
    ask: [
      'Kalau besok pagi tenagamu sudah balik sedikit, apa yang menurutmu masih akan terasa sama?',
      'Bagian mana yang paling ingin kamu tinggalkan, dan bagian mana yang diam-diam masih ingin kamu pertahankan?',
    ],
  },
  {
    id: 'kesepian',
    re: /\b(kesepian|sendirian|sendiri banget|ga ada (teman|siapa siapa|yang peduli|yang ngerti|yang mau dengerin)|ga punya teman|dikucilkan|dijauhi|diabaikan)\b/,
    feeling: 'Kedengarannya kamu lagi merasa sendirian, dan itu terasa lebih berat kalau datangnya saat larut malam.',
    ask: [
      'Kalau kamu membayangkan satu orang yang paling mungkin mengerti, siapa yang terlintas?',
      'Kapan terakhir kali kamu merasa ditemani, walau sebentar?',
    ],
  },
  {
    id: 'tidur',
    re: /\b(insomnia|susah tidur|ga bisa tidur|ga tidur|belum tidur|begadang|kurang tidur|melek terus|kebangun terus)\b/,
    feeling: 'Susah tidur bikin segalanya terasa lebih berat dari ukuran aslinya.',
    ask: [
      'Apa yang biasanya muncul di kepalamu tepat sebelum kamu mencoba tidur?',
      'Sudah berapa malam tidurmu seperti ini?',
    ],
  },
  {
    id: 'akademik',
    re: /\b(ipk|skripsi|tugas|nilai|dosen|dosbing|ujian|uts|uas|sidang|revisi|deadline|ngulang|kuliah)\b/,
    feeling: 'Tekanan kuliah itu nyata, dan wajar kalau kamu merasa capek menanggungnya.',
    ask: [
      'Dari semua yang menumpuk itu, satu hal mana yang paling membebani malam ini?',
      'Kalau hanya satu hal yang boleh beres minggu ini, kamu pilih yang mana?',
    ],
  },
  {
    id: 'cemas',
    re: /\b(cemas|takut|khawatir|panik|deg degan|overthinking|kepikiran|gelisah|was was)\b/,
    feeling: 'Ada cemas yang lagi ramai di kepalamu.',
    ask: [
      'Kalau cemas itu punya satu kalimat, kira-kira bunyinya apa?',
      'Dari semua yang kamu khawatirkan, mana yang paling mungkin benar-benar terjadi?',
    ],
  },
  {
    id: 'marah',
    re: /\b(marah|kesal|jengkel|benci|emosi|muak|dongkol|sebel)\b/,
    feeling: 'Ada marah di situ, dan itu masuk akal.',
    ask: [
      'Marahnya paling mengarah ke siapa, atau ke apa?',
      'Apa yang sebenarnya kamu butuhkan dari orang atau keadaan itu?',
    ],
  },
  {
    id: 'sedih',
    re: /\b(sedih|kecewa|nangis|menangis|patah hati|hancur|sakit hati|terluka|kehilangan|rindu|kangen)\b/,
    feeling: 'Kedengarannya hatimu lagi sakit, dan kamu boleh merasakannya.',
    ask: [
      'Bagian mana dari kejadian itu yang paling terasa sampai sekarang?',
      'Apa yang paling kamu butuhkan malam ini, didengarkan atau ditemani diam?',
    ],
  },
  {
    id: 'lelah',
    re: /\b(capek|lelah|kewalahan|ga kuat|ga sanggup|tertekan|stres|stress|burnout|jenuh|penat|numpuk)\b/,
    feeling: 'Kamu kedengarannya capek sekali, bukan cuma badan tapi juga pikiran.',
    ask: [
      'Dari semua yang menumpuk, mana yang paling berat malam ini?',
      'Kapan terakhir kali kamu bisa benar-benar istirahat?',
    ],
  },
];

const GREETING = /^(hai|halo|hi|hello|hey|p|permisi|selamat (pagi|siang|sore|malam))\b/;
const THANKS = /\b(makasih|terima kasih|thanks|thx|tengkyu)\b/;
const FALLBACK = {
  feeling: 'Aku mendengarkan. Terima kasih sudah mau menceritakannya.',
  ask: [
    'Kalau harus memilih satu kata untuk perasaanmu sekarang, apa katanya?',
    'Bagian mana dari cerita ini yang paling ingin kamu bicarakan lebih dulu?',
  ],
};

function pick(list, seed) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return list[h % list.length];
}

function ruleReply(text, { moderate = false } = {}) {
  const n = normalize(text);
  if (GREETING.test(n) && n.split(' ').length <= 4) {
    return { text: 'Hai, aku SINGGAH. Aku AI, bukan konselor, tapi aku siap mendengarkan. Hari ini apa yang paling menempel di pikiranmu?', rule: 'sapaan' };
  }
  if (THANKS.test(n) && n.split(' ').length <= 6) {
    return { text: 'Sama-sama. Kalau ada yang masih mengganjal, aku di sini. Ada yang ingin kamu tambahkan?', rule: 'terima-kasih' };
  }
  const rule = RULES.find((r) => r.re.test(n));
  const r = rule || FALLBACK;
  const parts = [r.feeling];
  if (r.note) parts.push(r.note);
  parts.push(pick(r.ask, n));
  let out = parts.join(' ');
  if (moderate && !r.note) out = out; // jembatan ditawarkan lewat kartu terpisah, bukan di teks
  return { text: out, rule: rule ? rule.id : 'umum' };
}

/** Pagar keluaran untuk teks buatan model: tepat satu pertanyaan, tanpa diagnosis atau obat. */
const FORBIDDEN_OUT = /\b(depresi|gangguan (jiwa|bipolar|kecemasan|mental)|skizofrenia|didiagnosis|diagnosis|anda mengidap|kamu mengidap|obat|dosis|antidepresan|psikiater akan|metode (bunuh|menyakiti))\b/i;
function passesOutputGuard(text) {
  if (!text || text.length > 700) return false;
  const q = (text.match(/\?/g) || []).length;
  if (q !== 1) return false;
  if (FORBIDDEN_OUT.test(text)) return false;
  if (/\b(kamu benar|kamu memang gagal|betul,? kamu gagal)\b/i.test(text)) return false;
  return true;
}

module.exports = { ruleReply, passesOutputGuard, SEVERE_REPLY, SEVERE_FOLLOWUP, OUTAGE_REPLY };
