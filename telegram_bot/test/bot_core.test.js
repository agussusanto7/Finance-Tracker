const test = require('node:test');
const assert = require('node:assert/strict');
const {
  consolidateReceiptTransactions,
  createBotController,
  createGeminiModel,
  buildAiFinancialContext,
  computeTotals,
  escapeCsvField,
  escapeMarkdown,
  extractJsonFromAiResponse,
  fetchUserTransactions,
  filterTransactions,
  formatFinancialReport,
  formatMonthlySummaryFooter,
  formatRupiah,
  formatWibTimestamp,
  normalizeAmount,
  normalizeCategory,
  parseDateStringWib,
  parseTransactionsFallback,
  resolveTransactionTimestamp,
  shouldSplitReceiptItems,
  splitTelegramMessage,
} = require('../lib/bot_core');

function createMockFirestore(initialData = {}) {
  const store = {
    users: new Map(Object.entries(initialData.users || {})),
    telegram_sessions: new Map(Object.entries(initialData.telegram_sessions || {})),
    telegram_processed_updates: new Map(Object.entries(initialData.telegram_processed_updates || {})),
  };
  let autoIdSeq = 1;

  function makeTxCollection(uid) {
    if (!store.users.has(uid)) {
      store.users.set(uid, { _profile: {}, _txs: new Map() });
    }
    const userBucket = store.users.get(uid);
    if (!userBucket._txs) userBucket._txs = new Map();

    return {
      doc(docId) {
        const id = docId || `auto_${autoIdSeq++}`;
        return {
          id,
          async get() {
            const exists = userBucket._txs.has(id);
            return { exists, id, data: () => (exists ? { ...userBucket._txs.get(id) } : undefined) };
          },
          async set(data) {
            userBucket._txs.set(id, { ...data });
          },
        };
      },
      orderBy() {
        return {
          async get() {
            return makeSnapshot(userBucket._txs);
          },
        };
      },
      async get() {
        return makeSnapshot(userBucket._txs);
      },
    };
  }

  function makeSnapshot(map) {
    const docs = [];
    for (const [id, data] of map.entries()) {
      docs.push({ id, data: () => ({ ...data }) });
    }
    return {
      empty: docs.length === 0,
      forEach(cb) {
        docs.forEach(cb);
      },
    };
  }

  return {
    _store: store,
    collection(name) {
      if (name === 'users') {
        return {
          doc(uid) {
            return {
              async get() {
                const bucket = store.users.get(uid);
                const exists = Boolean(bucket && bucket._profile);
                return { exists, data: () => (exists ? { ...bucket._profile } : undefined) };
              },
              collection(sub) {
                if (sub === 'transactions') return makeTxCollection(uid);
                throw new Error(`Unsupported subcollection: ${sub}`);
              },
            };
          },
        };
      }

      if (!store[name]) store[name] = new Map();
      const colMap = store[name];
      return {
        doc(id) {
          return {
            async get() {
              const exists = colMap.has(id);
              return { exists, id, data: () => (exists ? { ...colMap.get(id) } : undefined) };
            },
            async create(data) {
              if (colMap.has(id)) {
                const err = new Error('ALREADY_EXISTS');
                err.code = 6;
                throw err;
              }
              colMap.set(id, { ...data });
            },
            async set(data, opts = {}) {
              if (opts.merge && colMap.has(id)) {
                colMap.set(id, { ...colMap.get(id), ...data });
              } else {
                colMap.set(id, { ...data });
              }
            },
            async delete() {
              colMap.delete(id);
            },
          };
        },
      };
    },
  };
}

function createMockBot({ rejectMarkdown = false } = {}) {
  const sentMessages = [];
  const sentDocuments = [];
  const deletedMessages = [];
  let msgSeq = 100;

  return {
    sentMessages,
    sentDocuments,
    deletedMessages,
    async sendChatAction() {},
    async sendMessage(chatId, text, options = {}) {
      if (rejectMarkdown && options.parse_mode === 'Markdown') {
        throw new Error('400 Bad Request: can\'t parse entities');
      }
      const msg = { message_id: msgSeq++, chatId, text, options: { ...options } };
      sentMessages.push(msg);
      return msg;
    },
    async deleteMessage(chatId, messageId) {
      deletedMessages.push({ chatId, messageId });
    },
    async sendDocument(chatId, buffer, options, fileOptions) {
      sentDocuments.push({ chatId, buffer, options, fileOptions });
    },
    async getFileLink(fileId) {
      return `https://api.telegram.org/file/botTOKEN/${fileId}.jpg`;
    },
  };
}

test('WIB timestamp & date parsing handles UTC server without drift', () => {
  // 2026-11-12 16:33:00 UTC == 2026-11-12 23:33:00 WIB
  const utcDate = new Date('2026-11-12T16:33:00.000Z');
  assert.equal(formatWibTimestamp(utcDate), '2026-11-12 23:33:00');

  const parsed = parseDateStringWib('2026-11-01 14:10:00');
  assert.equal(parsed.dateOnly, '2026-11-01');
  assert.equal(parsed.dayOfWeek, 0); // Minggu

  const resolvedYesterday = resolveTransactionTimestamp('2026-11-11', utcDate);
  assert.equal(resolvedYesterday, '2026-11-11 23:33:00');
});

test('extractJsonFromAiResponse handles codeblocks, raw newlines in strings, and non-JSON', () => {
  const withFence = '```json\n{"action":"chat","reply":"Halo"}\n```';
  assert.deepEqual(extractJsonFromAiResponse(withFence), { action: 'chat', reply: 'Halo' });

  const withUnescapedNewline = '{"action":"chat","reply":"Baris 1\nBaris 2"}';
  assert.deepEqual(extractJsonFromAiResponse(withUnescapedNewline), {
    action: 'chat',
    reply: 'Baris 1\nBaris 2',
  });

  const plainText = extractJsonFromAiResponse('Halo, ini jawaban biasa');
  assert.equal(plainText.action, 'chat');
  assert.equal(plainText.reply, 'Halo, ini jawaban biasa');
});

test('normalizeAmount and normalizeCategory handle Indonesian numbers and aliases', () => {
  assert.equal(normalizeAmount(25000), 25000);
  assert.equal(normalizeAmount('Rp 127.150'), 127150);
  assert.equal(normalizeAmount('0'), null);
  assert.equal(normalizeAmount(-500), null);
  assert.equal(normalizeCategory('kopi', 'pengeluaran'), 'Makanan');
  assert.equal(normalizeCategory('belanja', 'pengeluaran'), 'Belanja');
});

test('50+ transaction bug regression: summary computes ALL transactions including Nov 1 incomes', async () => {
  const txs = new Map();
  // 2 pemasukan tanggal 1 Nov 2026 = Rp1.200.000
  txs.set('pemasukan_1', {
    id: 'pemasukan_1',
    amount: 900000,
    type: 'pemasukan',
    category: 'Lainnya',
    date: '2026-11-01 14:10:00',
    note: 'Dana masuk dari Agus Susanto',
    created_at: '2026-11-01 14:10:00',
  });
  txs.set('pemasukan_2', {
    id: 'pemasukan_2',
    amount: 300000,
    type: 'pemasukan',
    category: 'Lainnya',
    date: '2026-11-01 14:11:00',
    note: 'Dana masuk dari Agus Susanto',
    created_at: '2026-11-01 14:11:00',
  });
  // 3 pemasukan lainnya = Rp2.500.000 (total pemasukan = Rp3.700.000)
  txs.set('pemasukan_3', {
    id: 'pemasukan_3',
    amount: 400000,
    type: 'pemasukan',
    category: 'Lainnya',
    date: '2026-11-08 11:34:00',
    note: 'Dana dari Agus Susanto',
    created_at: '2026-11-08 11:34:00',
  });
  txs.set('pemasukan_4', {
    id: 'pemasukan_4',
    amount: 100000,
    type: 'pemasukan',
    category: 'Lainnya',
    date: '2026-11-09 21:52:00',
    note: 'Bersih bersih kost',
    created_at: '2026-11-09 21:52:00',
  });
  txs.set('pemasukan_5', {
    id: 'pemasukan_5',
    amount: 2000000,
    type: 'pemasukan',
    category: 'Lainnya',
    date: '2026-11-12 11:13:00',
    note: 'Dana dari Agus Susanto',
    created_at: '2026-11-12 11:13:00',
  });

  // Tambahkan 60 pengeluaran (total 65 transaksi > 50 limit lama)
  for (let i = 1; i <= 60; i++) {
    const day = String(((i - 1) % 12) + 1).padStart(2, '0');
    txs.set(`pengeluaran_${i}`, {
      id: `pengeluaran_${i}`,
      amount: 10000,
      type: 'pengeluaran',
      category: 'Makanan',
      date: `2026-11-${day} 12:${String(i % 60).padStart(2, '0')}:00`,
      note: `Jajan ke-${i}`,
      created_at: `2026-11-${day} 12:00:00`,
    });
  }

  const db = createMockFirestore({
    users: { user_1: { _profile: { name: 'Agus' }, _txs: txs } },
    telegram_sessions: { '999': { uid: 'user_1', recent_chat: [] } },
  });
  const bot = createMockBot();
  const capturedPrompts = [];
  const model = {
    async generateContent(prompt) {
      capturedPrompts.push(prompt);
      return {
        response: {
          candidates: [{ finishReason: 'STOP' }],
          text: () =>
            JSON.stringify({
              action: 'summary',
              is_receipt: null,
              reply: '',
              summary_query: {
                all_time: false,
                start_date: '2026-11-01',
                end_date: '2026-11-12',
                type: 'all',
                category: null,
                detail_level: 'detailed',
              },
              transactions: [],
            }),
        },
      };
    },
  };

  const controller = createBotController({
    db,
    bot,
    model,
    nowFn: () => new Date('2026-11-12T16:34:00.000Z'),
    logger: { log() {}, error() {} },
  });

  await controller.handleUpdate({
    update_id: 1,
    message: {
      chat: { id: 999 },
      text: 'Pemasukan saya dan pengeluaran saya di bulan ini berapa detailnya Lengkap Dari tanggal 1 sampai sekarang',
    },
  });

  // Pesan laporan bisa terpecah menjadi beberapa chunk jika > 3800 chars, gabungkan semua balasan final
  const combinedReply = bot.sentMessages.map((m) => m.text).join('\n');
  assert.match(combinedReply, /Total Pemasukan: Rp3\.700\.000/);
  assert.match(combinedReply, /Total Pengeluaran: Rp600\.000/);
  assert.match(combinedReply, /Selisih Periode: Rp3\.100\.000/);
  assert.match(combinedReply, /900\.000/);
  assert.match(combinedReply, /300\.000/);
  assert.match(combinedReply, /Jajan ke-60/);

  // Pastikan setiap chunk tetap <= 3800 karakter agar tidak kena error Telegram 4096
  for (const m of bot.sentMessages) {
    assert.ok(m.text.length <= 3800);
  }

  // Pastikan prompt ke AI juga membawa total resmi dari seluruh 65 transaksi
  assert.match(capturedPrompts[0], /SELURUH 65 TRANSAKSI/);
  assert.match(capturedPrompts[0], /Pemasukan Bulan Ini: Rp3\.700\.000/);
});

test('Non-receipt photo ("Setupku") is rejected without uploading to Supabase or writing DB', async () => {
  const db = createMockFirestore({
    users: { user_1: { _profile: { name: 'Agus' }, _txs: new Map() } },
    telegram_sessions: { '999': { uid: 'user_1', recent_chat: [] } },
  });
  const bot = createMockBot();
  let uploadCalled = false;
  const fetchImpl = async (url) => {
    if (url.includes('supabase')) {
      uploadCalled = true;
    }
    return {
      ok: true,
      headers: { get: () => 'image/jpeg' },
      async arrayBuffer() {
        return new Uint8Array([1, 2, 3]).buffer;
      },
    };
  };

  const model = {
    async generateContent() {
      return {
        response: {
          candidates: [{ finishReason: 'STOP' }],
          text: () =>
            JSON.stringify({
              action: 'chat',
              is_receipt: false,
              reply: 'Foto tersebut tidak terdeteksi sebagai struk transaksi, jadi tidak saya catat.',
              transactions: [],
            }),
        },
      };
    },
  };

  const controller = createBotController({
    db,
    bot,
    model,
    fetchImpl,
    env: { SUPABASE_URL: 'https://example.supabase.co', SUPABASE_ANON_KEY: 'key' },
    logger: { log() {}, error() {} },
  });

  await controller.handleUpdate({
    update_id: 2,
    message: {
      chat: { id: 999 },
      caption: 'Setupku',
      photo: [{ file_id: 'small' }, { file_id: 'large_setup' }],
    },
  });

  assert.equal(uploadCalled, false);
  assert.equal(db._store.users.get('user_1')._txs.size, 0);
  const lastMsg = bot.sentMessages[bot.sentMessages.length - 1].text;
  assert.match(lastMsg, /tidak terdeteksi sebagai struk/i);
});

test('Receipt photo records transaction, uploads to Supabase, and handles Markdown-unsafe note cleanly', async () => {
  const db = createMockFirestore({
    users: { user_1: { _profile: { name: 'Agus' }, _txs: new Map() } },
    telegram_sessions: { '999': { uid: 'user_1', recent_chat: [] } },
  });
  const bot = createMockBot({ rejectMarkdown: true }); // Uji fallback plain text juga
  let uploadedUrl = '';
  const fetchImpl = async (url) => {
    if (url.includes('/storage/v1/object/receipts/')) {
      uploadedUrl = url;
      return { ok: true };
    }
    return {
      ok: true,
      headers: { get: () => 'image/jpeg' },
      async arrayBuffer() {
        return new Uint8Array([10, 20, 30]).buffer;
      },
    };
  };

  const model = {
    async generateContent() {
      return {
        response: {
          candidates: [{ finishReason: 'STOP' }],
          text: () =>
            JSON.stringify({
              action: 'record',
              is_receipt: true,
              reply: '',
              transactions: [
                {
                  amount: '127150',
                  type: 'pengeluaran',
                  category: 'Belanja',
                  date: null,
                  note: 'UGREEN_USB_3.0 [Shopee]*Promo',
                },
              ],
            }),
        },
      };
    },
  };

  const controller = createBotController({
    db,
    bot,
    model,
    fetchImpl,
    env: { SUPABASE_URL: 'https://proj.supabase.co/', SUPABASE_ANON_KEY: 'anon' },
    nowFn: () => new Date('2026-11-12T10:52:00.000Z'), // 17:52 WIB
    logger: { log() {}, error() {} },
  });

  await controller.handleUpdate({
    update_id: 3,
    message: {
      chat: { id: 999 },
      photo: [{ file_id: 'receipt_photo_1' }],
    },
  });

  assert.ok(uploadedUrl.startsWith('https://proj.supabase.co/storage/v1/object/receipts/user_1/receipts/receipt_'));
  const txs = [...db._store.users.get('user_1')._txs.values()];
  assert.equal(txs.length, 1);
  assert.equal(txs[0].amount, 127150);
  assert.equal(typeof txs[0].amount, 'number');
  assert.equal(txs[0].type, 'pengeluaran');
  assert.equal(txs[0].category, 'Belanja');
  assert.equal(txs[0].date, '2026-11-12 17:52:00');
  assert.ok(txs[0].image_path.startsWith('https://proj.supabase.co/storage/v1/object/public/receipts/'));

  const replyMsg = bot.sentMessages[bot.sentMessages.length - 1].text;
  assert.match(replyMsg, /Transaksi Berhasil Dicatat/);
  assert.match(replyMsg, /Rp127\.150/);
});

test('Webhook update_id deduplication prevents duplicate transactions on Telegram retry', async () => {
  const db = createMockFirestore({
    users: { user_1: { _profile: { name: 'Agus' }, _txs: new Map() } },
    telegram_sessions: { '999': { uid: 'user_1', recent_chat: [] } },
  });
  const bot = createMockBot();
  const model = {
    async generateContent() {
      return {
        response: {
          candidates: [{ finishReason: 'STOP' }],
          text: () =>
            JSON.stringify({
              action: 'record',
              transactions: [{ amount: 25000, type: 'pengeluaran', category: 'Makanan', note: 'Nasi padang' }],
            }),
        },
      };
    },
  };

  const controller = createBotController({
    db,
    bot,
    model,
    logger: { log() {}, error() {} },
  });

  const webhookBody = {
    update_id: 77777,
    message: { chat: { id: 999 }, text: 'makan nasi padang 25rb' },
  };

  await controller.handleUpdate(webhookBody);
  await controller.handleUpdate(webhookBody); // Simulasi retry dari Telegram

  assert.equal(db._store.users.get('user_1')._txs.size, 1);
});

test('reply_to_message context and safety block are handled gracefully without crashing', async () => {
  const db = createMockFirestore({
    users: { user_1: { _profile: { name: 'Agus' }, _txs: new Map() } },
    telegram_sessions: { '999': { uid: 'user_1', recent_chat: [] } },
  });
  const bot = createMockBot();
  const prompts = [];
  let triggerSafety = false;

  const model = {
    async generateContent(prompt) {
      prompts.push(prompt);
      if (triggerSafety) {
        return {
          response: {
            candidates: [{ finishReason: 'SAFETY' }],
            promptFeedback: { blockReason: 'SAFETY' },
            text: () => {
              throw new Error('Blocked due to safety');
            },
          },
        };
      }
      return {
        response: {
          candidates: [{ finishReason: 'STOP' }],
          text: () =>
            JSON.stringify({
              action: 'chat',
              reply: 'Silakan ketik /bulan_ini untuk melihat rincian lengkap dari database.',
              transactions: [],
            }),
        },
      };
    },
  };

  const controller = createBotController({
    db,
    bot,
    model,
    logger: { log() {}, error() {} },
  });

  await controller.handleUpdate({
    update_id: 10,
    message: {
      chat: { id: 999 },
      text: 'Ini tidak dicatat?',
      reply_to_message: { text: 'Rekap lama 1 Nov Rp900.000' },
    },
  });

  assert.match(prompts[0], /PESAN YANG DI-REPLY USER:\nRekap lama 1 Nov Rp900\.000/);

  triggerSafety = true;
  await controller.handleUpdate({
    update_id: 11,
    message: { chat: { id: 999 }, text: 'Pesan kasar test' },
  });

  const lastText = bot.sentMessages[bot.sentMessages.length - 1].text;
  assert.match(lastText, /filter keamanan AI/);
});

test('Commands /login_uid, /saldo, /bulan_ini, /export, and /logout work cleanly', async () => {
  const txs = new Map();
  txs.set('pengeluaran_1', {
    id: 'pengeluaran_1',
    amount: 50000,
    type: 'pengeluaran',
    category: 'Makanan',
    date: '2026-11-10 10:00:00',
    note: 'Ayam "Geprek", sambal\npedas',
    created_at: '2026-11-10 10:00:00',
  });
  const db = createMockFirestore({
    users: { uid_agus: { _profile: { name: 'Agus Susanto', email: 'agus@test.com' }, _txs: txs } },
  });
  const bot = createMockBot();
  const controller = createBotController({
    db,
    bot,
    model: {},
    nowFn: () => new Date('2026-11-12T10:00:00.000Z'),
    logger: { log() {}, error() {} },
  });

  // /saldo sebelum login
  await controller.handleUpdate({ update_id: 20, message: { chat: { id: 123 }, text: '/saldo' } });
  assert.match(bot.sentMessages.at(-1).text, /belum menautkan akun/);

  // /login_uid dengan spasi ekstra dan @botname
  await controller.handleUpdate({ update_id: 21, message: { chat: { id: 123 }, text: '/login_uid@AgusBot   uid_agus' } });
  assert.match(bot.sentMessages.at(-1).text, /Login Berhasil/);

  // /saldo setelah login
  await controller.handleUpdate({ update_id: 22, message: { chat: { id: 123 }, text: '/saldo' } });
  assert.match(bot.sentMessages.at(-1).text, /Total Saldo:\* -Rp50\.000/);

  // /bulan_ini
  await controller.handleUpdate({ update_id: 23, message: { chat: { id: 123 }, text: '/bulan_ini' } });
  assert.match(bot.sentMessages.at(-1).text, /Total Pengeluaran: Rp50\.000/);

  // /export CSV harus escape koma, kutip ganda, dan newline + punya BOM
  await controller.handleUpdate({ update_id: 24, message: { chat: { id: 123 }, text: '/export' } });
  assert.equal(bot.sentDocuments.length, 1);
  const csvContent = bot.sentDocuments[0].buffer.toString('utf-8');
  assert.ok(csvContent.startsWith('\uFEFFTanggal,Tipe,Kategori,Nominal,Catatan'));
  assert.match(csvContent, /"Ayam ""Geprek"", sambal pedas"/);

  // /logout
  await controller.handleUpdate({ update_id: 25, message: { chat: { id: 123 }, text: '/logout' } });
  assert.equal(db._store.telegram_sessions.has('123'), false);
});

test('Multi-transaction message with explicit date & image document receipt work cleanly', async () => {
  const db = createMockFirestore({
    users: {
      user_1: {
        _profile: { name: 'Agus' },
        _txs: new Map([
          [
            'pemasukan_oct',
            {
              id: 'pemasukan_oct',
              amount: 1000000,
              type: 'pemasukan',
              category: 'Gaji',
              date: '2026-10-25 09:00:00',
              note: 'Gaji Okt',
              created_at: '2026-10-25 09:00:00',
            },
          ],
        ]),
      },
    },
    telegram_sessions: { '999': { uid: 'user_1', recent_chat: [] } },
  });
  const bot = createMockBot();
  let mode = 'multi';

  const model = {
    async generateContent() {
      if (mode === 'multi') {
        return {
          response: {
            candidates: [{ finishReason: 'STOP' }],
            text: () =>
              JSON.stringify({
                action: 'record',
                transactions: [
                  { amount: 15000, type: 'pengeluaran', category: 'Makanan', date: '2026-11-11', note: 'Sarapan' },
                  { amount: 2000, type: 'pengeluaran', category: 'Transportasi', date: '2026-11-11', note: 'Parkir' },
                ],
              }),
          },
        };
      }
      if (mode === 'doc_receipt') {
        return {
          response: {
            candidates: [{ finishReason: 'STOP' }],
            text: () =>
              JSON.stringify({
                action: 'record',
                is_receipt: true,
                transactions: [
                  { amount: 45000, type: 'pengeluaran', category: 'Makanan', date: null, note: 'Nota PNG' },
                ],
              }),
          },
        };
      }
      return {
        response: {
          candidates: [{ finishReason: 'STOP' }],
          text: () =>
            JSON.stringify({
              action: 'summary',
              summary_query: { all_time: true, start_date: null, end_date: null, type: 'all', detail_level: 'summary' },
              transactions: [],
            }),
        },
      };
    },
  };

  const fetchImpl = async () => ({
    ok: true,
    headers: { get: () => 'image/png' },
    async arrayBuffer() {
      return new Uint8Array([1, 2]).buffer;
    },
  });

  const controller = createBotController({
    db,
    bot,
    model,
    fetchImpl,
    env: { SUPABASE_URL: 'https://proj.supabase.co', SUPABASE_ANON_KEY: 'anon' },
    nowFn: () => new Date('2026-11-12T10:00:00.000Z'), // 17:00 WIB
    logger: { log() {}, error() {} },
  });

  // 1. Multi-transaction dengan tanggal spesifik kemarin
  await controller.handleUpdate({
    update_id: 30,
    message: { chat: { id: 999 }, text: 'kemarin sarapan 15rb dan parkir 2rb' },
  });
  const savedAfterMulti = [...db._store.users.get('user_1')._txs.values()];
  assert.equal(savedAfterMulti.length, 3);
  assert.ok(savedAfterMulti.some((t) => t.note === 'Sarapan' && t.date === '2026-11-11 17:00:00'));
  assert.ok(savedAfterMulti.some((t) => t.note === 'Parkir' && t.date === '2026-11-11 17:00:00'));

  // 2. Gambar struk dikirim sebagai document PNG
  mode = 'doc_receipt';
  await controller.handleUpdate({
    update_id: 31,
    message: {
      chat: { id: 999 },
      document: { file_id: 'doc_png_1', mime_type: 'image/png' },
    },
  });
  const savedAfterDoc = [...db._store.users.get('user_1')._txs.values()];
  const pngTx = savedAfterDoc.find((t) => t.note === 'Nota PNG');
  assert.ok(pngTx);
  assert.match(pngTx.image_path, /\.png$/);

  // 3. Summary all_time harus mengikutsertakan transaksi Oktober juga
  mode = 'all_time';
  await controller.handleUpdate({
    update_id: 32,
    message: { chat: { id: 999 }, text: 'semua pemasukan dan pengeluaran sepanjang waktu' },
  });
  const summaryText = bot.sentMessages.at(-1).text;
  assert.match(summaryText, /Semua Waktu/);
  assert.match(summaryText, /Total Pemasukan: Rp1\.000\.000/);
  assert.match(summaryText, /Total Pengeluaran: Rp62\.000/);
});


test('Confirmation message includes accurate Bulan Ini summary (excluding previous month)', async () => {
  const existingTxs = new Map([
    [
      'pemasukan_oct',
      {
        id: 'pemasukan_oct',
        amount: 5000000,
        type: 'pemasukan',
        category: 'Gaji',
        date: '2026-10-25 09:00:00',
        note: 'Gaji Oktober',
        created_at: '2026-10-25 09:00:00',
      },
    ],
    [
      'pemasukan_nov_1',
      {
        id: 'pemasukan_nov_1',
        amount: 2000000,
        type: 'pemasukan',
        category: 'Gaji',
        date: '2026-11-01 09:00:00',
        note: 'Pemasukan Nov',
        created_at: '2026-11-01 09:00:00',
      },
    ],
    [
      'pengeluaran_nov_1',
      {
        id: 'pengeluaran_nov_1',
        amount: 9000,
        type: 'pengeluaran',
        category: 'Belanja',
        date: '2026-11-26 20:59:00',
        note: 'Toko Sembako',
        created_at: '2026-11-26 20:59:00',
      },
    ],
  ]);

  const db = createMockFirestore({
    users: { user_1: { _profile: { name: 'Agus' }, _txs: existingTxs } },
    telegram_sessions: { '999': { uid: 'user_1', recent_chat: [] } },
  });
  const bot = createMockBot();
  const capturedPrompts = [];
  const fetchImpl = async () => ({
    ok: true,
    headers: { get: () => 'image/jpeg' },
    async arrayBuffer() {
      return new Uint8Array([1, 2, 3]).buffer;
    },
  });

  const model = {
    async generateContent(input) {
      capturedPrompts.push(Array.isArray(input) ? input[0] : input);
      return {
        response: {
          candidates: [{ finishReason: 'STOP' }],
          text: () =>
            JSON.stringify({
              action: 'record',
              is_receipt: true,
              transactions: [
                {
                  amount: 90320,
                  type: 'pengeluaran',
                  category: 'Makanan',
                  date: null,
                  note: 'Pesanan Richeese Factory (Pink Lava, Fire Chicken, Fire Wings)',
                },
              ],
            }),
        },
      };
    },
  };

  const controller = createBotController({
    db,
    bot,
    model,
    fetchImpl,
    sleepFn: async () => {},
    nowFn: () => new Date('2026-11-26T15:31:00.000Z'), // 22:31 WIB
    logger: { log() {}, error() {} },
  });

  await controller.handleUpdate({
    update_id: 40,
    message: {
      message_id: 501,
      chat: { id: 999 },
      media_group_id: 'album_1',
      photo: [{ file_id: 'richeese_photo' }],
    },
  });

  const lastMsg = bot.sentMessages[bot.sentMessages.length - 1];
  assert.equal(lastMsg.options.reply_to_message_id, 501);
  assert.match(lastMsg.text, /Transaksi Berhasil Dicatat/);
  assert.match(lastMsg.text, /Rp90\.320/);
  assert.match(lastMsg.text, /Bulan Ini \(November 2026\)/);
  assert.match(lastMsg.text, /Pengeluaran: Rp99\.320/); // 9.000 + 90.320
  assert.match(lastMsg.text, /Pemasukan: Rp2\.000\.000/); // Okt tidak ikut
  assert.match(lastMsg.text, /Selisih: Rp1\.900\.680/);
  assert.match(lastMsg.text, /\n\n💰 \*Total Saldo \(Semua Waktu\):\* Rp6\.900\.680/); // Termasuk Okt Rp5jt

  // Prompt foto harus ringkas (tanpa menyisipkan daftar sampel riwayat)
  assert.doesNotMatch(capturedPrompts[0], /SAMPEL RIWAYAT TRANSAKSI/);
});

test('createGeminiModel switches fallback models on 429/404 and controller falls back to text parser when AI fails', async () => {
  const attemptedModels = [];
  const fakeGenAI = {
    getGenerativeModel({ model }) {
      return {
        async generateContent() {
          attemptedModels.push(model);
          if (model === 'gemini-3.1-flash-lite') {
            const err = new Error('429 Too Many Requests: quota exceeded');
            err.status = 429;
            throw err;
          }
          if (model === 'gemini-2.5-flash') {
            const err = new Error('503 Service Unavailable');
            err.status = 503;
            throw err;
          }
          return {
            response: {
              candidates: [{ finishReason: 'STOP' }],
              text: () =>
                JSON.stringify({
                  action: 'record',
                  transactions: [{ amount: 22000, type: 'pengeluaran', category: 'Makanan', note: 'Kopi Kenangan' }],
                }),
            },
          };
        },
      };
    },
  };

  const fallbackModel = createGeminiModel({
    HarmCategory: {
      HARM_CATEGORY_HARASSMENT: 'H1',
      HARM_CATEGORY_HATE_SPEECH: 'H2',
      HARM_CATEGORY_SEXUALLY_EXPLICIT: 'H3',
      HARM_CATEGORY_DANGEROUS_CONTENT: 'H4',
    },
    HarmBlockThreshold: { BLOCK_ONLY_HIGH: 'B1' },
    apiKey: 'dummy',
    genAIInstance: fakeGenAI,
  });

  const res = await fallbackModel.generateContent('kopi kenangan 22rb', {
    sleepFn: async () => {},
    logger: { log() {}, error() {} },
  });
  assert.deepEqual(attemptedModels, ['gemini-3.1-flash-lite', 'gemini-2.5-flash', 'gemini-2.5-flash-lite']);
  assert.match(res.response.text(), /22000/);

  // Uji total AI outage -> teks transaksi tetap tercatat lewat fallback deterministik!
  const db = createMockFirestore({
    users: { user_1: { _profile: { name: 'Agus' }, _txs: new Map() } },
    telegram_sessions: { '999': { uid: 'user_1', recent_chat: [] } },
  });
  const bot = createMockBot();
  const brokenModel = {
    async generateContent() {
      const err = new Error('503 Service Unavailable');
      err.status = 503;
      throw err;
    },
  };

  const controller = createBotController({
    db,
    bot,
    model: brokenModel,
    sleepFn: async () => {},
    nowFn: () => new Date('2026-11-26T10:00:00.000Z'),
    logger: { log() {}, error() {} },
  });

  // Pertanyaan saat AI mati TIDAK boleh false-save transaksi
  await controller.handleUpdate({
    update_id: 50,
    message: { message_id: 1, chat: { id: 999 }, text: 'kenapa pengeluaran bulan ini 2jt?' },
  });
  assert.equal(db._store.users.get('user_1')._txs.size, 0);

  // Input teks transaksi saat AI mati HARUS tetap berhasil tercatat!
  await controller.handleUpdate({
    update_id: 51,
    message: { message_id: 2, chat: { id: 999 }, text: 'makan bakso 25000 dan parkir 2rb' },
  });

  const savedTxs = [...db._store.users.get('user_1')._txs.values()];
  assert.equal(savedTxs.length, 2);
  assert.ok(savedTxs.some((t) => t.amount === 25000 && t.type === 'pengeluaran' && t.category === 'Makanan'));
  assert.ok(savedTxs.some((t) => t.amount === 2000 && t.type === 'pengeluaran' && t.category === 'Transportasi'));

  const replyText = bot.sentMessages[bot.sentMessages.length - 1].text;
  assert.match(replyText, /2 Transaksi Berhasil Dicatat/);
  assert.match(replyText, /Pengeluaran: Rp27\.000/);
});

test('parseTransactionsFallback supports bare amounts after words ending in n/o and rejects questions/dates', () => {
  const now = new Date('2026-11-26T10:00:00.000Z');

  assert.deepEqual(
    parseTransactionsFallback('jajan soto 15000', now).map((t) => ({ amount: t.amount, type: t.type, category: t.category })),
    [{ amount: 15000, type: 'pengeluaran', category: 'Makanan' }]
  );

  assert.deepEqual(
    parseTransactionsFallback('gaji masuk 5jt', now).map((t) => ({ amount: t.amount, type: t.type, category: t.category })),
    [{ amount: 5000000, type: 'pemasukan', category: 'Gaji' }]
  );

  assert.deepEqual(parseTransactionsFallback('berapa total pengeluaran saya bulan ini?', now), []);
  assert.deepEqual(parseTransactionsFallback('beli 2 gelas pada 26 Nov 2026', now), []);
  assert.equal(normalizeAmount('1.5jt'), 1500000);
  assert.equal(normalizeAmount('25rb'), 25000);
});


test('formatMonthlySummaryFooter separates negative monthly Selisih from positive all-time Total Saldo', () => {
  const decNow = new Date('2026-12-02T04:42:00.000Z'); // 11:42 WIB
  const footer = formatMonthlySummaryFooter(
    [
      { amount: 2000000, type: 'pemasukan', category: 'Gaji', dateOnly: '2026-11-15' },
      { amount: 112060, type: 'pengeluaran', category: 'Makanan', dateOnly: '2026-12-01' },
      { amount: 177200, type: 'pengeluaran', category: 'Belanja', dateOnly: '2026-12-02' },
    ],
    decNow
  );

  assert.match(footer, /Bulan Ini \(Desember 2026\)/);
  assert.match(footer, /Pengeluaran: Rp289\.260/);
  assert.match(footer, /Pemasukan: Rp0/);
  assert.match(footer, /Selisih: -Rp289\.260/);
  assert.match(footer, /\n\n💰 \*Total Saldo \(Semua Waktu\):\* Rp1\.710\.740/);
});

test('Multi-item receipt photo (ShopeeFood + discount voucher) consolidates into 1 transaction with Grand Total', async () => {
  const db = createMockFirestore({
    users: { user_1: { _profile: { name: 'Agus' }, _txs: new Map() } },
    telegram_sessions: { '999': { uid: 'user_1', recent_chat: [] } },
  });
  const bot = createMockBot();
  const capturedPrompts = [];

  const fetchImpl = async (url) => {
    if (url.includes('/storage/v1/object/receipts/')) {
      return { ok: true };
    }
    return {
      ok: true,
      headers: { get: () => 'image/jpeg' },
      async arrayBuffer() {
        return new Uint8Array([1, 2, 3]).buffer;
      },
    };
  };

  // Simulasi AI yang masih memecah struk ShopeeFood jadi 7 item + memberi receipt_total Rp98.700 (setelah voucher -Rp15.300)
  const model = {
    async generateContent(input) {
      capturedPrompts.push(Array.isArray(input) ? input[0] : input);
      return {
        response: {
          candidates: [{ finishReason: 'STOP' }],
          text: () =>
            JSON.stringify({
              action: 'record',
              is_receipt: true,
              receipt_total: 98700,
              transactions: [
                { amount: 50000, type: 'pengeluaran', category: 'Makanan', date: null, note: 'Fire Wings 6pcs' },
                { amount: 34000, type: 'pengeluaran', category: 'Makanan', date: null, note: 'Fire Chicken 1pcs' },
                { amount: 18000, type: 'pengeluaran', category: 'Makanan', date: null, note: 'Pink Lava Large' },
                { amount: 2500, type: 'pengeluaran', category: 'Transportasi', date: null, note: 'Biaya Pengiriman' },
                { amount: 3500, type: 'pengeluaran', category: 'Lainnya', date: null, note: 'Biaya Layanan' },
                { amount: 2000, type: 'pengeluaran', category: 'Lainnya', date: null, note: 'Biaya Lain-lain' },
                { amount: 4000, type: 'pengeluaran', category: 'Lainnya', date: null, note: 'Biaya Pengemasan' },
              ],
            }),
        },
      };
    },
  };

  const controller = createBotController({
    db,
    bot,
    model,
    fetchImpl,
    env: { SUPABASE_URL: 'https://proj.supabase.co', SUPABASE_ANON_KEY: 'anon' },
    nowFn: () => new Date('2026-11-30T13:50:00.000Z'), // 20:50 WIB
    logger: { log() {}, error() {} },
  });

  await controller.handleUpdate({
    update_id: 60,
    message: {
      message_id: 700,
      chat: { id: 999 },
      photo: [{ file_id: 'shopeefood_receipt' }],
    },
  });

  // Prompt harus memerintahkan 1 struk = 1 transaksi Grand Total
  assert.match(capturedPrompts[0], /PENTING UNTUK FOTO STRUK/);
  assert.doesNotMatch(capturedPrompts[0], /SAMPEL RIWAYAT TRANSAKSI/);

  // Hanya 1 transaksi tersimpan di Firestore (tidak jadi 7 duplikat di Galeri)
  const savedTxs = [...db._store.users.get('user_1')._txs.values()];
  assert.equal(savedTxs.length, 1);
  assert.equal(savedTxs[0].amount, 98700);
  assert.equal(savedTxs[0].type, 'pengeluaran');
  assert.equal(savedTxs[0].category, 'Makanan');
  assert.equal(savedTxs[0].note, 'Fire Wings 6pcs, Fire Chicken 1pcs, Pink Lava Large');
  assert.ok(savedTxs[0].image_path.includes('/receipts/user_1/'));

  const replyText = bot.sentMessages[bot.sentMessages.length - 1].text;
  assert.match(replyText, /✅ \*Transaksi Berhasil Dicatat!\*/);
  assert.doesNotMatch(replyText, /7 Transaksi/);
  assert.match(replyText, /Rp98\.700/);
  assert.match(replyText, /Pengeluaran: Rp98\.700/);
});

test('Receipt photo splits only when user explicitly asks in caption, and helper handles missing receipt_total safely', async () => {
  const db = createMockFirestore({
    users: { user_1: { _profile: { name: 'Agus' }, _txs: new Map() } },
    telegram_sessions: { '999': { uid: 'user_1', recent_chat: [] } },
  });
  const bot = createMockBot();
  const fetchImpl = async () => ({
    ok: true,
    headers: { get: () => 'image/jpeg' },
    async arrayBuffer() {
      return new Uint8Array([1, 2]).buffer;
    },
  });

  const model = {
    async generateContent() {
      return {
        response: {
          candidates: [{ finishReason: 'STOP' }],
          text: () =>
            JSON.stringify({
              action: 'record',
              is_receipt: true,
              transactions: [
                { amount: 50000, type: 'pengeluaran', category: 'Makanan', note: 'Fire Wings 6pcs' },
                { amount: 34000, type: 'pengeluaran', category: 'Makanan', note: 'Fire Chicken 1pcs' },
              ],
            }),
        },
      };
    },
  };

  const controller = createBotController({
    db,
    bot,
    model,
    fetchImpl,
    nowFn: () => new Date('2026-12-02T07:00:00.000Z'),
    logger: { log() {}, error() {} },
  });

  await controller.handleUpdate({
    update_id: 61,
    message: {
      message_id: 701,
      chat: { id: 999 },
      caption: 'tolong pisahkan per item',
      photo: [{ file_id: 'split_photo' }],
    },
  });

  assert.equal(db._store.users.get('user_1')._txs.size, 2);

  // Unit check direct helper behaviors
  assert.equal(shouldSplitReceiptItems('1 struk makan siang'), false);
  assert.equal(shouldSplitReceiptItems('pisahkan per item'), true);
  assert.equal(shouldSplitReceiptItems('2 struk belanja'), true);

  // Subtotal + Total Pembayaran tanpa field receipt_total tidak boleh double count
  const noDoubleCount = consolidateReceiptTransactions({
    validTransactions: [
      { amount: 50000, type: 'pengeluaran', category: 'Makanan', date: '2026-12-02 14:00:00', note: 'Menu A' },
      { amount: 52000, type: 'pengeluaran', category: 'Makanan', date: '2026-12-02 14:00:00', note: 'Menu B' },
      { amount: 102000, type: 'pengeluaran', category: 'Makanan', date: '2026-12-02 14:00:00', note: 'Subtotal Pesanan' },
      { amount: 98700, type: 'pengeluaran', category: 'Makanan', date: '2026-12-02 14:00:00', note: 'Total Pembayaran' },
    ],
  });
  assert.equal(noDoubleCount.length, 1);
  assert.equal(noDoubleCount[0].amount, 98700);
  assert.equal(noDoubleCount[0].note, 'Menu A, Menu B');

  // 5+ items diringkas rapi tanpa receipt_total
  const manyItems = consolidateReceiptTransactions({
    validTransactions: [
      { amount: 10000, type: 'pengeluaran', category: 'Belanja', date: '2026-12-02 14:00:00', note: 'Item 1' },
      { amount: 15000, type: 'pengeluaran', category: 'Belanja', date: '2026-12-02 14:00:00', note: 'Item 2' },
      { amount: 20000, type: 'pengeluaran', category: 'Belanja', date: '2026-12-02 14:00:00', note: 'Item 3' },
      { amount: 5000, type: 'pengeluaran', category: 'Belanja', date: '2026-12-02 14:00:00', note: 'Item 4' },
      { amount: 8000, type: 'pengeluaran', category: 'Belanja', date: '2026-12-02 14:00:00', note: 'Item 5' },
    ],
  });
  assert.equal(manyItems.length, 1);
  assert.equal(manyItems[0].amount, 58000);
  assert.equal(manyItems[0].note, 'Item 1, Item 2, Item 3, Item 4 (+1 item lainnya)');

  // Single item subtotal dikoreksi oleh receipt_total
  const fixedSingle = consolidateReceiptTransactions({
    validTransactions: [
      { amount: 102000, type: 'pengeluaran', category: 'Makanan', date: '2026-12-02 14:00:00', note: 'Richeese' },
    ],
    parsedData: { receipt_total: 98700 },
  });
  assert.equal(fixedSingle.length, 1);
  assert.equal(fixedSingle[0].amount, 98700);
});
