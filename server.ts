import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '256kb' }));

app.post('/api/assistant', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'مفتاح خدمة المساعد الذكي غير مهيأ حالياً في إعدادات الخادم.',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | null;
    const task = typeof body?.task === 'string' ? body.task.trim() : '';
    const subject = typeof body?.subject === 'string' ? body.subject.trim() : '';
    const text = typeof body?.text === 'string' ? body.text.trim() : '';

    if (!task || !text) {
      res.status(400).json({ error: 'يرجى كتابة نص الرسالة والمهمة المطلوبة أولاً.' });
      return;
    }

    if (task.length > 500 || subject.length > 500 || text.length > 12000) {
      res.status(400).json({ error: 'النص أطول من الحد المسموح به للطلب الواحد.' });
      return;
    }

    const prompt = [
      `المهمة: ${task}`,
      subject ? `الموضوع: ${subject}` : '',
      'النص:',
      text,
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'أنت خبير في المراسلات الحكومية الرسمية لوزارة التربية والتعليم في مملكة البحرين. نفّذ المهمة المطلوبة بدقة ومهنية. لا تخترع أرقاماً أو تواريخ أو أسماء، واترك الفراغات كما هي. مسميات الوظائف الرسمية لا تُؤنّث. اكتب التواريخ بهذا الترتيب: 22 ديسمبر 2026م. أعد متن الرسالة فقط دون تحية أو خاتمة أو شرح إضافي أو رموز تنسيق مثل النجوم أو الشرطات الزائدة.',
      input: prompt,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const output = interaction.output_text?.trim();
    if (!output) {
      res.status(502).json({ error: 'لم يصل رد نصي من المساعد الذكي. حاول مرة أخرى.' });
      return;
    }

    res.json({ text: output });
  } catch (err: unknown) {
    const status =
      typeof err === 'object' && err !== null && 'status' in err && typeof err.status === 'number'
        ? err.status
        : 500;
    const message =
      status === 429
        ? 'الطلبات كثيرة في الوقت الحالي، انتظر لحظة ثم أعد المحاولة.'
        : status === 401 || status === 403
          ? 'تعذّر التحقق من صلاحية الوصول لخدمة المساعد الذكي. يرجى مراجعة مفتاح الخدمة في الإعدادات.'
          : 'تعذّر تنفيذ الطلب الآن. حاول مرة أخرى بعد قليل.';
    console.error('Assistant API error:', err instanceof Error ? err.message : err);
    res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
  }
});

async function start() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
