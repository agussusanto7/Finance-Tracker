const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const MAX_TELEGRAM_MESSAGE_LENGTH = 3800;
const MAX_RECENT_CHAT_TURNS = 6;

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
  transport: 'Transportasi',
  transportasi: 'Transportasi',
  bensin: 'Transportasi',
  ojol: 'Transportasi',
  parkir: 'Transportasi',
  belanja: 'Belanja',
  shopping: 'Belanja',
  hiburan: 'Hiburan',
  kesehatan: 'Kesehatan',
  obat: 'Kesehatan',
  tagihan: 'Tagihan',
  listrik: 'Tagihan',
  internet: 'Tagihan',
  wifi: 'Tagihan',
  pendidikan: 'Pendidikan',
  olahraga: 'Olahraga',
  gym: 'Olahraga',
  liburan: 'Liburan',
  travel: 'Liburan',
  rumah: 'Rumah',
  kost: 'Rumah',
  gaji: 'Gaji',
  bonus: 'Bonus',
  investasi: 'Investasi',
  hadiah: 'Hadiah',
  lainnya: 'Lainnya',
  transfer: 'Lainnya',
};

function createSafetySettings(HarmCategory, HarmBlockThreshold) {
  return [
    { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
    { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
    { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
    { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
  ];
}

function createGeminiModel({ GoogleGenerativeAI, HarmCategory, HarmBlockThreshold, apiKey }) {
  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({
    model: 'gemini-3.1-flash-lite',
    systemInstruction: BOT_SYSTEM_INSTRUCTION,
    safetySettings: createSafetySettings(HarmCategory, HarmBlockThreshold),
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.1,
    },
  });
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

Format JSON wajib:
{
  "action": "record" | "summary" | "chat",
  "is_receipt": true | false | null,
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

function normalizeAmount(val) {
  if (typeof val === 'number') {
    return Number.isFinite(val) && val > 0 ? val : null;
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return null;
    let cleaned = trimmed.replace(/[Rp\s]/gi, '');
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)) {
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      cleaned = cleaned.replace(/,/g, '');
    }
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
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

  try {
    return JSON.parse(stripped);
  } catch (_) {
    const firstBrace = stripped.indexOf('{');
    const lastBrace = stripped.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const candidate = stripped.slice(firstBrace, lastBrace + 1);
      try {
        return JSON.parse(candidate);
      } catch (_) {
        try {
          return JSON.parse(escapeUnescapedNewlinesInJsonStrings(candidate));
        } catch (_) {
          // Lanjut ke pengecekan non-JSON
        }
      }
    }
  }

  if (!stripped.startsWith('{')) {
    return {
      action: 'chat',
      reply: stripped,
      transactions: [],
      summary_query: null,
    };
  }

  return null;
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
    if (options && options.parse_mode) {
      const fallbackOpts = { ...options };
      delete fallbackOpts.parse_mode;
      return await bot.sendMessage(chatId, text, fallbackOpts);
    }
    throw err;
  }
}

async function sendLongMessage(bot, chatId, text, options = {}) {
  const chunks = splitTelegramMessage(text);
  let lastResult = null;
  for (const chunk of chunks) {
    lastResult = await sendSafeMessage(bot, chatId, chunk, options);
  }
  return lastResult;
}

/**
 * Mengambil seluruh transaksi user dari Firestore dan menormalkan struktur & urutannya.
 */
async function fetchUserTransactions(db, uid) {
  const ref = db.collection('users').doc(uid).collection('transactions');
  const snapshot = await ref.get();
  const items = [];

  snapshot.forEach((doc) => {
    const data = doc.data() || {};
    const parsedDate = parseDateStringWib(data.date);
    items.push({
      id: doc.id,
      amount: Number(data.amount) || 0,
      type: normalizeTransactionType(data.type),
      category: String(data.category || 'Lainnya'),
      date: parsedDate ? parsedDate.timestamp : String(data.date || ''),
      dateOnly: parsedDate ? parsedDate.dateOnly : '',
      sortKey: parsedDate ? parsedDate.sortKey : 0,
      note: data.note ? String(data.note) : '',
      image_path: data.image_path || null,
      created_at: data.created_at || '',
    });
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

function buildAiFinancialContext(allTransactions, now = new Date()) {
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

  const contextTxs = (monthTxs.length > 0 ? monthTxs : allTransactions).slice(0, 120);
  if (contextTxs.length > 0) {
    ctx += `\nSAMPEL RIWAYAT TRANSAKSI (${contextTxs.length} transaksi terbaru${monthTxs.length > 0 ? ' bulan ini' : ''}):\n`;
    for (const tx of contextTxs) {
      const dateStr = tx.date ? `${formatIndonesianDate(tx.date)} ${formatIndonesianTime(tx.date)}`.trim() : '-';
      ctx += `- [${dateStr}] ${tx.type}: ${formatRupiah(tx.amount)} (${tx.category})${tx.note ? ` - ${tx.note}` : ''}\n`;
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

  const uploadResponse = await fetchImpl(uploadUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${supabaseKey}`,
      apikey: supabaseKey,
      'Content-Type': mimeType,
    },
    body: buffer,
  });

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

function createBotController({
  db,
  bot,
  model,
  adminFieldValue = null,
  fetchImpl = globalThis.fetch,
  env = process.env,
  nowFn = () => new Date(),
  logger = console,
}) {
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

  async function appendChatHistory(chatId, userText, botText) {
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

      await db.collection('telegram_sessions').doc(String(chatId)).set(
        { recent_chat: updated },
        { merge: true }
      );
    } catch (err) {
      logger.error('Failed saving recent_chat:', err);
    }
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
      statusMsg = await sendSafeMessage(bot, chatId, '🤖 AI sedang memproses pesan...');
    } catch (_) {
      // Abaikan jika gagal kirim indikator status
    }

    try {
      const now = nowFn();
      const allTxs = await fetchUserTransactions(db, session.uid);
      const financialContext = buildAiFinancialContext(allTxs, now);

      let promptParts = `${financialContext}\n`;

      if (session.recentChat.length > 0) {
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

      let downloadedBuffer = null;
      let downloadedMime = 'image/jpeg';
      let aiRawText = '';

      if (hasImage) {
        const fileId = msg.photo && msg.photo.length > 0
          ? msg.photo[msg.photo.length - 1].file_id
          : imageDoc.file_id;
        const fileLink = await bot.getFileLink(fileId);
        const imageResp = await fetchImpl(fileLink);
        if (!imageResp.ok) {
          throw new Error(`Gagal mengunduh foto dari Telegram (${imageResp.status})`);
        }
        const contentType = imageResp.headers?.get?.('content-type');
        if (contentType && contentType.startsWith('image/')) {
          downloadedMime = contentType.split(';')[0].trim();
        } else if (imageDoc && imageDoc.mime_type) {
          downloadedMime = imageDoc.mime_type;
        } else if (String(fileLink).toLowerCase().endsWith('.png')) {
          downloadedMime = 'image/png';
        }
        const arrayBuffer = await imageResp.arrayBuffer();
        downloadedBuffer = Buffer.from(arrayBuffer);

        const imagePrompt =
          'Periksa gambar yang dikirim user beserta konteks di bawah. ' +
          'Jika gambar adalah struk/nota/invoice/bukti transfer yang sah, ekstrak data transaksinya (action="record", is_receipt=true). ' +
          'Jika gambar BUKAN bukti transaksi keuangan (misal setup PC, selfie, benda biasa), wajib set action="chat", is_receipt=false, transactions=[].\n\n' +
          promptParts;

        const result = await model.generateContent([
          imagePrompt,
          { inlineData: { data: downloadedBuffer.toString('base64'), mimeType: downloadedMime } },
        ]);
        aiRawText = extractResponseTextSafely(result);
      } else {
        const result = await model.generateContent(promptParts);
        aiRawText = extractResponseTextSafely(result);
      }

      if (aiRawText === '__SAFETY_BLOCKED__') {
        await tryDeleteMessage(chatId, statusMsg?.message_id);
        await sendSafeMessage(
          bot,
          chatId,
          '⚠️ Pesan tidak dapat diproses oleh filter keamanan AI. Silakan ulangi dengan kalimat yang lebih netral, atau gunakan /saldo dan /bulan_ini untuk melihat data langsung.'
        );
        return;
      }

      const parsedData = extractJsonFromAiResponse(aiRawText);
      if (!parsedData || typeof parsedData !== 'object') {
        logger.log('Unparseable AI response:', aiRawText);
        await tryDeleteMessage(chatId, statusMsg?.message_id);
        await sendSafeMessage(
          bot,
          chatId,
          '❌ Maaf, saya kurang menangkap maksud pesan itu. Coba tulis lebih singkat (misal: _"makan siang 25rb"_ atau _"rekap bulan ini"_) atau gunakan /bulan_ini.',
          { parse_mode: 'Markdown' }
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

      const rawTxList = Array.isArray(parsedData.transactions) && parsedData.transactions.length > 0
        ? parsedData.transactions
        : parsedData.transaction_data
          ? [parsedData.transaction_data]
          : [];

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

      if (parsedData.action === 'record' && validTransactions.length > 0) {
        if (hasImage && parsedData.is_receipt === false) {
          const rejectReply = parsedData.reply || '📷 Gambar ini tidak terdeteksi sebagai struk atau bukti transaksi, sehingga tidak saya catat.';
          await tryDeleteMessage(chatId, statusMsg?.message_id);
          await sendLongMessage(bot, chatId, rejectReply, { parse_mode: 'Markdown' });
          await appendChatHistory(chatId, text || '[Foto]', rejectReply);
          return;
        }

        let publicImageUrl = null;
        if (downloadedBuffer) {
          try {
            publicImageUrl = await uploadReceiptToSupabase({
              fetchImpl,
              supabaseUrl: env.SUPABASE_URL,
              supabaseKey: env.SUPABASE_ANON_KEY,
              uid: session.uid,
              buffer: downloadedBuffer,
              mimeType: downloadedMime,
            });
          } catch (uploadErr) {
            logger.error('Supabase Upload Error:', uploadErr);
          }
        }

        const userTransactionsRef = db.collection('users').doc(session.uid).collection('transactions');
        const createdAt = formatWibTimestamp(now);
        const savedReplies = [];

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

          await userTransactionsRef.doc(docId).set(dataToSave);

          const icon = tx.type === 'pemasukan' ? '🟢' : '🔴';
          savedReplies.push(
            `${icon} Tipe: ${tx.type}\n` +
            `💰 Nominal: ${formatRupiah(tx.amount)}\n` +
            `📁 Kategori: ${escapeMarkdown(tx.category)}\n` +
            `📅 Tanggal: ${escapeMarkdown(formatIndonesianDate(tx.date))} ${formatIndonesianTime(tx.date)}\n` +
            `📝 Catatan: ${escapeMarkdown(tx.note)}`
          );
        }

        const finalReply =
          validTransactions.length === 1
            ? `✅ *Transaksi Berhasil Dicatat!*\n\n${savedReplies[0]}`
            : `✅ *${validTransactions.length} Transaksi Berhasil Dicatat!*\n\n${savedReplies.join('\n\n──────────────\n\n')}`;

        await tryDeleteMessage(chatId, statusMsg?.message_id);
        await sendLongMessage(bot, chatId, finalReply, { parse_mode: 'Markdown' });
        await appendChatHistory(chatId, text || '[Foto Struk]', `Mencatat ${validTransactions.length} transaksi.`);
        return;
      }

      const chatReply =
        (parsedData.reply && String(parsedData.reply).trim()) ||
        (hasImage
          ? '📷 Foto tersebut tidak terdeteksi sebagai struk atau bukti transaksi yang valid. Jika ingin mencatat manual, ketik nominal dan keterangannya ya!'
          : 'Saya belum menemukan nominal transaksi untuk dicatat. Ketik misal _"makan siang 25rb"_ atau gunakan /bulan_ini untuk melihat rincian keuanganmu.');

      await tryDeleteMessage(chatId, statusMsg?.message_id);
      await sendLongMessage(bot, chatId, chatReply, { parse_mode: 'Markdown' });
      await appendChatHistory(chatId, text || '[Foto]', chatReply);
    } catch (error) {
      logger.error('Handler Error:', error);
      await tryDeleteMessage(chatId, statusMsg?.message_id);
      await sendSafeMessage(
        bot,
        chatId,
        '❌ Maaf, terjadi gangguan sementara saat memproses pesan. Coba ulangi sebentar lagi atau gunakan /saldo & /bulan_ini.'
      );
    }
  }

  async function handleUpdate(body) {
    if (!body || !body.message) return;
    const msg = body.message;
    const chatId = msg.chat && msg.chat.id;
    if (!chatId) return;

    const claimed = await claimUpdateId(chatId, body.update_id);
    if (!claimed) {
      logger.log(`Skipping duplicate update_id=${body.update_id} for chat=${chatId}`);
      return;
    }

    await handleMessage(msg);
  }

  return {
    handleUpdate,
    handleMessage,
    getUserSession,
  };
}

module.exports = {
  BOT_SYSTEM_INSTRUCTION,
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
  formatRupiah,
  formatWibDateOnly,
  formatWibTimestamp,
  getCurrentWibMonthRange,
  getWibDateParts,
  normalizeAmount,
  normalizeCategory,
  normalizeTransactionType,
  parseDateStringWib,
  resolveTransactionTimestamp,
  sendLongMessage,
  sendSafeMessage,
  splitTelegramMessage,
  uploadReceiptToSupabase,
};
