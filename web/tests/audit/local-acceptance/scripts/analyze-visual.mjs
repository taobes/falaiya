import fs from 'node:fs';
import path from 'node:path';
import {PNG} from 'pngjs';

const webRoot = '/workspace/falaiya-tx3umhdh/web';
const results = JSON.parse(fs.readFileSync(path.join(webRoot, 'tests/visual/inner/results.json'), 'utf8')).results;
const rows = [];
for (const item of results) {
  const bbox = {minX: Infinity, minY: Infinity, maxX: -1, maxY: -1, count: 0};
  if (item.diffPixels > 0) {
    const png = PNG.sync.read(fs.readFileSync(item.diffFile));
    for (let y = 0; y < png.height; y += 1) {
      for (let x = 0; x < png.width; x += 1) {
        const index = (png.width * y + x) << 2;
        const r = png.data[index];
        const g = png.data[index + 1];
        const b = png.data[index + 2];
        if (r === 255 && g === 255 && b === 255) continue;
        bbox.count += 1;
        if (x < bbox.minX) bbox.minX = x;
        if (y < bbox.minY) bbox.minY = y;
        if (x > bbox.maxX) bbox.maxX = x;
        if (y > bbox.maxY) bbox.maxY = y;
      }
    }
  }
  const domDiffs = item.dom?.diffs ?? [];
  const headerDiffs = domDiffs.filter((d) => d.path.includes('> header['));
  const bodyDiffs = domDiffs.filter((d) => !d.path.includes('> header['));
  rows.push({
    locale: item.locale,
    key: item.key,
    viewport: item.viewport.name,
    width: item.viewport.width,
    diffPixels: item.diffPixels,
    bbox: item.diffPixels > 0 ? bbox : null,
    headerOnly: item.diffPixels > 0 ? bbox.maxY <= 115 : true,
    domHeader: headerDiffs.length,
    domBody: bodyDiffs.length,
    bodyDiffSample: bodyDiffs.slice(0, 3).map((d) => ({path: d.path, kind: d.kind, ref: d.reference, next: d.next})),
  });
}
const belowHeader = rows.filter((row) => !row.headerOnly);
const bodyDom = rows.filter((row) => row.domBody > 0);
const outDir = path.join(webRoot, 'tests/audit/local-acceptance');
fs.writeFileSync(path.join(outDir, 'visual-classification.json'), JSON.stringify({generatedAt: new Date().toISOString(), cases: rows.length, belowHeader, bodyDom}, null, 2));
console.log('cases', rows.length, 'headerOnly', rows.filter(r=>r.headerOnly).length, 'belowHeader', belowHeader.length, 'bodyDom', bodyDom.length);
console.log('--- below header pixel diffs ---');
for (const row of belowHeader) console.log(row.locale, row.key, row.viewport, 'px', row.diffPixels, 'bbox', JSON.stringify(row.bbox));
console.log('--- body DOM diff kinds ---');
const kinds = {};
for (const row of bodyDom) for (const d of row.bodyDiffSample) { const k = d.kind + ':' + (d.path.split('>').pop()||'').trim(); kinds[k]=(kinds[k]||0)+1; }
console.log(kinds);
