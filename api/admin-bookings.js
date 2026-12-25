import { ObjectId } from 'mongodb';
import { getDb } from './_db.js';

function isAuthorized(req) {
  const expected = process.env.ADMIN_KEY;
  if (!expected) return false;
  const headerKey = req.headers['x-admin-key'];
  const auth = req.headers.authorization || '';
  const bearer = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  return headerKey === expected || bearer === expected;
}

function serializeBooking(b, { withScreenshot = false } = {}) {
  const base = {
    id: b._id.toString(),
    name: b.name,
    mobile: b.mobile,
    age: b.age,
    area: b.area || '',
    passType: b.passType,
    passLabel: b.passLabel,
    persons: b.persons || 1,
    amount: b.amount,
    utr: b.utr || '',
    createdAt: b.createdAt,
    screenshot: b.screenshot
      ? {
          filename: b.screenshot.filename || 'payment-screenshot.jpg',
          mime: b.screenshot.mime || '',
          sizeBytes: b.screenshot.sizeBytes || 0,
          ...(withScreenshot ? { dataUrl: b.screenshot.dataUrl } : {}),
        }
      : null,
  };
  return base;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!process.env.ADMIN_KEY) {
    return res.status(500).json({
      ok: false,
      error: 'ADMIN_KEY is not configured in environment variables.',
    });
  }

  if (!isAuthorized(req)) {
    return res.status(401).json({ ok: false, error: 'Unauthorized: invalid admin key.' });
  }

  try {
    const db = await getDb();
    const collection = db.collection('bookings');

    if (req.method === 'GET') {
      // Single entry with full screenshot (used by the entry details page)
      const id = String(req.query?.id || '');
      if (id) {
        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ ok: false, error: 'Invalid booking id.' });
        }
        const doc = await collection.findOne({ _id: new ObjectId(id) });
        if (!doc) {
          return res.status(404).json({ ok: false, error: 'Booking not found.' });
        }
        return res.status(200).json({
          ok: true,
          booking: serializeBooking(doc, { withScreenshot: true }),
        });
      }

      // List (screenshot image data excluded so the table loads fast)
      const bookings = await collection
        .find({}, { projection: { 'screenshot.dataUrl': 0 } })
        .sort({ createdAt: -1 })
        .limit(1000)
        .toArray();

      const [totals] = await collection
        .aggregate([
          {
            $group: {
              _id: null,
              totalCount: { $sum: 1 },
              totalPersons: { $sum: { $ifNull: ['$persons', 1] } },
              totalAmount: { $sum: { $ifNull: ['$amount', 0] } },
            },
          },
        ])
        .toArray();

      return res.status(200).json({
        ok: true,
        summary: {
          totalCount: totals?.totalCount || 0,
          totalPersons: totals?.totalPersons || 0,
          totalAmount: totals?.totalAmount || 0,
        },
        bookings: bookings.map((b) => serializeBooking(b)),
      });
    }

    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  } catch (err) {
    console.error('/api/admin-bookings error:', err);
    return res.status(500).json({ ok: false, error: 'Database request failed.' });
  }
}