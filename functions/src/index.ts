import { randomUUID } from 'node:crypto';

import PDFDocument from 'pdfkit';
import PptxGenJS from 'pptxgenjs';
import { initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { HttpsError, onCall, onRequest, type CallableRequest } from 'firebase-functions/v2/https';
import { defineSecret, defineString } from 'firebase-functions/params';
import Stripe from 'stripe';

initializeApp();
const db = getFirestore();

const QIANFAN_API_KEY = defineSecret('QIANFAN_API_KEY');
const STRIPE_SECRET_KEY = defineSecret('STRIPE_SECRET_KEY');
const STRIPE_WEBHOOK_SECRET = defineSecret('STRIPE_WEBHOOK_SECRET');
const STRIPE_PRICE_ID = defineString('STRIPE_PRICE_ID');
const APP_URL = defineString('APP_URL');
const QIANFAN_MODEL = defineString('QIANFAN_MODEL', { default: 'ernie-4.0-turbo-8k' });

const QIANFAN_ENDPOINT = 'https://qianfan.baidubce.com/v2/chat/completions';
const MAX_TEXT_LENGTH = 20000;

type Flashcard = { question: string; answer: string };
type QuizQuestion = { question: string; options: string[]; answerIndex: number; explanation?: string };
type StudySet = { summary: string; flashcards: Flashcard[]; quiz: QuizQuestion[] };

function cleanText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function requireText(value: unknown): string {
  const text = cleanText(value);
  if (text.length < 20) throw new HttpsError('invalid-argument', 'Paste at least 20 characters of notes.');
  if (text.length > MAX_TEXT_LENGTH) {
    throw new HttpsError('invalid-argument', 'Notes are too long. Use 20,000 characters or less.');
  }
  return text;
}

/** Plus is verified on the server. A local client flag can never pass this check. */
async function requirePlus(auth: CallableRequest['auth']): Promise<string> {
  if (!auth?.uid) throw new HttpsError('unauthenticated', 'Sign in first.');
  const snap = await db.doc(`users/${auth.uid}/subscription/current`).get();
  const data = snap.exists ? (snap.data() as Record<string, unknown> | undefined) : undefined;
  if (!snap.exists || data?.active !== true) {
    throw new HttpsError('permission-denied', 'StudyMate Plus is required for this feature.');
  }
  return auth.uid;
}

async function callQianfan(apiKey: string, systemPrompt: string, userPrompt: string): Promise<string> {
  if (!apiKey) throw new HttpsError('failed-precondition', 'QIANFAN_API_KEY is not configured.');
  const model = QIANFAN_MODEL.value() || 'ernie-4.0-turbo-8k';

  let response: Response;
  try {
    response = await fetch(QIANFAN_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.4,
        max_tokens: 2048,
      }),
    });
  } catch {
    throw new HttpsError('unavailable', 'Could not reach the AI provider. Try again later.');
  }

  if (!response.ok) {
    throw new HttpsError('internal', `The AI provider returned an error (${response.status}).`);
  }

  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new HttpsError('internal', 'The AI provider returned an empty response.');
  return content;
}

function parseJsonObject(content: string): Record<string, unknown> {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(content);
  const candidate = fenced ? fenced[1] : content;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start < 0 || end <= start) {
    throw new HttpsError('internal', 'The AI returned an unreadable response. Try again.');
  }
  try {
    const parsed: unknown = JSON.parse(candidate.slice(start, end + 1));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Not an object');
    }
    return parsed as Record<string, unknown>;
  } catch {
    throw new HttpsError('internal', 'The AI returned an unreadable response. Try again.');
  }
}

function normalizeStudySet(raw: Record<string, unknown>): StudySet {
  const summary = cleanText(raw.summary);

  const flashcards: Flashcard[] = Array.isArray(raw.flashcards)
    ? raw.flashcards
        .map((entry) => {
          const card = (entry ?? {}) as Record<string, unknown>;
          return { question: cleanText(card.question), answer: cleanText(card.answer) };
        })
        .filter((card) => card.question.length > 0 && card.answer.length > 0)
        .slice(0, 12)
    : [];

  const quiz: QuizQuestion[] = Array.isArray(raw.quiz)
    ? raw.quiz
        .map((entry) => {
          const item = (entry ?? {}) as Record<string, unknown>;
          const options = Array.isArray(item.options)
            ? item.options.map((option) => cleanText(option)).filter((option) => option.length > 0)
            : [];
          const rawIndex = typeof item.answerIndex === 'number' ? item.answerIndex : 0;
          const answerIndex = rawIndex >= 0 && rawIndex < options.length ? rawIndex : 0;
          return {
            question: cleanText(item.question),
            options,
            answerIndex,
            explanation: cleanText(item.explanation) || undefined,
          };
        })
        .filter((question) => question.question.length > 0 && question.options.length >= 2)
        .slice(0, 8)
    : [];

  if (!summary && flashcards.length === 0 && quiz.length === 0) {
    throw new HttpsError('internal', 'The AI returned no study material. Try again.');
  }

  return { summary, flashcards, quiz };
}

const STUDY_SET_PROMPT = `You are StudyMate, a study assistant for students.
Return ONLY valid JSON with this exact shape:
{
  "summary": "a clear study summary (max 200 words)",
  "flashcards": [{ "question": "...", "answer": "..." }],
  "quiz": [{ "question": "...", "options": ["A", "B", "C", "D"], "answerIndex": 0, "explanation": "..." }]
}
Create 6 to 8 flashcards and 4 to 6 quiz questions. Every quiz question must have 4 options and one correct answerIndex (0-based).
Do not wrap the JSON in markdown fences. Base everything only on the notes.`;

export const generateStudySet = onCall(
  { secrets: [QIANFAN_API_KEY], cors: true },
  async (request) => {
    await requirePlus(request.auth);
    const text = requireText((request.data as Record<string, unknown> | undefined)?.text);
    const content = await callQianfan(QIANFAN_API_KEY.value(), STUDY_SET_PROMPT, `Notes:\n\n${text}`);
    return normalizeStudySet(parseJsonObject(content));
  }
);

export const createCheckout = onCall(
  { secrets: [STRIPE_SECRET_KEY], cors: true },
  async (request) => {
    if (!request.auth?.uid) throw new HttpsError('unauthenticated', 'Sign in first.');

    const secretKey = STRIPE_SECRET_KEY.value();
    const priceId = STRIPE_PRICE_ID.value();
    const appUrl = APP_URL.value();
    if (!secretKey || !priceId || !appUrl) {
      throw new HttpsError(
        'failed-precondition',
        'Stripe checkout is not configured. Set STRIPE_SECRET_KEY, STRIPE_PRICE_ID and APP_URL.'
      );
    }

    const stripe = new Stripe(secretKey);
    const uid = request.auth.uid;
    const email = request.auth.token.email;

    try {
      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        line_items: [{ price: priceId, quantity: 1 }],
        customer_email: typeof email === 'string' ? email : undefined,
        client_reference_id: uid,
        metadata: { uid },
        subscription_data: { metadata: { uid } },
        success_url: `${appUrl}/subscription?checkout=success`,
        cancel_url: `${appUrl}/subscription?checkout=cancel`,
      });
      if (!session.url) throw new HttpsError('internal', 'Stripe did not return a checkout URL.');
      return { url: session.url };
    } catch (error) {
      if (error instanceof HttpsError) throw error;
      throw new HttpsError('internal', 'Could not create the checkout session.');
    }
  }
);

async function setSubscriptionDoc(
  uid: string,
  data: {
    active: boolean;
    status: string;
    stripeCustomerId?: string;
    stripeSubscriptionId?: string;
    currentPeriodEnd?: number;
  }
): Promise<void> {
  await db.doc(`users/${uid}/subscription/current`).set(
    {
      ...data,
      plan: data.active ? 'Plus' : 'Free',
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
}

export const stripeWebhook = onRequest(
  { secrets: [STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET] },
  async (req, res) => {
    const secretKey = STRIPE_SECRET_KEY.value();
    const webhookSecret = STRIPE_WEBHOOK_SECRET.value();
    const signature = req.headers['stripe-signature'];
    if (!secretKey || !webhookSecret) {
      res.status(500).send('Stripe secrets are not configured.');
      return;
    }
    if (!signature || typeof signature !== 'string') {
      res.status(400).send('Missing Stripe signature.');
      return;
    }

    const stripe = new Stripe(secretKey);
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(req.rawBody, signature, webhookSecret);
    } catch {
      res.status(400).send('Invalid Stripe signature.');
      return;
    }

    try {
      if (event.type === 'checkout.session.completed') {
        const session = event.data.object as Stripe.Checkout.Session;
        const uid = session.metadata?.uid || session.client_reference_id || '';
        if (uid) {
          await setSubscriptionDoc(uid, {
            active: true,
            status: 'active',
            stripeCustomerId: typeof session.customer === 'string' ? session.customer : undefined,
            stripeSubscriptionId: typeof session.subscription === 'string' ? session.subscription : undefined,
          });
        }
      } else if (
        event.type === 'customer.subscription.created' ||
        event.type === 'customer.subscription.updated' ||
        event.type === 'customer.subscription.deleted'
      ) {
        const subscription = event.data.object as Stripe.Subscription;
        const uid = subscription.metadata?.uid || '';
        if (uid) {
          const active = subscription.status === 'active' || subscription.status === 'trialing';
          const periodEnd = (subscription as unknown as { current_period_end?: number }).current_period_end;
          await setSubscriptionDoc(uid, {
            active,
            status: subscription.status,
            stripeCustomerId: typeof subscription.customer === 'string' ? subscription.customer : undefined,
            stripeSubscriptionId: subscription.id,
            currentPeriodEnd: typeof periodEnd === 'number' ? periodEnd : undefined,
          });
        }
      }
      res.json({ received: true });
    } catch {
      res.status(500).send('Webhook handler failed.');
    }
  }
);

const MATERIAL_PROMPT_PDF = `You are StudyMate. Turn the notes into a structured study document.
Return ONLY valid JSON with this exact shape:
{ "title": "...", "sections": [{ "heading": "...", "points": ["...", "..."] }] }
Use 3 to 6 sections with short, clear revision points. Do not use markdown fences.`;

const MATERIAL_PROMPT_SLIDES = `You are StudyMate. Turn the notes into a presentation.
Return ONLY valid JSON with this exact shape:
{ "title": "...", "slides": [{ "title": "...", "bullets": ["...", "..."] }] }
Use 4 to 8 slides with 3 to 5 concise bullets each. Do not use markdown fences.`;

function buildPdf(title: string, sections: { heading: string; points: string[] }[]): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(22).fillColor('#1F1E45').text(title, { align: 'center' });
    doc.moveDown();
    for (const section of sections) {
      doc.fontSize(15).fillColor('#4F46E5').text(section.heading);
      doc.moveDown(0.3);
      doc.fontSize(11).fillColor('#14132B');
      for (const point of section.points) {
        doc.text(`• ${point}`);
      }
      doc.moveDown();
    }
    doc.end();
  });
}

async function buildSlides(title: string, slides: { title: string; bullets: string[] }[]): Promise<Buffer> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';

  const cover = pptx.addSlide();
  cover.addText(title, { x: 0.6, y: 2.4, w: 12, h: 1.2, fontSize: 36, bold: true, color: '1F1E45' });
  cover.addText('Generated by StudyMate Plus', { x: 0.6, y: 3.7, w: 12, h: 0.5, fontSize: 16, color: '6B6A85' });

  for (const slide of slides) {
    const page = pptx.addSlide();
    page.addText(slide.title, { x: 0.6, y: 0.5, w: 12, h: 0.8, fontSize: 26, bold: true, color: '4F46E5' });
    page.addText(
      slide.bullets.map((bullet) => ({ text: bullet, options: { bullet: true, breakLine: true } })),
      { x: 0.6, y: 1.5, w: 12, h: 5, fontSize: 18, color: '14132B' }
    );
  }

  const output = await pptx.write({ outputType: 'nodebuffer' });
  return Buffer.isBuffer(output) ? output : Buffer.from(output as ArrayBuffer);
}

async function uploadGeneratedFile(
  uid: string,
  kind: 'pdf' | 'slides',
  buffer: Buffer
): Promise<string> {
  const bucket = getStorage().bucket();
  const ext = kind === 'pdf' ? 'pdf' : 'pptx';
  const contentType =
    kind === 'pdf'
      ? 'application/pdf'
      : 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
  const filePath = `users/${uid}/generated/${kind}-${Date.now()}.${ext}`;
  const token = randomUUID();

  await bucket.file(filePath).save(buffer, {
    contentType,
    metadata: { metadata: { firebaseStorageDownloadTokens: token } },
  });

  return `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(filePath)}?alt=media&token=${token}`;
}

export const generateStudyMaterial = onCall(
  { secrets: [QIANFAN_API_KEY], cors: true, timeoutSeconds: 120, memory: '512MiB' },
  async (request) => {
    const uid = await requirePlus(request.auth);
    const data = (request.data ?? {}) as Record<string, unknown>;
    const kind = data.kind === 'slides' ? 'slides' : data.kind === 'pdf' ? 'pdf' : null;
    if (!kind) throw new HttpsError('invalid-argument', 'Choose PDF or slides.');
    const text = requireText(data.text);

    const apiKey = QIANFAN_API_KEY.value();
    let url: string;

    if (kind === 'pdf') {
      const content = await callQianfan(apiKey, MATERIAL_PROMPT_PDF, `Notes:\n\n${text}`);
      const parsed = parseJsonObject(content);
      const title = cleanText(parsed.title) || 'StudyMate study notes';
      const sections = Array.isArray(parsed.sections)
        ? parsed.sections
            .map((entry) => {
              const section = (entry ?? {}) as Record<string, unknown>;
              return {
                heading: cleanText(section.heading),
                points: Array.isArray(section.points)
                  ? section.points.map((point) => cleanText(point)).filter((point) => point.length > 0)
                  : [],
              };
            })
            .filter((section) => section.heading.length > 0)
        : [];
      if (sections.length === 0) throw new HttpsError('internal', 'The AI returned no sections. Try again.');
      const buffer = await buildPdf(title, sections);
      url = await uploadGeneratedFile(uid, 'pdf', buffer);
    } else {
      const content = await callQianfan(apiKey, MATERIAL_PROMPT_SLIDES, `Notes:\n\n${text}`);
      const parsed = parseJsonObject(content);
      const title = cleanText(parsed.title) || 'StudyMate slides';
      const slides = Array.isArray(parsed.slides)
        ? parsed.slides
            .map((entry) => {
              const slide = (entry ?? {}) as Record<string, unknown>;
              return {
                title: cleanText(slide.title),
                bullets: Array.isArray(slide.bullets)
                  ? slide.bullets.map((bullet) => cleanText(bullet)).filter((bullet) => bullet.length > 0)
                  : [],
              };
            })
            .filter((slide) => slide.title.length > 0)
        : [];
      if (slides.length === 0) throw new HttpsError('internal', 'The AI returned no slides. Try again.');
      const buffer = await buildSlides(title, slides);
      url = await uploadGeneratedFile(uid, 'slides', buffer);
    }

    return { url };
  }
);
