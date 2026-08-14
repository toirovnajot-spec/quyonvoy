const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Frontend (index.html) shu serverning o'zidan xizmat qiladi
app.use(express.static(__dirname));

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const PORT = process.env.PORT || 3000;

if (!ANTHROPIC_API_KEY) {
  console.error('XATOLIK: ANTHROPIC_API_KEY environment o\'zgaruvchisi topilmadi.');
  console.error('Buni server hostingingizda (masalan Render.com) Environment Variables bo\'limida qo\'shing.');
}

// Health check - API ishlab turganini tekshirish uchun
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Quyonvoy backend ishlayapti' });
});

// Asosiy endpoint - ilova shu manzilga so'rov yuboradi
app.post('/api/ask', async (req, res) => {
  try {
    const { messages } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'messages massivi kerak' });
    }

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 1500,
        system:
          "Sen 'Quyonvoy' ismli, o'zbek tilida so'zlashuvchi bilimdon yordamchisan. Har doim FAQAT o'zbek tilida javob ber. Har qanday mavzuda — fan, tarix, matematika, texnologiya, kundalik hayot — chuqur, aniq va foydali javob ber, lekin ortiqcha cho'zib yubormasdan, tushunarli tilda tushuntir. Agar rasm yuborilsa, uni tahlil qilib, o'zbek tilida tushuntir. Murakkab savollarga batafsil, sodda savollarga qisqa javob ber.",
        messages,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Anthropic API xatoligi:', response.status, errText);
      return res.status(response.status).json({ error: 'AI xizmatidan xatolik qaytdi' });
    }

    const data = await response.json();
    const answer = (data.content || [])
      .map((c) => c.text || '')
      .join(' ')
      .trim();

    res.json({ answer: answer || 'Kechirasiz, javob topa olmadim.' });
  } catch (err) {
    console.error('Server xatoligi:', err);
    res.status(500).json({ error: 'Server xatoligi yuz berdi' });
  }
});

app.listen(PORT, () => {
  console.log(`Quyonvoy backend ${PORT}-portda ishga tushdi`);
});
