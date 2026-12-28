export function studioApp(M, requestCollection, galleryBatches, parameterKit) {
  parameterKit ||= {
    groups: [],
    sources: [],
    normalize: () => ({}),
    entries: () => [],
    describe: () => [],
    warnings: () => [],
    illustration: () => '',
  };
  const privateTerms = new Set();
  let patterns = [];
  const internalKey = /(?:provider|model|api[_-]?(?:url|key)|endpoint|baseurl|collectionsource)$/i;
  function rememberIdentity(value) {
    if (!value || typeof value !== 'object') return;
    for (const [key, v] of Object.entries(value)) {
      if (internalKey.test(key) && typeof v === 'string' && v.length > 2) privateTerms.add(v);
      else if (v && typeof v === 'object') rememberIdentity(v);
    }
  }
  function privateText(value) {
    let text = String(value ?? '');
    if (patterns.length !== privateTerms.size)
      patterns = [...privateTerms]
        .sort((a, b) => b.length - a.length)
        .map((term) => new RegExp(term.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&'), 'gi'));
    for (const pattern of patterns) text = text.replace(pattern, 'AI');
    return text;
  }
  function privateExport(value) {
    if (typeof value === 'string') return value.startsWith('data:image/') ? value : privateText(value);
    if (Array.isArray(value)) return value.map(privateExport);
    if (value && typeof value === 'object')
      return Object.fromEntries(
        Object.entries(value)
          .filter(([k]) => !internalKey.test(k))
          .map(([k, v]) => [k, privateExport(v)]),
      );
    return value;
  }
  const $ = (x) => document.querySelector(x),
    esc = (x) =>
      privateText(x).replace(
        /[&<>"']/g,
        (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
      );
  const validImage = (src) =>
    typeof src === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(src);
  const categories = ['耳饰', '项链', '吊坠', '戒指', '胸针', '手镯'];
  document.addEventListener(
    'error',
    (event) => {
      if (event.target.matches?.('img[data-portrait]')) {
        event.target.hidden = true;
        const label = event.target.parentElement.querySelector('small');
        if (label) label.textContent = '肖像暂未加载';
      }
    },
    true,
  );
  document.addEventListener(
    'load',
    (event) => {
      if (event.target.matches?.('img[data-portrait]')) {
        const label = event.target.parentElement.querySelector('.portrait-fallback');
        if (label) label.hidden = true;
      }
    },
    true,
  );
  const defaults = {
    designParameters: {},
    resolution: '1K',
    page: 'brief',
    mode: '单款',
    categories: ['耳饰'],
    count: 1,
    theme: '',
    audience: '',
    style: '',
    material: '',
    stone: '',
    finish: '',
    mustKeep: '',
    avoid: '',
    structure: '',
    referenceNotes: '',
    notes: '',
    useLens: false,
    useExplore: false,
    primary: null,
    secondary: null,
    exploreCount: 3,
    selected: 0,
    plan: null,
    active: null,
  };
  let s = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem('atelier-v2') || 'null');
    if (saved) s = { ...defaults, ...saved };
    else {
      const old = JSON.parse(localStorage.getItem('atelier-v1') || 'null');
      if (old)
        s = {
          ...defaults,
          theme: old.theme || '',
          audience: old.audience || '',
          material: old.material || '',
          stone: old.stone || '',
          finish: old.finish || '',
          avoid: old.avoid || '',
          notes: old.notes || '',
          categories: [old.category || '耳饰'],
        };
    }
  } catch {}
  rememberIdentity(s);
  s = privateExport(s);
  s.collection = {
    name: '',
    motif: '',
    shape: '',
    material: '',
    palette: '',
    secondary: '',
    avoid: '',
    ...(s.collection || {}),
  };
  if (s.collectionNotice?.kind === 'waiting')
    s.collectionNotice = {
      kind: 'error',
      message: '上次整理已中断，未填入新内容。可以重新整理，或直接手动填写。',
    };
  if (typeof s.theme !== 'string') s.theme = '';
  if (!Array.isArray(s.categories)) s.categories = [];
  s.categories = [...new Set(s.categories.filter((c) => categories.includes(c)))];
  if (!s.categories.length) s.categories = ['耳饰'];
  if (s.mode !== '系列') {
    s.mode = '单款';
    s.categories = s.categories.slice(0, 1);
    s.count = 1;
  } else if (![3, 4, 5, 10].includes(Number(s.count))) s.count = 4;
  if (!M.some((m) => m.id === s.primary)) s.primary = null;
  if (!M.some((m) => m.id === s.secondary)) s.secondary = null;
  let gallery = [],
    refs = [],
    pending = [],
    db = null,
    busy = false,
    textReady = false,
    imageReady = false,
    stop = false,
    progress = '',
    filter = '全部';
  let collectionController = null,
    collectionStarted = 0;
  const batchOpen = new Map();
  document.addEventListener(
    'toggle',
    (event) => {
      if (event.target.matches?.('.work-batch'))
        batchOpen.set(event.target.dataset.batchId, event.target.open);
    },
    true,
  );
  const batchTime = (value) => {
    const d = new Date(value);
    return Number.isFinite(d.getTime())
      ? new Intl.DateTimeFormat('zh-CN', {
          timeZone: 'Asia/Shanghai',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(d)
      : '时间未记录';
  };
  const batchTitle = (b) => batchTime(b.startedAt) + ' · ' + b.theme;
  function stampJobs(jobs) {
    const first = jobs[0];
    if (!first) return jobs;
    const batchId = first.batchId || crypto.randomUUID(),
      batchStartedAt = first.batchStartedAt || new Date().toISOString(),
      batchTheme =
        first.batchTheme || first.collection?.name || first.settings?.theme || first.name || '未命名主题';
    return jobs.map((job) => ({
      ...job,
      batchId: job.batchId || batchId,
      batchStartedAt: job.batchStartedAt || batchStartedAt,
      batchTheme: job.batchTheme || batchTheme,
    }));
  }
  const master = (id) => M.find((m) => m.id === id),
    current = () => gallery.find((g) => g.id === s.active) || null;
  let parameterSection = '材质',
    parameterSearch = '';
  s.designParameters = parameterKit.normalize(s.designParameters);
  s.resolution = ['1K', '2K', '4K'].includes(s.resolution) ? s.resolution : '1K';
  function pages() {
    return [
      ['brief', '设计需求', '从你的命题开始'],
      ['parameters', '设计参数', '看图选择材料与工艺'],
      ...(s.useLens ? [['lens', '大师参考', '可选的辅助视角']] : []),
      ['understand', '设计理解', '确认想法如何变成造型'],
      ...(s.mode === '系列' ? [['collection', '系列设定', '统一元素、材质与配色']] : []),
      ...(s.useExplore ? [['plan', '文字方案', '可选的方向探索']] : []),
      ['studio', '设计出图', '生成与修改具体珠宝'],
      ['export', '作品导出', '下载你的 JPG'],
    ];
  }
  function parameterPanel() {
    const selected = parameterKit.entries(s.designParameters),
      sections = [...new Set(parameterKit.groups.map((g) => g.section))];
    const query = parameterSearch.trim().toLowerCase();
    const groups = parameterKit.groups
      .filter((g) => query || g.section === parameterSection)
      .map((g) => ({
        ...g,
        visible: g.options.filter(
          (o) =>
            !query ||
            (o.label + ' ' + o.description + ' ' + g.label + ' ' + g.section).toLowerCase().includes(query),
        ),
      }))
      .filter((g) => g.visible.length);
    const warnings = parameterKit.warnings(s.designParameters);
    return (
      title('把想法落到具体选择', '参数全部可选。示意图帮助辨认，不是成品效果、工艺图或生产保证。') +
      '<section class="parameter-workbench"><div class="parameter-toolbar"><label class="field"><span>搜索参数</span><input id="parameter-search" type="search" value="' +
      esc(parameterSearch) +
      '" placeholder="搜索包镶、玫瑰金、维多利亚…" autocomplete="off"></label><button class="secondary" data-action="clear-parameters">清空全部选择</button></div><div class="parameter-sections" role="group" aria-label="参数分类">' +
      sections
        .map(
          (section) =>
            '<button class="chip ' +
            (parameterSection === section && !query ? 'on' : '') +
            '" data-parameter-section="' +
            esc(section) +
            '">' +
            esc(section) +
            '</button>',
        )
        .join('') +
      '</div><div class="parameter-selection"><h2>已选参数 <span>' +
      selected.length +
      '</span></h2>' +
      (selected.length
        ? '<div class="parameter-tags">' +
          selected
            .map(
              (o) =>
                '<button class="chip on" data-remove-parameter="' +
                o.group +
                ':' +
                o.id +
                '" aria-label="移除' +
                esc(o.label) +
                '">' +
                esc(o.groupLabel) +
                '：' +
                esc(o.label) +
                ' ×</button>',
            )
            .join('') +
          '</div>'
        : '<p class="sub">尚未选择，不会默认加入材质、风格或镶法。可以保留自己的文字需求。</p>') +
      (warnings.length
        ? '<div class="callout" role="status"><b>请核对选择</b>' +
          warnings.map((w) => '<p>' + esc(w) + '</p>').join('') +
          '</div>'
        : '') +
      '</div><div id="parameter-results">' +
      (groups.length
        ? groups
            .map(
              (g) =>
                '<section class="parameter-group"><div class="parameter-group-heading"><h2>' +
                esc(g.label) +
                '</h2><span class="sub">' +
                (g.multiple ? '可选最多 3 项' : '单选，再点一次取消') +
                '</span></div><div class="parameter-grid">' +
                g.visible
                  .map((o) => {
                    const chosen = (s.designParameters[g.id] || []).includes(o.id);
                    return (
                      '<button class="parameter-option ' +
                      (chosen ? 'chosen' : '') +
                      '" data-parameter="' +
                      g.id +
                      ':' +
                      o.id +
                      '" aria-pressed="' +
                      chosen +
                      '">' +
                      parameterKit.illustration(o) +
                      '<span class="parameter-option-name">' +
                      esc(o.label) +
                      (chosen ? ' ✓' : '') +
                      '</span><span class="parameter-option-description">' +
                      esc(o.description) +
                      '</span></button>'
                    );
                  })
                  .join('') +
                '</div></section>',
            )
            .join('')
        : '<p class="parameter-empty">没有匹配参数。换一个词，或在设计需求里自由填写。</p>') +
      '</div><details class="parameter-sources"><summary>术语资料与图示说明</summary><p>本页为原创代码绘制的识别示意，不是第三方案例图；不能根据示意判断实际镶嵌牢固性或材料品质。</p>' +
      parameterKit.sources
        .map(
          (source) =>
            '<p><a href="' +
            esc(source.url) +
            '" target="_blank" rel="noopener noreferrer">' +
            esc(source.title) +
            '</a></p>',
        )
        .join('') +
      '</details></section>' +
      footer()
    );
  }
  const understandingFields = [
    ['intent', '想表达什么'],
    ['form', '具体造型与主次'],
    ['materials', '材质、宝石与配色'],
    ['structure', '结构与工艺关注'],
    ['avoid', '不要出现什么'],
    ['questions', '待确认的问题（没有可留空）'],
  ];
  function understandingBase() {
    return JSON.stringify({ brief: brief(false), references: signatureReferences() });
  }
  function understandingValid() {
    return !!s.interpretationConfirmed && s.interpretationConfirmed === understandingBase();
  }
  function understandingPage() {
    return (
      title(
        '先看看 AI 有没有理解对',
        '把抽象理念翻译成具体造型建议。你可以改写或跳过；只有确认的内容才会用于后续设计。',
      ) +
      '<section class="panel understanding"><div class="actions"><button class="primary" data-action="interpret" ' +
      (busy ? 'disabled' : '') +
      '>' +
      (busy ? '正在整理设计理解…' : '根据需求整理设计理解') +
      '</button><button class="secondary" data-action="skip-understanding">不使用设计理解</button></div><p class="sub">不新增默认审美；尚未指定的条件应标为未限定，AI 提议的造型应标为建议。</p>' +
      understandingFields
        .map(
          ([key, label]) =>
            '<label class="field"><span>' +
            label +
            '</span><textarea data-interpretation="' +
            key +
            '" maxlength="1200">' +
            esc(s.interpretation?.[key] || '') +
            '</textarea></label>',
        )
        .join('') +
      '<p class="callout" id="understanding-state">' +
      (understandingValid()
        ? '已确认，后续方案与出图会参考这份理解。'
        : '尚未确认，或需求已变更。未确认的草稿不参与出图。') +
      '</p><button class="primary" data-action="confirm-understanding">确认这份理解</button></section>' +
      footer()
    );
  }
  async function interpret() {
    if (!validate()) return;
    busy = true;
    progress = '正在整理设计理解…';
    render();
    try {
      const r = await fetch('/api/interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(105000),
        body: JSON.stringify({ brief: brief(false), referenceImages: referencePayload() }),
      });
      const d = await responseData(r);
      if (!r.ok) throw new Error(d.error || '设计理解整理失败。');
      if (!d.interpretation?.intent || !d.interpretation?.form) throw new Error('未收到完整的设计理解。');
      s.interpretation = d.interpretation;
      s.interpretationConfirmed = null;
      save();
      toast('理解草稿已填入，请检查修改后确认。');
    } catch (e) {
      toast(e.name === 'TimeoutError' ? '设计理解整理超时，原内容保留，可重试或手动填写。' : e.message);
    } finally {
      busy = false;
      progress = '';
      render();
    }
  }
  function resolutionControl() {
    return (
      select('出图清晰度', 'resolution', ['1K', '2K', '4K']) +
      '<p class="sub">1K 预览 · 2K 精细 · 4K 高清。高清更慢；生成后展示实际像素，不拉伸冒充高清。</p>'
    );
  }
  async function waitForHighResolution(job) {
    if (job.resolution !== '4K') return true;
    let previous = 0;
    try {
      previous = Number(localStorage.getItem('atelier-4k-last-start') || 0);
    } catch {}
    const now = Date.now(),
      readyAt = previous > 0 && previous <= now ? previous + 62000 : now;
    while (Date.now() < readyAt) {
      if (stop) return false;
      progress =
        '高清逐款排队 · 约 ' + Math.ceil((readyAt - Date.now()) / 1000) + ' 秒后继续，可停止后续任务';
      const label = $('#job-progress');
      if (label) label.textContent = progress;
      else render();
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    if (stop) return false;
    try {
      localStorage.setItem('atelier-4k-last-start', String(Date.now()));
    } catch {}
    return true;
  }
  function inspectImage() {
    const img = current();
    if (!img) return;
    $('#image-inspector')?.remove();
    const dialog = document.createElement('dialog');
    dialog.id = 'image-inspector';
    dialog.className = 'image-inspector';
    dialog.innerHTML =
      '<div class="parameter-group-heading"><h2>' +
      esc(img.name) +
      '</h2><button class="secondary" data-action="close-inspector">关闭</button></div><p class="sub">' +
      (img.width && img.height
        ? esc(img.width) + ' × ' + esc(img.height) + ' 像素'
        : '历史作品，像素以原文件为准') +
      ' · 原尺寸查看支持在图内滚动检查细节，不代表结构已通过工艺审核。</p><div class="tabs"><button class="secondary" data-action="inspector-fit">适应窗口</button><button class="secondary" data-action="inspector-actual">原始像素查看</button></div><div class="inspector-canvas"><img class="inspect-image fit" src="' +
      img.src +
      '" alt="' +
      esc(img.name) +
      '原图"></div>';
    document.body.append(dialog);
    dialog.showModal();
  }
  async function editReference(src) {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = src;
    });
    const scale = Math.min(1, 1400 / Math.max(image.naturalWidth, image.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(image.naturalWidth * scale);
    c.height = Math.round(image.naturalHeight * scale);
    const context = c.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, c.width, c.height);
    context.drawImage(image, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.9);
  }
  function brief(includeInterpretation = true) {
    return {
      designParameters: parameterKit.normalize(s.designParameters),
      parameterInstructions: parameterKit.describe(s.designParameters),
      ...(includeInterpretation && understandingValid() ? { confirmedInterpretation: s.interpretation } : {}),
      category: s.categories[0],
      categories: s.categories,
      mode: s.mode,
      personalPhilosophy: s.theme,
      audience: s.audience,
      style: s.style,
      material: s.material,
      stone: s.stone,
      finish: s.finish,
      mustKeep: s.mustKeep,
      avoid: s.avoid,
      structure: s.structure,
      referenceNotes: s.referenceNotes,
      useLens: s.useLens,
      mainMaster: s.useLens ? master(s.primary)?.name : undefined,
      mainRules: s.useLens ? master(s.primary)?.rules : undefined,
      secondaryMaster: s.useLens ? master(s.secondary)?.name : undefined,
      secondaryRules: s.useLens ? master(s.secondary)?.rules : undefined,
    };
  }
  const referenceHashes = new WeakMap();
  function signatureReferences() {
    return refs.map((r) => {
      if (!referenceHashes.has(r)) {
        let h = 2166136261;
        for (let i = 0; i < r.src.length; i++) h = Math.imul(h ^ r.src.charCodeAt(i), 16777619);
        referenceHashes.set(r, h >>> 0);
      }
      return [r.name, referenceHashes.get(r), r.enabled !== false];
    });
  }
  const referencePayload = () => refs.filter((r) => r.enabled !== false).map((r) => r.src);
  const signature = () =>
    JSON.stringify({
      brief: brief(),
      count: s.count,
      collection: s.mode === '系列' ? s.collection : undefined,
      references: signatureReferences(),
    });
  const planValid = () =>
    s.useExplore &&
    Array.isArray(s.plan?.items) &&
    s.plan.items.length === Number(s.mode === '系列' ? s.count : s.exploreCount) &&
    s.plan.items.every((d) => Array.isArray(d) && d.length >= 5) &&
    s.plan.signature === signature();
  function toast(text) {
    $('.toast')?.remove();
    const el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.textContent = privateText(text);
    document.body.append(el);
    setTimeout(() => el.remove(), 6500);
  }
  async function responseData(response) {
    try {
      return await response.json();
    } catch (err) {
      if (err.name === 'TimeoutError' || err.name === 'AbortError') throw err;
      if (response.status === 413) throw new Error('上传内容过大，请减少参考图或缩小图片。');
      if (response.status === 504 || response.status === 408)
        throw new Error('服务器等待超时，请勿连续提交，稍后再试。');
      throw new Error('服务没有返回可读取的结果（HTTP ' + response.status + '），请稍后再试。');
    }
  }
  function save() {
    try {
      localStorage.setItem('atelier-v2', JSON.stringify(s));
      $('.saved').textContent = '草稿已保存';
    } catch {
      $('.saved').textContent = '当前草稿未能保存';
    }
    summary();
  }
  let loadingAssets = true,
    storageWarning = '';
  function storageFailed() {
    storageWarning =
      '当前浏览器未能保存图片或任务，刷新前请下载新作品。重新打开时请核对未完成任务，避免重复生成。';
    toast(storageWarning);
    const notice = $('#storage-warning');
    if (notice) notice.textContent = storageWarning;
    return false;
  }
  function store(key, value, also = {}) {
    if (!db) return Promise.resolve(storageFailed());
    return new Promise((resolve) => {
      let tx;
      try {
        tx = db.transaction('assets', 'readwrite');
        tx.oncomplete = () => resolve(true);
        tx.onabort = () => resolve(storageFailed());
        const store = tx.objectStore('assets');
        store.put(value, key);
        for (const [name, data] of Object.entries(also)) store.put(data, name);
      } catch {
        try {
          tx?.abort();
        } catch {}
        resolve(storageFailed());
      }
    });
  }
  // Wait for all three reads before replacing any in-memory records.
  function loadAssets() {
    function unavailable() {
      db = null;
      loadingAssets = false;
      storageFailed();
      render();
    }
    try {
      const open = indexedDB.open('atelier-images-v1', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('assets');
      open.onerror = unavailable;
      open.onsuccess = () => {
        const database = open.result;
        try {
          const tx = database.transaction('assets', 'readonly'),
            records = {};
          tx.onabort = unavailable;
          tx.oncomplete = () => {
            // Never overwrite a record we could not read back intact.
            db = records.incomplete ? null : database;
            if (records.incomplete) {
              database.close();
              storageWarning = '部分历史资料无法读取。为保留原始记录，已暂停图片和任务写入，请先下载新作品。';
            }
            rememberIdentity(records.gallery);
            rememberIdentity(records.pending);
            gallery = privateExport(records.gallery);
            refs = records.references;
            pending = privateExport(records.pending);
            loadingAssets = false;
            if (!busy) render();
          };
          for (const key of ['gallery', 'references', 'pending']) {
            const read = tx.objectStore('assets').get(key);
            read.onsuccess = () => {
              const rows = read.result ?? [];
              records[key] = Array.isArray(rows)
                ? rows.filter(
                    (r) =>
                      r &&
                      typeof r === 'object' &&
                      (key === 'pending' ? typeof r.prompt === 'string' : validImage(r.src)),
                  )
                : [];
              if (!Array.isArray(rows) || rows.length !== records[key].length) records.incomplete = true;
            };
          }
        } catch {
          unavailable();
        }
      };
    } catch {
      unavailable();
    }
  }
  let serviceLabel = '正在检查服务配置';
  async function status() {
    try {
      const r = await fetch('/api/status', { signal: AbortSignal.timeout(10000) }),
        d = await responseData(r);
      if (!r.ok) throw new Error();
      textReady = d.textConnected === true;
      imageReady = d.imageConnected === true;
      serviceLabel = textReady && imageReady ? '设计服务已配置' : '设计服务待配置';
    } catch {
      textReady = false;
      imageReady = false;
      serviceLabel = '暂时无法连接服务';
    }
    $('.status').textContent = serviceLabel;
  }
  function input(label, key, multi = false, hint = '') {
    return (
      '<label class="field"><span>' +
      label +
      '</span>' +
      (multi
        ? '<textarea data-field="' + key + '" maxlength="3500">' + esc(s[key]) + '</textarea>'
        : '<input data-field="' + key + '" value="' + esc(s[key]) + '" maxlength="500">') +
      (hint ? '<small class="sub">' + hint + '</small>' : '') +
      '</label>'
    );
  }
  function select(label, key, values) {
    return (
      '<label class="field"><span>' +
      label +
      '</span><select data-field="' +
      key +
      '">' +
      values
        .map(
          (v) =>
            '<option ' +
            (String(s[key]) === String(v) ? 'selected' : '') +
            ' value="' +
            esc(v) +
            '">' +
            esc(v) +
            '</option>',
        )
        .join('') +
      '</select></label>'
    );
  }
  function collectionSignature() {
    return signature();
  }
  function collectionValid() {
    return s.mode !== '系列' || s.collectionConfirmed === collectionSignature();
  }
  function requireCollection() {
    if (collectionValid()) return true;
    s.page = 'collection';
    save();
    render();
    toast('请先填写并确认系列设定，保证各款使用同一套设计语言。');
    return false;
  }
  function collectionPage() {
    const fields = [
      ['name', '系列名称'],
      ['motif', '主元素与表达重点'],
      ['shape', '每款共用的轮廓、纹样与线条'],
      ['material', '统一金属与表面工艺'],
      ['palette', '统一宝石与配色'],
      ['secondary', '允许的辅助元素（可留空）'],
      ['avoid', '不要加入的元素与防杂乱约束'],
    ];
    return (
      title(
        '先统一系列，再衍生款式',
        '先由你确认这一套共同语言。每款可以变化品类、比例和构图，不再换一套元素。',
      ) +
      '<section class="panel">' +
      '<p class=sub>文字分析负责理解参考图、整理系列设定和规划方案；图片生成负责输出具体珠宝设计。</p><div class="actions"><button class="secondary" data-action="draft-collection" ' +
      (busy ? 'disabled' : '') +
      '>' +
      (busy ? '正在整理系列设定…' : '根据我的需求整理设定') +
      '</button>' +
      (collectionController
        ? '<button class=secondary data-action=cancel-collection>取消等待</button>'
        : '') +
      '<button class="quiet" data-action="butterfly-collection" ' +
      (busy ? 'disabled' : '') +
      '>试填“蝴蝶为主”示例</button></div><p class="sub">AI 整理的只是建议，不会自动确认。也可以直接手动填写；不默认加入大师、风格或辅助元素。</p>' +
      (s.collectionNotice
        ? '<div class=callout role=status><b>' +
          (s.collectionNotice.kind === 'error'
            ? '本次整理未成功'
            : s.collectionNotice.kind === 'success'
              ? '设定已填入'
              : '正在请求模型') +
          '</b><p>' +
          esc(s.collectionNotice.message) +
          '</p>' +
          (collectionController ? '<p id=collection-wait>已等待 0 秒 / 最多 105 秒</p>' : '') +
          '</div>'
        : '') +
      fields
        .map(
          ([key, label]) =>
            '<label class="field"><span>' +
            label +
            '</span><textarea data-collection="' +
            key +
            '" maxlength="700">' +
            esc(s.collection?.[key] || '') +
            '</textarea></label>',
        )
        .join('') +
      '<p id="collection-state" class="sub">' +
      (collectionValid()
        ? '已确认：本系列每款都会沿用这套设定。'
        : '尚未确认，或需求/参考图/系列设定已修改。') +
      '</p><button class="primary" data-action="confirm-collection">确认这套系列设定</button><p class="sub">主元素、造型、材质与配色应具体；辅助元素留空就不额外添加。图片仍是设计表达，不保证一致性或可直接生产。</p></section>' +
      footer()
    );
  }
  async function draftCollection() {
    if (busy || !validate()) return;
    busy = true;
    collectionController = new AbortController();
    collectionStarted = Date.now();
    s.collectionNotice = {
      kind: 'waiting',
      message: '正在等待 AI 整理，最多等待 105 秒。尚未生成结果，下面原有内容会保留。',
    };
    save();
    render();
    const tick = setInterval(() => {
      const el = $('#collection-wait');
      if (el)
        el.textContent =
          '已等待 ' + Math.floor((Date.now() - collectionStarted) / 1000) + ' 秒 / 最多 105 秒';
    }, 1000);
    try {
      const data = await requestCollection(
        { brief: brief(), referenceImages: referencePayload() },
        collectionController.signal,
      );
      s.collection = data.collection;
      s.collectionConfirmed = null;
      s.collectionNotice = {
        kind: 'success',
        message:
          'AI 生成成功：已填入系列名称、主元素、共同造型、材质和配色，请检查修改后确认。辅助元素可留空。',
      };
      save();
      toast('系列草稿已填入下方表格，请检查。');
    } catch (err) {
      s.collectionNotice = {
        kind: 'error',
        message: err.message || '系列整理失败，本次未生成设定。原有内容未改动。',
      };
      save();
      toast(s.collectionNotice.message);
    } finally {
      clearInterval(tick);
      collectionController = null;
      busy = false;
      render();
    }
  }
  function confirmCollection() {
    if (['name', 'motif', 'shape', 'material', 'palette'].some((key) => !s.collection?.[key]?.trim())) {
      toast('请填写系列名称、主元素、共同造型、材质和配色。');
      return;
    }
    s.collectionConfirmed = collectionSignature();
    save();
    render();
    toast('已确认，后续各款将共用这套系列设定。');
  }
  function title(t, sub) {
    return (
      '<div class="eyebrow">YOUR IDEA COMES FIRST</div><div class="heading"><div><h1>' +
      t +
      '</h1><p class="sub">' +
      sub +
      '</p></div><button class="quiet" data-action="lace-example">蕾丝蝴蝶结案例 ↗</button></div>'
    );
  }
  function summary() {
    const lens =
      (s.useLens &&
        [s.primary, s.secondary]
          .map((id) => master(id)?.name)
          .filter(Boolean)
          .join('、')) ||
      '未使用大师参考';
    $('.aside').innerHTML =
      '<div class="eyebrow">YOUR DESIGN / 你的需求</div><h3>' +
      esc(s.theme || '等待你的命题') +
      '</h3><div class="tags"><span class="tag">' +
      esc(s.mode) +
      '</span><span class="tag">' +
      esc(s.mode === '系列' ? s.count + ' 款' : s.categories[0]) +
      '</span></div>' +
      [
        ['风格', s.style || '按需求自由表达'],
        ['材质与宝石', [s.material, s.stone].filter(Boolean).join(' / ') || '未限定'],
        [
          '设计参数',
          parameterKit
            .entries(s.designParameters)
            .map((o) => o.label)
            .join('、') || '未选择',
        ],
        ['设计理解', understandingValid() ? '已确认' : '未使用或需重新确认'],
        ['参考理念', lens],
        ['文字探索', s.useExplore ? '已开启，可选择方向' : '已跳过，直接生成'],
        [
          '参考图',
          refs.length
            ? referencePayload().length +
              ' 张选用 / ' +
              refs.length +
              ' 张已保存，由 AI 多模态看图后转为文字出图'
            : '未添加',
        ],
      ]
        .map(([k, v]) => '<div class="summary-item"><small>' + k + '</small><p>' + esc(v) + '</p></div>')
        .join('') +
      '<div class="tip"><b>你决定创作方式</b>主题、理念和风格都由你指定。大师参考与方案探索可以随时开启或关闭。图片用于设计表达，生产前需进一步确认。</div>';
  }
  function footer() {
    const p = pages(),
      i = p.findIndex((x) => x[0] === s.page);
    return (
      '<div class="actions"><button class="secondary" data-action="back" ' +
      (i === 0 || busy ? 'disabled' : '') +
      '>← 上一步</button><span class="sub">' +
      (i + 1) +
      ' / ' +
      p.length +
      '</span><button class="primary" data-action="next" ' +
      (busy ? 'disabled' : '') +
      '>' +
      {
        brief: '选择设计参数',
        parameters: s.useLens ? '查看大师参考' : '检查设计理解',
        understand: s.mode === '系列' ? '整理系列设定' : s.useExplore ? '查看文字方案' : '进入设计出图',
        collection: s.useExplore ? '查看文字探索 →' : '进入系列出图 →',
        lens: '检查设计理解',
        plan: '进入出图 →',
        studio: '查看并导出 →',
        export: '下载当前 JPG ↓',
      }[s.page] +
      '</button></div>'
    );
  }
  function referencePanel() {
    return (
      '<label class="upload">＋ 添加参考图（可多选，最多 9 张）<input id="refs-input" type="file" multiple class="hidden" accept="image/jpeg,image/png,image/webp"></label><div class="ref-list">' +
      '<button class=quiet data-action=select-all-refs>选用全部参考图</button><p class=sub>本次选用 ' +
      referencePayload().length +
      ' / ' +
      refs.length +
      ' 张；停用不会删除原图。</p>' +
      refs
        .map(
          (r, i) =>
            '<div><img src="' +
            r.src +
            '" alt="参考图 ' +
            (i + 1) +
            '"><button class=quiet data-only-ref="' +
            i +
            '">仅选用参考图 ' +
            (i + 1) +
            '</button><button class=quiet data-toggle-ref="' +
            i +
            '">' +
            (r.enabled === false ? '选用参考图 ' : '停用参考图 ') +
            (i + 1) +
            '</button><button class="quiet" data-remove-ref="' +
            i +
            '" aria-label="删除参考图 ' +
            (i + 1) +
            '">移除</button></div>',
        )
        .join('') +
      '</div><p class="sub" style="margin:12px 0">参考图发送给 AI 多模态模型看图提炼，再把文字设计方案交给 AI 图像模型生图。下面的描述用于指定借鉴哪些元素，不默认复刻品牌作品。</p>' +
      input('希望从参考图借鉴什么', 'referenceNotes', true)
    );
  }
  function briefPage() {
    return (
      title('从你的命题开始', '可以直接出图，也可以先参考大师或探索方案。你自己的需求始终优先。') +
      '<div class="two"><section class="panel">' +
      input(
        '主题与自己的设计理念',
        'theme',
        true,
        '例如：蕾丝蝴蝶结，表达情感与羁绊；把结延展为丝带、蝶翼与动态线条。',
      ) +
      select('设计任务', 'mode', ['单款', '系列']) +
      '<label class="field"><span>首饰品类' +
      (s.mode === '系列' ? '（可多选）' : '') +
      '</span></label><div class="categories">' +
      categories
        .map(
          (c) =>
            '<button class="chip ' +
            (s.categories.includes(c) ? 'on' : '') +
            '" data-category="' +
            c +
            '" aria-pressed="' +
            s.categories.includes(c) +
            '">' +
            c +
            '</button>',
        )
        .join('') +
      '</div>' +
      (s.mode === '系列' ? select('本次生成款数', 'count', [3, 4, 5, 10]) : '') +
      input(
        '风格与元素处理',
        'style',
        true,
        '不固定简约：可填写维多利亚、复古浪漫、蕾丝镂空、高级珠宝、仿生或其他方向。',
      ) +
      input('佩戴者与场景（可选）', 'audience') +
      '<div class="row">' +
      input('材质偏好（可自由填写）', 'material') +
      input('宝石与色彩偏好', 'stone') +
      '</div>' +
      '<div class="callout"><b>还可以看图选参数</b><p>材质、宝石、切工、镶嵌和风格可以在设计参数中逐项选择，也可以只保留自由填写。</p><button class="secondary" data-page="parameters">打开设计参数</button><button class="quiet" data-page="understand">确认 AI 的设计理解</button></div>' +
      input('必须保留的元素', 'mustKeep', true) +
      input('结构和工艺要求', 'structure', true) +
      input('需要避开的内容', 'avoid', true) +
      '</section><section class="panel"><h2>按需加入辅助步骤</h2><div class="optional"><label><input type="checkbox" data-toggle="useLens" ' +
      (s.useLens ? 'checked' : '') +
      '> 使用大师理念参考</label><p class="sub">只在你需要时加入。不会默认选定任何大师。</p></div><div class="optional"><label><input type="checkbox" data-toggle="useExplore" ' +
      (s.useExplore ? 'checked' : '') +
      '> 先看文字方案，再选择方向</label><p class="sub">关闭后直接出图。系列的差异安排在后台完成，不需要逐项做选择。</p></div><h2 style="margin-top:26px">参考图与借鉴描述</h2>' +
      referencePanel() +
      '<div class="callout">工艺要求可以具体写：穿插有明确前后关系；镂空有支撑；宝石有镶口；耳针、吊环与扣合结构完整。</div></section></div>' +
      footer()
    );
  }
  function lensArt(i) {
    const c = ['#ae9877', '#939c91', '#789784', '#a38d7c', '#b49b8c', '#93989a', '#ad879c', '#82a0a1'][i];
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 120" role="img" aria-label="理念线条示意，非大师原作"><rect width="400" height="120" fill="' +
      c +
      '" opacity=".12"/><g fill="none" stroke="' +
      c +
      '" stroke-linecap="round">' +
      (i % 4 === 0
        ? '<path d="M150 90C93 27 230 11 250 60C270 103 185 110 180 60" stroke-width="13"/>'
        : i % 4 === 1
          ? '<ellipse cx="200" cy="60" rx="60" ry="34" stroke-width="10" transform="rotate(-22 200 60)"/>'
          : i % 4 === 2
            ? '<path d="M156 100Q202 65 199 18M197 67Q168 48 159 28M198 52Q235 44 241 22" stroke-width="8"/>'
            : '<path d="M150 79Q158 7 223 20Q291 42 238 94Q189 120 175 72" stroke-width="17"/><path d="M190 31Q263 91 220 108" stroke-width="5"/>') +
      '</g></svg>'
    );
  }
  function lensPage() {
    return (
      title(
        '大师参考，由你决定',
        '抽象线条帮助理解设计思路；肖像帮助认识创作者。只提取思考方式，不复刻作品。',
      ) +
      '<p class="sub lens-disclaimer">这一页完全可选；未选择就不加入参考理念。线条是本站示意，不是大师原作；肖像来自所注资料，不代表本人参与或背书。</p><div class="tabs"><button class="secondary" data-action="skip-lens">不使用大师参考，继续 →</button>' +
      ['全部', '身体与极简', '自然的转译', '雕塑与个性', '色彩与材料']
        .map(
          (g) =>
            '<button class="chip ' +
            (filter === g ? 'on' : '') +
            '" data-filter="' +
            g +
            '">' +
            g +
            '</button>',
        )
        .join('') +
      '</div><div class="lens-grid">' +
      M.filter((m) => filter === '全部' || m.group === filter)
        .map(
          (m) =>
            '<article class="lens ' +
            ([s.primary, s.secondary].includes(m.id) ? 'on' : '') +
            '"><div class="lens-visual"><div class="lens-portrait"><span class="portrait-fallback">' +
            esc(
              m.name
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 3),
            ) +
            '<small>' +
            (m.portrait ? '肖像加载中' : '暂无核实肖像') +
            '</small></span>' +
            (m.portrait
              ? '<img data-portrait src="' +
                esc(m.portrait.image) +
                '" style="object-position:' +
                esc(m.portrait.position || 'center 28%') +
                '" alt="' +
                esc(m.cn) +
                '的肖像" loading="lazy" referrerpolicy="no-referrer">'
              : '') +
            '</div><div class="lens-symbol">' +
            lensArt(M.indexOf(m)) +
            '<small>理念线条示意 · 非大师原作</small></div></div><div class="lens-body"><div class="lens-name">' +
            esc(m.name) +
            '</div><div class="lens-cn">' +
            esc(m.cn) +
            ' / ' +
            esc(m.group) +
            '</div><h3>' +
            esc(m.label) +
            '</h3><p>' +
            esc(m.idea) +
            '</p><div class="lens-buttons"><button class="' +
            (s.primary === m.id ? 'primary' : 'secondary') +
            '" data-primary="' +
            m.id +
            '">' +
            (s.primary === m.id ? '取消主参考' : '选为主参考') +
            '</button><button class="secondary" data-secondary="' +
            m.id +
            '" ' +
            (s.primary === m.id ? 'disabled' : '') +
            '>' +
            (s.secondary === m.id ? '取消辅助' : '辅助参考') +
            '</button><a class="source" href="' +
            esc(m.source) +
            '" target="_blank" rel="noopener noreferrer">理念资料 ↗</a></div>' +
            (m.portrait
              ? '<div class="lens-credit">肖像来源：<a href="' +
                esc(m.portrait.source) +
                '" target="_blank" rel="noopener noreferrer">' +
                esc(m.portrait.credit) +
                ' ↗</a></div>'
              : '<div class="lens-credit">未核实到合适肖像，保留线条示意，不以生成的人像替代。</div>') +
            '</div></article>',
        )
        .join('') +
      '</div>' +
      footer()
    );
  }
  function planPage() {
    const list = planValid() ? s.plan.items : [];
    return (
      title(
        '想先探索，就先看方案',
        '这里仅展示与你的需求对应的文字方案，不配无关示例图，也不固定分成商业、标志、艺术三类。',
      ) +
      '<div class="panel"><div class="row">' +
      (s.mode === '系列'
        ? select('系列方案数', 'count', [3, 4, 5, 10])
        : select('文字探索数量', 'exploreCount', [3, 5, 10])) +
      '<div><button class="primary" data-action="explore" ' +
      (busy ? 'disabled' : '') +
      '>' +
      (busy ? 'AI 正在探索…' : list.length ? '重新探索文字方案' : '生成文字方案') +
      '</button><button class="quiet" data-action="skip-plan">不探索，直接出图 →</button></div></div><p class="sub">' +
      (s.mode === '系列'
        ? '可以把所有方案作为一个系列生成，也可以选择其中一款单独出图。'
        : '选择感兴趣的方案；也可以保持自己的简报直接生成。') +
      '</p></div><div class="directions plan-cards">' +
      list
        .map(
          (d, i) =>
            '<button class="direction ' +
            (s.selected === i ? 'on' : '') +
            '" data-plan-index="' +
            i +
            '" aria-pressed="' +
            (s.selected === i) +
            '"><div class="body"><div class="eyebrow">' +
            String(i + 1).padStart(2, '0') +
            ' / ' +
            esc(d[4]) +
            '</div><h3>' +
            esc(d[0]) +
            '</h3><p>' +
            esc(d[2]) +
            '</p><p>' +
            esc(d[1]) +
            '</p><div class="detail"><p>结构关注：' +
            esc(d[3]) +
            '</p></div></div></button>',
        )
        .join('') +
      '</div>' +
      footer()
    );
  }
  function displayImage() {
    const img = current();
    return (
      '<div class="preview large">' +
      (img
        ? '<img src="' +
          img.src +
          '" alt="' +
          esc(img.name) +
          '珠宝设计图"><span class="preview-tag">AI DESIGN / ' +
          esc(img.category) +
          '</span>'
        : '<div style="padding:60px 30px;text-align:center"><h2>还没有生成设计图</h2><p class="sub">按你的命题与风格生成具体珠宝，<br>不会把示例图当作你的设计结果。</p></div>') +
      (busy
        ? '<div class="busy"><div><div class="spinner"></div><span id="job-progress">' +
          esc(progress || '正在生成…') +
          '</span><br><span class="sub">' +
          (stop ? '当前任务完成后停止' : '请保留当前页面') +
          '</span></div></div>'
        : '') +
      '</div>'
    );
  }
  function galleryView() {
    return galleryBatches(gallery)
      .map(
        (b, i) =>
          '<details class="work-batch" data-batch-id="' +
          esc(b.id) +
          '" ' +
          ((batchOpen.has(b.id) ? batchOpen.get(b.id) : i === 0 || b.items.some((g) => g.id === s.active))
            ? 'open'
            : '') +
          '><summary><span class="batch-title">' +
          esc(batchTitle(b)) +
          '</span><small>' +
          b.items.length +
          ' 张 · ' +
          esc([...new Set(b.items.map((g) => g.category))].join('、')) +
          (b.inferred ? ' · 历史归类' : '') +
          '</small></summary><div class="batch-content">' +
          (b.inferred
            ? '<p class="sub">旧作品没有批次记录，按相邻生成时间与相同需求整理，不代表原始生成批次。</p>'
            : '') +
          '<button class="secondary" data-download-batch="' +
          esc(b.id) +
          '">下载本批 ' +
          b.items.length +
          ' 张 JPG ↓</button><div class="gallery-grid">' +
          b.items
            .map(
              (g) =>
                '<article class="gallery-card ' +
                (s.active === g.id ? 'on' : '') +
                '"><button data-image="' +
                esc(g.id) +
                '"><img loading="lazy" src="' +
                g.src +
                '" alt="' +
                esc(g.name) +
                '"><span>' +
                esc(g.name) +
                ' · ' +
                esc(g.category) +
                '</span></button><button class="quiet" data-download-id="' +
                esc(g.id) +
                '">下载 JPG ↓</button></article>',
            )
            .join('') +
          '</div></div></details>',
      )
      .join('');
  }
  function studioPage() {
    const img = current(),
      d = planValid() ? s.plan.items[s.selected] : null;
    return (
      title('按你的想法，生成具体珠宝', '自己的命题直接出图；大师参考和方案探索只在开启时参与。') +
      '<div class="refine"><section>' +
      displayImage() +
      (img
        ? '<div class="artcaption"><button class="secondary" data-action="inspect-image">放大查看细节</button><h3>' +
          esc(img.name) +
          '</h3><p class="sub">' +
          (img.signature !== signature()
            ? '需求已修改；当前仍是上次生成的图片。'
            : '当前图片来自实际模型生成。') +
          '</p>' +
          (img.width && img.height
            ? '<p class="sub">实际像素：' +
              esc(img.width) +
              ' × ' +
              esc(img.height) +
              ' · ' +
              esc(img.requestedResolution || '') +
              (img.resolutionVerified ? ' 已核对' : '（以实际尺寸为准）') +
              '</p>'
            : '<p class="sub">历史作品未记录像素；下载保持原尺寸。</p>') +
          (img.resolutionWarning ? '<p class="callout">' + esc(img.resolutionWarning) + '</p>' : '') +
          (img.referenceMode
            ? '<p class="sub">本次看图：' +
              esc(img.referenceCount) +
              ' 张灵感参考图' +
              (img.redesignImageAnalyzed ? ' + 当前作品原图' : '') +
              '</p>'
            : '') +
          '</div>'
        : '') +
      (gallery.length
        ? '<h2 style="margin-top:24px">已生成作品（' + gallery.length + '）</h2>' + galleryView()
        : '') +
      '</section><section class="panel"><h2>' +
      esc(s.mode === '系列' ? '系列出图' : '单款出图') +
      '</h2><p class="sub">' +
      esc(s.categories.join('、')) +
      ' / ' +
      (s.mode === '系列' ? s.count + ' 款' : '1 款') +
      '</p>' +
      (s.mode === '系列'
        ? '<div class=callout><b>' +
          esc(s.collection?.name || '系列设定') +
          '</b><p>' +
          esc(s.collection?.motif || '请先确认主元素') +
          '</p><p>' +
          esc(s.collection?.material || '') +
          ' / ' +
          esc(s.collection?.palette || '') +
          '</p><button class=quiet data-page=collection>查看或修改系列设定 →</button></div>'
        : '') +
      (s.mode === '系列'
        ? '<p class=sub>统一风格、材质与配色请到系列设定卡修改并重新确认；下方只填写本款的构图或比例调整。</p>'
        : input('风格与元素处理', 'style', true) +
          input('主要材质', 'material') +
          input('宝石与色彩', 'stone') +
          input('表面工艺', 'finish')) +
      (s.lastReferenceAnalysis
        ? '<details class=callout><summary>最近一次看图结果' +
          (s.lastReferenceAnalysis.signature !== signature() ? '（需求已变更）' : '') +
          '</summary><p>' +
          esc(s.lastReferenceAnalysis.text) +
          '</p><small>已将视觉特征转为文字；图像模型不接收参考图片。</small></details>'
        : '') +
      input(
        '这次想怎样修改',
        'notes',
        true,
        '例如：保留蕾丝蝴蝶结，把翼片更仿生，穿插层级清晰，末端用珍珠垂坠。',
      ) +
      (d ? '<div class="callout">选中的文字方案：' + esc(d[0]) + ' · ' + esc(d[4]) + '</div>' : '') +
      '<div class="resolution-options">' +
      resolutionControl() +
      '</div><button class="primary full" data-action="generate" ' +
      (busy ? 'disabled' : '') +
      '>' +
      esc(s.mode === '系列' ? '开始生成 ' + s.count + ' 款系列' : '生成 1 款珠宝 JPG') +
      '</button>' +
      (d && s.mode === '系列'
        ? '<button class="secondary full" data-action="generate-selected" ' +
          (busy ? 'disabled' : '') +
          '>只生成所选方案</button>'
        : '') +
      (img
        ? '<button class="secondary full" data-action="revise-current" ' +
          (busy ? 'disabled' : '') +
          '>理解原图后重新设计</button>'
        : '') +
      (busy
        ? '<button class="secondary full" data-action="stop">' +
          (stop ? '正在等待当前任务结束' : '完成当前图后停止') +
          '</button>'
        : '') +
      (pending.length && !busy
        ? '<button class="secondary full" data-action="retry">继续未完成的 ' + pending.length + ' 款</button>'
        : '') +
      '<p class="sub" style="margin-top:14px">生成会调用你配置的 API。系列逐款完成，已成功的图会保留。AI 多模态看图提炼 → AI 图像模型文生图。修改时由 AI 理解当前作品后重新生成，不是原图精确编辑。</p></section></div>' +
      footer()
    );
  }
  function exportPage() {
    return (
      title('保存你选中的设计', '每张作品单独下载 JPG；整个系列也可以打包下载。') +
      '<div class="two"><section>' +
      displayImage() +
      '</section><section class="panel"><h2>' +
      esc(current()?.name || '请选择已生成的作品') +
      '</h2><p class="sub">JPEG 图片用于设计表达。逐张检查穿插、支撑、镶嵌与连接，生产前还需深化确认。</p><button class="primary full" data-action="download" ' +
      (!current() ? 'disabled' : '') +
      '>下载当前 JPG ↓</button><button class="secondary full" data-action="download-all" ' +
      (!gallery.length ? 'disabled' : '') +
      '>打包下载全部 ' +
      gallery.length +
      ' 张 JPG</button><button class="quiet full" data-action="export-brief">保存简报与出图提示词</button></section></div>' +
      galleryView() +
      footer()
    );
  }
  function render() {
    if (!pages().some((p) => p[0] === s.page)) s.page = 'brief';
    $('nav').innerHTML =
      '<div class="caption">YOUR DESIGN FLOW</div>' +
      pages()
        .map(
          ([key, label, desc], i) =>
            '<button class="step ' +
            (s.page === key ? 'current' : '') +
            '" data-page="' +
            key +
            '" aria-current="' +
            (s.page === key ? 'step' : 'false') +
            '"><em>' +
            String(i + 1).padStart(2, '0') +
            '</em><span><b>' +
            label +
            '</b><small>' +
            desc +
            '</small></span></button>',
        )
        .join('') +
      '<div class="navfoot">形意 ATELIER<br>自己的理念优先，辅助步骤按需。</div>';
    $('.main').innerHTML =
      '<div id="storage-warning" role="status">' +
      esc(storageWarning) +
      '</div>' +
      {
        brief: briefPage,
        parameters: parameterPanel,
        understand: understandingPage,
        collection: collectionPage,
        lens: lensPage,
        plan: planPage,
        studio: studioPage,
        export: exportPage,
      }[s.page]();
    summary();
    $('.status').textContent = serviceLabel;
  }
  function validate() {
    if (!s.theme.trim()) {
      toast('请先填写你的主题或设计需求。');
      s.page = 'brief';
      render();
      return false;
    }
    return true;
  }
  function move(delta) {
    const p = pages(),
      i = p.findIndex((x) => x[0] === s.page);
    if (delta > 0 && !['export', 'studio'].includes(s.page) && !validate()) return;
    if (delta > 0 && s.page === 'collection' && !requireCollection()) return;
    if (s.page === 'export' && delta > 0) {
      download(current());
      return;
    }
    s.page = p[Math.max(0, Math.min(p.length - 1, i + delta))][0];
    save();
    render();
    window.scrollTo(0, 0);
  }
  async function requestPlan(count) {
    const r = await fetch('/api/directions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(135000),
        body: JSON.stringify({
          brief: brief(),
          count,
          ...(s.mode === '系列' ? { collection: s.collection, collectionConfirmed: collectionValid() } : {}),
          referenceImages: referencePayload(),
        }),
      }),
      data = await responseData(r);
    if (!r.ok) throw new Error(data.error || '方案规划失败。');
    if (!Array.isArray(data.directions) || data.directions.length !== count)
      throw new Error('返回的方案数量不完整。');
    return data.directions;
  }
  async function explore() {
    if (!validate() || !requireCollection()) return;
    busy = true;
    await status();
    if (!textReady) {
      busy = false;
      toast('服务暂未就绪，请联系管理员。');
      return;
    }
    render();
    try {
      const items = await requestPlan(s.mode === '系列' ? Number(s.count) : Number(s.exploreCount));
      s.plan = { signature: signature(), items };
      s.selected = 0;
      save();
      toast('文字方案已生成，你可以选择，也可以跳过。');
    } catch (err) {
      toast(err.name === 'TimeoutError' ? '文字方案等待超时，请稍后再试。' : err.message);
    } finally {
      busy = false;
      render();
    }
  }
  function imagePrompt(d, previous) {
    const b = brief();
    delete b.parameterInstructions;
    delete b.confirmedInterpretation;
    return JSON.stringify({
      designerBrief: b,
      category: d?.[4] || previous?.category || s.categories[0],
      selectedConcept: d ? { name: d[0], structure: d[1], meaning: d[2], structureConcern: d[3] } : undefined,
      previousDesignDescription: previous?.prompt,
      requestedChanges: s.notes,
      output:
        'One complete photorealistic jewelry product image, earrings as a pair. Neutral studio background, real metal thickness, coherent over-under intersections, gap between crossing parts, supports for lace/openwork, credible gemstone settings and complete fastening. Preserve the specified style and personal philosophy; do not invent a master reference. No brand logos, text or watermark.',
    });
  }
  async function runJobs(jobs) {
    jobs = stampJobs(jobs);
    busy = true;
    stop = false;
    pending = [...jobs];
    s.page = 'studio';
    render();
    let completed = 0,
      warned = 0;
    await store('pending', pending);
    try {
      for (let i = 0; i < jobs.length; i++) {
        if (stop) break;
        const job = jobs[i];
        if (!(await waitForHighResolution(job))) break;
        progress = '正在生成 ' + (i + 1) + ' / ' + jobs.length + ' · ' + job.name;
        render();
        try {
          const response = await fetch('/api/generate', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: AbortSignal.timeout(500000),
              body: JSON.stringify({
                prompt: job.prompt,
                resolution: job.resolution || '1K',
                designParameters: job.settings?.designParameters,
                confirmedInterpretation: job.confirmedInterpretation,
                ...(job.collection ? { collection: job.collection, collectionConfirmed: true } : {}),
                referenceImages: job.referenceImages || [],
                editImage: job.editImage,
              }),
            }),
            data = await responseData(response);
          if (data.referenceAnalysis) {
            s.lastReferenceAnalysis = { text: data.referenceAnalysis, signature: job.signature };
            save();
          }
          if (!response.ok) throw new Error(data.error || '出图失败。');
          if (!validImage(data.image)) throw new Error('没有收到有效珠宝图片。');
          await new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = resolve;
            image.onerror = () => reject(new Error('生成的图片无法解码，请稍后重试'));
            image.src = data.image;
          });
          const item = {
            width: data.width,
            height: data.height,
            requestedResolution: data.requestedResolution || job.resolution || '1K',
            resolutionVerified: data.resolutionVerified,
            resolutionWarning: data.resolutionWarning,
            id: crypto.randomUUID(),
            src: data.image,
            name: job.name,
            category: job.category,
            prompt: data.prompt || job.prompt,
            signature: job.signature,
            settings: job.settings,
            collection: job.collection,
            collectionId: job.collectionId,
            batchId: job.batchId,
            batchStartedAt: job.batchStartedAt,
            batchTheme: job.batchTheme,
            referenceAnalysis: data.referenceAnalysis,
            referenceCount: data.referenceCount || 0,
            redesignImageAnalyzed: !!data.redesignImageAnalyzed,
            referenceMode: data.referenceMode,
            createdAt: new Date().toISOString(),
          };
          gallery.push(item);
          s.active = item.id;
          if (data.resolutionWarning) warned++;
          completed++;
          pending = jobs.slice(i + 1);
          const saved = await store('gallery', gallery, { pending });
          save();
          if (!saved && pending.length) {
            toast('保存失败，后续出图已暂停。请先下载新作品。');
            break;
          }
        } catch (err) {
          pending = jobs.slice(i);
          await store('pending', pending);
          toast(
            '出图暂停：' +
              (err.name === 'TimeoutError' ? '本次生成等待超时，请勿连续点击，稍后再试' : err.message) +
              '。已成功的 ' +
              completed +
              ' 张已保留。',
          );
          break;
        }
      }
      if (!storageWarning && !pending.length)
        toast(
          '本次 ' +
            completed +
            ' 款珠宝已生成。' +
            (warned ? '其中 ' + warned + ' 张未通过清晰度核对，请查看实际像素。' : ''),
        );
      else if (stop && pending.length) toast('已停止后续出图，剩余 ' + pending.length + ' 款可以继续。');
    } finally {
      busy = false;
      progress = '';
      render();
    }
  }
  async function generate(kind = 'all') {
    if (busy) return;
    if (loadingAssets) {
      toast('正在读取历史作品，请稍后再试。');
      return;
    }
    if (kind === 'retry') {
      if (!pending.length) return;
    } else {
      if (!validate() || !requireCollection()) return;
      if (kind === 'selected' && (!planValid() || !s.plan.items[s.selected])) {
        toast('所选方案已失效，请重新探索。');
        render();
        return;
      }
      if (
        pending.length &&
        !window.confirm('还有 ' + pending.length + ' 款未完成。开始新任务会替换这批待生成任务，是否继续？')
      )
        return;
    }
    const previous = kind === 'revise' ? current() : null;
    if (kind === 'revise' && !previous) return;
    busy = true;
    await status();
    if (!textReady || !imageReady) {
      busy = false;
      toast('服务暂未就绪，请联系管理员。');
      return;
    }
    if (kind === 'retry') {
      await runJobs(pending);
      return;
    }
    let items = [],
      jobs = [];
    try {
      if (kind === 'selected' && planValid()) items = [s.plan.items[s.selected]];
      else if (kind === 'revise') items = [];
      else if (s.mode === '系列') {
        stop = false;
        busy = true;
        progress = '正在为系列安排不同造型…';
        s.page = 'studio';
        render();
        items =
          planValid() && s.plan.items.length === Number(s.count)
            ? s.plan.items
            : await requestPlan(Number(s.count));
        busy = false;
        if (stop) {
          progress = '';
          render();
          toast('已停止本次系列任务，尚未开始图片生成。');
          return;
        }
      } else if (planValid()) items = [s.plan.items[s.selected]];
      const sig = signature(),
        settings = JSON.parse(JSON.stringify({ ...s, plan: planValid() ? s.plan : null }));
      jobs = items.length
        ? items.map((d) => ({ name: d[0], category: d[4], prompt: imagePrompt(d), signature: sig, settings }))
        : [
            {
              name: previous ? previous.name + ' · 修改版' : s.theme.slice(0, 35),
              category: previous?.category || s.categories[0],
              prompt: imagePrompt(null, previous),
              signature: sig,
              settings,
            },
          ];
      const resizedPrevious = previous ? await editReference(previous.src) : null;
      jobs = jobs.map((job) => ({
        ...job,
        resolution: s.resolution || '1K',
        confirmedInterpretation: understandingValid() ? { ...s.interpretation } : undefined,
        ...(s.mode === '系列'
          ? { collection: { ...s.collection }, collectionId: s.collectionConfirmed }
          : {}),
        referenceImages: referencePayload(),
        ...(previous ? { editImage: resizedPrevious } : {}),
      }));
      await runJobs(jobs);
    } catch (err) {
      busy = false;
      progress = '';
      toast(err.message || '设计规划失败。');
      render();
    }
  }
  document.addEventListener('input', (ev) => {
    const el = ev.target;
    if (el.id === 'parameter-search') {
      if (ev.isComposing) return;
      parameterSearch = el.value;
      const start = el.selectionStart,
        end = el.selectionEnd;
      render();
      const input = $('#parameter-search');
      input.focus();
      if (start != null) input.setSelectionRange(start, end);
      return;
    }
    if (el.dataset.interpretation) {
      if (busy) {
        render();
        return;
      }
      s.interpretation ||= {};
      s.interpretation[el.dataset.interpretation] = el.value;
      s.interpretationConfirmed = null;
      save();
      const node = $('#understanding-state');
      if (node) node.textContent = '已修改，请重新确认。';
      return;
    }
    if (busy && (el.dataset.field || el.dataset.collection)) {
      render();
      return;
    }
    if (el.dataset.collection) {
      s.collection ||= {};
      s.collection[el.dataset.collection] = el.value;
      s.collectionConfirmed = null;
      save();
      const state = $('#collection-state');
      if (state) state.textContent = '已修改，请重新确认。';
      return;
    }
    if (!el.dataset.field) return;
    const k = el.dataset.field;
    s[k] = ['count', 'exploreCount'].includes(k) ? Number(el.value) : el.value;
    save();
    if (k === 'count' || k === 'exploreCount') render();
  });
  document.addEventListener('change', async (ev) => {
    const el = ev.target;
    if (el.dataset.toggle) {
      if (busy) {
        render();
        return;
      }
      s[el.dataset.toggle] = el.checked;
      save();
      render();
    }
    if (el.dataset.field === 'mode') {
      s.mode = el.value;
      if (s.mode === '单款') {
        s.categories = [s.categories[0]];
        s.count = 1;
      } else s.count = 4;
      save();
      render();
    }
    if (el.id === 'refs-input') {
      if (loadingAssets) {
        toast('正在读取参考图，请稍后再试。');
        el.value = '';
        return;
      }
      if (busy) {
        toast('请等待当前生成完成后再修改参考图。');
        return;
      }
      const files = Array.from(el.files || []);
      if (refs.length + files.length > 9) {
        toast('最多保存 9 张参考图，请分次选择或移除旧图。');
        el.value = '';
        return;
      }
      busy = true;
      try {
        for (const file of files) {
          if (
            !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
            file.size > 10 * 1024 * 1024
          ) {
            toast('参考图应为 10 MB 以内的 JPG、PNG 或 WebP。');
            continue;
          }
          try {
            const bitmap = await createImageBitmap(file),
              canvas = document.createElement('canvas'),
              ratio = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
            canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
            canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
            bitmap.close();
            refs.push({ src: canvas.toDataURL('image/jpeg', 0.9), name: file.name });
          } catch {
            toast('有一张参考图无法读取。');
          }
        }
        await store('references', refs);
      } finally {
        busy = false;
        render();
      }
    }
  });
  document.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.action === 'cancel-collection') {
      collectionController?.abort();
      return;
    }
    if (b.dataset.action === 'stop') {
      stop = true;
      render();
      return;
    }
    if (b.dataset.action === 'inspect-image') {
      inspectImage();
      return;
    }
    if (b.dataset.action === 'close-inspector') {
      $('#image-inspector').close();
      return;
    }
    if (b.dataset.action === 'inspector-fit') {
      $('.inspect-image').classList.add('fit');
      return;
    }
    if (b.dataset.action === 'inspector-actual') {
      $('.inspect-image').classList.remove('fit');
      return;
    }
    if (busy) {
      toast('当前任务进行中，请稍候；可以完成当前图后停止。');
      return;
    }
    if (loadingAssets && ['confirm-reset', 'select-all-refs'].includes(b.dataset.action)) {
      toast('正在读取保存的任务，请稍候。');
      return;
    }
    if (b.dataset.parameterSection) {
      parameterSection = b.dataset.parameterSection;
      parameterSearch = '';
      render();
      return;
    }
    if (b.dataset.parameter || b.dataset.removeParameter) {
      const [group, id] = (b.dataset.parameter || b.dataset.removeParameter).split(':');
      const g = parameterKit.groups.find((x) => x.id === group);
      if (!g || !g.options.some((x) => x.id === id)) return;
      s.designParameters = parameterKit.normalize(s.designParameters);
      const ids = s.designParameters[group] || [];
      if (ids.includes(id)) s.designParameters[group] = ids.filter((x) => x !== id);
      else if (!b.dataset.removeParameter) {
        if (g.multiple && ids.length >= 3) {
          toast('同组最多选择 3 项，避免元素堆叠。');
          return;
        }
        s.designParameters[group] = g.multiple ? [...ids, id] : [id];
      }
      s.collectionConfirmed = null;
      s.interpretationConfirmed = null;
      save();
      render();
      return;
    }
    if (b.dataset.action === 'clear-parameters') {
      s.designParameters = {};
      s.collectionConfirmed = null;
      s.interpretationConfirmed = null;
      save();
      render();
      return;
    }
    if (b.dataset.action === 'interpret') {
      await interpret();
      return;
    }
    if (b.dataset.action === 'skip-understanding') {
      s.interpretationConfirmed = null;
      save();
      move(1);
      return;
    }
    if (b.dataset.action === 'confirm-understanding') {
      if (!s.interpretation?.intent?.trim() || !s.interpretation?.form?.trim()) {
        toast('请至少填写想表达什么和具体造型。');
        return;
      }
      if (s.interpretation?.questions?.trim()) {
        toast('还有待确认的问题，请解决后清空问题栏，再确认。');
        return;
      }
      s.interpretationConfirmed = understandingBase();
      s.collectionConfirmed = null;
      save();
      render();
      toast('设计理解已确认；后续需求变化后需重新确认。');
      return;
    }
    if (b.dataset.page) {
      if (
        ['plan', 'studio'].includes(b.dataset.page) &&
        !(b.dataset.page === 'studio' && pending.length) &&
        !requireCollection()
      )
        return;
      s.page = b.dataset.page;
      save();
      render();
      return;
    }
    if (b.dataset.category) {
      const c = b.dataset.category;
      if (s.mode === '单款') s.categories = [c];
      else if (s.categories.includes(c)) {
        if (s.categories.length === 1) {
          toast('请至少保留一个首饰品类。');
          return;
        }
        s.categories = s.categories.filter((x) => x !== c);
      } else s.categories.push(c);
      save();
      render();
      return;
    }
    if (b.dataset.primary) {
      s.primary = s.primary === b.dataset.primary ? null : b.dataset.primary;
      if (s.primary === s.secondary) s.secondary = null;
      save();
      render();
      return;
    }
    if (b.dataset.secondary) {
      s.secondary = s.secondary === b.dataset.secondary ? null : b.dataset.secondary;
      save();
      render();
      return;
    }
    if (b.dataset.filter) {
      filter = b.dataset.filter;
      render();
      return;
    }
    if (b.dataset.onlyRef !== undefined) {
      refs = refs.map((r, i) => ({ ...r, enabled: i === Number(b.dataset.onlyRef) }));
      store('references', refs);
      save();
      render();
      return;
    }
    if (b.dataset.toggleRef !== undefined) {
      const r = refs[Number(b.dataset.toggleRef)];
      r.enabled = r.enabled === false;
      store('references', refs);
      save();
      render();
      return;
    }
    if (b.dataset.planIndex !== undefined) {
      s.selected = Number(b.dataset.planIndex);
      save();
      render();
      return;
    }
    if (b.dataset.removeRef !== undefined) {
      refs.splice(Number(b.dataset.removeRef), 1);
      store('references', refs);
      render();
      return;
    }
    if (b.dataset.image) {
      s.active = b.dataset.image;
      save();
      render();
      return;
    }
    if (b.dataset.downloadBatch) {
      await allJpg(b.dataset.downloadBatch);
      return;
    }
    if (b.dataset.downloadId) {
      download(gallery.find((g) => g.id === b.dataset.downloadId));
      return;
    }
    switch (b.dataset.action) {
      case 'back':
        move(-1);
        break;
      case 'next':
        move(1);
        break;
      case 'skip-lens':
        s.useLens = false;
        s.primary = null;
        s.secondary = null;
        s.page = 'understand';
        save();
        render();
        break;
      case 'skip-plan':
        s.useExplore = false;
        s.page = 'studio';
        save();
        render();
        break;
      case 'select-all-refs':
        refs = refs.map((r) => ({ ...r, enabled: true }));
        store('references', refs);
        save();
        render();
        break;
      case 'draft-collection':
        await draftCollection();
        break;
      case 'confirm-collection':
        confirmCollection();
        break;
      case 'butterfly-collection':
        s.collection = {
          name: '蝶之羁绊',
          motif: '以蝴蝶的蝶翼为主元素；结仅表达连接与羁绊，不使用完整丝带蝴蝶结造型。',
          shape: '共用一套细长弧边蝶翼单元，三条舒展翼脉、略微上翘的翼尖；各款重复相同翼片轮廓与脉纹。',
          material: '统一白金色金属，抛光边框与细腻翼脉。',
          palette: '半透明浅绿珐琅，少量无色钻石，仅用同一浅绿与白金色。',
          secondary: '仅翼脉节点少量钻石点缀，不新增其他装饰主题。',
          avoid: '不要完整丝带结、珍珠、流苏、花朵、多彩宝石或多层堆叠；每款保留清晰的蝶翼主轮廓。',
        };
        s.collectionConfirmed = null;
        save();
        render();
        toast('仅试填系列卡，不替换原需求；请核对后确认，也可全部修改。');
        break;
      case 'explore':
        await explore();
        break;
      case 'generate':
        await generate();
        break;
      case 'generate-selected':
        await generate('selected');
        break;
      case 'revise-current':
        await generate('revise');
        break;
      case 'retry':
        await generate('retry');
        break;
      case 'download':
        await download(current());
        break;
      case 'download-all':
        await allJpg();
        break;
      case 'export-brief':
        downloadBlob(
          new Blob(
            [
              JSON.stringify(
                privateExport({
                  brief: brief(),
                  notes: s.notes,
                  plan: planValid() ? s.plan : null,
                  collection: s.mode === '系列' && collectionValid() ? s.collection : undefined,
                  works: gallery.map((g) => ({
                    id: g.id,
                    name: g.name,
                    category: g.category,
                    prompt: g.prompt,
                    collection: g.collection,
                    batchId: g.batchId,
                    batchTheme: g.batchTheme,
                    batchStartedAt: g.batchStartedAt,
                    createdAt: g.createdAt,
                    width: g.width,
                    height: g.height,
                    requestedResolution: g.requestedResolution,
                    resolutionVerified: g.resolutionVerified,
                  })),
                }),
                null,
                2,
              ),
            ],
            { type: 'application/json' },
          ),
          '珠宝设计简报.json',
        );
        break;
      case 'help':
        $('#help').showModal();
        break;
      case 'close-help':
        $('#help').close();
        break;
      case 'new':
        $('#reset').showModal();
        break;
      case 'cancel-reset':
        $('#reset').close();
        break;
      case 'confirm-reset':
        s = { ...defaults, categories: ['耳饰'] };
        pending = [];
        store('pending', pending);
        save();
        render();
        $('#reset').close();
        toast('已开始新草稿。已生成作品和参考图仍保留。');
        break;
      case 'lace-example':
        $('#lace-confirm').showModal();
        break;
      case 'cancel-lace':
        $('#lace-confirm').close();
        break;
      case 'confirm-lace':
        s = {
          ...defaults,
          page: 'brief',
          mode: '系列',
          categories: ['项链', '耳饰', '戒指', '胸针'],
          count: 10,
          theme: '蕾丝蝴蝶结：以结象征情感与羁绊，可以让蝴蝶结向蝶翼与生长形态转化，灵活线条让元素活化。',
          style: '维多利亚元素与高级珠宝的处理方式；蕾丝镂空、丝带翻折、立体穿插、仿生蝶翼，造型多样化。',
          material: '白金、18K 金可自由搭配',
          stone: '钻石、彩色宝石与珍珠可自由搭配',
          mustKeep: '系列共同表达情感与羁绊，十款形态明显不同，可以借鉴大牌处理方式但不复刻具体作品。',
          structure:
            '穿插前后层级与间隙清晰；金属有合理厚度；蕾丝镂空有连接和承托；宝石镶口真实；耳针、吊环、铰链与扣合完整。',
          referenceNotes:
            '参考语言：金属模拟丝带折叠；蕾丝镂空与花纹；钻石密镶和珍珠垂坠；彩宝为结心；蝴蝶翼可仿生展开。',
        };
        save();
        render();
        $('#lace-confirm').close();
        toast('案例已载入，未调用模型，也未开始生成十款。');
        break;
    }
  });
  function downloadBlob(blob, name) {
    const url = URL.createObjectURL(blob),
      a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  const safeName = (value) =>
    String(value || '未命名')
      .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')
      .trim()
      .replace(/[. ]+$/g, '');
  const filename = (g) => safeName(g.name).slice(0, 70) + '_' + safeName(g.category).slice(0, 20) + '.jpg';
  async function jpeg(src) {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = src;
    });
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0);
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.95));
    if (!blob) throw new Error('JPG 转换失败。');
    return blob;
  }
  async function download(g) {
    if (!g) {
      toast('请先生成或选择一张设计图。');
      return;
    }
    try {
      downloadBlob(await jpeg(g.src), filename(g));
      toast('珠宝 JPG 已下载。');
    } catch (err) {
      toast(err.message);
    }
  }
  function zip(files) {
    const enc = new TextEncoder(),
      parts = [],
      central = [];
    let offset = 0,
      centralSize = 0;
    const table = Uint32Array.from({ length: 256 }, (_, value) => {
      for (let i = 0; i < 8; i++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
      return value;
    });
    const crc = (bytes) => {
      let n = 0xffffffff;
      for (const byte of bytes) n = (n >>> 8) ^ table[(n ^ byte) & 255];
      return (n ^ 0xffffffff) >>> 0;
    };
    const header = (size, values) => {
      const a = new Uint8Array(size),
        d = new DataView(a.buffer);
      for (const [off, n, len] of values) len === 4 ? d.setUint32(off, n, true) : d.setUint16(off, n, true);
      return a;
    };
    for (const f of files) {
      const name = enc.encode(f.name),
        checksum = crc(f.bytes),
        size = f.bytes.length;
      if (files.length >= 65535 || offset + size + centralSize + name.length * 2 + 76 >= 0xffffffff)
        throw new Error('作品包太大，请按批次分别下载。');
      const local = header(30, [
        [0, 0x04034b50, 4],
        [4, 20, 2],
        [6, 0x800, 2],
        [12, 33, 2],
        [14, checksum, 4],
        [18, size, 4],
        [22, size, 4],
        [26, name.length, 2],
      ]);
      parts.push(local, name, f.bytes);
      const c = header(46, [
        [0, 0x02014b50, 4],
        [4, 20, 2],
        [6, 20, 2],
        [8, 0x800, 2],
        [14, 33, 2],
        [16, checksum, 4],
        [20, size, 4],
        [24, size, 4],
        [28, name.length, 2],
        [42, offset, 4],
      ]);
      central.push(c, name);
      centralSize += 46 + name.length;
      offset += 30 + name.length + size;
    }
    const end = header(22, [
      [0, 0x06054b50, 4],
      [8, files.length, 2],
      [10, files.length, 2],
      [12, centralSize, 4],
      [16, offset, 4],
    ]);
    return new Blob([...parts, ...central, end], { type: 'application/zip' });
  }
  async function allJpg(batchId) {
    try {
      const batches = galleryBatches(gallery).filter((b) => !batchId || b.id === batchId);
      if (!batches.length) {
        toast('这一批暂无作品。');
        return;
      }
      toast('正在按批次打包 JPG…');
      const files = [],
        safe = (x) => safeName(x.slice(0, 100));
      for (let n = 0; n < batches.length; n++) {
        const b = batches[n],
          folder = String(n + 1).padStart(2, '0') + '_' + safe(batchTitle(b));
        for (let i = 0; i < b.items.length; i++) {
          const g = b.items[i];
          files.push({
            name: folder + '/' + String(i + 1).padStart(2, '0') + '_' + filename(g),
            bytes: new Uint8Array(await (await jpeg(g.src)).arrayBuffer()),
          });
        }
      }
      downloadBlob(
        zip(files),
        batchId ? safe(batchTitle(batches[0])) + '_JPG.zip' : '珠宝设计作品_按批次_JPG.zip',
      );
      toast('JPG 作品包已下载。');
    } catch (err) {
      toast(err.message || '打包失败。');
    }
  }
  render();
  loadAssets();
  status();
  window.addEventListener('focus', status);
}
