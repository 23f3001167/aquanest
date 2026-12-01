/** Generate a Groq caption preview without touching published artifacts. */
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const artifactPath = path.join(here, '..', 'artifacts', 'last-run.json');
const run = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
const product = run.product;
const key = process.env.GROQ_API_KEY;
if (!key) throw new Error('GROQ_API_KEY is not set in automation/.env');

const prompt = `Write one Instagram caption for ${product.name} (${product.subtitle}). Highlights: ${(product.highlights || []).join(', ')}. Price INR ${product.price}. Brand: AquaNest. Audience: Indian homes. Requirements: one strong first line, 2 to 4 short friendly sentences, mention one concrete benefit, soft call to action to aquanest.in, then exactly 8 relevant hashtags on their own line. Do not use emojis, do not invent specs, discounts or offers, and never mention AI or automation. Return only the caption.`;

const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
  method: 'POST',
  headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({
    model: process.env.GROQ_MODEL || 'qwen/qwen3.8-27b',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7,
    max_tokens: 700,
  }),
});
if (!res.ok) throw new Error(`Groq ${res.status}: ${await res.text()}`);
const data = await res.json();
const caption = data.choices?.[0]?.message?.content?.trim();
if (!caption) throw new Error(`Groq returned no caption: ${JSON.stringify(data).slice(0, 1200)}`);

const out = path.join(here, '..', 'artifacts', 'groq-caption-preview.txt');
fs.writeFileSync(out, caption + '\n');
console.log(`Saved ${out}`);
console.log(caption);
