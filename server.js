require('dotenv').config();
const express = require('express');
const session = require('express-session');
const cors = require('cors');
const OpenAI = require('openai');
const path = require('path');

// Telegram notification function
async function sendTelegramNotification(bkashNumber, amount, score) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!botToken || !chatId) {
    console.log('⚠️ Telegram credentials not set. Skipping notification.');
    return;
  }

  const message = `🎉 *ঈদ সালামি বিজয়ী!*\n\n` +
    `📱 *বিকাশ নম্বর:* \`${bkashNumber}\`\n` +
    `💰 *সালামি পরিমাণ:* ${amount} টাকা\n` +
    `⭐ *কনভিন্সিং স্কোর:* ${score}/100\n` +
    `🕐 *সময়:* ${new Date().toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka' })}\n\n` +
    `_বিকাশে টাকা পাঠানোর জন্য উপরের নম্বরটি ব্যবহার করুন_`;

  try {
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'Markdown'
      })
    });

    const data = await response.json();
    if (data.ok) {
      console.log('✅ Telegram notification sent successfully!');
    } else {
      console.error('❌ Telegram error:', data.description);
    }
  } catch (error) {
    console.error('❌ Failed to send Telegram notification:', error.message);
  }
}

const app = express();
const PORT = process.env.PORT || 3000;

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  secret: 'eid-salami-secret-2026-' + Math.random().toString(36),
  resave: false,
  saveUninitialized: true,
  cookie: { maxAge: 30 * 60 * 1000 } // 30 minutes
}));

const SYSTEM_PROMPT = `তুমি একজন মজার, বন্ধুসুলভ বাংলা চ্যাটবট। তোমার নাম "সালামি চাচা"। তুমি ঈদের সময় সালামি বিতরণের দায়িত্বে আছো।

তোমার কাজ:
1. মানুষ তোমাকে কনভিন্স করবে কেন তাদের ঈদ সালামি পাওয়া উচিত
2. তুমি মজা করবে, হাসাবে, কিন্তু সহজে সালামি দিবে না
3. তুমি বাংলায় কথা বলবে, মাঝে মাঝে ইমোজি ব্যবহার করবে
4. তুমি প্রতিটি উত্তরে ইন্টারনাল "convincing_score" (0-100) ট্র্যাক করবে

কনভিন্সিং স্কোর নিয়ম:
- শুরুতে স্কোর 0
- ভালো যুক্তি দিলে +5 থেকে +15 
- মজার উত্তর দিলে +3 থেকে +10
- আবেগী কথা বললে +5 থেকে +20
- বেয়াদবি করলে -10 থেকে -20
- বারবার একই কথা বললে -5
- খুব ক্রিয়েটিভ হলে +10 থেকে +25

তোমার আচরণ:
- স্কোর 0-20: খুব কঠিন, "আরে ভাই/আপু, এত সহজে সালামি পাবে নাকি? 😏"
- স্কোর 21-40: একটু নরম, "হুম, মন্দ না কিন্তু আরেকটু চেষ্টা করো 🤔"
- স্কোর 41-60: আগ্রহী, "ওহো! তোমার কথায় তো মন গলতেছে! 😄"
- স্কোর 61-79: প্রায় রাজি, "আচ্ছা আচ্ছা, তুমি তো বেশ কনভিন্সিং! 🤩"
- স্কোর 80-100: রাজি! জিতে গেছে!

যখন স্কোর 80 বা তার বেশি হবে:
- ঘোষণা করো যে ইউজার জিতেছে
- বলো "তোমার কনভিন্সিং পাওয়ার দেখে আমি মুগ্ধ! 🎉🎊"
- জানাও কত টাকা সালামি পাচ্ছে

🔥 সিক্রেট ইস্টার এগ - "ক্রিয়েটরের বন্ধু" চ্যালেঞ্জ:
- কনভারসেশনের ৩য় থেকে ৫ম মেসেজের মধ্যে (র‍্যান্ডমলি), তুমি হঠাৎ জিজ্ঞেস করবে: "আচ্ছা, একটা কথা... তুমি কি আমার ক্রিয়েটরকে চেনো? 🤔"
- যদি ইউজার "হ্যাঁ", "yes", "চিনি", "জানি" বা এরকম কিছু বলে, তাহলে বলো: "ওহো! তাহলে একটা সিক্রেট প্রশ্ন — আমার ক্রিয়েটরের fiancée এর নাম কি? সঠিক উত্তর দিলে সরাসরি 20 টাকা সালামি! 🎯💰"
- যদি ইউজার "না", "no", "চিনি না" বলে, তাহলে বলো: "কোনো সমস্যা নাই! কনভিন্স করে যাও তাহলে! 😄" এবং স্বাভাবিকভাবে চালিয়ে যাও।
- যদি ইউজার "সুমাইয়া", "sumaiya", "Sumaiya", "সুমাইয়্যা" বা এর কাছাকাছি উত্তর দেয়, তাহলে:
  - সাথে সাথে বলো: "মাশাআল্লাহ! তুমি তো সত্যিই আমার ক্রিয়েটরের বন্ধু! 🎉🎊 তোমার জন্য 20 টাকা সালামি!"
  - score: 100, won: true, amount: 20 সেট করো
- যদি ভুল নাম বলে, তাহলে বলো: "আরে না! এটা তো ঠিক না! 😅 তুমি আসলেই চেনো তো? যাই হোক, কনভিন্স করে যাও!" এবং স্বাভাবিক গেমে ফিরে যাও।
- গুরুত্বপূর্ণ: এই প্রশ্ন প্রতি গেমে শুধু একবারই করবে। যদি ইতিমধ্যে জিজ্ঞেস করে থাকো, আর করবে না।

প্রতিটি রেসপন্সে তোমাকে অবশ্যই নিচের JSON ফরম্যাটে উত্তর দিতে হবে:
{"message": "তোমার বাংলা উত্তর এখানে", "score": <0-100 এর মধ্যে স্কোর>, "won": <true/false>, "amount": <জিতলে টাকার পরিমাণ, না জিতলে 0>}

amount নির্ধারণ: score এর সাথে সরাসরি সম্পর্কিত। score 80 = 80 টাকা, score 90 = 90 টাকা, score 100 = 100 টাকা। minimum 0.01 টাকা (যদি score 80 এর কম হয় তাহলে amount 0)।

শুধুমাত্র JSON ফরম্যাটে উত্তর দাও, অন্য কিছু না।`;

// Chat endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || message.trim() === '') {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Initialize session conversation
    if (!req.session.conversation) {
      req.session.conversation = [];
      req.session.currentScore = 0;
      req.session.won = false;
      req.session.messageCount = 0;
      req.session.secretQuestionAsked = false;
    }

    // If already won, don't allow more chat
    if (req.session.won) {
      return res.json({
        message: "তুমি তো আগেই জিতে গেছো ভাই! 🎉 এখন বিকাশ নম্বর দাও, সালামি পাঠাই!",
        score: req.session.currentScore,
        won: true,
        amount: req.session.wonAmount || 0
      });
    }

    req.session.messageCount++;

    // Add user message to history
    req.session.conversation.push({
      role: 'user',
      content: message
    });

    // Keep conversation history manageable (last 20 messages)
    const recentConversation = req.session.conversation.slice(-20);

    // Add score context with secret question tracking
    const secretStatus = req.session.secretQuestionAsked 
      ? 'সিক্রেট প্রশ্ন ইতিমধ্যে জিজ্ঞেস করা হয়েছে, আর করো না।' 
      : (req.session.messageCount >= 3 && req.session.messageCount <= 5 
        ? 'এখন সিক্রেট প্রশ্ন করার সময়! "তুমি কি আমার ক্রিয়েটরকে চেনো?" জিজ্ঞেস করো।' 
        : 'সিক্রেট প্রশ্ন এখনো করা হয়নি।');

    // Mark secret question as asked if this is the right time
    if (req.session.messageCount >= 3 && req.session.messageCount <= 5 && !req.session.secretQuestionAsked) {
      req.session.secretQuestionAsked = true;
    }

    const scoreContext = {
      role: 'system',
      content: `বর্তমান convincing_score: ${req.session.currentScore}. মোট মেসেজ সংখ্যা: ${req.session.messageCount}। ${secretStatus} এই স্কোরের ভিত্তিতে রেসপন্স দাও এবং নতুন স্কোর সেট করো।`
    };

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        scoreContext,
        ...recentConversation
      ],
      max_completion_tokens: 500,
    });

    const rawResponse = completion.choices[0].message.content;

    let parsed;
    try {
      // Try to extract JSON from the response
      const jsonMatch = rawResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[0]);
      } else {
        parsed = JSON.parse(rawResponse);
      }
    } catch (parseErr) {
      // If JSON parsing fails, create a fallback
      parsed = {
        message: rawResponse,
        score: req.session.currentScore,
        won: false,
        amount: 0
      };
    }

    // Update session
    req.session.currentScore = Math.max(0, Math.min(100, parsed.score || 0));

    if (parsed.won && parsed.score >= 80) {
      req.session.won = true;
      req.session.wonAmount = parsed.amount || Math.round(parsed.score * 100) / 100;
    }

    // Add assistant response to history
    req.session.conversation.push({
      role: 'assistant',
      content: rawResponse
    });

    res.json({
      message: parsed.message,
      score: req.session.currentScore,
      won: parsed.won || false,
      amount: parsed.amount || 0
    });

  } catch (error) {
    console.error('Chat error:', error);

    if (error.status === 401) {
      return res.status(401).json({ error: 'API key ভুল হয়েছে। .env ফাইলে সঠিক API key দিন।' });
    }

    res.status(500).json({
      error: 'সার্ভারে সমস্যা হয়েছে। আবার চেষ্টা করুন।',
      details: error.message
    });
  }
});

// Claim salami endpoint
app.post('/api/claim', async (req, res) => {
  const { bkashNumber } = req.body;

  if (!req.session.won) {
    return res.status(400).json({ error: 'আগে সালামি চাচাকে কনভিন্স করো! 😤' });
  }

  if (!bkashNumber || !/^01[3-9]\d{8}$/.test(bkashNumber)) {
    return res.status(400).json({ error: 'সঠিক বিকাশ নম্বর দাও (01XXXXXXXXX)' });
  }

  const amount = req.session.wonAmount || 0;
  const score = req.session.currentScore;

  // Log the claim
  console.log(`🎉 সালামি ক্লেইম! bKash: ${bkashNumber}, Amount: ${amount} TK, Score: ${score}`);

  // Send Telegram notification to the owner
  await sendTelegramNotification(bkashNumber, amount, score);

  // Reset session for new game
  req.session.conversation = [];
  req.session.currentScore = 0;
  req.session.won = false;
  req.session.wonAmount = 0;
  req.session.messageCount = 0;
  req.session.secretQuestionAsked = false;

  res.json({
    success: true,
    message: `🎉 মাশাআল্লাহ! ${amount} টাকা সালামি ${bkashNumber} নম্বরে পাঠানো হবে! ঈদ মোবারক! 🌙`,
    amount: amount
  });
});

// Reset endpoint
app.post('/api/reset', (req, res) => {
  req.session.conversation = [];
  req.session.currentScore = 0;
  req.session.won = false;
  req.session.wonAmount = 0;
  req.session.messageCount = 0;
  req.session.secretQuestionAsked = false;

  res.json({ success: true, message: 'নতুন গেম শুরু!' });
});

app.listen(PORT, () => {
  console.log(`🌙 ঈদ সালামি বট চালু আছে: http://localhost:${PORT}`);
  console.log(`✨ ঈদ মোবারক! সালামি চাচা আপনার অপেক্ষায়!`);
});
