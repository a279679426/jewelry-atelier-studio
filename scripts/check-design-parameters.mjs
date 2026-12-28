import assert from 'node:assert/strict';
import vm from 'node:vm';
import { createParameterKit } from '../worker/design-parameters.js';
import { studioApp } from '../worker/studio-client.js';
import { requestCollection } from '../worker/collection-request.js';
import { galleryBatches } from '../worker/gallery-batches.js';
import { modelService } from './model-service.mjs';
import { publicResponse } from './public-response.mjs';
import { imageDimensions } from './image-dimensions.mjs';
const kit = createParameterKit(),
  ids = kit.groups.flatMap((g) => g.options.map((o) => g.id + ':' + o.id));
assert.equal(new Set(ids).size, ids.length);
assert.equal(ids.length, 169);
assert.equal(kit.groups.length, 17);
assert.equal(new Set(kit.groups.map((g) => g.section)).size, 8);
assert.deepEqual(
  kit.normalize({
    metal: ['bad', 'gold18y', 'pt950'],
    element: ['lace', 'knot', 'leaf', 'flower'],
    bad: ['x'],
  }),
  { metal: ['gold18y'], element: ['lace', 'knot', 'leaf'] },
);
assert.equal(kit.warnings({ mainStone: ['none'], setting: ['bezel'] }).length, 1);
for (const g of kit.groups)
  for (const o of g.options) {
    assert.ok(o.description);
    assert.ok(kit.illustration(o).includes('<svg'));
    assert.ok(!kit.illustration(o).includes('http'));
  }
const settings = kit.groups.find((g) => g.id === 'setting').options;
assert.equal(new Set(settings.map(kit.illustration)).size, settings.length);
assert.equal(kit.warnings({ mainStone: ['none'], layout: ['solitaire'] }).length, 1);
assert.equal(kit.warnings({ accent: ['no-accent'], layout: ['halo'] }).length, 1);
for (const group of kit.groups)
  for (const o of group.options) {
    const selected = { [group.id]: [o.id] };
    assert.equal(kit.describe(selected)[0].instruction, o.description);
  }
const nodes = new Map(),
  events = {},
  storage = new Map([['atelier-v2', JSON.stringify({ page: 'parameters', theme: '情感与羁绊' })]]);
const node = () => ({ innerHTML: '', textContent: '', setAttribute() {}, remove() {}, focus() {} });
const ctx = vm.createContext({
  document: {
    querySelector(s) {
      if (!nodes.has(s)) nodes.set(s, node());
      return nodes.get(s);
    },
    createElement: node,
    body: { append() {} },
    addEventListener(k, cb) {
      events[k] = cb;
    },
  },
  localStorage: { getItem: (k) => storage.get(k), setItem: (k, v) => storage.set(k, v) },
  indexedDB: { open: () => ({}) },
  window: { addEventListener() {}, scrollTo() {} },
  fetch: async () => new Response(JSON.stringify({ textConnected: true, imageConnected: true })),
  JSON,
  Date,
  Intl,
  console,
  AbortController,
  AbortSignal,
  setTimeout: (...a) => setTimeout(...a).unref(),
  clearTimeout,
  setInterval,
  clearInterval,
});
vm.runInContext(
  '(' +
    studioApp.toString() +
    ')([], ' +
    requestCollection.toString() +
    ',' +
    galleryBatches.toString() +
    ',(' +
    createParameterKit.toString() +
    ')());',
  ctx,
);
const click = (dataset) => events.click({ target: { closest: () => ({ disabled: false, dataset }) } });
assert.ok(nodes.get('.main').innerHTML.includes('尚未选择'));
await click({ parameter: 'metal:gold18y' });
assert.deepEqual(JSON.parse(storage.get('atelier-v2')).designParameters, { metal: ['gold18y'] });
await click({ parameter: 'metal:pt950' });
assert.deepEqual(JSON.parse(storage.get('atelier-v2')).designParameters, { metal: ['pt950'] });
await click({ parameterSection: '镶嵌' });
assert.ok(nodes.get('.main').innerHTML.includes('包镶'));
await click({ page: 'understand' });
assert.ok(nodes.get('.main').innerHTML.includes('未确认的草稿不参与出图'));
for (const [key, value] of [
  ['intent', '情感羁绊'],
  ['form', '两片蝶翼环抱'],
  ['materials', 'Pt950'],
])
  events.input({ target: { dataset: { interpretation: key }, value } });
await click({ action: 'confirm-understanding' });
assert.ok(JSON.parse(storage.get('atelier-v2')).interpretationConfirmed);
await click({ parameter: 'setting:bezel' });
assert.equal(JSON.parse(storage.get('atelier-v2')).interpretationConfirmed, null);
await click({ action: 'clear-parameters' });
assert.deepEqual(JSON.parse(storage.get('atelier-v2')).designParameters, {});
await events.change({ target: { dataset: { toggle: 'useExplore' }, checked: true } });
await click({ action: 'skip-understanding' });
assert.equal(JSON.parse(storage.get('atelier-v2')).page, 'plan');
const config = { AGNES_API_KEY: 'test-only-placeholder' },
  original = globalThis.fetch,
  calls = [];
globalThis.fetch = async (url, init) => {
  const body = JSON.parse(init.body);
  calls.push(body);
  if (String(url).includes('chat/completions'))
    return new Response(
      JSON.stringify({
        choices: [
          {
            message: {
              content: body.messages[0].content.includes('interpretation')
                ? JSON.stringify({
                    interpretation: {
                      intent: '连接',
                      form: '建议两片蝶翼',
                      materials: '18K金',
                      structure: '检查镶口',
                      avoid: '无',
                      questions: '',
                    },
                  })
                : 'Original jewelry design, bezel-set diamond, complete fastenings.',
            },
          },
        ],
      }),
    );
  const bytes = Buffer.alloc(24);
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(bytes);
  bytes.writeUInt32BE(4096, 16);
  bytes.writeUInt32BE(4096, 20);
  return new Response(JSON.stringify({ data: [{ b64_json: bytes.toString('base64') }] }));
};
const req = (path, body) =>
  new Request('http://localhost:4318' + path, {
    method: 'POST',
    headers: { origin: 'http://localhost:4318', 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
try {
  const r = await modelService(
    req('/api/interpret', {
      brief: { personalPhilosophy: '连接', designParameters: { setting: ['bezel'], metal: ['gold18y'] } },
    }),
    config,
  );
  assert.equal(r.status, 200);
  assert.ok(calls[0].messages[1].content.includes('连续金属边'));
  const generated = await modelService(
    req('/api/generate', {
      prompt: '原创完整蝶翼耳饰，白底产品设计图',
      resolution: '4K',
      designParameters: { setting: ['bezel'] },
    }),
    config,
  );
  assert.equal(generated.status, 200);
  const d = await generated.json();
  assert.equal(d.width, 4096);
  assert.equal(d.height, 4096);
  assert.equal(d.resolutionVerified, true);
  assert.equal(calls.at(-1).size, '4K');
  assert.equal(calls.at(-1).ratio, '1:1');
  assert.ok(calls.at(-2).messages[1].content.includes('包镶'));
  assert.ok(calls.at(-1).prompt.includes('连续金属边'));
  assert.equal(
    (
      await modelService(
        req('/api/generate', { prompt: 'original jewelry design', resolution: '8K' }),
        config,
      )
    ).status,
    400,
  );
  globalThis.fetch = async () => new Response('{}', { status: 401 });
  const failure = await publicResponse(
    await modelService(req('/api/interpret', { brief: {} }), config),
    config,
  );
  assert.equal(failure.status, 502);
  assert.ok(!(await failure.text()).includes('Agnes'));
} finally {
  globalThis.fetch = original;
}
assert.equal(imageDimensions(Buffer.alloc(10)), null);
console.log(
  'PASS: ' +
    ids.length +
    ' original illustrated parameter options, selection/search-ready groups, persistence, optional interpretation confirmation/invalidation, canonical server instructions, 4K tier and pixel metadata, invalid-resolution and private failure handling. Mock services only.',
);
