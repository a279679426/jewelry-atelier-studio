import assert from 'node:assert/strict';
import vm from 'node:vm';
import { randomUUID } from 'node:crypto';
import { studioApp } from '../worker/studio-client.js';
import { requestCollection } from '../worker/collection-request.js';
import { galleryBatches } from '../worker/gallery-batches.js';
const record = (id, at, theme = '蝶翼', extra = {}) => ({
  id,
  createdAt: '2026-10-15T' + at + 'Z',
  name: '设计',
  settings: { theme },
  category: '耳饰',
  signature: theme,
  ...extra,
});
const legacy = [
  record('a', '01:00:00'),
  record('b', '01:05:00'),
  record('c', '01:06:00', '玫瑰'),
  record('d', '01:07:00'),
  record('e', '02:00:00'),
];
const before = JSON.stringify(legacy),
  groups = galleryBatches(legacy);
assert.equal(groups.length, 4);
assert.equal(groups.at(-1).items.length, 2);
assert.ok(groups.every((b) => b.inferred));
assert.equal(JSON.stringify(legacy), before);
const explicit = galleryBatches([
  record('x', '01:00:00', '蝶翼', { batchId: 'one', batchStartedAt: '2026-10-15T01:00:00Z' }),
  record('y', '06:00:00', '蝶翼', { batchId: 'one', batchStartedAt: '2026-10-15T01:00:00Z' }),
  record('z', '01:01:00', '蝶翼', { batchId: 'two' }),
]);
assert.equal(explicit.length, 2);
assert.equal(explicit.find((b) => b.id === 'one').items.length, 2);
assert.ok(explicit.every((b) => !b.inferred));
assert.equal(galleryBatches([{ id: 'missing', name: '旧设计' }])[0].startedAt, '');
const storage = new Map([
    ['atelier-v2', JSON.stringify({ page: 'studio', theme: '蝶翼 <测试>', categories: ['耳饰'] })],
  ]),
  assets = new Map();
let downloaded,
  failSave = false,
  failDecode = false,
  requests = 0;
const transactions = [],
  generated = [];
let plans = 0;
function mount() {
  const listeners = {},
    nodes = new Map(),
    request = {};
  const node = () => ({
    innerHTML: '',
    textContent: '',
    setAttribute() {},
    remove() {},
    click() {},
    getContext() {
      return { fillRect() {}, drawImage() {} };
    },
    toBlob(callback) {
      callback(new Blob(['jpeg-test']));
    },
  });
  const context = vm.createContext({
    document: {
      querySelector(s) {
        if (!nodes.has(s)) nodes.set(s, node());
        return nodes.get(s);
      },
      createElement: node,
      body: { append() {} },
      addEventListener(n, cb) {
        listeners[n] = cb;
      },
    },
    localStorage: { getItem: (k) => storage.get(k), setItem: (k, v) => storage.set(k, v) },
    indexedDB: { open: () => request },
    window: { addEventListener() {}, scrollTo() {} },
    crypto: { randomUUID },
    Date,
    Intl,
    JSON,
    console,
    AbortController,
    AbortSignal,
    Blob,
    TextEncoder,
    URL: {
      createObjectURL(blob) {
        downloaded = blob;
        return 'blob:test';
      },
      revokeObjectURL() {},
    },
    Image: class {
      naturalWidth = 1;
      naturalHeight = 1;
      set src(value) {
        if (failDecode) this.onerror();
        else this.onload();
      }
    },
    setTimeout: (...a) => setTimeout(...a).unref(),
    clearTimeout,
    setInterval,
    clearInterval,
    fetch: async (url, init) => {
      if (url === '/api/status')
        return new Response(JSON.stringify({ textConnected: true, imageConnected: true }));
      const body = JSON.parse(init.body);
      if (url === '/api/directions') {
        plans++;
        return new Response(
          JSON.stringify({
            directions: Array.from({ length: body.count }, (_, i) => [
              '设计' + plans + '-' + i,
              '结构',
              '含义',
              '注意',
              '耳饰',
            ]),
          }),
        );
      }
      generated.push(body);
      requests++;
      return fail
        ? new Response(JSON.stringify({ error: '模拟失败' }), { status: 502 })
        : new Response(
            JSON.stringify({
              image: 'data:image/png;base64,dGVzdA==',
              textProvider: 'Agnes',
              resolutionWarning: '返回图片尺寸未达到请求档位',
            }),
          );
    },
  });
  vm.runInContext(
    '(' +
      studioApp.toString() +
      ')([], ' +
      requestCollection.toString() +
      ', ' +
      galleryBatches.toString() +
      ');',
    context,
  );
  const reads = [];
  let reading;
  request.result = {
    close() {},
    transaction(_, mode) {
      const changes = new Map();
      const tx = {
        objectStore() {
          return {
            put(v, k) {
              changes.set(k, JSON.parse(JSON.stringify(v)));
            },
            get(k) {
              const r = { result: JSON.parse(JSON.stringify(assets.get(k) || [])) };
              reads.push(r);
              return r;
            },
          };
        },
      };
      if (mode === 'readonly') reading = tx;
      else
        queueMicrotask(() => {
          transactions.push([...changes.keys()]);
          if (failSave && changes.has('gallery')) {
            tx.onabort();
            return;
          }
          for (const [k, v] of changes) assets.set(k, v);
          tx.oncomplete();
        });
      return tx;
    },
  };
  request.onsuccess();
  for (const r of reads) r.onsuccess();
  reading.oncomplete();
  return {
    click: (action) =>
      listeners.click({ target: { closest: () => ({ disabled: false, dataset: { action } }) } }),
    downloadBatch: (id) =>
      listeners.click({ target: { closest: () => ({ disabled: false, dataset: { downloadBatch: id } }) } }),
    html: () => nodes.get('.main').innerHTML,
  };
}
let fail = false;
let app = mount();
await app.click('generate');
assert.equal(assets.get('gallery').length, 1);
assert.ok(app.html().includes('返回图片尺寸未达到请求档位'));
const firstId = assets.get('gallery')[0].batchId;
assert.ok(firstId);
assert.deepEqual(transactions.at(-1), ['gallery', 'pending']);
fail = true;
await app.click('generate');
const pendingId = assets.get('pending')[0].batchId;
assert.notEqual(pendingId, firstId);
const draft = storage.get('atelier-v2');
storage.set('atelier-v2', JSON.stringify({ theme: '', page: 'studio' }));
app = mount();
fail = false;
await app.click('retry');
storage.set('atelier-v2', draft);
app = mount();
assert.equal(assets.get('gallery')[1].batchId, pendingId);
assert.equal(assets.get('pending').length, 0);
await app.click('generate');
const all = assets.get('gallery');
assert.equal(new Set(all.map((g) => g.batchId)).size, 3);
assert.equal(galleryBatches(all).length, 3);
assert.ok(app.html().includes('data-download-batch'));
assert.ok(app.html().includes('蝶翼 &lt;测试&gt;'));
assert.ok(!app.html().includes('蝶翼 <测试>'));
const snapshots = JSON.stringify(all);
app = mount();
assert.equal(JSON.stringify(assets.get('gallery')), snapshots);
assert.equal((app.html().match(/class="work-batch"/g) || []).length, 3);
await app.downloadBatch(firstId);
let zip = Buffer.from(await downloaded.arrayBuffer());
assert.equal(zip.readUInt16LE(zip.length - 12), 1);
assert.ok(zip.includes(Buffer.from('蝶翼 _测试_')));
await app.click('download-all');
zip = Buffer.from(await downloaded.arrayBuffer());
assert.equal(zip.readUInt16LE(zip.length - 12), 3);
assert.ok(zip.includes(Buffer.from('01_')));
assert.ok(zip.includes(Buffer.from('03_')));
console.log(
  'PASS: explicit batches, conservative legacy grouping, no data mutation, new clicks separated, retry after reload retains batch, persistence, grouped rendering and HTML escaping. No model calls.',
);
const oldWorks = JSON.parse(JSON.stringify(assets.get('gallery')));
oldWorks[0].textProvider = 'Agnes';
oldWorks[0].textModel = 'agnes-3.0-flash';
oldWorks[0].settings.api_key = 'secret-legacy';
oldWorks[0].prompt = '蝶翼参考 AGNES AgNeS-3.0-flash SECRET-LEGACY';
oldWorks[0].settings.collectionSource = { provider: 'Agnes', model: 'agnes-3.0-flash' };
assets.set('gallery', oldWorks);
app = mount();
await app.click('export-brief');
const exported = await downloaded.text();
assert.ok(!/agnes|deepseek|textModel|textProvider|secret-legacy/i.test(exported));
assert.ok(exported.includes('蝶翼参考'));
assert.ok(exported.includes('batchId'));
console.log(
  'PASS: historical work export retains design/batch data and removes internal model/provider metadata and labels.',
);

// A stopped high-resolution cooldown must not dispatch or discard its queued job.
const beforeCooldown = assets.get('gallery').length;
storage.set('atelier-v2', JSON.stringify({ ...JSON.parse(storage.get('atelier-v2')), resolution: '4K' }));
storage.set('atelier-4k-last-start', String(Date.now()));
app = mount();
const stopTimer = setTimeout(() => app.click('stop'), 20),
  keepAlive = setTimeout(() => {}, 1500);
await app.click('generate');
clearTimeout(stopTimer);
clearTimeout(keepAlive);
assert.equal(assets.get('gallery').length, beforeCooldown);
assert.equal(assets.get('pending').length, 1);
storage.delete('atelier-4k-last-start');
console.log(
  'PASS: 4K cooldown is interruptible and preserves the unstarted job without dispatching a duplicate.',
);

const prevCount = requests;
failDecode = true;
await app.click('retry');
assert.equal(assets.get('gallery').length, beforeCooldown);
assert.equal(assets.get('pending').length, 1);
storage.delete('atelier-4k-last-start');
failDecode = false;
failSave = true;
await app.click('retry');
assert.equal(assets.get('gallery').length, beforeCooldown);
assert.equal(assets.get('pending').length, 1);
assert.ok(app.html().includes('刷新前请下载'));
assert.equal(requests, prevCount + 2);
failSave = false;
assets.set('pending', []);
storage.set('atelier-v2', draft);
app = mount();
await Promise.all([app.click('generate'), app.click('generate')]);
assert.equal(requests, prevCount + 3);
console.log(
  'PASS: decode failure, atomic save failure, retry after draft change, duplicate click prevention.',
);

storage.set(
  'atelier-v2',
  JSON.stringify({
    page: 'collection',
    mode: '系列',
    theme: '蝶翼',
    count: 3,
    useExplore: true,
    collection: { name: '蝶翼', motif: '蝴蝶', shape: '翼脉', material: '银', palette: '白色' },
  }),
);
app = mount();
await app.click('confirm-collection');
await app.click('next');
await app.click('explore');
assert.ok(app.html().includes('设计1-0'));
await app.click('skip-plan');
assert.ok(!app.html().includes('选中的文字方案'));
await app.click('generate');
assert.equal(plans, 2);
const series = generated.slice(-3);
assert.deepEqual(
  series.map((g) => JSON.parse(g.prompt).selectedConcept.name),
  ['设计2-0', '设计2-1', '设计2-2'],
);
assert.ok(series.every((g) => g.collectionConfirmed && g.collection.motif === '蝴蝶'));
assert.equal(
  new Set(
    assets
      .get('gallery')
      .slice(-3)
      .map((g) => g.batchId),
  ).size,
  1,
);
console.log('PASS: skipping exploration removes stale choices and generates one fresh three-piece series.');

const healthy = assets.get('gallery');
assets.set('gallery', [...healthy, { id: 'legacy-without-image' }]);
const originalRecords = JSON.stringify(assets.get('gallery'));
storage.set('atelier-v2', draft);
app = mount();
assert.ok(app.html().includes('部分历史资料无法读取'));
await app.click('generate');
assert.equal(JSON.stringify(assets.get('gallery')), originalRecords);
assets.set('gallery', healthy);
console.log('PASS: incomplete history is preserved and resolution warnings remain visible.');

// Isolated UI preview: real saved test image, clearly labelled fixture records.
// Never reads or writes the user's browser database or calls a model.
if (process.argv.includes('--preview')) {
  const { readFile } = await import('node:fs/promises'),
    http = await import('node:http');
  const { default: worker } = await import('../worker/index.js');
  const src =
    'data:image/jpeg;base64,' +
    (await readFile(new URL('../assets/earrings-signature.jpg', import.meta.url))).toString('base64');
  assets.set('gallery', [
    record('preview-1', '04:05:00', '蝶翼羁绊', {
      src,
      name: '蝶翼耳饰 · 方案一',
      batchId: 'preview-batch',
      batchStartedAt: '2026-10-15T04:05:00Z',
      batchTheme: '蝶翼羁绊',
    }),
    record('preview-2', '04:08:00', '蝶翼羁绊', {
      src,
      name: '蝶翼耳饰 · 方案二',
      batchId: 'preview-batch',
      batchStartedAt: '2026-10-15T04:05:00Z',
      batchTheme: '蝶翼羁绊',
    }),
    record('preview-old', '02:00:00', '蕾丝蝴蝶结', { src, name: '历史作品示意' }),
  ]);
  app = mount();
  const response = await worker.fetch(new Request('http://localhost:4319/'), {}),
    html = await response.text();
  const main =
    '<p class="callout">界面验证预览：重复使用一张示例图片演示分组，不是新生成的作品，也不会写入你的作品库。</p>' +
    app.html();
  const page = html
    .replace('<main class="main"></main>', '<main class="main">' + main + '</main>')
    .replace(/<script>[\s\S]*?<\/script>/, '');
  http
    .createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(page);
    })
    .listen(4319, '127.0.0.1', () => console.log('Isolated gallery QA: http://localhost:4319/'));
}
