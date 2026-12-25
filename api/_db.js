import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || 'shubh_arambh';

let cachedClient = globalThis.__shubhMongoClient || null;
let cachedPromise = globalThis.__shubhMongoPromise || null;

export async function getDb() {
  if (!uri) {
    throw new Error(
      'MONGODB_URI is not configured. Add it in Vercel Environment Variables or .env.local.'
    );
  }

  if (cachedClient) {
    return cachedClient.db(dbName);
  }

  if (!cachedPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 8000,
    });
    cachedPromise = client.connect().then((connected) => {
      cachedClient = connected;
      globalThis.__shubhMongoClient = connected;
      return connected;
    });
    globalThis.__shubhMongoPromise = cachedPromise;
  }

  const client = await cachedPromise;
  return client.db(dbName);
}
