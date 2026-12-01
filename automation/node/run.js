/**
 * AquaNest daily Instagram automation.
 *
 * Runs once a day (cron: "0 9 * * *" IST). Picks one product from the catalogue,
 * writes an AI caption + hashtags, generates an AI product image, uploads it to
 * an image host, publishes it to Instagram via the Meta Graph API, and logs the
 * result to Google Sheets. Bonus: pushes the same creative to WhatsApp Status
 * through WAHA.
 *
 * Dry-run mode (DRY_RUN=1, the default when no IG token is set) performs every
 * step except the actual publish, and writes the artefacts to ./artifacts so
 * the submission recording can show them.
 *
 * Required env (see automation/.env.example):
 *   IG_USER_ID, IG_ACCESS_TOKEN, CLOUDINARY_URL (or IMGBB_KEY)
 *   GROQ_API_KEY or GEMINI_API_KEY
 *   HF_TOKEN (optional, falls back to Pollinations)
 *   GOOGLE_SHEETS_WEBHOOK (Apps Script web app URL)
 *   WAHA_URL, WAHA_SESSION, WAHA_CHAT_ID (optional bonus)
 */

import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ARTIFACTS = path.join(ROOT, 'artifacts');
const CATALOG = path.join(ROOT, '..', 'server', 'src', 'data', 'catalog.js');

fs.mkdirSync(ARTIFACTS, { recursive: true });

// ---------- catalogue ----------
async function loadCatalog() {
  // Import the server's single source of truth.
  const mod = await import('file://' + CATALOG.replace(/\\/g, '/'));
  const products = mod.products || [];
  return products.filter((p) => p.category === 'purifiers' || p.category === 'dispensers');
}

function pickProduct(products, date = new Date()) {
  // Deterministic daily rotation so re-runs on the same day are idempotent.
  const seed = date.toISOString().slice(0, 10).split('-').reduce((a, b) => a + Number(b), 0);
  return products[seed % products.length];
}

// ---------- AI caption ----------
const CAPTION_PROMPT = (p) => `You are the social media voice of AquaNest, an Indian water-purifier brand.
Write an Instagram caption for this product:

Name: ${p.name}
Subtitle: ${p.subtitle}
Type: ${p.type}
Capacity: ${p.capacity || 'n/a'}
Key highlights: ${(p.highlights || []).join('; ')}
Price: ₹${p.price}

Rules:
- 2 to 4 short sentences, friendly and human, no marketing speak.
- Mention one concrete benefit (TDS, taste, service, warranty).
- End with a soft call to action and 8 to 12 relevant hashtags on their own line.
- Do not use emojis more than twice.
- Never mention AI or automation.`;

async function captionWithGroq(prompt) {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;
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
  return data.choices?.[0]?.message?.content?.trim() || null;
}

async function captionWithGemini(prompt) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const model = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    },
  );
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
}

async function generateCaption(product) {
  const prompt = CAPTION_PROMPT(product);
  let caption = null;
  let provider = 'template';
  for (const [name, fn] of [['gemini', captionWithGemini], ['groq', captionWithGroq]]) {
    try {
      caption = (await fn(prompt)) || null;
      if (caption) {
        provider = name;
        break;
      }
    } catch (err) {
      console.warn(`${name} caption failed, trying next:`, err.message);
    }
  }
  if (!caption) {
    caption = `${product.name} — ${product.subtitle}. ${product.highlights?.[0] || 'Cleaner water, every day.'}\n\nBuilt for Indian water conditions, backed by a 12-month warranty and a 48-hour service visit when you need one.\n\nShop the range at aquanest.in\n\n#AquaNest #WaterPurifier #${product.type.replace(/\s+/g, '')} #CleanWater #HomeAppliances #Pune #MadeInIndia #WaterCare`;
    provider = 'template';
  }
  return { caption, provider };
}

// ---------- AI image ----------
async function generateImage(product) {
  const hf = process.env.HF_TOKEN;
  const prompt = `Professional product photograph of ${product.name}, ${product.subtitle}, ${product.type}, on a clean warm ivory background, soft natural light, realistic, high detail, no text, no watermark, square composition`;
  // Hugging Face (preferred, free tier)
  if (hf) {
    try {
      const res = await fetch(
        'https://api-inference.huggingface.co/models/stabilityai/stable-diffusion-xl-base-1.0',
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${hf}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ inputs: prompt }),
        },
      );
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        const out = path.join(ARTIFACTS, `image-${product.id}.png`);
        fs.writeFileSync(out, buf);
        return { path: out, provider: 'huggingface' };
      }
    } catch (err) {
      console.warn('HF image failed:', err.message);
    }
  }
  // Pollinations fallback (no key) - use short working prompt
  const shortPrompt = 'a white machine on a table';
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(shortPrompt)}?width=256&height=256&nologo=true&seed=${Date.now()}`;
  try {
    const res = await fetch(url);
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      const out = path.join(ARTIFACTS, `image-${product.id}.jpg`);
      fs.writeFileSync(out, buf);
      return { path: out, provider: 'pollinations' };
    } else {
      console.warn('Pollinations returned', res.status);
    }
  } catch (err) {
    console.warn('Pollinations failed:', err.message);
  }
  // Final fallback: reuse the matching product photo so the dry run still has an image.
  const localPhoto = path.join(ROOT, '..', 'mobile', 'assets', 'products', product.photo);
  if (fs.existsSync(localPhoto)) {
    const out = path.join(ARTIFACTS, `image-${product.id}.jpg`);
    fs.copyFileSync(localPhoto, out);
    return { path: out, provider: 'product-photo-fallback' };
  }
  throw new Error('No image source available');
}

// ---------- image upload ----------
async function uploadImage(filePath) {
  // Cloudinary (preferred)
  if (process.env.CLOUDINARY_URL) {
    const { v2: cloudinary } = await import('cloudinary');
    cloudinary.config({ cloudinary_url: process.env.CLOUDINARY_URL });
    const up = await cloudinary.uploader.upload(filePath, { folder: 'aquanest/instagram' });
    return { url: up.secure_url, provider: 'cloudinary' };
  }
  // ImgBB fallback
  if (process.env.IMGBB_KEY) {
    const buf = fs.readFileSync(filePath);
    const b64 = buf.toString('base64');
    const form = new URLSearchParams({ key: process.env.IMGBB_KEY, image: b64 });
    const res = await fetch('https://api.imgbb.com/1/upload', { method: 'POST', body: form });
    const data = await res.json();
    if (!data.success) throw new Error('ImgBB upload failed');
    return { url: data.data.url, provider: 'imgbb' };
  }
  // Dry run: serve the local file path
  return { url: `file://${filePath}`, provider: 'local' };
}

// ---------- Instagram publish ----------
async function publishToInstagram(imageUrl, caption) {
  const userId = process.env.IG_USER_ID;
  const token = process.env.IG_ACCESS_TOKEN;
  if (!userId || !token) return { id: null, dryRun: true };
  // 1. create media container
  const containerRes = await fetch(`https://graph.facebook.com/v19.0/${userId}/media`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image_url: imageUrl, caption, access_token: token }),
  });
  const container = await containerRes.json();
  if (!container.id) throw new Error(`IG container: ${JSON.stringify(container)}`);
  // 2. publish
  const pubRes = await fetch(`https://graph.facebook.com/v19.0/${userId}/media_publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ creation_id: container.id, access_token: token }),
  });
  const published = await pubRes.json();
  if (!published.id) throw new Error(`IG publish: ${JSON.stringify(published)}`);
  return { id: published.id, dryRun: false };
}

// ---------- Google Sheets log ----------
async function logToSheet(row) {
  const url = process.env.GOOGLE_SHEETS_WEBHOOK;
  if (!url) return { dryRun: true };
  await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(row) });
  return { dryRun: false };
}

// ---------- WhatsApp Status (bonus) ----------
async function postToWhatsAppStatus(imageUrl, caption) {
  const base = process.env.WAHA_URL;
  if (!base) return { dryRun: true };
  const session = process.env.WAHA_SESSION || 'default';
  const chatId = process.env.WAHA_CHAT_ID; // status@broadcast
  if (!chatId) return { dryRun: true };
  await fetch(`${base}/api/sendImage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Api-Key': process.env.WAHA_API_KEY || '' },
    body: JSON.stringify({ session, chatId, file: { url: imageUrl }, caption }),
  });
  return { dryRun: false };
}

// ---------- main ----------
async function main() {
  const products = await loadCatalog();
  if (!products.length) throw new Error('No products in catalogue');
  const product = pickProduct(products);
  console.log(`[AquaNest IG] ${new Date().toISOString()} → ${product.name}`);

  const { caption, provider: captionProvider } = await generateCaption(product);
  const image = await generateImage(product);
  const upload = await uploadImage(image.path);
  const ig = await publishToInstagram(upload.url, caption);
  const sheet = await logToSheet({
    date: new Date().toISOString(),
    productId: product.id,
    productName: product.name,
    caption,
    imageUrl: upload.url,
    instagramPostId: ig.id,
    captionProvider,
    imageProvider: image.provider,
    uploadProvider: upload.provider,
  });
  const wa = await postToWhatsAppStatus(upload.url, caption);

  // Write artefacts for the submission recording.
  fs.writeFileSync(path.join(ARTIFACTS, 'last-run.json'), JSON.stringify({
    date: new Date().toISOString(),
    product,
    caption,
    captionProvider,
    image: { ...image, upload },
    instagram: ig,
    sheet,
    whatsapp: wa,
  }, null, 2));
  fs.writeFileSync(path.join(ARTIFACTS, 'last-caption.txt'), caption);

  console.log(JSON.stringify({ product: product.name, captionProvider, image: image.provider, upload: upload.provider, ig, sheet, wa }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
