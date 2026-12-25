import { getDb } from './_db.js';

const PASS_CATALOG = {
  '250': { label: '1 Person Pass', persons: 1, amount: 250 },
  '450': { label: '2 Person Pass', persons: 2, amount: 450 },
  '850': { label: '4 Person Pass', persons: 4, amount: 850 },
  '150': { label: 'Student Pass', persons: 1, amount: 150 },
};

const NAME_RE = /^[\p{L}\p{M}\s.'-]+$/u;
const MOBILE_RE = /^[6-9]\d{9}$/;
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_SCREENSHOT_BYTES = 3.5 * 1024 * 1024; // keeps total JSON under Vercel's 4.5 MB limit

function parseDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const mime = match[1];
  const base64 = match[2];
  if (!ALLOWED_MIME.has(mime)) return null;
  const approxBytes = Math.floor((base64.length * 3) / 4);
  if (approxBytes <= 0 || approxBytes > MAX_SCREENSHOT_BYTES) return null;
  return { mime, approxBytes, dataUrl };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};

    const name = String(body.name || '').trim().slice(0, 40);
    const mobile = String(body.mobile || '').replace(/\D/g, '').slice(0, 10);
    const ageNum = Number(body.age);
    const area = String(body.area || '').trim().slice(0, 60);
    const passKey = String(body.passType || '');
    const utr = String(body.utr || '').trim().replace(/\s+/g, '').slice(0, 24);
    const screenshotName = String(body.screenshotName || 'payment-screenshot.jpg')
      .trim()
      .slice(0, 120);

    if (name.length < 2 || !NAME_RE.test(name)) {
      return res.status(400).json({ ok: false, error: 'Valid naam darj karein.' });
    }
    if (!MOBILE_RE.test(mobile)) {
      return res.status(400).json({ ok: false, error: '10 digit ka sahi mobile number darj karein.' });
    }
    if (!Number.isInteger(ageNum) || ageNum < 1 || ageNum > 100) {
      return res.status(400).json({ ok: false, error: 'Umar 1 se 100 ke beech honi chahiye.' });
    }
    if (area.length > 0 && area.length < 2) {
      return res.status(400).json({ ok: false, error: 'Area kam se kam 2 akshar ka likhein.' });
    }

    const passInfo = PASS_CATALOG[passKey];
    if (!passInfo) {
      return res.status(400).json({ ok: false, error: 'Invalid pass type selected.' });
    }

    const parsedImage = parseDataUrl(body.screenshotDataUrl);
    if (!parsedImage) {
      return res.status(400).json({
        ok: false,
        error: 'Payment ka sahi screenshot (JPG, PNG, ya WebP — max 3.5 MB) upload karein.',
      });
    }

    const db = await getDb();
    const collection = db.collection('bookings');

    const doc = {
      name,
      mobile,
      age: ageNum,
      area,
      passType: passKey,
      passLabel: passInfo.label,
      persons: passInfo.persons,
      amount: passInfo.amount,
      upiId: '8000535811-oa53-2@ibl',
      utr: utr || null,
      screenshot: {
        filename: screenshotName,
        mime: parsedImage.mime,
        sizeBytes: parsedImage.approxBytes,
        dataUrl: parsedImage.dataUrl,
      },
      status: 'pending_verification',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await collection.insertOne(doc);

    return res.status(201).json({
      ok: true,
      bookingId: result.insertedId.toString(),
      status: doc.status,
      amount: doc.amount,
      passLabel: doc.passLabel,
    });
  } catch (err) {
    console.error('POST /api/bookings error:', err);
    return res.status(500).json({
      ok: false,
      error: 'Database mein save karne mein dikkat aayi. Kripya thodi der baad dubara koshish karein.',
    });
  }
}
