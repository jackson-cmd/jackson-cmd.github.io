// Topic vectors for /resources/where-to-submit/. The page runs a small text-embedding model
// (all-MiniLM-L6-v2) in the visitor's browser and compares what they type with these
// vectors, so a description such as "stealing secrets from CPU caches" finds a topic even
// when none of its keywords appear. Each topic is its label plus the sentences in
// scripts/venue_topic_text.json; the browser embeds only the visitor's query.
//
// Run again after changing a topic in scripts/build_venue_planner.py or its text:
//   npm install --no-save @huggingface/transformers@4.3.2
//   node scripts/build_topic_vectors.mjs [--root <site folder>]
import { pipeline, env } from '@huggingface/transformers';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const MODEL = 'Xenova/all-MiniLM-L6-v2';
const REVISION = '751bff37182d3f1213fa05d7196b954e230abad9';
const DTYPE = 'q8';
const POOLING = 'mean';

const i = process.argv.indexOf('--root');
const ROOT = i > 0 ? path.resolve(process.argv[i + 1]) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(path.join(ROOT, 'assets/data/venue-planner.json'), 'utf8'));
const text = JSON.parse(readFileSync(path.join(ROOT, 'scripts/venue_topic_text.json'), 'utf8'));

const ids = [], sentences = [];
for (const t of data.topics) {
  if (!text[t.id]) console.warn('no text for topic', t.id, '- using its label only');
  for (const s of [t.label, ...(text[t.id] || [])]) { ids.push(t.id); sentences.push(s); }
}
for (const k of Object.keys(text)) if (!data.topics.some((t) => t.id === k)) console.warn('text for unknown topic', k);

env.allowLocalModels = false;
const embed = await pipeline('feature-extraction', MODEL, { dtype: DTYPE, revision: REVISION });
const dim = 384;
const q = new Int8Array(sentences.length * dim);
const scale = [];
for (let s = 0; s < sentences.length; s += 16) {
  const out = await embed(sentences.slice(s, s + 16), { pooling: POOLING, normalize: true });
  const n = out.dims[0];
  for (let r = 0; r < n; r++) {
    const v = out.data.subarray(r * dim, (r + 1) * dim);
    let m = 0;
    for (const x of v) m = Math.max(m, Math.abs(x));
    const k = 127 / m;
    for (let d = 0; d < dim; d++) q[(s + r) * dim + d] = Math.round(v[d] * k);
    scale.push(+(1 / k).toPrecision(6));
  }
}

const file = path.join(ROOT, 'assets/data/venue-topic-vectors.json');
writeFileSync(file, JSON.stringify({
  model: MODEL, revision: REVISION, dtype: DTYPE, pooling: POOLING, dim,
  topics: ids, scale, vectors: Buffer.from(q.buffer).toString('base64'),
}));
console.log(`${sentences.length} sentences for ${data.topics.length} topics -> ${path.relative(ROOT, file)}`);
