import assert from 'node:assert/strict';
import { createStudioServer } from './server.mjs';
const origin = 'https://jwel.hxd.red';
const server = createStudioServer({
  origin,
  loadConfig: async () => ({ AGNES_API_KEY: 'fake-test-key', AGNES_TEXT_MODEL: 'agnes-3.0-flash' }),
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port;
const localFetch = globalThis.fetch;
const call = (path, options = {}) => localFetch(base + path, options);
let upstreamCalls = 0;
globalThis.fetch = async () => {
  upstreamCalls++;
  throw new Error('Unexpected external call');
};
try {
  for (const headers of [
    {},
    { 'user-agent': 'MicroMessenger' },
    { authorization: 'Basic old-cached-credentials' },
  ]) {
    const response = await call('/', { headers });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('www-authenticate'), null);
    const html = await response.text();
    assert.ok(html.includes('galleryBatches'));
    assert.ok(!html.includes('data-action="model-settings"'));
    assert.ok(!html.includes('fake-test-key'));
    assert.ok(!html.includes('需要登录才能使用'));
  }
  const page = await call('/');
  assert.equal(page.headers.get('x-frame-options'), 'DENY');
  for (const path of ['/.env.local', '/%2eenv.local', '/scripts/server.mjs', '/.git/config', '/unknown'])
    assert.equal((await call(path)).status, 404, path);
  const status = await (await call('/api/status')).json();
  assert.equal(status.textConnected, true);
  assert.equal(status.imageConnected, true);
  assert.ok(!('textModel' in status));
  assert.ok(!('textProvider' in status));
  assert.ok(!JSON.stringify(status).includes('fake-test-key'));
  assert.ok(!/agnes|deepseek/i.test(JSON.stringify(status)));
  for (const method of ['GET', 'POST', 'PUT'])
    assert.equal(
      (
        await call('/api/config', {
          method,
          ...(method === 'GET' ? {} : { headers: { origin }, body: '{}' }),
        })
      ).status,
      403,
    );
  for (const path of ['/', '/api/status']) {
    const head = await call(path, { method: 'HEAD' });
    assert.equal(head.status, 200);
    assert.equal(await head.text(), '');
  }
  for (const path of ['/api/interpret', '/api/collection', '/api/directions', '/api/generate']) {
    assert.equal((await call(path)).status, 405);
    for (const body of ['null', '[]', '{"brief":[]}'])
      assert.equal((await call(path, { method: 'POST', headers: { origin }, body })).status, 400);
    assert.equal(
      (await call(path, { method: 'POST', headers: { origin }, body: '{}' })).status,
      400,
      'Unauthenticated valid-domain request reaches payload validation: ' + path,
    );
    assert.equal(
      (await call(path, { method: 'POST', headers: { origin: 'https://attacker.invalid' }, body: '{}' }))
        .status,
      403,
      'Reject wrong origin: ' + path,
    );
  }
  assert.equal((await call('/', { method: 'POST', headers: { origin }, body: '{}' })).status, 405);
  assert.equal(upstreamCalls, 0);
  const renderCalls = [];
  globalThis.fetch = async (_, options) => {
    const payload = JSON.parse(options.body);
    renderCalls.push(payload);
    if (payload.messages)
      return Response.json({ choices: [{ message: { content: 'Original butterfly earrings' } }] });
    return Response.json({
      data: [
        {
          b64_json:
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aB8sAAAAASUVORK5CYII=',
        },
      ],
    });
  };
  const result = await call('/api/generate', {
    method: 'POST',
    headers: { origin, 'content-type': 'application/json' },
    body: JSON.stringify({
      prompt: 'Original butterfly earrings',
      resolution: '4K',
      designParameters: { metal: ['gold18y'], setting: ['bezel'] },
      confirmedInterpretation: { intent: '羁绊', form: '两片蝶翼' },
    }),
  });
  assert.equal(result.status, 200);
  const image = await result.json();
  assert.equal(renderCalls.length, 2);
  assert.ok(renderCalls[0].messages[1].content.includes('两片蝶翼'));
  assert.equal(renderCalls[1].size, '4K');
  assert.ok(renderCalls[1].prompt.includes('包镶') && renderCalls[1].prompt.includes('18K 黄金'));
  assert.equal(image.width, 1);
  assert.equal(image.resolutionVerified, false);
  assert.ok(image.resolutionWarning);
  assert.ok(!/agnes|deepseek|fake-test-key/i.test(JSON.stringify(image)));
  console.log(
    'PASS: HTTP generation carries selected parameters, warns on lower-than-requested size and strips private fields.',
  );
  console.log(
    'PASS: direct access without login, WeChat UA supported, cached credentials ignored, no auth challenge, model-config API locked, secrets/source blocked, valid origin accepted and foreign origin rejected. No model calls.',
  );
} finally {
  globalThis.fetch = localFetch;
  await new Promise((r) => server.close(r));
}
