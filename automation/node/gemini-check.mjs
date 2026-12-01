/** Test the configured Gemini key/model without printing the key. */
import 'dotenv/config';

const key = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
if (!key) {
  console.log('NO_KEY');
  process.exit(0);
}
const clean = (s) => String(s).split(key).join('[REDACTED]');

try {
  const listRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${key}`);
  const listText = await listRes.text();
  if (listRes.ok) {
    const data = JSON.parse(listText);
    const ids = (data.models || []).map((m) => m.name).filter((n) => /gemini/i.test(n));
    console.log('MODELS=' + ids.slice(0, 40).join(','));
  } else {
    console.log(`MODELS_STATUS=${listRes.status} ${clean(listText).slice(0, 500)}`);
  }
} catch (err) {
  console.log('MODELS_ERROR=' + clean(err.message));
}

try {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: 'Reply with exactly: OK' }] }],
      }),
    },
  );
  const body = clean(await res.text());
  console.log(`GEN_STATUS=${res.status}`);
  console.log('GEN_BODY=' + body.slice(0, 900));
} catch (err) {
  console.log('GEN_ERROR=' + clean(err.message));
}
