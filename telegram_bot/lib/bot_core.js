const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const MAX_TELEGRAM_MESSAGE_LENGTH = 3800;
const MAX_RECENT_CHAT_TURNS = 6;

const GEMINI_MODEL_CANDIDATES = [
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
];

const DEFAULT_AI_TOTAL_BUDGET_MS = 38000;
const DEFAULT_AI_ATTEMPT_TIMEOUT_MS = 18000;
const DEFAULT_FETCH_TIMEOUT_MS = 12000;

const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const MONTHS_SHORT_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const MONTHS_FULL_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const EXPENSE_CATEGORIES = [
  'Makanan', 'Transportasi', 'Belanja', 'Hiburan', 'Kesehatan',
  'Tagihan', 'Pendidikan', 'Olahraga', 'Liburan', 'Rumah', 'Lainnya',
];
const INCOME_CATEGORIES = ['Gaji', 'Bonus', 'Investasi', 'Hadiah', 'Lainnya'];
const ALL_CATEGORIES = [...new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])];

const CATEGORY_ALIASES = {
  makan: 'Makanan',
  makanan: 'Makanan',
  kuliner: 'Makanan',
  minuman: 'Makanan',
  kopi: 'Makanan',
  jajan: 'Makanan',
  sarapan: 'Makanan',
  gofood: 'Makanan',
  shopeefood: 'Makanan',
  grabfood: 'Makanan',
  transport: 'Transportasi',
  transportasi: 'Transportasi',
  bensin: 'Transportasi',
  ojol: 'Transportasi',
  gojek: 'Transportasi',
  grab: 'Transportasi',
  maxim: 'Transportasi',
  parkir: 'Transportasi',
  belanja: 'Belanja',
  shopping: 'Belanja',
  shopee: 'Belanja',
  tokopedia: 'Belanja',
  indomaret: 'Belanja',
  alfamart: 'Belanja',
  sembako: 'Belanja',
  hiburan: 'Hiburan',
  nonton: 'Hiburan',
  bioskop: 'Hiburan',
  netflix: 'Hiburan',
  spotify: 'Hiburan',
  game: 'Hiburan',
  kesehatan: 'Kesehatan',
  obat: 'Kesehatan',
  apotek: 'Kesehatan',
  dokter: 'Kesehatan',
  tagihan: 'Tagihan',
  listrik: 'Tagihan',
  token: 'Tagihan',
  pln: 'Tagihan',
  pdam: 'Tagihan',
  internet: 'Tagihan',
  wifi: 'Tagihan',
  pulsa: 'Tagihan',
  kuota: 'Tagihan',
  bpjs: 'Tagihan',
  pendidikan: 'Pendidikan',
  buku: 'Pendidikan',
  kuliah: 'Pendidikan',
  kursus: 'Pendidikan',
  olahraga: 'Olahraga',
  gym: 'Olahraga',
  fitness: 'Olahraga',
  futsal: 'Olahraga',
  liburan: 'Liburan',
  travel: 'Liburan',
  hotel: 'Liburan',
  tiket: 'Liburan',
  rumah: 'Rumah',
  kost: 'Rumah',
  kontrakan: 'Rumah',
  sewa: 'Rumah',
  gaji: 'Gaji',
  gajian: 'Gaji',
  salary: 'Gaji',
  bonus: 'Bonus',
  thr: 'Bonus',
  komisi: 'Bonus',
  investasi: 'Investasi',
  saham: 'Investasi',
  reksadana: 'Investasi',
  emas: 'Investasi',
  hadiah: 'Hadiah',
  kado: 'Hadiah',
  angpao: 'Hadiah',
  lainnya: 'Lainnya',
  transfer: 'Lainnya',
};

const FALLBACK_CATEGORY_KEYWORDS = [
  { category: 'Gaji', type: 'pemasukan', pattern: /\b(gaji|gajian|salary|upah)\b/i },
  { category: 'Bonus', type: 'pemasukan', pattern: /\b(bonus|thr|komisi|insentif|cashback)\b/i },
  { category: 'Investasi', pattern: /\b(investasi|saham|reksadana|obligasi|crypto|emas|dividen)\b/i },
  { category: 'Hadiah', pattern: /\b(hadiah|kado|angpao|gift|giveaway)\b/i },
  {
    category: 'Makanan',
    pattern: /\b(makan|makanan|minum|minuman|kopi|coffee|teh|boba|jajan|sarapan|nasi|ayam|soto|sate|bakso|mie|ramen|geprek|richeese|kfc|mcd|hokben|gofood|shopeefood|grabfood|snack|roti|eskrim|es|kuliner|warung|warteg|kafe|cafe)\b/i,
  },
  {
    category: 'Transportasi',
    pattern: /\b(bensin|pertalite|pertamax|solar|shell|gojek|grab|maxim|ojol|ojek|parkir|tol|kereta|krl|mrt|lrt|bus|transjakarta|angkot|taksi|taxi|servis|oli|tambal ban)\b/i,
  },
  {
    category: 'Tagihan',
    pattern: /\b(listrik|token|pln|pdam|wifi|indihome|biznet|myrepublic|internet|pulsa|kuota|paket data|bpjs|tagihan|iuran|cicilan)\b/i,
  },
  {
    category: 'Kesehatan',
    pattern: /\b(obat|apotek|kimia farma|k24|dokter|klinik|puskesmas|rumah sakit|rs|vitamin|suplemen|halodoc|periksa|gigi)\b/i,
  },
  {
    category: 'Olahraga',
    pattern: /\b(gym|fitness|futsal|badminton|bulutangkis|renang|lari|padel|tennis|olahraga)\b/i,
  },
  {
    category: 'Hiburan',
    pattern: /\b(bioskop|xxi|cgv|cinepolis|netflix|spotify|youtube|game|steam|playstation|ps5|topup diamond|konser|hiburan|nonton|billiard)\b/i,
  },
  {
    category: 'Pendidikan',
    pattern: /\b(buku|alat tulis|kuliah|ukt|spp|kursus|bootcamp|les|seminar|udemy|pendidikan)\b/i,
  },
  {
    category: 'Liburan',
    pattern: /\b(hotel|penginapan|villa|tiket pesawat|traveloka|tiket\.com|wisata|liburan|tour)\b/i,
  },
  {
    category: 'Rumah',
    pattern: /\b(kost|kosan|kontrakan|sabun|detergen|galon|aqua|gas|elpiji|perabot|laundry)\b/i,
  },
  {
    category: 'Belanja',
    pattern: /\b(belanja|shopping|shopee|tokopedia|lazada|blibli|indomaret|alfamart|alfamidi|superindo|hypermart|sembako|baju|kaos|celana|sepatu|tas|parfum|skincare|charger|kabel|mouse|keyboard|elektronik)\b/i,
  },
];

function defaultSleep(ms) {
  if (!ms || ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function withTimeout(promise, ms, label = 'Operasi timeout') {
  if (!ms || ms <= 0) return Promise.resolve(promise);
  let timerId = null;
  return Promise.race([
    Promise.resolve(promise).finally(() => {
      if (timerId) clearTimeout(timerId);
    }),
    new Promise((_, reject) => {
      timerId = setTimeout(() => {
        const err = new Error(`${label} (${ms}ms)`);
        err.code = 'ETIMEDOUT';
        reject(err);
      }, ms);
    }),
  ]);
}

function isFatalGeminiAuthError(err) {
  const msg = String(err?.message || err || '');
  return /API_KEY_INVALID|API key not valid|API key expired|PERMISSION_DENIED.*API[_ ]?key/i.test(msg);
}

function isModelUnavailableError(err) {
  const status = Number(err?.status || err?.response?.status || 0);
  const msg = String(err?.message || err || '');
  return (
    status === 404 ||
    /models\/.*not found|is not found for API version|not supported for generateContent/i.test(msg)
  );
}

function isRateLimitOrServerError(err) {
  const status = Number(err?.status || err?.response?.status || 0);
  const msg = String(err?.message || err || '');
  return (
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    /429|500|502|503|504|RESOURCE_EXHAUSTED|UNAVAILABLE|INTERNAL|overloaded|quota|rate[- ]?limit|too many requests|ETIMEDOUT|ECONNRESET|ENOTFOUND|EAI_AGAIN|fetch failed|network|socket hang up|timeout/i.test(
      msg
    )
  );
}

function createSafetySettings(HarmCategory, HarmBlockThreshold) {
  return [
    { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
    { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
    { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
    { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
  ];
}

function resolveGeminiModelCandidates({ env = process.env, modelNames = null } = {}) {
  if (Array.isArray(modelNames) && modelNames.length > 0) {
    return [...new Set(modelNames.map((m) => String(m || '').trim()).filter(Boolean))];
  }
  const preferred = env && env.GEMINI_MODEL ? String(env.GEMINI_MODEL).trim() : '';
  return [...new Set([preferred, ...GEMINI_MODEL_CANDIDATES].filter(Boolean))];
}

function createGeminiModel({
  GoogleGenerativeAI,
  HarmCategory,
  HarmBlockThreshold,
  apiKey,
  env = process.env,
  modelNames = null,
  genAIInstance = null,
}) {
  const genAI = genAIInstance || new GoogleGenerativeAI(apiKey);
  const candidates = resolveGeminiModelCandidates({ env, modelNames });
  const safetySettings = createSafetySettings(HarmCategory, HarmBlockThreshold);
  const modelCache = new Map();

  function getCandidateModel(modelName) {
    if (!modelCache.has(modelName)) {
      modelCache.set(
        modelName,
        genAI.getGenerativeModel({
          model: modelName,
          systemInstruction: BOT_SYSTEM_INSTRUCTION,
          safetySettings,
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.1,
          },
        })
      );
    }
    return modelCache.get(modelName);
  }

  return {
    _hasInternalFallback: true,
    modelNames: candidates,
    async generateContent(input, options = {}) {
      const sleepFn = options.sleepFn || defaultSleep;
      const nowFn = options.nowFn || (() => Date.now());
      const logger = options.logger || console;
      const totalBudgetMs = options.totalBudgetMs ?? DEFAULT_AI_TOTAL_BUDGET_MS;
      const attemptTimeoutMs = options.attemptTimeoutMs ?? DEFAULT_AI_ATTEMPT_TIMEOUT_MS;
      const startMs = nowFn();

      let lastError = null;

      // Cycle through available Gemini models; add a short second pass on the top models if budget allows.
      const attemptPlan = [];
      for (const name of candidates) {
        attemptPlan.push({ modelName: name, isSecondPass: false });
      }
      attemptPlan.push({ modelName: candidates[0], isSecondPass: true });
      if (candidates.length > 1) {
        attemptPlan.push({ modelName: candidates[1], isSecondPass: true });
      }

      const skippedModels = new Set();

      for (let idx = 0; idx < attemptPlan.length; idx++) {
        const { modelName, isSecondPass } = attemptPlan[idx];
        if (skippedModels.has(modelName)) continue;

        const elapsed = nowFn() - startMs;
        const remaining = totalBudgetMs - elapsed;
        if (idx > 0 && remaining <= 2500) {
          break;
        }

        if (isSecondPass) {
          const pauseMs = Math.min(1400, Math.max(250, remaining - 4000));
          if (pauseMs > 0) await sleepFn(pauseMs);
        }

        const timeoutMs = Math.min(attemptTimeoutMs, Math.max(3000, totalBudgetMs - (nowFn() - startMs)));

        try {
          const candidateModel = getCandidateModel(modelName);
          return await withTimeout(
            candidateModel.generateContent(input),
            timeoutMs,
            `Gemini (${modelName}) timeout`
          );
        } catch (err) {
          lastError = err;
          if (isFatalGeminiAuthError(err)) {
            throw err;
          }
          if (isModelUnavailableError(err)) {
            skippedModels.add(modelName);
            logger.log(`Model ${modelName} tidak tersedia, pindah ke fallback berikutnya.`);
            continue;
          }
          logger.error(`Gemini attempt gagal (${modelName}):`, err?.message || err);
          if (!isSecondPass && idx < candidates.length - 1) {
            const backoffMs = Math.min(900 + Math.floor(Math.random() * 400), Math.max(0, totalBudgetMs - (nowFn() - startMs) - 3000));
            if (backoffMs > 0) await sleepFn(backoffMs);
          }
        }
      }

      throw lastError || new Error('Semua percobaan memanggil Gemini AI gagal.');
    },
  };
}

const BOT_SYSTEM_INSTRUCTION = `Kamu adalah asisten pengatur keuangan FinanceTracker yang cerdas, jujur, dan akurat.
Pengguna dapat mengirim:
1. Kalimat natural untuk mencatat transaksi pemasukan/pengeluaran (bisa 1 atau beberapa transaksi sekaligus).
2. Foto struk belanja, nota, resi, atau bukti transfer untuk dicatat otomatis.
3. Permintaan rekap/ringkasan/detail keuangan berdasarkan periode atau kategori tertentu.
4. Pertanyaan konsultasi, evaluasi, atau obrolan umum soal keuangannya.

ATURAN SANGAT PENTING:
- Kamu WAJIB mengembalikan HANYA JSON valid (tanpa teks tambahan di luar JSON, tanpa codeblock markdown).
- Jangan pernah mengarang angka transaksi. Jika pengguna meminta laporan, ringkasan, daftar rincian transaksi, atau menanyakan total pemasukan/pengeluaran/saldo untuk periode atau kategori tertentu (misalnya "bulan ini", "dari tanggal 1 sampai sekarang", "hari ini", "kemarin", "minggu ini", "bulan lalu", "pengeluaran makanan"), WAJIB gunakan action "summary" agar sistem backend menghitung 100% langsung dari seluruh database Firebase (bukan dihitung manual olehmu).
- Jika pengguna memprotes hasil hitungan sebelumnya atau mengatakan "ada transaksi yang terlewat / kok berkurang / hitung ulang detail bulan ini", JANGAN pernah mengiyakan angka dari teks yang di-paste pengguna dan JANGAN mengaku "sudah saya perbarui catatan lama". Gunakan action "summary" jika pengguna ingin rekap ulang dari database, atau action "chat" untuk menjelaskan secara jujur bahwa kamu tidak bisa mengedit/menghapus transaksi lama lewat chat (arahkan ke aplikasi Flutter untuk edit/hapus atau /bulan_ini untuk cek data resmi database).
- Jika pengguna mengirim FOTO: periksa dulu apakah foto benar-benar bukti transaksi keuangan (struk, nota, faktur, mutasi, bukti transfer). Jika BUKAN bukti transaksi (misal foto setup meja/PC, selfie, pemandangan, barang tanpa struk/bukti bayar), WAJIB gunakan action "chat", "is_receipt": false, "transactions": [], dan jelaskan dengan ramah bahwa foto tersebut bukan bukti transaksi sehingga tidak dicatat.
- ATURAN WAJIB UNTUK FOTO STRUK / NOTA / BUKTI BAYAR: secara default, 1 foto struk = TEPAT 1 transaksi tunggal di array "transactions" (KECUALI jika user secara eksplisit menulis di caption untuk memisahkan per item). Gunakan nominal TOTAL AKHIR / GRAND TOTAL / TOTAL BAYAR / PAID yang benar-benar dibayar (SUDAH termasuk subtotal + ongkir + biaya layanan/pengemasan/pajak DIKURANGI voucher/diskon/promo), dan isi juga field "receipt_total" dengan angka total akhir tersebut. DILARANG memecah baris menu, biaya pengiriman, biaya layanan, biaya pengemasan, atau biaya lain-lain menjadi transaksi terpisah. Gabungkan ringkasan toko/item pada "note" dan pilih 1 kategori utama yang paling mewakili (misalnya pesanan makanan ShopeeFood/GoFood tetap "Makanan" walau ada ongkir dan pengemasan).

Format JSON wajib:
{
  "action": "record" | "summary" | "chat",
  "is_receipt": true | false | null,
  "receipt_total": number | null,
  "reply": "Jawaban ramah jika action='chat'. Gunakan data RINGKASAN RESMI DATABASE yang diberikan di prompt. Jangan mengarang angka.",
  "summary_query": {
    "all_time": false,
    "start_date": "YYYY-MM-DD (berdasarkan tanggal WIB hari ini jika user menyebut periode relatif, atau null)",
    "end_date": "YYYY-MM-DD (atau null)",
    "type": "all" | "pemasukan" | "pengeluaran",
    "category": "nama kategori atau null",
    "detail_level": "detailed" | "summary"
  },
  "transactions": [
    {
      "amount": number,
      "type": "pemasukan" | "pengeluaran",
      "category": "Makanan|Transportasi|Belanja|Hiburan|Kesehatan|Tagihan|Pendidikan|Olahraga|Liburan|Rumah|Lainnya|Gaji|Bonus|Investasi|Hadiah",
      "date": "YYYY-MM-DD jika user menyebut tanggal spesifik (misal kemarin / 1 nov), atau null untuk waktu sekarang",
      "note": "string deskriptif singkat & jelas"
    }
  ]
}
Contoh mapping cepat:
- "makan siang nasi padang 25rb" -> action: "record", transactions: [{ amount: 25000, type: "pengeluaran", category: "Makanan", date: null, note: "Makan siang nasi padang" }]
- Foto struk ShopeeFood isi 3 menu (subtotal 102rb), Voucher Diskon -15.300, ongkir/layanan/kemasan, Total Paid Rp98.700 -> action: "record", is_receipt: true, receipt_total: 98700, transactions: [{ amount: 98700, type: "pengeluaran", category: "Makanan", date: null, note: "ShopeeFood Richeese: Fire Wings 6pcs, Fire Chicken 1pcs, Pink Lava Large" }]
- "kemarin dapat gaji 5 juta" -> action: "record" dengan date tanggal kemarin (YYYY-MM-DD)
- "pemasukan dan pengeluaran bulan ini detail lengkap dari tanggal 1 sampai sekarang" -> action: "summary", summary_query: { all_time: false, start_date: "YYYY-MM-01", end_date: "YYYY-MM-DD (hari ini)", type: "all", category: null, detail_level: "detailed" }
- "total pengeluaran semua waktu" -> action: "summary", summary_query: { all_time: true, start_date: null, end_date: null, type: "pengeluaran", category: null, detail_level: "summary" }
- "kenapa pengeluaran saya boros bulan ini?" -> action: "chat"`;

function pad2(n) {
  return String(n).padStart(2, '0');
}

/**
 * Mengonversi Date UTC ke komponen tanggal-waktu zona waktu WIB (UTC+7).
 */
function getWibDateParts(date = new Date()) {
  const wib = new Date(date.getTime() + WIB_OFFSET_MS);
  return {
    year: wib.getUTCFullYear(),
    month: wib.getUTCMonth() + 1,
    day: wib.getUTCDate(),
    hour: wib.getUTCHours(),
    minute: wib.getUTCMinutes(),
    second: wib.getUTCSeconds(),
    dayOfWeek: wib.getUTCDay(),
  };
}

function formatWibTimestamp(date = new Date()) {
  const p = getWibDateParts(date);
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)} ${pad2(p.hour)}:${pad2(p.minute)}:${pad2(p.second)}`;
}

function formatWibDateOnly(date = new Date()) {
  const p = getWibDateParts(date);
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}`;
}

function getDaysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function getCurrentWibMonthRange(now = new Date()) {
  const p = getWibDateParts(now);
  const lastDay = getDaysInMonth(p.year, p.month);
  return {
    startDate: `${p.year}-${pad2(p.month)}-01`,
    endDate: `${p.year}-${pad2(p.month)}-${pad2(lastDay)}`,
  };
}

/**
 * Mem-parse string tanggal transaksi ('YYYY-MM-DD HH:mm:ss' atau ISO) atau Firestore Timestamp tanpa drift timezone host.
 */
function parseDateStringWib(input) {
  if (input && typeof input === 'object' && typeof input.toDate === 'function') {
    input = formatWibTimestamp(input.toDate());
  }
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  const match = trimmed.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2})(?::(\d{2}))?)?/
  );
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = match[4] !== undefined ? Number(match[4]) : 0;
  const minute = match[5] !== undefined ? Number(match[5]) : 0;
  const second = match[6] !== undefined ? Number(match[6]) : 0;

  if (month < 1 || month > 12 || day < 1 || day > getDaysInMonth(year, month)) {
    return null;
  }
  if (hour > 23 || minute > 59 || second > 59) return null;

  const utcMs = Date.UTC(year, month - 1, day, hour, minute, second);
  const d = new Date(utcMs);
  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    dayOfWeek: d.getUTCDay(),
    dateOnly: `${year}-${pad2(month)}-${pad2(day)}`,
    timestamp: `${year}-${pad2(month)}-${pad2(day)} ${pad2(hour)}:${pad2(minute)}:${pad2(second)}`,
    sortKey: utcMs,
  };
}

function formatIndonesianDate(dateStr) {
  const parsed = parseDateStringWib(dateStr);
  if (!parsed) return String(dateStr || '-');
  return `${DAYS_ID[parsed.dayOfWeek]}, ${parsed.day} ${MONTHS_SHORT_ID[parsed.month - 1]} ${parsed.year}`;
}

function formatIndonesianTime(dateStr) {
  const parsed = parseDateStringWib(dateStr);
  if (!parsed) return '';
  return `${pad2(parsed.hour)}:${pad2(parsed.minute)}`;
}

function formatRupiah(amount) {
  const num = Number(amount) || 0;
  const isNeg = num < 0;
  const absRounded = Math.round(Math.abs(num));
  const formatted = absRounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${isNeg ? '-' : ''}Rp${formatted}`;
}

/**
 * Meng-escape karakter khusus Telegram Markdown (v1) untuk konten dinamis dari user/AI.
 */
function escapeMarkdown(text) {
  if (text === null || text === undefined) return '';
  return String(text).replace(/([_*`\[])/g, '\\$1');
}

function escapeCsvField(value) {
  if (value === null || value === undefined) return '""';
  const cleaned = String(value).replace(/\r?\n/g, ' ').replace(/"/g, '""');
  return `"${cleaned}"`;
}

function parseUnsignedNumericToken(rawNumStr, hasUnitSuffix = false) {
  let cleaned = String(rawNumStr || '').replace(/[\s]/g, '');
  if (!cleaned) return null;

  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)) {
    cleaned = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(cleaned)) {
    cleaned = cleaned.replace(/,/g, '');
  } else if (hasUnitSuffix && /^\d+[.,]\d{1,2}$/.test(cleaned)) {
    cleaned = cleaned.replace(',', '.');
  } else {
    cleaned = cleaned.replace(/,/g, '');
  }

  const parsed = Number(cleaned);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function normalizeAmount(val) {
  if (typeof val === 'number') {
    return Number.isFinite(val) && val > 0 ? val : null;
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return null;

    const unitMatch = trimmed.match(/^(?:rp\.?\s*)?([\d.,]+)\s*(rb|ribu|k|jt|juta)$/i);
    if (unitMatch) {
      const base = parseUnsignedNumericToken(unitMatch[1], true);
      if (!base) return null;
      const unit = unitMatch[2].toLowerCase();
      const mult = unit === 'jt' || unit === 'juta' ? 1000000 : 1000;
      const scaled = Math.round(base * mult);
      return Number.isFinite(scaled) && scaled > 0 ? scaled : null;
    }

    if (trimmed.startsWith('-')) return null;
    const cleaned = trimmed.replace(/rp\.?\s*/gi, '');
    return parseUnsignedNumericToken(cleaned, false);
  }
  return null;
}

function normalizeTransactionType(type) {
  const raw = String(type || '').toLowerCase().trim();
  if (raw === 'pemasukan' || raw === 'income' || raw === 'masuk') {
    return 'pemasukan';
  }
  return 'pengeluaran';
}

function normalizeCategory(category, type) {
  const raw = String(category || '').trim();
  if (!raw) return 'Lainnya';

  const exact = ALL_CATEGORIES.find((c) => c.toLowerCase() === raw.toLowerCase());
  if (exact) return exact;

  const aliased = CATEGORY_ALIASES[raw.toLowerCase()];
  if (aliased) return aliased;

  if (raw.length <= 32) {
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }
  return type === 'pemasukan' ? 'Lainnya' : 'Lainnya';
}

function resolveTransactionTimestamp(aiDateStr, now = new Date()) {
  const nowParts = getWibDateParts(now);
  if (!aiDateStr || typeof aiDateStr !== 'string') {
    return formatWibTimestamp(now);
  }
  const parsed = parseDateStringWib(aiDateStr);
  if (!parsed) {
    return formatWibTimestamp(now);
  }
  const hasExplicitTime = /[T\s]\d{2}:\d{2}/.test(aiDateStr);
  if (!hasExplicitTime) {
    return `${parsed.dateOnly} ${pad2(nowParts.hour)}:${pad2(nowParts.minute)}:${pad2(nowParts.second)}`;
  }
  return parsed.timestamp;
}

const SPLIT_RECEIPT_CAPTION_PATTERN =
  /\b(pisah(?:kan)?|dipecah|pecah(?:kan)?|per\s*item|per\s*struk|satu[- ]per[- ]satu|masing[- ]masing|(?!(?:0|1)\b)\d+\s*struk|(?:beberapa|dua|tiga|empat|lima)\s*struk)\b/i;
const RECEIPT_FEE_NOTE_PATTERN =
  /\b(?:biaya\s*(?:pengiriman|kirim|ongkir|layanan|admin|administrasi|aplikasi|kemasan|pengemasan|packing|penanganan|tambahan|lain(?:-lain)?)|ongkos\s*kirim|ongkir|packing\s*fee|service\s*(?:fee|charge)|delivery\s*fee|platform\s*fee)\b|^(?:ppn|pajak|tax)\b/i;
const RECEIPT_TOTAL_NOTE_PATTERN =
  /^(?:total\s*(?:bayar|pembayaran|tagihan|belanja|pesanan|keseluruhan|akhir)|grand\s*total|paid)$/i;
const RECEIPT_SUBTOTAL_NOTE_PATTERN = /^sub\s*-?\s*total\b/i;

function shouldSplitReceiptItems(captionText = '') {
  return SPLIT_RECEIPT_CAPTION_PATTERN.test(String(captionText || '').trim());
}

function getParsedReceiptTotal(parsedData = {}) {
  if (!parsedData || typeof parsedData !== 'object') return null;
  const raw =
    parsedData.receipt_total ??
    parsedData.grand_total ??
    parsedData.total_amount ??
    parsedData.total_paid;
  return normalizeAmount(raw);
}

/**
 * Memastikan 1 foto struk secara default dicatat sebagai 1 transaksi tunggal (Grand Total),
 * kecuali jika user secara eksplisit meminta pemisahan item di caption.
 */
function consolidateReceiptTransactions({ validTransactions = [], parsedData = {}, captionText = '' } = {}) {
  if (!Array.isArray(validTransactions) || validTransactions.length === 0) {
    return [];
  }
  if (shouldSplitReceiptItems(captionText)) {
    return validTransactions;
  }

  const receiptTotal = getParsedReceiptTotal(parsedData);

  if (validTransactions.length === 1) {
    const single = validTransactions[0];
    if (receiptTotal && receiptTotal !== single.amount) {
      return [{ ...single, amount: receiptTotal }];
    }
    return validTransactions;
  }

  const totalLineItems = validTransactions.filter((t) => RECEIPT_TOTAL_NOTE_PATTERN.test(String(t.note || '').trim()));
  const detailItems = validTransactions.filter(
    (t) =>
      !RECEIPT_TOTAL_NOTE_PATTERN.test(String(t.note || '').trim()) &&
      !RECEIPT_SUBTOTAL_NOTE_PATTERN.test(String(t.note || '').trim())
  );
  const nonFeeItems = detailItems.filter((t) => !RECEIPT_FEE_NOTE_PATTERN.test(String(t.note || '').trim()));

  let consolidatedAmount = receiptTotal;
  if (!consolidatedAmount && totalLineItems.length > 0) {
    consolidatedAmount = totalLineItems[totalLineItems.length - 1].amount;
  }
  if (!consolidatedAmount) {
    const sumSource = detailItems.length > 0 ? detailItems : validTransactions;
    const sum = sumSource.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
    consolidatedAmount = Math.round(sum * 100) / 100;
  }

  let incomeSum = 0;
  let expenseSum = 0;
  const typeSource = detailItems.length > 0 ? detailItems : validTransactions;
  for (const tx of typeSource) {
    if (tx.type === 'pemasukan') {
      incomeSum += Number(tx.amount) || 0;
    } else {
      expenseSum += Number(tx.amount) || 0;
    }
  }
  const consolidatedType = incomeSum > expenseSum ? 'pemasukan' : 'pengeluaran';

  const categorySource =
    nonFeeItems.length > 0
      ? nonFeeItems
      : detailItems.length > 0
        ? detailItems
        : validTransactions;
  const catTotals = new Map();
  for (const tx of categorySource) {
    const cat = normalizeCategory(tx.category, consolidatedType);
    catTotals.set(cat, (catTotals.get(cat) || 0) + (Number(tx.amount) || 0));
  }

  const specificCats = [...catTotals.entries()].filter(([cat]) => cat !== 'Lainnya');
  const rankedCats = (specificCats.length > 0 ? specificCats : [...catTotals.entries()]).sort(
    (a, b) => b[1] - a[1]
  );
  const consolidatedCategory = rankedCats.length > 0 ? rankedCats[0][0] : 'Lainnya';

  const noteSource =
    nonFeeItems.length > 0
      ? nonFeeItems
      : detailItems.length > 0
        ? detailItems
        : validTransactions;
  const uniqueNotes = [];
  const seenNoteKeys = new Set();
  for (const tx of noteSource) {
    const cleanNote = String(tx.note || '').trim();
    if (!cleanNote) continue;
    const normKey = cleanNote.toLowerCase();
    if (!seenNoteKeys.has(normKey)) {
      seenNoteKeys.add(normKey);
      uniqueNotes.push(cleanNote);
    }
  }

  const MAX_NOTE_ITEMS = 4;
  let consolidatedNote = 'Scan Struk Otomatis';
  if (uniqueNotes.length > MAX_NOTE_ITEMS) {
    consolidatedNote = `${uniqueNotes.slice(0, MAX_NOTE_ITEMS).join(', ')} (+${uniqueNotes.length - MAX_NOTE_ITEMS} item lainnya)`;
  } else if (uniqueNotes.length > 0) {
    consolidatedNote = uniqueNotes.join(', ');
  }

  return [
    {
      amount: consolidatedAmount,
      type: consolidatedType,
      category: consolidatedCategory,
      date: validTransactions[0].date,
      note: consolidatedNote,
    },
  ];
}

function escapeUnescapedNewlinesInJsonStrings(str) {
  let out = '';
  let inString = false;
  let escaped = false;

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }
    if (ch === '\\' && inString) {
      out += ch;
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      out += ch;
      continue;
    }
    if (inString && ch === '\n') {
      out += '\\n';
      continue;
    }
    if (inString && ch === '\r') {
      continue;
    }
    if (inString && ch === '\t') {
      out += '\\t';
      continue;
    }
    out += ch;
  }

  return out;
}

function stripTrailingJsonCommas(str) {
  let out = '';
  let inString = false;
  let escaped = false;

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }
    if (ch === '\\' && inString) {
      out += ch;
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      out += ch;
      continue;
    }
    if (!inString && ch === ',') {
      let j = i + 1;
      while (j < str.length && /\s/.test(str[j])) j++;
      if (j < str.length && (str[j] === '}' || str[j] === ']')) {
        continue;
      }
    }
    out += ch;
  }

  return out;
}

function tryParseJsonCandidate(candidate) {
  const attempts = [
    candidate,
    stripTrailingJsonCommas(candidate),
    escapeUnescapedNewlinesInJsonStrings(candidate),
    stripTrailingJsonCommas(escapeUnescapedNewlinesInJsonStrings(candidate)),
  ];
  for (const text of attempts) {
    try {
      return JSON.parse(text);
    } catch (_) {
      // Lanjut ke variasi berikutnya
    }
  }
  return null;
}

/**
 * Meng-parse JSON dari output Gemini dengan beberapa lapisan fallback yang aman.
 */
function extractJsonFromAiResponse(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    return null;
  }

  const stripped = rawText
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();

  const directParsed = tryParseJsonCandidate(stripped);
  if (directParsed !== null) {
    if (Array.isArray(directParsed)) {
      return { action: 'record', transactions: directParsed };
    }
    return directParsed;
  }

  const firstBrace = stripped.indexOf('{');
  const lastBrace = stripped.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    const candidate = stripped.slice(firstBrace, lastBrace + 1);
    const sliceParsed = tryParseJsonCandidate(candidate);
    if (sliceParsed !== null) {
      return sliceParsed;
    }
  }

  const firstBracket = stripped.indexOf('[');
  const lastBracket = stripped.lastIndexOf(']');
  if (firstBracket !== -1 && lastBracket > firstBracket && (firstBrace === -1 || firstBracket < firstBrace)) {
    const arrCandidate = stripped.slice(firstBracket, lastBracket + 1);
    const arrParsed = tryParseJsonCandidate(arrCandidate);
    if (Array.isArray(arrParsed)) {
      return { action: 'record', transactions: arrParsed };
    }
  }

  const looksLikeBrokenJson = stripped.startsWith('{') || /"(?:action|transactions|summary_query|amount)"\s*:/.test(stripped);
  if (!looksLikeBrokenJson) {
    return {
      action: 'chat',
      reply: stripped,
      transactions: [],
      summary_query: null,
    };
  }

  return null;
}

const QUESTION_OR_REPORT_PATTERN = /\?|\b(berapa|rekap|laporan|rincian|detail lengkap|ringkasan|cek saldo|saldo saya|total semua|semua waktu|kenapa|mengapa|bagaimana|gimana|kok bisa|analisa|analisis|evaluasi|tips|saran|hapus|edit|ubah|ganti|batalkan|daftar transaksi|list transaksi|dari tanggal|sampai sekarang)\b/i;

function extractMoneyMatchFromClause(clause) {
  const input = String(clause || '');
  const candidates = [];

  // 1. Angka dengan satuan jelas: 25rb, 25k, 1.5jt, 1,5 juta
  const unitRe = /(?:^|[\s:(\-/])(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d{1,2})?)\s*(rb|ribu|k|jt|juta)\b/gi;
  let m;
  while ((m = unitRe.exec(input)) !== null) {
    const base = parseUnsignedNumericToken(m[1], true);
    if (!base) continue;
    const unit = m[2].toLowerCase();
    const mult = unit === 'jt' || unit === 'juta' ? 1000000 : 1000;
    const amount = Math.round(base * mult);
    if (amount > 0) {
      candidates.push({ amount, priority: 3, index: m.index, raw: m[0].trim() });
    }
  }

  // 2. Prefix Rp eksplisit: Rp 90.320, Rp90320, Rp. 25,000
  const rpRe = /(?:^|[\s:(\-/])(rp\.?\s*(\d{1,3}(?:[.,]\d{3})+|\d{3,9}))\b/gi;
  while ((m = rpRe.exec(input)) !== null) {
    const amount = parseUnsignedNumericToken(m[2], false);
    if (amount && amount > 0) {
      candidates.push({ amount, priority: 3, index: m.index, raw: m[1].trim() });
    }
  }

  // 3. Angka ribuan bertitik: 25.000, 127.150, 1.500.000
  const thousandRe = /(?:^|[\s:(\-/])(\d{1,3}(?:\.\d{3})+)(?=$|[\s).,;!\-])/g;
  while ((m = thousandRe.exec(input)) !== null) {
    const amount = parseUnsignedNumericToken(m[1], false);
    if (amount && amount >= 100) {
      candidates.push({ amount, priority: 2, index: m.index, raw: m[1].trim() });
    }
  }

  // 4. Angka polos >= 500 (minimal 3-9 digit, bukan diawali 0, bukan tahun, bukan ID pesanan)
  if (candidates.length === 0) {
    const bareRe = /(?:^|[\s:(\-/])([1-9]\d{2,8})(?=$|[\s).,;!\-])/g;
    while ((m = bareRe.exec(input)) !== null) {
      const token = m[1];
      const val = Number(token);
      if (!Number.isFinite(val) || val < 500) continue;
      const before = input.slice(Math.max(0, m.index - 24), m.index + 1);
      const after = input.slice(m.index + m[0].length, m.index + m[0].length + 12);
      if (/#\s*$/.test(before) || /\b(?:no|nomor|order|resi|kode|wa|hp|rt|rw|jam|pukul)\s*[:.]?\s*$/i.test(before)) {
        continue;
      }
      if (val >= 1900 && val <= 2100 && /(?:tgl|tanggal|thn|tahun|jan|feb|mar|apr|mei|jun|jul|agu|agt|sep|okt|nov|des|\/|-)\s*$/i.test(before)) {
        continue;
      }
      if (/^\s*(?:x|pcs|porsi|cup|botol|item|buah|lembar)\b/i.test(after)) {
        continue;
      }
      candidates.push({ amount: val, priority: 1, index: m.index, raw: token });
    }
  }

  if (candidates.length === 0) return null;

  const maxPriority = Math.max(...candidates.map((c) => c.priority));
  const bestTier = candidates.filter((c) => c.priority === maxPriority);
  return bestTier[bestTier.length - 1];
}

function inferCategoryAndTypeFallback(clause) {
  const text = String(clause || '');
  const hasIncomeCue = /\b(gaji|gajian|bonus|thr|pemasukan|income|masuk|terima|dapat|dapet|diterima|transfer masuk|dana masuk|cashback|refund|komisi|omzet|kiriman|dikasih|dibayar)\b/i.test(text);
  const hasExpenseCue = /\b(beli|bayar|jajan|makan|minum|ongkir|parkir|bensin|pesan|order|checkout|belanja|tagihan|pengeluaran|keluar)\b/i.test(text);

  let type = 'pengeluaran';
  if (hasIncomeCue && !/\b(beli|bayar|jajan|belanja|pengeluaran|checkout)\b/i.test(text)) {
    type = 'pemasukan';
  } else if (hasExpenseCue) {
    type = 'pengeluaran';
  }

  let category = null;
  for (const rule of FALLBACK_CATEGORY_KEYWORDS) {
    if (rule.pattern.test(text)) {
      category = rule.category;
      if (rule.type && !hasExpenseCue) {
        type = rule.type;
      }
      break;
    }
  }

  if (!category) {
    category = 'Lainnya';
  }

  return { type, category };
}

function cleanFallbackNote(clause, matchedRaw) {
  let note = String(clause || '').trim();
  if (matchedRaw) {
    const escaped = matchedRaw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    note = note.replace(new RegExp(`(?:^|\\s)${escaped}(?=\\s|$)`, 'i'), ' ');
  }
  note = note
    .replace(/\b(?:kemarin|hari ini|tadi|barusan)\b/gi, ' ')
    .replace(/^[\s\-:,•*]+|[\s\-:,]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!note || note.length < 2) {
    note = String(clause || '').trim();
  }
  return note.charAt(0).toUpperCase() + note.slice(1);
}

/**
 * Parser fallback deterministik untuk teks transaksi berbahasa Indonesia jika AI gagal/rate-limit.
 */
function parseTransactionsFallback(text, now = new Date()) {
  const raw = String(text || '').trim();
  if (!raw || raw.startsWith('/')) return [];
  if (QUESTION_OR_REPORT_PATTERN.test(raw)) return [];

  // Pecah baris atau titik koma terlebih dahulu
  const primaryParts = raw
    .split(/\r?\n|;+/)
    .map((p) => p.trim())
    .filter(Boolean);

  // Pecah "dan" / koma hanya bila kedua sisi memiliki nominal jelas
  const clauses = [];
  for (const part of primaryParts) {
    const subParts = part.split(/\s+(?:dan|&)\s+|,\s+/i).map((s) => s.trim()).filter(Boolean);
    if (subParts.length > 1 && subParts.every((s) => Boolean(extractMoneyMatchFromClause(s)))) {
      clauses.push(...subParts);
    } else {
      clauses.push(part);
    }
  }

  const results = [];
  for (const clause of clauses) {
    const money = extractMoneyMatchFromClause(clause);
    if (!money || !money.amount) continue;

    const { type, category } = inferCategoryAndTypeFallback(clause);
    let dateHint = null;
    if (/\bkemarin\b/i.test(clause)) {
      dateHint = formatWibDateOnly(new Date(now.getTime() - 24 * 60 * 60 * 1000));
    }
    const txDate = resolveTransactionTimestamp(dateHint, now);
    const note = cleanFallbackNote(clause, money.raw);

    results.push({
      amount: money.amount,
      type,
      category: normalizeCategory(category, type),
      date: txDate,
      note,
    });
  }

  return results;
}

/**
 * Memecah pesan panjang agar selalu di bawah batas 4096 karakter Telegram.
 */
function splitTelegramMessage(text, maxLen = MAX_TELEGRAM_MESSAGE_LENGTH) {
  const input = String(text || '');
  if (input.length <= maxLen) return [input];

  const lines = input.split('\n');
  const chunks = [];
  let current = '';

  for (const line of lines) {
    const candidate = current ? `${current}\n${line}` : line;
    if (candidate.length <= maxLen) {
      current = candidate;
    } else {
      if (current) {
        chunks.push(current);
        current = '';
      }
      if (line.length > maxLen) {
        for (let i = 0; i < line.length; i += maxLen) {
          chunks.push(line.slice(i, i + maxLen));
        }
      } else {
        current = line;
      }
    }
  }

  if (current) {
    chunks.push(current);
  }

  return chunks;
}

async function sendSafeMessage(bot, chatId, text, options = {}) {
  try {
    return await bot.sendMessage(chatId, text, options);
  } catch (err) {
    const errMsg = String(err?.message || err || '');
    const hasParseMode = Boolean(options && options.parse_mode);
    const hasReply = Boolean(options && options.reply_to_message_id);

    if (hasReply && /repl|message to be replied not found/i.test(errMsg)) {
      const noReplyOpts = { ...options };
      delete noReplyOpts.reply_to_message_id;
      return await sendSafeMessage(bot, chatId, text, noReplyOpts);
    }

    if (hasParseMode) {
      const noParseOpts = { ...options };
      delete noParseOpts.parse_mode;
      try {
        return await bot.sendMessage(chatId, text, noParseOpts);
      } catch (err2) {
        if (hasReply) {
          const plainOpts = { ...noParseOpts };
          delete plainOpts.reply_to_message_id;
          return await bot.sendMessage(chatId, text, plainOpts);
        }
        throw err2;
      }
    }

    if (hasReply) {
      const noReplyOpts = { ...options };
      delete noReplyOpts.reply_to_message_id;
      return await bot.sendMessage(chatId, text, noReplyOpts);
    }

    throw err;
  }
}

async function sendLongMessage(bot, chatId, text, options = {}) {
  const chunks = splitTelegramMessage(text);
  let lastResult = null;
  for (let i = 0; i < chunks.length; i++) {
    const chunkOpts = i === 0 ? options : { ...options };
    if (i > 0 && chunkOpts.reply_to_message_id) {
      delete chunkOpts.reply_to_message_id;
    }
    lastResult = await sendSafeMessage(bot, chatId, chunks[i], chunkOpts);
  }
  return lastResult;
}

function normalizeTransactionRecord(docId, data = {}) {
  const parsedDate = parseDateStringWib(data.date);
  return {
    id: docId,
    amount: Number(data.amount) || 0,
    type: normalizeTransactionType(data.type),
    category: String(data.category || 'Lainnya'),
    date: parsedDate ? parsedDate.timestamp : String(data.date || ''),
    dateOnly: parsedDate ? parsedDate.dateOnly : '',
    sortKey: parsedDate ? parsedDate.sortKey : 0,
    note: data.note ? String(data.note) : '',
    image_path: data.image_path || null,
    created_at: data.created_at || '',
  };
}

/**
 * Mengambil seluruh transaksi user dari Firestore dan menormalkan struktur & urutannya.
 */
async function fetchUserTransactions(db, uid) {
  const ref = db.collection('users').doc(uid).collection('transactions');
  const snapshot = await ref.get();
  const items = [];

  snapshot.forEach((doc) => {
    items.push(normalizeTransactionRecord(doc.id, doc.data() || {}));
  });

  items.sort((a, b) => b.sortKey - a.sortKey);
  return items;
}

function filterTransactions(transactions, { startDate = null, endDate = null, type = 'all', category = null } = {}) {
  const normType = type && type !== 'all' ? normalizeTransactionType(type) : 'all';
  const normCat = category ? String(category).trim().toLowerCase() : null;

  return transactions.filter((tx) => {
    if (normType !== 'all' && tx.type !== normType) {
      return false;
    }
    if (normCat && tx.category.toLowerCase() !== normCat) {
      return false;
    }
    if (startDate && (!tx.dateOnly || tx.dateOnly < startDate)) {
      return false;
    }
    if (endDate && (!tx.dateOnly || tx.dateOnly > endDate)) {
      return false;
    }
    return true;
  });
}

function computeTotals(transactions) {
  let totalIncome = 0;
  let totalExpense = 0;
  const byCategoryIncome = {};
  const byCategoryExpense = {};

  for (const tx of transactions) {
    const amt = Number(tx.amount) || 0;
    if (tx.type === 'pemasukan') {
      totalIncome += amt;
      byCategoryIncome[tx.category] = (byCategoryIncome[tx.category] || 0) + amt;
    } else {
      totalExpense += amt;
      byCategoryExpense[tx.category] = (byCategoryExpense[tx.category] || 0) + amt;
    }
  }

  return {
    totalIncome,
    totalExpense,
    balance: totalIncome - totalExpense,
    count: transactions.length,
    byCategoryIncome,
    byCategoryExpense,
  };
}

function formatMonthlySummaryFooter(allTransactions, now = new Date()) {
  const nowParts = getWibDateParts(now);
  const { startDate, endDate } = getCurrentWibMonthRange(now);
  const monthTxs = filterTransactions(allTransactions, { startDate, endDate });
  const monthTotals = computeTotals(monthTxs);
  const allTimeTotals = computeTotals(allTransactions);
  const monthLabel = `${MONTHS_FULL_ID[nowParts.month - 1]} ${nowParts.year}`;

  return (
    `\n\n──────────────\n` +
    `📅 *Bulan Ini (${escapeMarkdown(monthLabel)}):*\n` +
    `🔴 Pengeluaran: ${formatRupiah(monthTotals.totalExpense)}\n` +
    `🟢 Pemasukan: ${formatRupiah(monthTotals.totalIncome)}\n` +
    `💵 Selisih: ${formatRupiah(monthTotals.balance)}\n\n` +
    `💰 *Total Saldo (Semua Waktu):* ${formatRupiah(allTimeTotals.balance)}`
  );
}

function formatGroupedTxList(items) {
  const groups = new Map();
  for (const tx of items) {
    const key = tx.dateOnly || 'Tanggal Tidak Diketahui';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(tx);
  }

  const sections = [];
  for (const [dateKey, txs] of groups.entries()) {
    const header = `📅 *${escapeMarkdown(formatIndonesianDate(dateKey))}*`;
    const lines = txs.map((tx) => {
      const time = formatIndonesianTime(tx.date);
      const timePrefix = time ? `${time} • ` : '';
      const noteText = tx.note ? ` - ${escapeMarkdown(tx.note)}` : '';
      return `💬 ${timePrefix}${formatRupiah(tx.amount)} (${escapeMarkdown(tx.category)})${noteText}`;
    });
    sections.push(`${header}\n${lines.join('\n')}`);
  }
  return sections.join('\n\n');
}

function formatCategorySummary(byCategory) {
  const entries = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) return '';
  return entries
    .map(([cat, total]) => `• ${escapeMarkdown(cat)}: ${formatRupiah(total)}`)
    .join('\n');
}

function formatFinancialReport({
  transactions,
  periodTotals,
  allTimeTotals,
  startDate,
  endDate,
  type = 'all',
  category = null,
  detailLevel = 'detailed',
}) {
  const parts = [];
  const periodText = !startDate && !endDate
    ? 'Semua Waktu'
    : `${startDate ? formatIndonesianDate(startDate) : 'Awal'} – ${endDate ? formatIndonesianDate(endDate) : 'Sekarang'}`;

  let title = '📊 *LAPORAN KEUANGAN*';
  if (type === 'pemasukan') title = '🟢 *LAPORAN PEMASUKAN*';
  if (type === 'pengeluaran') title = '🔴 *LAPORAN PENGELUARAN*';

  let headerMeta = `${title}\n🗓️ Periode: ${escapeMarkdown(periodText)}`;
  if (category) {
    headerMeta += `\n📁 Kategori: ${escapeMarkdown(category)}`;
  }
  parts.push(headerMeta);

  if (transactions.length === 0) {
    parts.push('Tidak ada transaksi tercatat pada periode ini.');
  } else if (detailLevel === 'detailed') {
    const incomes = transactions.filter((t) => t.type === 'pemasukan');
    const expenses = transactions.filter((t) => t.type === 'pengeluaran');

    if (incomes.length > 0 && type !== 'pengeluaran') {
      parts.push(`*🟢 PEMASUKAN (${incomes.length} transaksi)*\n\n${formatGroupedTxList(incomes)}`);
    }

    if (expenses.length > 0 && type !== 'pemasukan') {
      parts.push(`*🔴 PENGELUARAN (${expenses.length} transaksi)*\n\n${formatGroupedTxList(expenses)}`);
    }
  } else {
    const expCat = formatCategorySummary(periodTotals.byCategoryExpense);
    const incCat = formatCategorySummary(periodTotals.byCategoryIncome);
    if (incCat && type !== 'pengeluaran') {
      parts.push(`*🟢 Rincian Pemasukan per Kategori:*\n${incCat}`);
    }
    if (expCat && type !== 'pemasukan') {
      parts.push(`*🔴 Rincian Pengeluaran per Kategori:*\n${expCat}`);
    }
  }

  let summaryBlock = `📊 *RINGKASAN PERIODE INI (${periodTotals.count} transaksi)*\n`;
  if (type !== 'pengeluaran') {
    summaryBlock += `🟢 Total Pemasukan: ${formatRupiah(periodTotals.totalIncome)}\n`;
  }
  if (type !== 'pemasukan') {
    summaryBlock += `🔴 Total Pengeluaran: ${formatRupiah(periodTotals.totalExpense)}\n`;
  }
  if (type === 'all') {
    summaryBlock += `💵 Selisih Periode: ${formatRupiah(periodTotals.balance)}\n`;
  }
  summaryBlock += `\n🏦 *Total Saldo Keseluruhan (Semua Waktu):* ${formatRupiah(allTimeTotals.balance)}`;

  parts.push(summaryBlock);

  return parts.join('\n\n──────────────\n\n');
}

function buildAiFinancialContext(
  allTransactions,
  now = new Date(),
  { includeSamples = true, maxSamples = 30 } = {}
) {
  const nowParts = getWibDateParts(now);
  const { startDate: monthStart, endDate: monthEnd } = getCurrentWibMonthRange(now);
  const allTotals = computeTotals(allTransactions);
  const monthTxs = filterTransactions(allTransactions, { startDate: monthStart, endDate: monthEnd });
  const monthTotals = computeTotals(monthTxs);

  const monthName = `${MONTHS_FULL_ID[nowParts.month - 1]} ${nowParts.year}`;
  const todayLabel = `${DAYS_ID[nowParts.dayOfWeek]}, ${nowParts.day} ${MONTHS_SHORT_ID[nowParts.month - 1]} ${nowParts.year} ${pad2(nowParts.hour)}:${pad2(nowParts.minute)} WIB`;

  let ctx = `WAKTU SAAT INI (WIB): ${todayLabel} (Tanggal ISO: ${formatWibDateOnly(now)})\n\n`;
  ctx += `RINGKASAN RESMI DATABASE (DIHITUNG LANGSUNG OLEH SISTEM DARI SELURUH ${allTotals.count} TRANSAKSI):\n`;
  ctx += `- Total Saldo Keseluruhan (Semua Waktu): ${formatRupiah(allTotals.balance)} (Pemasukan: ${formatRupiah(allTotals.totalIncome)}, Pengeluaran: ${formatRupiah(allTotals.totalExpense)})\n`;
  ctx += `- Ringkasan Bulan ${monthName} (${monthTotals.count} transaksi):\n`;
  ctx += `  * Pemasukan Bulan Ini: ${formatRupiah(monthTotals.totalIncome)}\n`;
  ctx += `  * Pengeluaran Bulan Ini: ${formatRupiah(monthTotals.totalExpense)}\n`;
  ctx += `  * Selisih Bulan Ini: ${formatRupiah(monthTotals.balance)}\n`;

  const expCats = Object.entries(monthTotals.byCategoryExpense).sort((a, b) => b[1] - a[1]);
  if (expCats.length > 0) {
    ctx += `- Pengeluaran per Kategori Bulan Ini: ${expCats.map(([k, v]) => `${k} ${formatRupiah(v)}`).join(', ')}\n`;
  }

  if (includeSamples && maxSamples > 0) {
    const contextTxs = (monthTxs.length > 0 ? monthTxs : allTransactions).slice(0, maxSamples);
    if (contextTxs.length > 0) {
      ctx += `\nSAMPEL RIWAYAT TRANSAKSI (${contextTxs.length} transaksi terbaru${monthTxs.length > 0 ? ' bulan ini' : ''}):\n`;
      for (const tx of contextTxs) {
        const dateStr = tx.date ? `${formatIndonesianDate(tx.date)} ${formatIndonesianTime(tx.date)}`.trim() : '-';
        ctx += `- [${dateStr}] ${tx.type}: ${formatRupiah(tx.amount)} (${tx.category})${tx.note ? ` - ${tx.note}` : ''}\n`;
      }
    }
  }

  return ctx;
}

async function uploadReceiptToSupabase({ fetchImpl, supabaseUrl, supabaseKey, uid, buffer, mimeType = 'image/jpeg' }) {
  if (!supabaseUrl || !supabaseKey || !buffer) return null;
  const cleanUrl = supabaseUrl.replace(/\/+$/, '');
  const ext = mimeType.includes('png') ? 'png' : 'jpg';
  const uniqueSuffix = Math.random().toString(36).slice(2, 7);
  const fileName = `receipt_${Date.now()}_${uniqueSuffix}.${ext}`;
  const storagePath = `${uid}/receipts/${fileName}`;
  const uploadUrl = `${cleanUrl}/storage/v1/object/receipts/${storagePath}`;

  const uploadResponse = await withTimeout(
    fetchImpl(uploadUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${supabaseKey}`,
        apikey: supabaseKey,
        'Content-Type': mimeType,
      },
      body: buffer,
    }),
    DEFAULT_FETCH_TIMEOUT_MS,
    'Upload foto struk ke Supabase timeout'
  );

  if (uploadResponse.ok) {
    return `${cleanUrl}/storage/v1/object/public/receipts/${storagePath}`;
  }
  return null;
}

function extractResponseTextSafely(result) {
  const candidate = result?.response?.candidates?.[0];
  const blockReason = result?.response?.promptFeedback?.blockReason;
  if (blockReason === 'SAFETY' || candidate?.finishReason === 'SAFETY') {
    return '__SAFETY_BLOCKED__';
  }
  try {
    return result.response.text();
  } catch (err) {
    if (/safety|blocked/i.test(String(err?.message))) {
      return '__SAFETY_BLOCKED__';
    }
    throw err;
  }
}

function mergeTransactionsById(baseTxs, extraTxs) {
  const map = new Map();
  for (const tx of baseTxs) {
    map.set(tx.id, tx);
  }
  for (const tx of extraTxs) {
    map.set(tx.id, tx);
  }
  return [...map.values()].sort((a, b) => b.sortKey - a.sortKey);
}

function createBotController({
  db,
  bot,
  model,
  adminFieldValue = null,
  fetchImpl = globalThis.fetch,
  env = process.env,
  nowFn = () => new Date(),
  sleepFn = defaultSleep,
  aiTotalBudgetMs = DEFAULT_AI_TOTAL_BUDGET_MS,
  aiAttemptTimeoutMs = DEFAULT_AI_ATTEMPT_TIMEOUT_MS,
  maxAiRetries = 3,
  logger = console,
}) {
  const chatHistoryQueues = new Map();

  async function getUserSession(chatId) {
    const doc = await db.collection('telegram_sessions').doc(String(chatId)).get();
    if (!doc.exists) return null;
    const data = doc.data() || {};
    if (!data.uid) return null;
    return {
      uid: data.uid,
      recentChat: Array.isArray(data.recent_chat) ? data.recent_chat : [],
    };
  }

  function appendChatHistory(chatId, userText, botText) {
    const key = String(chatId);
    const prev = chatHistoryQueues.get(key) || Promise.resolve();
    const next = prev
      .catch(() => {})
      .then(async () => {
        try {
          const session = await getUserSession(chatId);
          if (!session) return;
          const clip = (s, max = 300) => {
            const str = String(s || '').trim();
            return str.length > max ? `${str.slice(0, max)}...` : str;
          };
          const updated = [
            ...session.recentChat,
            { role: 'user', text: clip(userText, 250) },
            { role: 'bot', text: clip(botText, 350) },
          ].slice(-MAX_RECENT_CHAT_TURNS * 2);

          await db.collection('telegram_sessions').doc(key).set(
            { recent_chat: updated },
            { merge: true }
          );
        } catch (err) {
          logger.error('Failed saving recent_chat:', err);
        }
      });

    chatHistoryQueues.set(key, next);
    next.finally(() => {
      if (chatHistoryQueues.get(key) === next) {
        chatHistoryQueues.delete(key);
      }
    });
    return next;
  }

  async function claimUpdateId(chatId, updateId) {
    if (updateId === undefined || updateId === null) return true;
    try {
      const key = `${chatId}_${updateId}`;
      const docRef = db.collection('telegram_processed_updates').doc(key);
      if (typeof docRef.create === 'function') {
        await docRef.create({
          chat_id: String(chatId),
          update_id: updateId,
          created_at: formatWibTimestamp(nowFn()),
        });
      } else {
        const snap = await docRef.get();
        if (snap.exists) return false;
        await docRef.set({ chat_id: String(chatId), update_id: updateId });
      }
      return true;
    } catch (err) {
      if (err && (err.code === 6 || /already exists/i.test(String(err.message)))) {
        return false;
      }
      logger.error('claimUpdateId warning:', err);
      return true;
    }
  }

  async function tryDeleteMessage(chatId, messageId) {
    if (!messageId || typeof bot.deleteMessage !== 'function') return;
    try {
      await bot.deleteMessage(chatId, messageId);
    } catch (_) {
      // Abaikan jika gagal hapus status message
    }
  }

  async function callModelResilient(input, { budgetMs = aiTotalBudgetMs } = {}) {
    if (!model || typeof model.generateContent !== 'function') {
      throw new Error('Model AI tidak terkonfigurasi.');
    }

    if (model._hasInternalFallback) {
      return await model.generateContent(input, {
        sleepFn,
        totalBudgetMs: budgetMs,
        attemptTimeoutMs: aiAttemptTimeoutMs,
        logger,
      });
    }

    let lastErr = null;
    for (let attempt = 1; attempt <= maxAiRetries; attempt++) {
      try {
        return await withTimeout(
          model.generateContent(input),
          aiAttemptTimeoutMs,
          'AI timeout'
        );
      } catch (err) {
        lastErr = err;
        if (isFatalGeminiAuthError(err) || attempt === maxAiRetries) {
          throw err;
        }
        const delayMs = 450 * attempt + Math.floor(Math.random() * 250);
        await sleepFn(delayMs);
      }
    }
    throw lastErr;
  }

  async function downloadTelegramImageWithRetry(fileId, imageDoc) {
    let lastErr = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const fileLink = await withTimeout(
          bot.getFileLink(fileId),
          DEFAULT_FETCH_TIMEOUT_MS,
          'Telegram getFileLink timeout'
        );
        const imageResp = await withTimeout(
          fetchImpl(fileLink),
          DEFAULT_FETCH_TIMEOUT_MS,
          'Download foto Telegram timeout'
        );
        if (!imageResp.ok) {
          const httpErr = new Error(`Gagal mengunduh foto dari Telegram (${imageResp.status})`);
          httpErr.status = imageResp.status;
          throw httpErr;
        }

        let mimeType = 'image/jpeg';
        const contentType = imageResp.headers?.get?.('content-type');
        if (contentType && contentType.startsWith('image/')) {
          mimeType = contentType.split(';')[0].trim();
        } else if (imageDoc && imageDoc.mime_type) {
          mimeType = imageDoc.mime_type;
        } else if (String(fileLink).toLowerCase().endsWith('.png')) {
          mimeType = 'image/png';
        }

        const arrayBuffer = await imageResp.arrayBuffer();
        return {
          buffer: Buffer.from(arrayBuffer),
          mimeType,
        };
      } catch (err) {
        lastErr = err;
        if (attempt < 3) {
          await sleepFn(400 * attempt);
        }
      }
    }
    throw lastErr || new Error('Gagal mengunduh foto dari Telegram.');
  }

  async function saveDocWithRetry(docRef, dataToSave) {
    let lastErr = null;
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        await docRef.set(dataToSave);
        return;
      } catch (err) {
        lastErr = err;
        if (attempt < 2) {
          await sleepFn(300);
        }
      }
    }
    throw lastErr;
  }

  async function recordAndReplyTransactions({
    chatId,
    uid,
    msg,
    statusMsg,
    validTransactions,
    allTxs,
    downloadedBuffer,
    downloadedMime,
    now,
    text,
    usedFallback = false,
  }) {
    let publicImageUrl = null;
    if (downloadedBuffer) {
      try {
        publicImageUrl = await uploadReceiptToSupabase({
          fetchImpl,
          supabaseUrl: env.SUPABASE_URL,
          supabaseKey: env.SUPABASE_ANON_KEY,
          uid,
          buffer: downloadedBuffer,
          mimeType: downloadedMime,
        });
      } catch (uploadErr) {
        logger.error('Supabase Upload Error:', uploadErr);
      }
    }

    const userTransactionsRef = db.collection('users').doc(uid).collection('transactions');
    const createdAt = formatWibTimestamp(now);
    const savedReplies = [];
    const savedNormalized = [];

    for (const tx of validTransactions) {
      const newTxRef = userTransactionsRef.doc();
      const docId = `${tx.type}_${newTxRef.id}`;
      const dataToSave = {
        id: docId,
        amount: tx.amount,
        type: tx.type,
        category: tx.category,
        date: tx.date,
        note: tx.note,
        image_path: publicImageUrl,
        created_at: createdAt,
      };

      await saveDocWithRetry(userTransactionsRef.doc(docId), dataToSave);
      savedNormalized.push(normalizeTransactionRecord(docId, dataToSave));

      const icon = tx.type === 'pemasukan' ? '🟢' : '🔴';
      savedReplies.push(
        `${icon} Tipe: ${tx.type}\n` +
        `💰 Nominal: ${formatRupiah(tx.amount)}\n` +
        `📁 Kategori: ${escapeMarkdown(tx.category)}\n` +
        `📅 Tanggal: ${escapeMarkdown(formatIndonesianDate(tx.date))} ${formatIndonesianTime(tx.date)}\n` +
        `📝 Catatan: ${escapeMarkdown(tx.note)}`
      );
    }

    let updatedAllTxs = mergeTransactionsById(allTxs, savedNormalized);
    try {
      const latestTxs = await fetchUserTransactions(db, uid);
      updatedAllTxs = mergeTransactionsById(latestTxs, savedNormalized);
    } catch (refreshErr) {
      logger.error('Refresh transactions after save warning:', refreshErr);
    }

    const monthlyFooter = formatMonthlySummaryFooter(updatedAllTxs, now);
    const fallbackNote = usedFallback
      ? '\n\n_(Dicatat via mode cadangan otomatis)_'
      : '';

    const headerAndItems =
      validTransactions.length === 1
        ? `✅ *Transaksi Berhasil Dicatat!*\n\n${savedReplies[0]}`
        : `✅ *${validTransactions.length} Transaksi Berhasil Dicatat!*\n\n${savedReplies.join('\n\n──────────────\n\n')}`;

    const finalReply = `${headerAndItems}${monthlyFooter}${fallbackNote}`;
    const replyOpts = msg.message_id
      ? { parse_mode: 'Markdown', reply_to_message_id: msg.message_id }
      : { parse_mode: 'Markdown' };

    await tryDeleteMessage(chatId, statusMsg?.message_id);
    await sendLongMessage(bot, chatId, finalReply, replyOpts);
    await appendChatHistory(chatId, text || '[Foto Struk]', `Mencatat ${validTransactions.length} transaksi.`);
  }

  function extractValidTransactions(parsedData, now, text) {
    let rawTxList = [];
    if (Array.isArray(parsedData.transactions) && parsedData.transactions.length > 0) {
      rawTxList = parsedData.transactions;
    } else if (parsedData.transaction_data && typeof parsedData.transaction_data === 'object') {
      rawTxList = [parsedData.transaction_data];
    } else if (parsedData.transaction && typeof parsedData.transaction === 'object') {
      rawTxList = [parsedData.transaction];
    } else if (parsedData.data && typeof parsedData.data === 'object' && !Array.isArray(parsedData.data)) {
      rawTxList = [parsedData.data];
    } else if (
      (parsedData.action === 'record' || parsedData.is_receipt === true) &&
      (parsedData.amount !== undefined ||
        parsedData.receipt_total !== undefined ||
        parsedData.grand_total !== undefined ||
        parsedData.total_amount !== undefined)
    ) {
      rawTxList = [
        {
          amount:
            parsedData.receipt_total ??
            parsedData.grand_total ??
            parsedData.total_amount ??
            parsedData.amount,
          type: parsedData.type,
          category: parsedData.category,
          date: parsedData.date,
          note: parsedData.note,
        },
      ];
    }

    const validTransactions = [];
    for (const item of rawTxList) {
      if (!item || typeof item !== 'object') continue;
      const amount = normalizeAmount(item.amount);
      if (!amount) continue;
      const txType = normalizeTransactionType(item.type);
      const category = normalizeCategory(item.category, txType);
      const txDate = resolveTransactionTimestamp(item.date, now);
      const note = String(item.note || '').trim() || (text ? text : 'Scan Struk Otomatis');
      validTransactions.push({ amount, type: txType, category, date: txDate, note });
    }
    return validTransactions;
  }

  function parseCommand(text) {
    const match = String(text || '').trim().match(/^\/([a-zA-Z0-9_]+)(?:@\S+)?(?:\s+([\s\S]*))?$/);
    if (!match) return null;
    return {
      command: match[1].toLowerCase(),
      arg: (match[2] || '').trim(),
    };
  }

  async function handleCommand(cmd, arg, msg) {
    const chatId = msg.chat.id;

    if (cmd === 'start' || cmd === 'help') {
      const firstName = escapeMarkdown(msg.from?.first_name || 'Teman');
      const welcomeMessage =
        `Halo ${firstName}! 👋 Saya adalah Bot *FinanceTracker*.\n\n` +
        `1️⃣ *Tautkan Akun:* \`/login_uid UID_KAMU\`\n` +
        `2️⃣ *Catat Transaksi:* Ketik natural (misal _"makan siang 25rb"_) atau kirim foto struk/bukti transfer.\n` +
        `3️⃣ *Laporan & Tanya AI:*\n` +
        `• \`/saldo\` — Cek total saldo keseluruhan\n` +
        `• \`/bulan_ini\` — Rekap lengkap transaksi bulan ini\n` +
        `• \`/export\` — Download semua riwayat dalam file CSV/Excel\n` +
        `• \`/reset_chat\` — Bersihkan memori percakapan AI\n` +
        `• \`/logout\` — Putuskan akun Telegram`;
      await sendSafeMessage(bot, chatId, welcomeMessage, { parse_mode: 'Markdown' });
      return;
    }

    if (cmd === 'login_uid') {
      if (!arg) {
        await sendSafeMessage(bot, chatId, '❌ Format salah. Gunakan: `/login_uid UID_KAMU`', { parse_mode: 'Markdown' });
        return;
      }
      const uid = arg.split(/\s+/)[0].trim();
      if (!uid || uid.includes('/')) {
        await sendSafeMessage(bot, chatId, '❌ UID tidak valid. Pastikan kamu mengcopy UID dengan benar.');
        return;
      }

      await sendSafeMessage(bot, chatId, '⏳ Memverifikasi UID...');
      const userDoc = await db.collection('users').doc(uid).get();
      if (!userDoc.exists) {
        await sendSafeMessage(bot, chatId, '❌ UID tidak ditemukan di database. Pastikan kamu mengcopy UID yang benar dari aplikasi.');
        return;
      }

      const userData = userDoc.data() || {};
      const loginAt = adminFieldValue ? adminFieldValue.serverTimestamp() : formatWibTimestamp(nowFn());
      await db.collection('telegram_sessions').doc(String(chatId)).set({
        uid,
        email: userData.email || 'Linked via UID',
        login_at: loginAt,
        recent_chat: [],
      });

      await sendSafeMessage(
        bot,
        chatId,
        `✅ Login Berhasil!\n\nSelamat datang, *${escapeMarkdown(userData.name || userData.email || 'Pengguna')}*.\nSekarang kamu bisa mencatat transaksi, foto struk, atau tanya ringkasan keuangan langsung dari sini.`,
        { parse_mode: 'Markdown' }
      );
      return;
    }

    if (cmd === 'logout') {
      await db.collection('telegram_sessions').doc(String(chatId)).delete();
      await sendSafeMessage(bot, chatId, '👋 Kamu telah berhasil logout dari bot Telegram.');
      return;
    }

    const session = await getUserSession(chatId);
    if (!session) {
      await sendSafeMessage(bot, chatId, '⚠️ Kamu belum menautkan akun! Silakan ketik: `/login_uid UID_KAMU`', { parse_mode: 'Markdown' });
      return;
    }

    if (cmd === 'reset_chat') {
      await db.collection('telegram_sessions').doc(String(chatId)).set({ recent_chat: [] }, { merge: true });
      await sendSafeMessage(bot, chatId, '🧹 Memori percakapan AI sudah dibersihkan.');
      return;
    }

    if (cmd === 'saldo') {
      await sendSafeMessage(bot, chatId, '⏳ Menghitung saldo dari database...');
      const allTxs = await fetchUserTransactions(db, session.uid);
      const totals = computeTotals(allTxs);
      const reply =
        `📊 *Ringkasan Keuanganmu (Semua Waktu):*\n\n` +
        `💰 *Total Saldo:* ${formatRupiah(totals.balance)}\n\n` +
        `🟢 Pemasukan: ${formatRupiah(totals.totalIncome)}\n` +
        `🔴 Pengeluaran: ${formatRupiah(totals.totalExpense)}\n` +
        `🧾 Total Transaksi: ${totals.count}`;
      await sendSafeMessage(bot, chatId, reply, { parse_mode: 'Markdown' });
      return;
    }

    if (cmd === 'bulan_ini' || cmd === 'rekap') {
      await sendSafeMessage(bot, chatId, '⏳ Mengambil rekap lengkap bulan ini...');
      const now = nowFn();
      const { startDate, endDate } = getCurrentWibMonthRange(now);
      const allTxs = await fetchUserTransactions(db, session.uid);
      const periodTxs = filterTransactions(allTxs, { startDate, endDate });
      const report = formatFinancialReport({
        transactions: periodTxs,
        periodTotals: computeTotals(periodTxs),
        allTimeTotals: computeTotals(allTxs),
        startDate,
        endDate,
        type: 'all',
        detailLevel: 'detailed',
      });
      await sendLongMessage(bot, chatId, report, { parse_mode: 'Markdown' });
      return;
    }

    if (cmd === 'export') {
      await sendSafeMessage(bot, chatId, '⏳ Sedang menyusun laporan Excel (CSV)...');
      const allTxs = await fetchUserTransactions(db, session.uid);
      if (allTxs.length === 0) {
        await sendSafeMessage(bot, chatId, '❌ Kamu belum memiliki riwayat transaksi.');
        return;
      }

      let csvString = 'Tanggal,Tipe,Kategori,Nominal,Catatan\n';
      for (const tx of allTxs) {
        csvString += [
          escapeCsvField(tx.date || '-'),
          escapeCsvField(tx.type || '-'),
          escapeCsvField(tx.category || '-'),
          tx.amount || 0,
          escapeCsvField(tx.note || '-'),
        ].join(',') + '\n';
      }

      const buffer = Buffer.from('\uFEFF' + csvString, 'utf-8');
      await bot.sendDocument(
        chatId,
        buffer,
        { caption: `📄 Laporan Riwayat Transaksimu (${allTxs.length} transaksi) siap di-download!` },
        { filename: 'Laporan_Keuangan.csv', contentType: 'text/csv' }
      );
      return;
    }
  }

  async function handleMessage(msg) {
    if (!msg || !msg.chat || !msg.chat.id) return;
    const chatId = msg.chat.id;
    const text = (msg.text || msg.caption || '').trim();

    const parsedCmd = parseCommand(text);
    if (parsedCmd) {
      try {
        await handleCommand(parsedCmd.command, parsedCmd.arg, msg);
      } catch (err) {
        logger.error('Command Error:', err);
        await sendSafeMessage(bot, chatId, '❌ Terjadi kesalahan saat memproses perintah.');
      }
      return;
    }

    const imageDoc =
      msg.document &&
      typeof msg.document.mime_type === 'string' &&
      msg.document.mime_type.startsWith('image/')
        ? msg.document
        : null;
    const hasImage = Boolean((msg.photo && msg.photo.length > 0) || imageDoc);

    if (!text && !hasImage) return;

    const session = await getUserSession(chatId);
    if (!session) {
      await sendSafeMessage(bot, chatId, '⚠️ Kamu belum menautkan akun! Silakan ketik: `/login_uid UID_KAMU`', { parse_mode: 'Markdown' });
      return;
    }

    if (typeof bot.sendChatAction === 'function') {
      bot.sendChatAction(chatId, 'typing').catch(() => {});
    }

    let statusMsg = null;
    try {
      const statusOpts = msg.message_id ? { reply_to_message_id: msg.message_id } : {};
      statusMsg = await sendSafeMessage(bot, chatId, '🤖 AI sedang memproses pesan...', statusOpts);
    } catch (_) {
      // Abaikan jika gagal kirim indikator status
    }

    const now = nowFn();
    let allTxs = [];
    let downloadedBuffer = null;
    let downloadedMime = 'image/jpeg';

    try {
      allTxs = await fetchUserTransactions(db, session.uid);

      // Jeda ringan antar foto dalam satu album agar tidak menabrak limit RPS Gemini secara bersamaan
      if (hasImage && msg.media_group_id) {
        const msgNum = Number(msg.message_id) || 0;
        const staggerMs = (msgNum % 4) * 650;
        if (staggerMs > 0) await sleepFn(staggerMs);
      }

      const financialContext = buildAiFinancialContext(allTxs, now, {
        includeSamples: !hasImage,
        maxSamples: hasImage ? 0 : 30,
      });

      let promptParts = `${financialContext}\n`;

      if (!hasImage && session.recentChat.length > 0) {
        promptParts += '\nRIWAYAT PERCAKAPAN TERAKHIR:\n';
        for (const turn of session.recentChat) {
          promptParts += `${turn.role === 'user' ? 'User' : 'Bot'}: ${turn.text}\n`;
        }
      }

      if (msg.reply_to_message) {
        const repliedText = (msg.reply_to_message.text || msg.reply_to_message.caption || '').trim();
        if (repliedText) {
          const clippedReply = repliedText.length > 1500 ? `${repliedText.slice(0, 1500)}...` : repliedText;
          promptParts += `\nPESAN YANG DI-REPLY USER:\n${clippedReply}\n`;
        }
      }

      promptParts += `\nPESAN DARI USER:\n${text || '(User mengirim foto tanpa caption)'}`;

      let aiRawText = '';

      if (hasImage) {
        const fileId = msg.photo && msg.photo.length > 0
          ? msg.photo[msg.photo.length - 1].file_id
          : imageDoc.file_id;
        const downloaded = await downloadTelegramImageWithRetry(fileId, imageDoc);
        downloadedBuffer = downloaded.buffer;
        downloadedMime = downloaded.mimeType;

        const splitRequested = shouldSplitReceiptItems(text);
        const receiptInstruction = splitRequested
          ? 'User meminta di caption untuk memisahkan item pada struk ini. Ekstrak sesuai permintaan caption tersebut.'
          : 'PENTING UNTUK FOTO STRUK: Catat keseluruhan struk menjadi TEPAT 1 transaksi tunggal di array "transactions" menggunakan nominal TOTAL AKHIR / GRAND TOTAL / PAID yang dibayar (sudah dikurangi voucher/diskon dan ditambah ongkir/pajak/biaya lainnya), serta isi "receipt_total" dengan angka total akhir tersebut. Jangan memecah rincian item menu atau ongkir/biaya layanan menjadi transaksi terpisah.';

        const imagePrompt =
          'Periksa gambar yang dikirim user beserta konteks di bawah. ' +
          'Jika gambar adalah struk/nota/invoice/bukti transfer yang sah, ekstrak data transaksinya (action="record", is_receipt=true). ' +
          `${receiptInstruction} ` +
          'Jika gambar BUKAN bukti transaksi keuangan (misal setup PC, selfie, benda biasa), wajib set action="chat", is_receipt=false, transactions=[].\n\n' +
          promptParts;

        const result = await callModelResilient([
          imagePrompt,
          { inlineData: { data: downloadedBuffer.toString('base64'), mimeType: downloadedMime } },
        ]);
        aiRawText = extractResponseTextSafely(result);
      } else {
        const result = await callModelResilient(promptParts);
        aiRawText = extractResponseTextSafely(result);
      }

      if (aiRawText === '__SAFETY_BLOCKED__') {
        const fallbackTxs = text ? parseTransactionsFallback(text, now) : [];
        if (fallbackTxs.length > 0) {
          await recordAndReplyTransactions({
            chatId,
            uid: session.uid,
            msg,
            statusMsg,
            validTransactions: fallbackTxs,
            allTxs,
            downloadedBuffer,
            downloadedMime,
            now,
            text,
            usedFallback: true,
          });
          return;
        }
        await tryDeleteMessage(chatId, statusMsg?.message_id);
        await sendSafeMessage(
          bot,
          chatId,
          '⚠️ Pesan tidak dapat diproses oleh filter keamanan AI. Silakan ulangi dengan kalimat yang lebih netral, atau gunakan /saldo dan /bulan_ini untuk melihat data langsung.'
        );
        return;
      }

      let parsedData = extractJsonFromAiResponse(aiRawText);

      // Re-prompt JSON repair 1x jika output AI terpotong / malformed JSON
      if ((!parsedData || typeof parsedData !== 'object') && aiRawText) {
        try {
          const repairPrompt =
            `Ubah respon berikut menjadi SATU objek JSON valid sesuai skema (action, is_receipt, receipt_total, reply, transactions) tanpa markdown atau teks tambahan.\n` +
            `Konten user: ${text || '[Foto Struk]'}\n` +
            `Respon sebelumnya:\n${String(aiRawText).slice(0, 1200)}`;
          const repairResult = await callModelResilient(repairPrompt, { budgetMs: 12000 });
          const repairText = extractResponseTextSafely(repairResult);
          if (repairText && repairText !== '__SAFETY_BLOCKED__') {
            parsedData = extractJsonFromAiResponse(repairText);
          }
        } catch (repairErr) {
          logger.error('JSON repair re-prompt failed:', repairErr?.message || repairErr);
        }
      }

      if (!parsedData || typeof parsedData !== 'object') {
        logger.log('Unparseable AI response:', aiRawText);
        const fallbackTxs = text ? parseTransactionsFallback(text, now) : [];
        if (fallbackTxs.length > 0) {
          await recordAndReplyTransactions({
            chatId,
            uid: session.uid,
            msg,
            statusMsg,
            validTransactions: fallbackTxs,
            allTxs,
            downloadedBuffer,
            downloadedMime,
            now,
            text,
            usedFallback: true,
          });
          return;
        }

        await tryDeleteMessage(chatId, statusMsg?.message_id);
        const failOpts = msg.message_id
          ? { parse_mode: 'Markdown', reply_to_message_id: msg.message_id }
          : { parse_mode: 'Markdown' };
        await sendSafeMessage(
          bot,
          chatId,
          '❌ Maaf, saya kurang menangkap maksud pesan itu. Coba tulis lebih singkat (misal: _"makan siang 25rb"_ atau _"rekap bulan ini"_) atau gunakan /bulan_ini.',
          failOpts
        );
        return;
      }

      if (parsedData.action === 'summary') {
        const query = parsedData.summary_query || {};
        const defaultRange = getCurrentWibMonthRange(now);
        const parsedStart = parseDateStringWib(query.start_date);
        const parsedEnd = parseDateStringWib(query.end_date);

        let startDate = null;
        let endDate = null;
        if (!query.all_time) {
          if (parsedStart) {
            startDate = parsedStart.dateOnly;
            endDate = parsedEnd ? parsedEnd.dateOnly : formatWibDateOnly(now);
          } else if (parsedEnd) {
            startDate = defaultRange.startDate;
            endDate = parsedEnd.dateOnly;
          } else {
            startDate = defaultRange.startDate;
            endDate = defaultRange.endDate;
          }
          if (startDate && endDate && startDate > endDate) {
            const tmp = startDate;
            startDate = endDate;
            endDate = tmp;
          }
        }

        const txType = query.type === 'pemasukan' || query.type === 'pengeluaran' ? query.type : 'all';
        const categoryFilter = query.category ? normalizeCategory(query.category, txType) : null;
        const detailLevel = query.detail_level === 'summary' ? 'summary' : 'detailed';

        const filtered = filterTransactions(allTxs, {
          startDate,
          endDate,
          type: txType,
          category: categoryFilter,
        });
        const report = formatFinancialReport({
          transactions: filtered,
          periodTotals: computeTotals(filtered),
          allTimeTotals: computeTotals(allTxs),
          startDate,
          endDate,
          type: txType,
          category: categoryFilter,
          detailLevel,
        });

        await tryDeleteMessage(chatId, statusMsg?.message_id);
        await sendLongMessage(bot, chatId, report, { parse_mode: 'Markdown' });
        await appendChatHistory(chatId, text, `Menampilkan laporan (${filtered.length} transaksi)`);
        return;
      }

      let validTransactions = extractValidTransactions(parsedData, now, text);
      if (hasImage && parsedData.is_receipt !== false) {
        validTransactions = consolidateReceiptTransactions({
          validTransactions,
          parsedData,
          captionText: text,
        });
      }

      if (validTransactions.length > 0 && (parsedData.action === 'record' || (!parsedData.reply && parsedData.is_receipt !== false))) {
        if (hasImage && parsedData.is_receipt === false) {
          const rejectReply = parsedData.reply || '📷 Gambar ini tidak terdeteksi sebagai struk atau bukti transaksi, sehingga tidak saya catat.';
          const rejectOpts = msg.message_id
            ? { parse_mode: 'Markdown', reply_to_message_id: msg.message_id }
            : { parse_mode: 'Markdown' };
          await tryDeleteMessage(chatId, statusMsg?.message_id);
          await sendLongMessage(bot, chatId, rejectReply, rejectOpts);
          await appendChatHistory(chatId, text || '[Foto]', rejectReply);
          return;
        }

        await recordAndReplyTransactions({
          chatId,
          uid: session.uid,
          msg,
          statusMsg,
          validTransactions,
          allTxs,
          downloadedBuffer,
          downloadedMime,
          now,
          text,
          usedFallback: false,
        });
        return;
      }

      // Jika AI mengira 'chat' untuk teks transaksi yang sangat jelas tapi lupa mengisi transactions
      if (!hasImage && parsedData.action !== 'chat' && text) {
        const fallbackTxs = parseTransactionsFallback(text, now);
        if (fallbackTxs.length > 0) {
          await recordAndReplyTransactions({
            chatId,
            uid: session.uid,
            msg,
            statusMsg,
            validTransactions: fallbackTxs,
            allTxs,
            downloadedBuffer,
            downloadedMime,
            now,
            text,
            usedFallback: true,
          });
          return;
        }
      }

      const chatReply =
        (parsedData.reply && String(parsedData.reply).trim()) ||
        (hasImage
          ? '📷 Foto tersebut tidak terdeteksi sebagai struk atau bukti transaksi yang valid. Jika ingin mencatat manual, ketik nominal dan keterangannya ya!'
          : 'Saya belum menemukan nominal transaksi untuk dicatat. Ketik misal _"makan siang 25rb"_ atau gunakan /bulan_ini untuk melihat rincian keuanganmu.');

      const chatOpts = msg.message_id && hasImage
        ? { parse_mode: 'Markdown', reply_to_message_id: msg.message_id }
        : { parse_mode: 'Markdown' };

      await tryDeleteMessage(chatId, statusMsg?.message_id);
      await sendLongMessage(bot, chatId, chatReply, chatOpts);
      await appendChatHistory(chatId, text || '[Foto]', chatReply);
    } catch (error) {
      logger.error('Handler Error:', error);

      // Terakhir: tetap usahakan mencatat transaksi teks (atau foto dengan caption jelas) via parser lokal!
      if (!isFatalGeminiAuthError(error) && text) {
        const fallbackTxs = parseTransactionsFallback(text, now);
        if (fallbackTxs.length > 0) {
          try {
            await recordAndReplyTransactions({
              chatId,
              uid: session.uid,
              msg,
              statusMsg,
              validTransactions: fallbackTxs,
              allTxs,
              downloadedBuffer,
              downloadedMime,
              now,
              text,
              usedFallback: true,
            });
            return;
          } catch (fallbackErr) {
            logger.error('Fallback recording failed:', fallbackErr);
          }
        }
      }

      await tryDeleteMessage(chatId, statusMsg?.message_id);
      const errOpts = msg.message_id ? { reply_to_message_id: msg.message_id } : {};
      const errMsgText = hasImage && isRateLimitOrServerError(error)
        ? '⏳ Server AI sedang padat / limit kuota sementara setelah beberapa percobaan ulang. Silakan kirim ulang foto ini sebentar lagi, atau ketik nominal & catatannya (misal: "Makanan 90.320 Richeese") agar langsung tercatat.'
        : '❌ Maaf, terjadi gangguan sementara saat memproses pesan. Coba ulangi sebentar lagi atau gunakan /saldo & /bulan_ini.';

      try {
        await sendSafeMessage(bot, chatId, errMsgText, errOpts);
      } catch (sendErr) {
        logger.error('Failed sending error notice to Telegram:', sendErr);
      }
    }
  }

  async function handleUpdate(body) {
    if (!body || !body.message) return;
    const msg = body.message;
    const chatId = msg.chat && msg.chat.id;
    if (!chatId) return;

    try {
      const claimed = await claimUpdateId(chatId, body.update_id);
      if (!claimed) {
        logger.log(`Skipping duplicate update_id=${body.update_id} for chat=${chatId}`);
        return;
      }

      await handleMessage(msg);
    } catch (err) {
      logger.error(`handleUpdate fatal error (update_id=${body.update_id}):`, err);
    }
  }

  return {
    handleUpdate,
    handleMessage,
    getUserSession,
    consolidateReceiptTransactions,
    shouldSplitReceiptItems,
  };
}

module.exports = {
  BOT_SYSTEM_INSTRUCTION,
  GEMINI_MODEL_CANDIDATES,
  consolidateReceiptTransactions,
  createBotController,
  createGeminiModel,
  createSafetySettings,
  buildAiFinancialContext,
  computeTotals,
  escapeCsvField,
  escapeMarkdown,
  escapeUnescapedNewlinesInJsonStrings,
  extractJsonFromAiResponse,
  extractResponseTextSafely,
  fetchUserTransactions,
  filterTransactions,
  formatFinancialReport,
  formatIndonesianDate,
  formatIndonesianTime,
  formatMonthlySummaryFooter,
  formatRupiah,
  formatWibDateOnly,
  formatWibTimestamp,
  getCurrentWibMonthRange,
  getWibDateParts,
  normalizeAmount,
  normalizeCategory,
  normalizeTransactionRecord,
  normalizeTransactionType,
  parseDateStringWib,
  parseTransactionsFallback,
  resolveGeminiModelCandidates,
  resolveTransactionTimestamp,
  sendLongMessage,
  sendSafeMessage,
  shouldSplitReceiptItems,
  splitTelegramMessage,
  stripTrailingJsonCommas,
  uploadReceiptToSupabase,
  withTimeout,
};
