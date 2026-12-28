export async function requestCollection(payload, externalSignal, timeout = 105000) {
  if (externalSignal?.aborted) throw new Error('已取消本次整理，原有内容未改动。');
  const controller = new AbortController();
  let timer, onAbort;
  const cancel = () => controller.abort();
  externalSignal?.addEventListener('abort', cancel, { once: true });
  let timedOut = false;
  const aborted = new Promise((_, reject) => {
    onAbort = () =>
      reject(
        new Error(
          timedOut
            ? 'AI' + ' 整理超时，本次未生成系列设定。原有内容未改动，可以重试或手动填写。'
            : '已取消本次整理，原有内容未改动。',
        ),
      );
    controller.signal.addEventListener('abort', onAbort, { once: true });
    timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeout);
  });
  try {
    const request = (async () => {
      const response = await fetch('/api/collection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      let data;
      try {
        data = await response.json();
      } catch {
        if (response.status === 413) throw new Error('上传内容过大，请减少参考图。原有内容未改动。');
        if (response.status === 504 || response.status === 408)
          throw new Error('服务器等待超时，原有内容未改动。');
        throw new Error('服务没有返回有效结果，本次未生成系列设定。请稍后重试。');
      }
      if (!response.ok)
        throw new Error(typeof data.error === 'string' ? data.error : '系列整理失败，本次未生成设定。');
      const card = data.collection,
        required = ['name', 'motif', 'shape', 'material', 'palette'];
      if (
        !card ||
        typeof card !== 'object' ||
        Array.isArray(card) ||
        required.some((key) => typeof card[key] !== 'string' || !card[key].trim())
      )
        throw new Error('模型未返回完整系列设定，未填入表格；原有内容未改动，请重试或手动填写。');
      const collection = {};
      for (const key of [...required, 'secondary', 'avoid']) {
        if (card[key] !== undefined && typeof card[key] !== 'string')
          throw new Error('系列设定字段格式异常，原有内容未改动。');
        collection[key] = (card[key] || '').trim();
        if (collection[key].length > 700) throw new Error('系列设定字段过长，原有内容未改动。');
      }
      return { collection };
    })();
    return await Promise.race([request, aborted]);
  } finally {
    clearTimeout(timer);
    controller.signal.removeEventListener('abort', onAbort);
    externalSignal?.removeEventListener('abort', cancel);
  }
}
