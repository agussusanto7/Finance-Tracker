require('dotenv').config();
const fs = require('fs');
const path = require('path');
const http = require('http');
const TelegramBot = require('node-telegram-bot-api');
const admin = require('firebase-admin');
const { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } = require('@google/generative-ai');
const {
  createBotController,
  createGeminiModel,
} = require('./lib/bot_core');

try {
  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT
    ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
    : JSON.parse(fs.readFileSync(path.join(__dirname, 'firebase-service-account.json'), 'utf8'));

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
  console.log('✅ Firebase berhasil dikonfigurasi.');
} catch (error) {
  console.error('❌ ERROR: Konfigurasi Firebase Service Account tidak ditemukan atau tidak valid!', error);
  process.exit(1);
}

const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token || token === 'TOKEN_TELEGRAM_KAMU_DISINI') {
  console.error('❌ ERROR: TELEGRAM_BOT_TOKEN belum diisi di file .env!');
  process.exit(1);
}

const geminiKey = process.env.GEMINI_API_KEY;
if (!geminiKey) {
  console.error('❌ ERROR: GEMINI_API_KEY belum diisi di file .env!');
  process.exit(1);
}

const db = admin.firestore();
const model = createGeminiModel({
  GoogleGenerativeAI,
  HarmCategory,
  HarmBlockThreshold,
  apiKey: geminiKey,
  env: process.env,
});

const bot = new TelegramBot(token, { polling: true });
const controller = createBotController({
  db,
  bot,
  model,
  adminFieldValue: admin.firestore.FieldValue,
  env: process.env,
});

console.log('🤖 Bot Telegram sudah berjalan! Siap menerima pesan...');

bot.on('message', (msg) => {
  controller.handleMessage(msg).catch((err) => {
    console.error('Polling Message Error:', err);
  });
});

// Dummy Web Server untuk platform hosting (Render/Heroku)
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Finance Tracker Telegram Bot is Running!');
});
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`🌐 Dummy Web Server berjalan di port ${PORT}`);
});
