/**
 * Fixture DOM comparison: renders each Sanity-shaped fixture bundle with the
 * section renderer and diffs the normalised DOM against the checked-in page
 * snapshot. Mirrors the attribute/text normalisation used by compare-inner.mjs.
 *
 * Usage:
 *   node scripts/visual/compare-fixtures.mjs                 # all 28 pages x 3 locales
 *   node scripts/visual/compare-fixtures.mjs --key home --locale en
 *   node scripts/visual/compare-fixtures.mjs --write         # also persist fixtures
 */
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {parse} from 'node-html-parser';
import {buildBundle, fixtureRoot, locales, pageList, writeFixtures} from '../fixtures/index.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(__dirname, '../..');
const renderRoot = '/tmp/flaia-sanity-render';
const outDir = path.join(webRoot, 'tests', 'visual', 'fixtures');

const args = process.argv.slice(2);
const onlyKey = valueOf('--key');
const onlyLocale = valueOf('--locale');
const shouldWrite = args.includes('--write');
const verbose = args.includes('--verbose');

function valueOf(flag) {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : null;
}

const ATTRS = [
  'id', 'class', 'role', 'type', 'width', 'height', 'alt', 'title', 'hidden',
  'aria-label', 'aria-current', 'aria-hidden', 'aria-expanded', 'aria-controls',
  'aria-roledescription', 'aria-pressed', 'data-product', 'data-social-links',
  'lang', 'src', 'href', 'action', 'method', 'disabled',
];
const SKIP = new Set(['script', 'style', 'noscript', 'template', 'link', 'meta']);

function normalise(html) {
  const root = parse(html ?? '', {comment: false});

  const walk = (element) => {
    const tag = element.tagName?.toLowerCase();
    if (!tag || SKIP.has(tag)) return null;
    if (element.hasAttribute('hidden') && element.children.length === 0 && !element.text.trim()) return null;
    const attrs = {};
    for (const name of ATTRS) {
      if (!element.hasAttribute(name)) continue;
      let value = element.getAttribute(name);
      if (value === null || value === '') continue;
      if (name === 'class') value = value.split(/\s+/).filter(Boolean).sort().join(' ');
      if (name === 'src') value = '/' + value.split('/').filter(Boolean).pop();
      if (name === 'href' || name === 'action') value = value.split('?')[0].split('#')[0];
      attrs[name] = value;
    }
    const ownText = element.childNodes
      .filter((node) => node.nodeType === 3)
      .map((node) => node.text)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    const children = element.childNodes
      .filter((node) => node.nodeType === 1)
      .map(walk)
      .filter(Boolean);
    return {tag, attrs, text: ownText, children};
  };

  const nodes = root.childNodes
    .filter((node) => node.nodeType === 1)
    .map(walk)
    .filter(Boolean);
  return nodes.length === 1 ? nodes[0] : {tag: '#root', attrs: {}, text: '', children: nodes};
}

function diffTrees(expected, actual, location = 'main', output = []) {
  if (expected.tag !== actual.tag) {
    output.push({path: location, kind: 'tag', expected: expected.tag, actual: actual.tag});
    return output;
  }
  if (JSON.stringify(expected.attrs) !== JSON.stringify(actual.attrs)) {
    output.push({path: location, kind: 'attrs', expected: expected.attrs, actual: actual.attrs});
  }
  if (expected.text !== actual.text) {
    output.push({path: location, kind: 'text', expected: expected.text, actual: actual.text});
  }
  const length = Math.max(expected.children.length, actual.children.length);
  for (let index = 0; index < length; index += 1) {
    const left = expected.children[index];
    const right = actual.children[index];
    const childLocation = `${location} > ${(left || right).tag}[${index}]`;
    if (!left) output.push({path: childLocation, kind: 'extra', actual: right.tag});
    else if (!right) output.push({path: childLocation, kind: 'missing', expected: left.tag});
    else diffTrees(left, right, childLocation, output);
  }
  return output;
}

function countNodes(node) {
  return 1 + node.children.reduce((sum, child) => sum + countNodes(child), 0);
}

function compileRenderer() {
  execFileSync(path.join(webRoot, 'node_modules', '.bin', 'tsc'), ['-p', 'tsconfig.fixtures.json'], {
    cwd: webRoot,
    stdio: 'inherit',
  });
  const require = createRequire(import.meta.url);
  delete require.cache[require.resolve(path.join(renderRoot, 'index.js'))];
  return require(path.join(renderRoot, 'index.js'));
}

function writeSummary(results, cases) {
  fs.mkdirSync(outDir, {recursive: true});
  const byPage = new Map();
  for (const item of results) {
    const key = `${item.locale}/${item.key}`;
    const current = byPage.get(key) || {locale: item.locale, key: item.key, path: item.path, diffs: 0, nodes: 0, error: null};
    current.diffs = Math.max(current.diffs, item.diffCount);
    current.nodes = Math.max(current.nodes, item.nodeCount);
    current.error = current.error || item.error;
    byPage.set(key, current);
  }
  const rows = [...byPage.values()].sort(
    (a, b) => locales.indexOf(a.locale) - locales.indexOf(b.locale) || a.key.localeCompare(b.key),
  );
  const lines = [
    '# Sanity fixture render: DOM parity',
    '',
    `Generated: ${new Date().toISOString()}`,
    `Cases: ${cases} (28 pages x 3 locales)`,
    `Pages with DOM diff: ${rows.filter((row) => row.diffs > 0).length}`,
    `Pages with no diff: ${rows.filter((row) => row.diffs === 0 && !row.error).length}`,
    '',
    '| Locale | Page | Diffs | Rendered nodes | Error |',
    '| --- | --- | ---: | ---: | --- |',
    ...rows.map((row) => `| ${row.locale} | ${row.key} | ${row.diffs} | ${row.nodes} | ${row.error ?? ''} |`),
  ];
  fs.writeFileSync(path.join(outDir, 'summary.md'), `${lines.join('\n')}\n`);
}

async function main() {
  const renderer = compileRenderer();
  if (shouldWrite) await writeFixtures();

  const results = [];
  for (const locale of locales) {
    if (onlyLocale && locale !== onlyLocale) continue;
    for (const page of pageList(locale)) {
      if (onlyKey && page.key !== onlyKey) continue;
      let bundle;
      let html = '';
      let error = null;
      try {
        bundle = await buildBundle(page.key, locale);
        html = renderer.renderDocument(bundle, {locale, path: page.path});
      } catch (caught) {
        error = caught.message;
      }
      const expected = normalise(page.html);
      const actual = error ? {tag: '#empty', attrs: {}, text: '', children: []} : normalise(html);
      const diffs = error
        ? [{path: 'render', kind: 'error', expected: '', actual: error}]
        : diffTrees(expected, actual);
      results.push({
        locale,
        key: page.key,
        path: page.path,
        diffCount: diffs.length,
        nodeCount: countNodes(expected),
        diffs: diffs.slice(0, 40),
        error,
      });
      if (!error && diffs.length === 0) {
        fs.mkdirSync(fixtureRoot, {recursive: true});
      }
      if (verbose || diffs.length) {
        console.log(`${locale}/${page.key}: ${error ? `ERROR ${error}` : `${diffs.length} diffs`}`);
      }
    }
  }

  fs.mkdirSync(outDir, {recursive: true});
  fs.writeFileSync(
    path.join(outDir, 'results.json'),
    `${JSON.stringify({generatedAt: new Date().toISOString(), results}, null, 2)}\n`,
  );
  writeSummary(results, results.length);
  const failing = results.filter((item) => item.diffCount > 0);
  console.log(`done: ${results.length} cases, ${failing.length} with DOM diffs`);
  if (failing.length) {
    console.log(JSON.stringify(failing[0].diffs.slice(0, 4), null, 2));
  }
  process.exitCode = failing.length ? 1 : 0;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
