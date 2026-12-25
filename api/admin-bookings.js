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
      const statusFilter = req.query?.status;
      const filter =
        statusFilter && ['pending_verification', 'verified', 'rejected'].includes(statusFilter)
          ? { status: statusFilter }
          : {};

      const bookings = await collection
        .find(filter)
        .sort({ createdAt: -1 })
        .limit(500)
        .toArray();

      const serialized = bookings.map((b) => ({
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
        status: b.status,
        screenshot: b.screenshot || null,
        createdAt: b.createdAt,
      }));

      const summary = serialized.reduce(
        (acc, row) => {
          acc.totalCount += 1;
          acc.totalPersons += Number(row.persons || 1);
          acc.totalAmount += Number(row.amount || 0);
          if (row.status === 'verified') {
            acc.verifiedCount += 1;
            acc.verifiedAmount += Number(row.amount || 0);
          } else if (row.status === 'pending_verification') {
            acc.pendingCount += 1;
          }
          return acc;
        },
        {
          totalCount: 0,
          totalPersons: 0,
          totalAmount: 0,
          verifiedCount: 0,
          verifiedAmount: 0,
          pendingCount: 0,
        }
      );

      return res.status(200).json({ ok: true, summary, bookings: serialized });
    }

    if (req.method === 'PATCH') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
      const id = String(body.id || '');
      const status = String(body.status || '');

      if (!ObjectId.isValid(id)) {
        return res.status(400).json({ ok: false, error: 'Invalid booking id.' });
      }
      if (!['pending_verification', 'verified', 'rejected'].includes(status)) {
        return res.status(400).json({ ok: false, error: 'Invalid status value.' });
      }

      const result = await collection.updateOne(
        { _id: new ObjectId(id) },
        { $set: { status, updatedAt: new Date() } }
      );

      if (!result.matchedCount) {
        return res.status(404).json({ ok: false, error: 'Booking not found.' });
      }

      return res.status(200).json({ ok: true, id, status });
    }

    res.setHeader('Allow', 'GET, PATCH');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  } catch (err) {
    console.error('/api/admin-bookings error:', err);
    return res.status(500).json({ ok: false, error: 'Database request failed.' });
  }
}
