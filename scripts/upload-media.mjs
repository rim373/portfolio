// Uploads every file of data/media/ to a PRIVATE Supabase Storage bucket.
// Visitors never reach the bucket: the FastAPI backend reads it and serves the files.
//
//   node scripts/upload-media.mjs
//
// Reads SUPABASE_URL and SUPABASE_SECRET_KEY from backend/.env (never printed).

import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const BUCKET = 'portfolio-media';
const TYPES = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.webm': 'video/webm',
};

const env = Object.fromEntries(
  readFileSync(join(root, 'backend', '.env'), 'utf8')
    .split(/\r?\n/)
    .map((line) => line.match(/^([A-Z_]+)=(.*)$/))
    .filter(Boolean)
    .map(([, key, value]) => [key, value.trim()]),
);
const url = (env.SUPABASE_URL || '').replace(/\/+$/, '');
const key = env.SUPABASE_SECRET_KEY || '';
if (!url || !key) throw new Error('SUPABASE_URL and SUPABASE_SECRET_KEY must be set in backend/.env');
const auth = { apikey: key, Authorization: `Bearer ${key}` };

// 1. Create the bucket (private, with a size limit and a list of allowed file types).
const created = await fetch(`${url}/storage/v1/bucket`, {
  method: 'POST',
  headers: { ...auth, 'Content-Type': 'application/json' },
  body: JSON.stringify({
    id: BUCKET, name: BUCKET, public: false,
    file_size_limit: 50 * 1024 * 1024, allowed_mime_types: [...new Set(Object.values(TYPES))],
  }),
});
if (created.ok) console.log(`Created private bucket "${BUCKET}"`);
else if (created.status === 409 || /exist|duplicate/i.test(await created.text())) console.log(`Bucket "${BUCKET}" already exists`);
else throw new Error(`Could not create the bucket (HTTP ${created.status})`);

// 2. Upload the files (replacing older versions).
const dir = join(root, 'data', 'media');
let failed = 0;
for (const name of readdirSync(dir)) {
  const type = TYPES[extname(name).toLowerCase()];
  if (!type || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name)) {
    console.log(`skipped  ${name} (unsupported type or name: use letters, digits, - _ .)`);
    continue;
  }
  const response = await fetch(`${url}/storage/v1/object/${BUCKET}/${name}`, {
    method: 'POST',
    headers: { ...auth, 'Content-Type': type, 'x-upsert': 'true' },
    body: readFileSync(join(dir, name)),
  });
  if (response.ok) console.log(`uploaded ${name}`);
  else { failed += 1; console.log(`FAILED   ${name} (HTTP ${response.status}: ${(await response.text()).slice(0, 120)})`); }
}
process.exit(failed ? 1 : 0);
