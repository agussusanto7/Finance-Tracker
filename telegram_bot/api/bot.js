const fs = require('fs');
const path = require('path');
const TelegramBot = require('node-telegram-bot-api');
const admin = require('firebase-admin');
const { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } = require('@google/generative-ai');
const {
  createBotController,
  createGeminiModel,
} = require('../lib/bot_core');

let controller = null;
let initError = null;

function loadServiceAccount() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
  }
  const localPath = path.join(__dirname, '../firebase-service-account.json');
  return JSON.parse(fs.readFileSync(localPath, 'utf8'));
}

function getController() {
  if (controller) return controller;
  if (initError) throw initError;

  try {
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert(loadServiceAccount()),
      });
    }

    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token) {
      throw new Error('TELEGRAM_BOT_TOKEN belum diset.');
    }
    const geminiKey = process.env.GEMINI_API_KEY;
    if (!geminiKey) {
      throw new Error('GEMINI_API_KEY belum diset.');
    }

    const db = admin.firestore();
    const model = createGeminiModel({
      GoogleGenerativeAI,
      HarmCategory,
      HarmBlockThreshold,
      apiKey: geminiKey,
      env: process.env,
    });
    const bot = new TelegramBot(token);

    controller = createBotController({
      db,
      bot,
      model,
      adminFieldValue: admin.firestore.FieldValue,
      env: process.env,
    });
    return controller;
  } catch (err) {
    initError = err;
    console.error('❌ Init Bot Error:', err);
    throw err;
  }
}

module.exports = async (request, response) => {
  try {
    if (request.method === 'GET') {
      response.status(200).send('Finance Tracker Telegram Bot Webhook is Active!');
      return;
    }

    if (request.method === 'POST') {
      const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
      if (expectedSecret) {
        const receivedSecret = request.headers && request.headers['x-telegram-bot-api-secret-token'];
        if (receivedSecret !== expectedSecret) {
          response.status(401).send('Unauthorized');
          return;
        }
      }

      const rawBody = request.body;
      const body =
        typeof rawBody === 'string' && rawBody.trim()
          ? JSON.parse(rawBody)
          : rawBody && typeof rawBody === 'object'
            ? rawBody
            : null;
      if (body) {
        await getController().handleUpdate(body);
      }
    }

    response.status(200).send('OK');
  } catch (error) {
    console.error('Webhook Error:', error);
    response.status(500).send('Error');
  }
};
