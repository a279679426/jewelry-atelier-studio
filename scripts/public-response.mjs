// Model identity stays inside server configuration, never in public responses.
export function publicData(value, config = {}) {
  const hidden =
    /^(?:.*provider|.*model|.*api[_-]?(?:key|url)|endpoint|baseurl|collectionsource|collectionprovider|deepseekenabled)$/i;
  const terms = [
    ...Object.entries(config)
      .filter(([k, v]) => /(?:MODEL|API_URL|API_KEY)$/.test(k) && typeof v === 'string' && v.length > 2)
      .map(([, v]) => v),
    'agnes-image-2.5-flash',
    'agnes-3.0-flash',
    'agnes-2.5-flash',
    'deepseek-chat',
    'DeepSeek',
    'Agnes',
    'https://apihub.agnes-ai.com',
    'https://api.agnes-ai.cn',
  ];
  const patterns = [...new Set(terms)]
    .sort((a, b) => b.length - a.length)
    .map((term) => new RegExp(term.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&'), 'gi'));
  const redact = (s) => {
    for (const pattern of patterns) s = s.replace(pattern, 'AI');
    return s;
  };
  const walk = (v) =>
    typeof v === 'string'
      ? redact(v)
      : Array.isArray(v)
        ? v.map(walk)
        : v && typeof v === 'object'
          ? Object.fromEntries(
              Object.entries(v)
                .filter(([k]) => !hidden.test(k))
                .map(([k, x]) => [
                  k,
                  k === 'image' &&
                  typeof x === 'string' &&
                  /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(x)
                    ? x
                    : walk(x),
                ]),
            )
          : v;
  return walk(value);
}
export async function publicResponse(response, config) {
  if (!response.headers.get('content-type')?.includes('application/json')) return response;
  return new Response(JSON.stringify(publicData(await response.json(), config)), {
    status: response.status,
    headers: response.headers,
  });
}
