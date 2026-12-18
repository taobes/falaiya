import fs from 'node:fs';
import path from 'node:path';
import {PNG} from 'pngjs';
const webRoot = '/workspace/falaiya-tx3umhdh/web';
const results = JSON.parse(fs.readFileSync(path.join(webRoot, 'tests/visual/inner/results.json'), 'utf8')).results;
const rows = [];
for (const item of results) {
  let below = 0, above = 0, bbox = {minY: Infinity, maxY: -1, minX: Infinity, maxX: -1};
  if (item.diffPixels > 0) {
    const png = PNG.sync.read(fs.readFileSync(item.diffFile));
    for (let y = 0; y < png.height; y++) {
      for (let x = 0; x < png.width; x++) {
        const i = (png.width * y + x) << 2;
        if (png.data[i] === 255 && png.data[i+1] === 255 && png.data[i+2] === 255) continue;
        if (y <= 115) above++; else {
          below++;
          if (y < bbox.minY) bbox.minY = y;
          if (y > bbox.maxY) bbox.maxY = y;
          if (x < bbox.minX) bbox.minX = x;
          if (x > bbox.maxX) bbox.maxX = x;
        }
      }
    }
  }
  rows.push({locale:item.locale, key:item.key, viewport:item.viewport.name, width:item.viewport.width, total:item.diffPixels, above, below, belowBox: below?bbox:null});
}
const withBelow = rows.filter(r=>r.below>0);
console.log('cases', rows.length, 'withBelowHeaderPixels', withBelow.length);
const buckets = {};
for (const r of withBelow) { const b = r.below<=9?'1-9':r.below<=100?'10-100':'100+'; buckets[b]=(buckets[b]||0)+1; }
console.log(buckets);
for (const r of withBelow.sort((a,b)=>b.below-a.below).slice(0,45)) console.log(r.locale, r.key, r.viewport, 'below', r.below, 'total', r.total, JSON.stringify(r.belowBox));
fs.writeFileSync(path.join(webRoot,'tests/audit/local-acceptance/visual-below-header.json'), JSON.stringify({generatedAt:new Date().toISOString(), rows: withBelow}, null, 2));
