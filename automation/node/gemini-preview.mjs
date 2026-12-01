/** Generate a Gemini caption preview without touching published artifacts. */
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const artifactPath = path.join(here, '..', 'artifacts', 'last-run.json');
const run = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
const product = run.product;
const key = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || 'gemini-3.6-flash';
if (!key) throw new Error('GEMINI_API_KEY is not set in automation/.env');

const prompt = `Write one Instagram caption for ${product.name} (${product.subtitle}). Highlights: ${(product.highlights || []).join(', ')}. Price INR ${product.price}. Brand: AquaNest. Audience: Indian homes. Requirements: one strong first line, 2 to 4 short friendly sentences, mention one concrete benefit, soft call to action to aquanest.in, then exactly 8 relevant hashtags on their own line. Do not use emojis, do not invent specs, discounts or offers, and never mention AI or automation. Return only the caption.`;

const res = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
  },
);
const clean = (s) => String(s).split(key).join('[REDACTED]');
const text = clean(await res.text());
if (!res.ok) throw new Error(`Gemini ${res.status}: ${text.slice(0, 900)}`);
const data = JSON.parse(text);
const caption = data.candidates?.[0]?.content?.parts?.find((p) => p.text)?.text?.trim();
if (!caption) throw new Error(`Gemini returned no caption: ${text.slice(0, 900)}`);

const out = path.join(here, '..', 'artifacts', 'gemini-caption-preview.txt');
fs.writeFileSync(out, caption + '\n');
console.log(`Saved ${out}`);
console.log(caption);
