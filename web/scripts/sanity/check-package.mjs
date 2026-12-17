/**
 * Integrity check for the Sanity NDJSON import package.
 *
 * Verifies document counts, image uploads and reference targets before an
 * import runs. Exits non-zero on any dangling reference or missing asset.
 *
 * Usage: node scripts/sanity/check-package.mjs
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(__dirname, '../..');
const packageFile = path.join(webRoot, 'sanity', 'import', 'documents.ndjson');

const documents = fs
  .readFileSync(packageFile, 'utf8')
  .trim()
  .split('\n')
  .map((line) => JSON.parse(line));
const byId = new Map(documents.map((document) => [document._id, document]));

const counts = {byType: {}, byLanguage: {}};
const references = [];
const assets = new Set();
const missingAssets = new Set();
const dangling = [];
let imageReferences = 0;

function walk(node) {
  if (Array.isArray(node)) {
    node.forEach(walk);
    return;
  }
  if (!node || typeof node !== 'object') return;
  if (typeof node._sanityAsset === 'string') {
    imageReferences += 1;
    assets.add(node._sanityAsset);
    const file = decodeURIComponent(node._sanityAsset.replace(/^image@/, ''));
    if (!fs.existsSync(fileURLToPath(file))) missingAssets.add(file);
  }
  if (typeof node._ref === 'string') {
    references.push(node._ref);
    if (!byId.has(node._ref)) dangling.push(node._ref);
  }
  Object.values(node).forEach(walk);
}

for (const document of documents) {
  counts.byType[document._type] = (counts.byType[document._type] ?? 0) + 1;
  if (document.language) counts.byLanguage[document.language] = (counts.byLanguage[document.language] ?? 0) + 1;
  walk(document);
}

const contentPages = (counts.byType.page ?? 0) + (counts.byType.productCategory ?? 0) + (counts.byType.blogPost ?? 0);
const assetHashes = [...assets].map((asset) =>
  crypto.createHash('sha256').update(fs.readFileSync(fileURLToPath(asset.replace(/^image@/, '')))).digest('hex'),
);

const summary = {
  file: path.relative(webRoot, packageFile),
  sha256: crypto.createHash('sha256').update(fs.readFileSync(packageFile)).digest('hex'),
  documents: documents.length,
  uniqueIds: new Set(documents.map((document) => document._id)).size,
  contentPages,
  counts,
  imageReferences,
  documentReferences: references.length,
  imageUploads: assets.size,
  uniqueImageBytes: new Set(assetHashes).size,
  danglingReferences: [...new Set(dangling)],
  missingAssets: [...missingAssets],
};

console.log(JSON.stringify(summary, null, 2));

if (summary.uniqueIds !== summary.documents) {
  console.error('duplicate document ids');
  process.exitCode = 1;
}
if (summary.danglingReferences.length || summary.missingAssets.length) process.exitCode = 1;
if (contentPages !== 84) {
  console.error(`expected 84 content pages, found ${contentPages}`);
  process.exitCode = 1;
}
