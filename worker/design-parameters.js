// Original, code-drawn educational diagrams. No third-party product images.
// Self-contained factory: shared by the server and the embedded browser client.
export function createParameterKit() {
  const groups = [];
  function group(id, label, section, multiple, rows) {
    groups.push({
      id,
      label,
      section,
      multiple,
      options: rows.map(([key, name, description, icon, color]) => ({
        id: key,
        label: name,
        description,
        icon: icon || id,
        color: color || '#b69a6a',
      })),
    });
  }
  group('metal', '主体材质', '材质', false, [
    ['gold24', '足金', '暖黄色金属；材质较软，纤细承重件需工艺师确认。', 'metal', '#ce9b35'],
    ['gold18y', '18K 黄金', '黄色金合金主体，保持暖金色反光。', 'metal', '#cfad58'],
    ['gold18w', '18K 白色金', '白色金合金，不等同于铂金；表面处理另选。', 'metal', '#aab4c0'],
    ['gold18r', '18K 玫瑰金', '玫瑰金色金合金主体。', 'metal', '#c18d7e'],
    ['gold14', '14K 金', '14K 金合金；具体合金颜色由设计需求说明。', 'metal', '#bea165'],
    ['pt950', 'Pt950 铂金', '铂金主体，白色金属质感。', 'metal', '#b8c3c6'],
    ['silver925', '925 银', '银合金主体；不是白金或铂金。', 'metal', '#9da9b5'],
    ['titanium', '钛金属', '轻质钛金属主体；复杂加工需进一步确认。', 'metal', '#6c7886'],
    ['steel', '不锈钢', '不锈钢主体，冷色金属反光。', 'metal', '#788591'],
    ['ceramic-white', '白陶瓷', '白陶瓷主体；连接与宝石固定需独立金属结构。', 'metal', '#e4e1d7'],
    ['ceramic-black', '黑陶瓷', '黑陶瓷主体；连接与宝石固定需独立金属结构。', 'metal', '#30353e'],
  ]);
  group('mix', '拼色方式', '材质', false, [
    ['two-yw', '黄白双色', '黄、白两种金属分区组合，不改变所选主体材质。', 'metal'],
    ['two-rw', '玫瑰金与白色金属', '玫瑰金色与白色金属分区组合。', 'metal', '#c18d7e'],
    ['mixed', '金银色拼色', '用金色与银色形成明确分区；不是自动指定合金成分。', 'metal'],
  ]);
  group('surface', '表面处理', '材质', false, [
    ['polish', '镜面抛光', '金属表面镜面反射，边缘干净。', 'metal'],
    ['satin', '细腻哑光', '细腻低反射金属表面。', 'satin'],
    ['brush', '拉丝', '金属表面有方向一致的细微拉丝纹理。', 'satin'],
    ['hammer', '锤纹', '保留有控制的锤击起伏，不画成熔化金属。', 'hammer'],
    ['oxidized', '银做旧', '银色主体局部氧化做旧，凹处深、凸处亮；需与银材质匹配。', 'metal', '#6c706c'],
    ['black-rhodium', '黑铑镀层', '黑铑是表面镀层而非主体材质，磨损与维护需确认。', 'metal', '#363943'],
  ]);
  group('mainStone', '主石', '宝石', false, [
    ['none', '无主石', '不加入中心主石；可保留另选的辅石。', 'none'],
    ['diamond', '钻石', '无色透明钻石为视觉主石；切工按所选项。', 'gem', '#c7e3ee'],
    ['ruby', '红宝石', '红色透明宝石为主石。', 'gem', '#c14b5b'],
    ['sapphire', '蓝宝石', '深蓝色透明宝石为主石。', 'gem', '#466da9'],
    ['emerald', '祖母绿', '绿色透明宝石为主石；避免尖角无保护。', 'gem', '#3e987a'],
    ['pearl', '珍珠', '珍珠为主石，不画成刻面钻石；连接方式需确认。', 'pearl', '#e4dccb'],
    ['tourmaline', '碧玺', '碧玺为主石，具体颜色按需求。', 'gem', '#9c6ca4'],
    ['aquamarine', '海蓝宝', '浅蓝透明宝石为主石。', 'gem', '#80c4d8'],
    ['tanzanite', '坦桑石', '蓝紫色透明宝石为主石。', 'gem', '#7772b1'],
    ['morganite', '摩根石', '浅粉透明宝石为主石。', 'gem', '#d5a2a0'],
    ['amethyst', '紫水晶', '紫色透明宝石为主石。', 'gem', '#9a70ae'],
    ['topaz', '托帕石', '托帕石为主石，具体颜色按需求。', 'gem', '#4fa6cc'],
    ['garnet', '石榴石', '石榴石为主石，默认不添加未经指定的品种标签。', 'gem', '#9f4d53'],
    ['opal', '欧泊', '具有变彩的欧泊，保留表面连续性。', 'gem', '#9fc4b4'],
    ['moonstone', '月光石', '柔和月光效应，不做强烈刻面闪烁。', 'cabochon', '#b1c3d6'],
    ['peridot', '橄榄石', '黄绿色透明宝石为主石。', 'gem', '#a6b85a'],
    ['hetian', '和田玉', '温润玉石外观；具体品种与品质不可由效果图证明。', 'cabochon', '#c5cbb4'],
    ['agate', '玛瑙', '玛瑙为主石，可出现自然带状纹理。', 'cabochon', '#ad7456'],
    ['onyx', '黑玛瑙', '黑色抛光玛瑙为主石。', 'cabochon', '#323940'],
    ['turquoise', '绿松石', '不透明蓝绿色石材为主石。', 'cabochon', '#5bb1ae'],
    ['lapis', '青金石', '深蓝不透明石材为主石。', 'cabochon', '#466087'],
    ['malachite', '孔雀石', '绿色带状纹理石材为主石。', 'cabochon', '#428c76'],
    ['tiger-eye', '虎眼石', '金褐色丝绢光泽石材为主石。', 'cabochon', '#a98648'],
    ['quartz', '水晶', '透明水晶为主石，形态依切工选择。', 'gem', '#d1dce3'],
    ['jade-ice', '冰种翡翠', '偏透明浅色翡翠外观；种水品质不由效果图判定。', 'cabochon', '#b2d2c1'],
    ['jade-green', '绿色翡翠', '绿色翡翠为主石；不把色泽当作品质认证。', 'cabochon', '#5ba87b'],
    ['jade-purple', '紫色翡翠', '淡紫色翡翠为主石。', 'cabochon', '#b4a5c8'],
    ['jade-yellow', '黄色翡翠', '黄褐色翡翠为主石。', 'cabochon', '#c1a262'],
    ['jade-dark', '墨翠', '深色翡翠外观，边缘透光适度。', 'cabochon', '#344e43'],
    ['mother-pearl', '贝母', '贝母片温润虹彩；薄片需背托。', 'cabochon', '#d2d4cc'],
    ['amber', '琥珀／蜜蜡', '温暖黄褐色轻质有机材料，不画成钻石。', 'cabochon', '#bc8937'],
    ['red-agate', '南红玛瑙', '红橙色温润玛瑙外观。', 'cabochon', '#ae5f47'],
  ]);
  group('accent', '辅石处理', '宝石', false, [
    ['no-accent', '无辅石', '不添加辅石或碎钻。', 'none'],
    ['diamond-dots', '小钻点缀', '只在少量节点点缀无色小钻，保留主体轮廓。', 'scatter'],
    ['color-dots', '彩宝点缀', '少量彩色宝石点缀，颜色遵循指定色域。', 'scatter', '#a577ac'],
    ['pearl-dots', '珍珠点缀', '少量珍珠点缀，必须有可信连接。', 'pearl'],
    ['pave-accent', '碎钻铺镶', '辅石区域用碎钻铺镶，不自动铺满整个作品。', 'pave'],
    ['gradient-accent', '渐变辅石', '辅石按同一色系渐变排列，不随机多色。', 'row', '#a078b3'],
  ]);
  group('layout', '宝石布局', '宝石', false, [
    ['solitaire', '单主石', '一颗主石形成视觉中心，不自动加围圈。', 'gem'],
    ['three', '主辅石布局', '主石与少量较小辅石有明确主次。', 'three'],
    ['row', '排石', '宝石沿明确路径连续排列。', 'row'],
    ['halo', '围镶布局', '中心主石外由小石围成光环；具体固定方式另选。', 'halo'],
    ['scatter', '散点布局', '宝石疏密有序，避免随机堆叠。', 'scatter'],
    ['full', '满镶布局', '指定区域密集布石，仍保留承托和连接。', 'pave'],
    ['gradient', '渐变排石', '沿路径渐变颜色或尺寸，保持连续节奏。', 'row', '#a078b3'],
    ['circle', '环形排石', '宝石沿环形路径布置，有可见承托。', 'halo'],
  ]);
  group('cut', '主石形状与切工', '宝石', false, [
    ['round', '圆形明亮式', '圆形刻面主石。', 'gem'],
    ['oval', '椭圆形', '椭圆刻面主石。', 'oval'],
    ['pear', '梨形／水滴形', '一端尖、一端圆的梨形轮廓；尖端保护需确认。', 'pear'],
    ['marquise', '马眼形', '两端尖的梭形轮廓；尖端保护需确认。', 'marquise'],
    ['emerald-cut', '祖母绿式切工', '矩形截角阶梯切工；不等于宝石材质祖母绿。', 'rect'],
    ['princess', '公主方形', '方形刻面主石，尖角需保护。', 'square'],
    ['cushion', '枕形', '圆角方形或长方形刻面主石。', 'cushion'],
    ['heart', '心形', '心形刻面轮廓，凹口清晰。', 'heart'],
    ['cabochon', '弧面／蛋面', '光滑拱起弧面，没有钻石式刻面。', 'cabochon'],
    ['sphere', '珠形', '球形珠体，不画成刻面平底石。', 'pearl'],
  ]);
  const settings = [
    ['prong', '爪镶', '金属爪抓持宝石腰部，宝石下方有承托。', 'prong'],
    ['four-prong', '四爪镶', '四个可见固定爪与下方承托，不让宝石悬浮。', 'four-prong'],
    ['six-prong', '六爪镶', '六个分布均匀的固定爪与下方承托。', 'six-prong'],
    ['bezel', '包镶', '连续金属边包住宝石腰围，与底托连接。', 'bezel'],
    ['half-bezel', '半包镶', '相对的金属边局部包住宝石，保留可信承托。', 'half-bezel'],
    ['channel', '轨道镶', '相邻宝石排在两条金属轨壁之间，侧壁有足够支撑。', 'channel'],
    ['bead', '珠镶／密钉镶', '以小金属珠固定小石，保留底板和石间金属。', 'pave'],
    ['micro', '微镶', '小尺度精细镶嵌的视觉要求；不是独立固定结构或加工保证。', 'pave'],
    ['bar', '栏杆镶', '宝石之间由可见金属条固定与分隔。', 'bar'],
    ['flush', '抹镶／埋镶', '宝石嵌入足够厚的金属表面，边缘压紧。', 'flush'],
    ['invisible', '隐秘镶', '外观弱化可见金属，需隐藏轨道与特制宝石；不能用图证明可制造。', 'invisible'],
  ];
  group('setting', '主石镶法', '镶嵌', false, settings);
  group(
    'accentSetting',
    '辅石镶法',
    '镶嵌',
    false,
    settings.filter((x) => !['four-prong', 'six-prong', 'half-bezel'].includes(x[0])),
  );
  group('aesthetic', '审美取向', '风格', false, [
    ['minimal', '极简', '减少装饰层级，以明确轮廓和比例表达。', 'line'],
    ['delicate', '精致小巧', '体量轻巧、细节克制，保留可见连接。', 'line'],
    ['grand', '大气端庄', '轮廓稳定，主次清晰，比例舒展。', 'arch'],
    ['ornate', '华丽繁复', '有层次的装饰与宝石组合，不以混乱堆叠代替丰富。', 'ornament'],
    ['restrained', '克制高级', '限制色彩和装饰数量，以材质和比例表达。', 'line'],
    ['bold', '视觉醒目', '明确的体量或色彩焦点，避免多个焦点争夺。', 'sculpture'],
  ]);
  group('position', '设计定位', '风格', false, [
    ['high', '高级珠宝表达', '精细材质与镶嵌语言；不宣称图中材料真实或可生产。', 'ornament'],
    ['colored', '彩宝设计', '以宝石色彩关系和主次组织造型。', 'three', '#8d79ab'],
    ['mixed', '多材质设计', '不同材料交接明确，避免无依据混融。', 'sculpture'],
    ['commercial', '商业精品', '轮廓易辨，控制零件数量，重视佩戴与系列扩展。', 'line'],
    ['daily', '轻奢日常', '较轻巧的佩戴体量与清晰结构。', 'line'],
    ['fashion', '年轻时尚', '鲜明节奏与新颖比例，保留实际首饰特征。', 'wave'],
  ]);
  group('heritage', '历史与地域语言', '风格', false, [
    ['new-chinese', '新中式', '提炼东方纹样和留白，不自动加入龙凤或文字。', 'arch'],
    ['song', '宋韵清雅', '含蓄比例与疏朗布局，减少高密度装饰。', 'line'],
    ['palace', '宫廷华贵', '对称层次与装饰性纹样，控制主次。', 'ornament'],
    ['zen', '东方禅意', '自然质感与疏密关系，不自动加入宗教符号。', 'line'],
    ['seal', '篆印几何', '以篆印方圆关系转为抽象几何，不生成不可读伪文字。', 'square'],
    ['japanese', '日式侘寂', '不规则平衡与细腻肌理，不画成破损不可戴。', 'hammer'],
    ['milan', '意式雕塑', '体量感、流动曲面与抛光金属语言。', 'sculpture'],
    ['american', '美式现代', '清晰几何与实用佩戴关系。', 'square'],
    ['nordic', '北欧极简', '连续简洁线条与身体关系。', 'line'],
    ['egypt', '埃及复兴', '几何层级、对称与色块，不复刻文物。', 'arch'],
    ['greek', '古希腊灵感', '卷曲节奏与秩序，不复制具体古董。', 'ornament'],
    ['byzantine', '拜占庭灵感', '厚重金色、彩宝与几何装饰层次。', 'ornament'],
    ['gothic', '哥特', '尖拱与垂直节奏，不自动加入骷髅。', 'arch'],
    ['renaissance', '文艺复兴', '对称装饰、宝石与雕塑性细节。', 'ornament'],
    ['baroque', '巴洛克', '富有运动的曲线与立体层次。', 'ornament'],
    ['rococo', '洛可可', '轻盈不对称卷曲和贝壳式节奏。', 'wave'],
    ['neoclassical', '新古典', '克制秩序与对称比例。', 'arch'],
    ['victorian', '维多利亚灵感', '浪漫卷纹、蕾丝式镂空或纪念性连接；只采用与主题相关的部分。', 'ornament'],
    ['artnouveau', '新艺术', '有机生长线条与自然轮廓。', 'wave'],
    ['arts-crafts', '工艺美术运动', '强调材料肌理与手工感、自然纹样。', 'hammer'],
    ['edwardian', '爱德华时期灵感', '轻盈蕾丝式镂空与细腻边饰，保留支撑。', 'ornament'],
    ['artdeco', 'Art Deco', '阶梯几何、对称与色块对比。', 'square'],
    ['vintage', '复古', '以设计师补充的年代和材料为准，不随机混合多个年代。', 'arch'],
    ['postmodern', '后现代', '几何对比与非传统比例，保持实际珠宝可识别。', 'sculpture'],
  ]);
  group('mood', '气质与主题氛围', '风格', false, [
    ['dream', '奇幻自然', '自然轮廓与梦幻色域，不加入无关物种。', 'butterfly'],
    ['garden', '花园浪漫', '花叶节奏作为辅助语言，遵守主元素优先级。', 'flower'],
    ['forest', '森林自然', '枝叶生长节奏与自然纹理。', 'leaf'],
    ['ocean', '海洋清透', '流动轮廓和清透色彩，不自动增加海洋生物。', 'wave'],
    ['cosmic', '星河梦幻', '弧线与疏密点光，不自动堆砌星月。', 'scatter'],
    ['soft', '温柔', '柔和曲线和低冲突色彩。', 'wave'],
    ['sweet-cool', '甜酷', '柔美与硬朗形成一处明确对比。', 'heart'],
    ['dopamine', '明快多彩', '控制多色关系，仍保留主色与视觉中心。', 'three', '#a678b0'],
    ['french', '法式复古', '松弛曲线与复古比例，避免品牌复制。', 'wave'],
    ['unisex', '中性', '弱化性别刻板装饰，以比例和材质组织。', 'line'],
    ['futurist', '机能未来', '模块化几何和清晰连接结构。', 'square'],
    ['dark', '暗黑', '深色材质与锐利节奏，贴肤边缘仍需圆润。', 'arch', '#59616b'],
  ]);
  group('element', '元素处理', '元素', true, [
    ['butterfly', '蝶翼仿生', '提取蝶翼轮廓与翼脉，不等同于完整丝带蝴蝶结。', 'butterfly'],
    ['bow', '丝带蝴蝶结', '丝带折叠与打结的造型，穿插有前后层级。', 'bow'],
    ['knot', '结与环抱', '用穿插、相扣或环抱表达连接，不自动指定蝴蝶结。', 'knot'],
    ['lace', '蕾丝镂空', '有支撑的镂空纹样与边缘轮廓，不用真实布料替代金属。', 'lace'],
    ['leaf', '枝叶', '提炼枝叶结构与生长节奏。', 'leaf'],
    ['flower', '花朵', '花瓣有明确叠合与承托，不随机增添花束。', 'flower'],
    ['water', '水波', '流动曲线与有秩序的波纹。', 'wave'],
    ['geometry', '几何', '明确的几何轮廓与重复关系。', 'square'],
    ['ribbon', '飘带', '翻折丝带的金属造型，末端与主体连接。', 'wave'],
    ['asymmetry', '不对称', '有视觉平衡的不对称构图，不是左右随机。', 'sculpture'],
  ]);
  group('craft', '装饰工艺', '工艺', true, [
    ['enamel', '珐琅', '色彩区域有金属边界与承托，避免悬浮色块。', 'enamel', '#93b8b0'],
    ['filigree', '花丝', '细金属丝有连续连接和支撑，避免无端细线。', 'lace'],
    ['engrave', '雕刻', '金属表面雕刻纹样，保留材料厚度。', 'engrave'],
    ['milgrain', '珠边', '边缘细珠排列与主体连续相连。', 'halo'],
    ['openwork', '镂空', '孔洞间保留承重金属桥，注意贴肤边缘。', 'lace'],
  ]);
  group('structure', '结构约束', '结构', true, [
    ['cross', '穿插分层', '交叉处有清晰前后关系和间隙，金属不互相穿透。', 'knot'],
    ['support', '镂空支撑', '镂空有连续边框与连接桥，细节不悬浮。', 'lace'],
    ['posts', '耳针与耳堵', '耳饰有完整耳针与耳堵，连接在合理受力位置。', 'posts'],
    ['bail', '吊环与链扣', '吊坠、链条与扣合完整且尺寸关系可信。', 'knot'],
    ['hinge', '活动连接', '活动部件有闭合连接环或铰链，留活动间隙。', 'knot'],
    ['smooth', '贴肤圆润', '接触身体的边缘圆润，减少尖刺与钩挂。', 'line'],
  ]);
  group('scene', '佩戴场景', '场景', false, [
    ['daily', '日常通勤', '考虑轻巧、低钩挂与稳定佩戴。', 'line'],
    ['occasion', '晚宴礼服', '可放大体量，关注重心与连接。', 'ornament'],
    ['wedding', '婚礼', '与婚礼着装搭配，不强加心形或花朵。', 'heart'],
    ['gift', '礼赠', '表达纪念与情感，以用户主题为准。', 'knot'],
    ['exhibition', '艺术展示', '允许更强体量和表达，仍是完整首饰而非抽象装置。', 'sculpture'],
  ]);
  const sources = [
    { title: 'GIA：镶嵌方式与造型布局的区别', url: 'https://4cs.gia.edu/en-us/blog/guide-to-ring-settings/' },
    {
      title: 'GIA：白色金属与表面镀层',
      url: 'https://4cs.gia.edu/en-us/blog/pick-right-white-metal-engagement-wedding-ring/',
    },
    {
      title: 'Stuller：常见镶嵌方式',
      url: 'https://www.stuller.com/benchjeweler/resources/bencharticles/view/a-jeweler-s-guide-to-common-jewelry-settings/',
    },
  ];
  const allowedIds = new Map(groups.map((g) => [g.id, new Set(g.options.map((o) => o.id))]));
  function normalize(value) {
    const result = {};
    if (!value || typeof value !== 'object' || Array.isArray(value)) return result;
    for (const g of groups) {
      const ids = Array.isArray(value[g.id]) ? value[g.id] : [];
      const allowed = allowedIds.get(g.id);
      const selected = [...new Set(ids.filter((x) => allowed.has(x)))].slice(0, g.multiple ? 3 : 1);
      if (selected.length) result[g.id] = selected;
    }
    return result;
  }
  function entries(value) {
    const selected = normalize(value);
    return groups.flatMap((g) =>
      (selected[g.id] || []).map((id) => ({
        group: g.id,
        groupLabel: g.label,
        ...g.options.find((o) => o.id === id),
      })),
    );
  }
  function describe(value) {
    return entries(value).map((o) => ({
      category: o.groupLabel,
      choice: o.label,
      instruction: o.description,
    }));
  }
  function warnings(value) {
    const p = normalize(value),
      out = [];
    if (
      p.mainStone?.includes('none') &&
      (p.cut || p.setting || p.layout?.some((id) => ['solitaire', 'three', 'halo'].includes(id)))
    )
      out.push('已选无主石，请核对主石切工、镶法和宝石布局。');
    if (p.accent?.includes('no-accent') && p.layout?.some((id) => ['three', 'halo'].includes(id)))
      out.push('已选无辅石，但当前布局包含辅石，请核对。');
    if (p.mainStone?.includes('pearl') && p.cut && !p.cut.includes('sphere'))
      out.push('珍珠与刻面切工不匹配，请确认是否改为珠形。');
    if (p.accent?.includes('no-accent') && p.accentSetting) out.push('无辅石时不需要指定辅石镶法。');
    if (p.surface?.includes('oxidized') && p.metal && !p.metal.includes('silver925'))
      out.push('银做旧与当前主体材质可能冲突，请确认是银材质还是仅希望有做旧外观。');
    if (p.setting?.includes('invisible') || p.accentSetting?.includes('invisible'))
      out.push('隐秘镶需要特制宝石和隐藏固定结构，效果图不能证明工艺可行。');
    return out;
  }
  function illustration(option) {
    const icon = option.icon,
      c = option.color || '#b69a6a';
    let art = '';
    const stone = (x = 60, y = 48, r = 21, color = c) =>
      '<g><circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="' +
      r +
      '" fill="' +
      color +
      '" fill-opacity=".3" stroke="' +
      color +
      '" stroke-width="2"/><path d="M' +
      (x - r) +
      ' ' +
      y +
      'L' +
      x +
      ' ' +
      (y - r) +
      'L' +
      (x + r) +
      ' ' +
      y +
      'L' +
      x +
      ' ' +
      (y + r) +
      'Z M' +
      (x - r) +
      ' ' +
      y +
      'H' +
      (x + r) +
      ' M' +
      x +
      ' ' +
      (y - r) +
      'V' +
      (y + r) +
      '" fill="none" stroke="' +
      color +
      '" stroke-width="1.2"/></g>';
    if (['metal', 'satin', 'hammer'].includes(icon)) {
      art =
        '<path d="M22 39L68 20L100 40L56 63Z M22 39V61L56 83V63 M100 40V61L56 83" fill="' +
        c +
        '" fill-opacity=".4" stroke="' +
        c +
        '" stroke-width="2"/>';
      if (icon === 'satin')
        for (let i = 0; i < 7; i++)
          art += '<path d="M' + (31 + i * 6) + ' ' + (39 - i * 2) + 'l20 12" stroke="' + c + '"/>';
      if (icon === 'hammer')
        art += '<path d="M45 37l9-3 8 6-6 6-11-2z M65 43l9-3 7 5-4 6-10-1z" fill="none" stroke="' + c + '"/>';
    } else if (['prong', 'four-prong', 'six-prong', 'bezel', 'half-bezel', 'flush'].includes(icon)) {
      art = stone();
      if (icon === 'flush')
        art =
          '<rect x="9" y="18" width="102" height="60" rx="13" fill="#b69a6a" fill-opacity=".55" stroke="#b69a6a" stroke-width="2"/>' +
          stone(60, 48, 16);
      else if (icon === 'bezel')
        art += '<circle cx="60" cy="48" r="27" fill="none" stroke="#b69a6a" stroke-width="6"/>';
      else if (icon === 'half-bezel')
        art +=
          '<path d="M37 33a27 27 0 0 0 0 30 M83 33a27 27 0 0 1 0 30" fill="none" stroke="#b69a6a" stroke-width="6"/>';
      else
        for (let i = 0, n = icon === 'six-prong' ? 6 : icon === 'prong' ? 3 : 4; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          art +=
            '<circle cx="' +
            (60 + 22 * Math.cos(a)) +
            '" cy="' +
            (48 + 22 * Math.sin(a)) +
            '" r="4" fill="#b69a6a"/>';
        }
      art += '<path d="M40 77Q60 87 80 77" stroke="#b69a6a" stroke-width="4" fill="none"/>';
    } else if (['channel', 'bar', 'row', 'pave', 'invisible'].includes(icon)) {
      for (let y = 0; y < (icon === 'pave' || icon === 'invisible' ? 2 : 1); y++)
        for (let i = 0; i < 4; i++) art += stone(26 + i * 23, 39 + y * 23, 9);
      if (icon === 'channel') art += '<path d="M13 23H107M13 55H107" stroke="#b69a6a" stroke-width="6"/>';
      if (icon === 'bar')
        for (let i = 0; i < 5; i++)
          art += '<path d="M' + (14 + i * 23) + ' 25v28" stroke="#b69a6a" stroke-width="4"/>';
      if (option.id === 'micro') {
        art = '';
        for (let y = 0; y < 3; y++) for (let i = 0; i < 6; i++) art += stone(22 + i * 15, 33 + y * 15, 6);
      } else if (icon === 'pave')
        for (let i = 0; i < 4; i++)
          art += '<circle cx="' + (26 + i * 23) + '" cy="50" r="2" fill="#b69a6a"/>';
    } else if (['halo', 'scatter', 'three'].includes(icon)) {
      art = stone(60, 48, icon === 'scatter' ? 7 : 17);
      const n = icon === 'three' ? 2 : icon === 'scatter' ? 6 : 12;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        art += stone(60 + 30 * Math.cos(a), 48 + 30 * Math.sin(a), 4);
      }
    } else if (
      ['gem', 'oval', 'pear', 'marquise', 'rect', 'square', 'cushion', 'cabochon', 'pearl', 'heart'].includes(
        icon,
      )
    ) {
      if (icon === 'gem') art = stone();
      else if (icon === 'heart')
        art =
          '<path d="M60 76L27 44C10 17 43 11 60 32C77 11 110 17 93 44Z" fill="' +
          c +
          '" fill-opacity=".25" stroke="' +
          c +
          '" stroke-width="2"/>';
      else if (['rect', 'square', 'cushion'].includes(icon)) {
        const h = icon === 'rect' ? 60 : 48;
        art =
          '<rect x="34" y="18" width="52" height="' +
          h +
          '" rx="' +
          (icon === 'cushion' ? 12 : 3) +
          '" fill="' +
          c +
          '" fill-opacity=".2" stroke="' +
          c +
          '" stroke-width="2"/><rect x="43" y="27" width="34" height="' +
          (h - 18) +
          '" rx="3" fill="none" stroke="' +
          c +
          '"/>';
      } else if (icon === 'pear' || icon === 'marquise')
        art =
          '<path d="M60 14Q' +
          (icon === 'pear' ? 9 : 20) +
          ' 57 60 82Q' +
          (icon === 'pear' ? 111 : 100) +
          ' 57 60 14Z" fill="' +
          c +
          '" fill-opacity=".25" stroke="' +
          c +
          '" stroke-width="2"/>';
      else {
        art =
          '<ellipse cx="60" cy="48" rx="' +
          (icon === 'pearl' ? 27 : 23) +
          '" ry="30" fill="' +
          c +
          '" fill-opacity=".4" stroke="' +
          c +
          '" stroke-width="2"/><ellipse cx="51" cy="35" rx="7" ry="10" fill="white" fill-opacity=".7"/>';
        if (icon === 'oval') art += '<path d="M60 18L83 48 60 78 37 48Z" fill="none" stroke="' + c + '"/>';
      }
    } else if (icon === 'none')
      art =
        '<circle cx="60" cy="48" r="28" fill="none" stroke="#a3a09a" stroke-width="2"/><path d="M40 68L80 28" stroke="#a3a09a" stroke-width="2"/>';
    else if (icon === 'bow')
      art =
        '<path d="M56 45Q8 2 18 52Q20 75 56 52M64 45Q112 2 102 52Q100 75 64 52M56 52L32 79L42 77L48 84L61 52L72 84L78 77L88 79L64 52" stroke="' +
        c +
        '" stroke-width="3" fill="' +
        c +
        '" fill-opacity=".2"/><rect x="53" y="40" width="14" height="16" rx="4" fill="' +
        c +
        '"/>';
    else if (icon === 'butterfly')
      art =
        '<path d="M60 49C14 4 10 32 24 57L56 54 M60 49C106 4 110 32 96 57L64 54 M58 54Q25 85 37 59 M62 54Q95 85 83 59" fill="' +
        c +
        '" fill-opacity=".14" stroke="' +
        c +
        '" stroke-width="2"/><path d="M60 32v35 M29 31L57 50M91 31L63 50" stroke="' +
        c +
        '" stroke-width="2"/>';
    else if (icon === 'lace' || icon === 'ornament') {
      art = '<ellipse cx="60" cy="48" rx="38" ry="30" fill="none" stroke="' + c + '" stroke-width="2"/>';
      for (let i = 0; i < 6; i++)
        art +=
          '<ellipse cx="60" cy="48" rx="12" ry="27" transform="rotate(' +
          i * 30 +
          ' 60 48)" fill="none" stroke="' +
          c +
          '" stroke-width="1.2"/>';
    } else if (icon === 'flower') {
      for (let i = 0; i < 5; i++)
        art +=
          '<ellipse cx="60" cy="32" rx="12" ry="20" transform="rotate(' +
          i * 72 +
          ' 60 48)" fill="' +
          c +
          '" fill-opacity=".15" stroke="' +
          c +
          '"/>';
      art += stone(60, 48, 7);
    } else if (icon === 'leaf')
      art =
        '<path d="M26 75Q19 21 95 20Q94 77 26 75ZM26 75L95 20M40 62L40 41M57 48L76 50" fill="' +
        c +
        '" fill-opacity=".14" stroke="' +
        c +
        '" stroke-width="2"/>';
    else if (icon === 'knot')
      art =
        '<ellipse cx="47" cy="48" rx="25" ry="17" transform="rotate(-35 47 48)" fill="none" stroke="' +
        c +
        '" stroke-width="5"/><ellipse cx="76" cy="48" rx="25" ry="17" transform="rotate(-35 76 48)" fill="none" stroke="#f7f6f2" stroke-width="9"/><ellipse cx="76" cy="48" rx="25" ry="17" transform="rotate(-35 76 48)" fill="none" stroke="' +
        c +
        '" stroke-width="5"/>';
    else if (icon === 'posts')
      art = '<path d="M35 47h55m-8-12v24M75 35v24" stroke="' + c + '" stroke-width="4"/>' + stone(30, 47, 15);
    else if (icon === 'enamel')
      art =
        '<path d="M25 70Q20 16 85 25Q104 72 25 70Z" fill="' +
        c +
        '" fill-opacity=".6" stroke="#b69a6a" stroke-width="4"/><path d="M28 68L82 29M49 50L69 68" stroke="#b69a6a" stroke-width="3"/>';
    else if (icon === 'sculpture')
      art =
        '<path d="M27 69Q12 15 61 24T93 74Q64 53 27 69Z" fill="' +
        c +
        '" fill-opacity=".3" stroke="' +
        c +
        '" stroke-width="3"/>';
    else if (icon === 'arch')
      art =
        '<path d="M25 78V43Q60 0 95 43V78M39 78V48Q60 23 81 48V78" fill="none" stroke="' +
        c +
        '" stroke-width="3"/>';
    else
      art =
        '<path d="M19 65C26 5 90 90 101 27M27 76C37 28 80 72 91 42" fill="none" stroke="' +
        c +
        '" stroke-width="3"/>';
    return (
      '<svg viewBox="0 0 120 96" role="img" aria-label="原创参数示意"><rect width="120" height="96" fill="#f7f6f2"/>' +
      art +
      '</svg>'
    );
  }
  return { groups, sources, normalize, entries, describe, warnings, illustration };
}
