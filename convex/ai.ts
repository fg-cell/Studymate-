import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { Encodings } from "@pdf-lib/standard-fonts";
import PptxGenJS from "pptxgenjs";
import { v } from "convex/values";

import { internal } from "./_generated/api";
import { action, type ActionCtx } from "./_generated/server";
import { appError, cleanText } from "./helpers";
import { callTextAI, parseJsonObject, requireText } from "./providers";

type Flashcard = { question: string; answer: string };
type QuizQuestion = { question: string; options: string[]; answerIndex: number; explanation?: string };
type StudySet = { summary: string; flashcards: Flashcard[]; quiz: QuizQuestion[] };

async function requirePlusActionUid(ctx: ActionCtx): Promise<string> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw appError("unauthenticated", "Sign in first.");
  const uid = identity.subject;
  const active: boolean = await ctx.runQuery(internal.subscriptions.isActive, { uid });
  if (!active) throw appError("permission-denied", "StudyMate Plus is required for this feature.");
  return uid;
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
          const rawIndex = typeof item.answerIndex === "number" ? item.answerIndex : 0;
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
    throw appError("internal", "The AI returned no study material. Try again.");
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

export const generateStudySet = action({
  args: { text: v.string() },
  handler: async (ctx, args): Promise<StudySet> => {
    await requirePlusActionUid(ctx);
    const text = requireText(args.text);
    const content = await callTextAI(STUDY_SET_PROMPT, `Notes:\n\n${text}`);
    return normalizeStudySet(parseJsonObject(content));
  },
});

const MATERIAL_PROMPT_PDF = `You are StudyMate. Turn the notes into a structured study document.
Return ONLY valid JSON with this exact shape:
{ "title": "...", "sections": [{ "heading": "...", "points": ["...", "..."] }] }
Use 3 to 6 sections with short, clear revision points. Do not use markdown fences.`;

const MATERIAL_PROMPT_SLIDES = `You are StudyMate. Turn the notes into a presentation.
Return ONLY valid JSON with this exact shape:
{ "title": "...", "slides": [{ "title": "...", "bullets": ["...", "..."] }] }
Use 4 to 8 slides with 3 to 5 concise bullets each. Do not use markdown fences.`;

const WIN_ANSI = Encodings.WinAnsi;

// Replaces characters that the standard PDF fonts cannot encode (WinAnsi).
// NFKD normalization turns subscripts/superscripts into plain digits first.
const PDF_REPLACEMENTS: Record<string, string> = {
  "\u03b1": "alpha", "\u03b2": "beta", "\u03b3": "gamma", "\u03b4": "delta",
  "\u03b5": "epsilon", "\u03b6": "zeta", "\u03b7": "eta", "\u03b8": "theta",
  "\u03b9": "iota", "\u03ba": "kappa", "\u03bb": "lambda", "\u03bc": "mu",
  "\u03bd": "nu", "\u03be": "xi", "\u03bf": "omicron", "\u03c0": "pi",
  "\u03c1": "rho", "\u03c2": "sigma", "\u03c3": "sigma", "\u03c4": "tau",
  "\u03c5": "upsilon", "\u03c6": "phi", "\u03c7": "chi", "\u03c8": "psi",
  "\u03c9": "omega",
};

function sanitizePdfText(text: string): string {
  const normalized = text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  let out = "";
  for (const ch of normalized) {
    if (PDF_REPLACEMENTS[ch]) {
      out += PDF_REPLACEMENTS[ch];
      continue;
    }
    const codePoint = ch.codePointAt(0) ?? 0;
    if (WIN_ANSI.canEncodeUnicodeCodePoint(codePoint)) {
      out += ch;
    } else {
      out += " ";
    }
  }
  return out;
}

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 50;

function wrapText(text: string, width: (line: string) => number, maxWidth: number): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (width(next) <= maxWidth || !current) {
      current = next;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [""];
}

async function buildPdf(title: string, sections: { heading: string; points: string[] }[]): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN;
  const maxWidth = PAGE_WIDTH - MARGIN * 2;

  const ensureSpace = (needed: number) => {
    if (y - needed < MARGIN) {
      page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      y = PAGE_HEIGHT - MARGIN;
    }
  };

  const drawText = (
    text: string,
    opts: { size: number; font: typeof font; color: ReturnType<typeof rgb>; gap?: number }
  ) => {
    const lines = wrapText(sanitizePdfText(text), (line) => opts.font.widthOfTextAtSize(line, opts.size), maxWidth);
    for (const line of lines) {
      ensureSpace(opts.size + 6);
      page.drawText(line, {
        x: MARGIN,
        y: y - opts.size,
        size: opts.size,
        font: opts.font,
        color: opts.color,
      });
      y -= opts.size + 5;
    }
    y -= opts.gap ?? 6;
  };

  drawText(title, { size: 22, font: bold, color: rgb(0.12, 0.12, 0.27), gap: 14 });
  for (const section of sections) {
    drawText(section.heading, { size: 15, font: bold, color: rgb(0.31, 0.27, 0.9), gap: 6 });
    for (const point of section.points) {
      drawText(`\u2022 ${point}`, { size: 11, font, color: rgb(0.08, 0.07, 0.17), gap: 2 });
    }
    y -= 6;
  }

  return await pdf.save();
}

async function buildSlides(title: string, slides: { title: string; bullets: string[] }[]): Promise<Uint8Array> {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";

  const cover = pptx.addSlide();
  cover.addText(title, { x: 0.6, y: 2.4, w: 12, h: 1.2, fontSize: 36, bold: true, color: "1F1E45" });
  cover.addText("Generated by StudyMate Plus", { x: 0.6, y: 3.7, w: 12, h: 0.5, fontSize: 16, color: "6B6A85" });

  for (const slide of slides) {
    const page = pptx.addSlide();
    page.addText(slide.title, { x: 0.6, y: 0.5, w: 12, h: 0.8, fontSize: 26, bold: true, color: "4F46E5" });
    page.addText(
      slide.bullets.map((bullet) => ({ text: bullet, options: { bullet: true, breakLine: true } })),
      { x: 0.6, y: 1.5, w: 12, h: 5, fontSize: 18, color: "14132B" }
    );
  }

  const output = await pptx.write({ outputType: "arraybuffer" });
  return output instanceof ArrayBuffer ? new Uint8Array(output) : new Uint8Array(output as Uint8Array);
}

export const generateStudyMaterial = action({
  args: {
    kind: v.union(v.literal("pdf"), v.literal("slides")),
    text: v.string(),
  },
  handler: async (ctx, args): Promise<{ url: string }> => {
    await requirePlusActionUid(ctx);
    const text = requireText(args.text);
    let bytes: Uint8Array;
    let contentType: string;

    if (args.kind === "pdf") {
      const content = await callTextAI(MATERIAL_PROMPT_PDF, `Notes:\n\n${text}`);
      const parsed = parseJsonObject(content);
      const title = cleanText(parsed.title) || "StudyMate study notes";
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
      if (sections.length === 0) throw appError("internal", "The AI returned no sections. Try again.");
      bytes = await buildPdf(title, sections);
      contentType = "application/pdf";
    } else {
      const content = await callTextAI(MATERIAL_PROMPT_SLIDES, `Notes:\n\n${text}`);
      const parsed = parseJsonObject(content);
      const title = cleanText(parsed.title) || "StudyMate slides";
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
      if (slides.length === 0) throw appError("internal", "The AI returned no slides. Try again.");
      bytes = await buildSlides(title, slides);
      contentType = "application/vnd.openxmlformats-officedocument.presentationml.presentation";
    }

    const storageId = await ctx.storage.store(new Blob([bytes as unknown as BlobPart], { type: contentType }));
    const url = await ctx.storage.getUrl(storageId);
    if (!url) throw appError("internal", "Could not save the generated file.");
    return { url };
  },
});
