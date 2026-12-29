/*
 * @Description: 设计演示模式（VITE_GTM_DEMO=true）的接口演示数据：浏览器内直接返回，不发网络请求
 *   path 为去掉 /gtm/gtm-backed 前缀后的后端接口地址
 */
// 竞品证据链完整性校验项（与 constants/gtm 的 COMPETITOR_EVIDENCE_CHECKS 保持一致）
const EVIDENCE_CHECKS = ['截图已转存·自有地址', '页面截图', '数据明细', '规则命中', '抓取时间戳'];
const CHANNELS = ['京东', '天猫', '抖音', '拼多多', '苏宁'];
const OWN_MODELS = ['65E7Q', '65E55N', '55E5N', '75E8N Pro', '85U8N', '100U7N', '55E3N Pro'];
const COMPETITORS = [
  { brand: 'TCL', models: ['65Q9L PRO', '65T7K', '75Q10L'] },
  { brand: '小米', models: ['S Pro 65 2026款', 'Redmi Max 85'] },
  { brand: '创维', models: ['65A5D', '75A7E'] },
  { brand: '美的', models: ['鲜净感508 Ultra'] },
];
const SHOPS = ['海信官方旗舰店', '海信京东自营', '海信电视专卖店', '海信智能家电旗舰店'];
// V1.0 小版本：冰箱品类演示数据（型号 / 颜色 / 店铺）
export const DEMO_FRIDGE_MODELS = ['BCD-508WSGKU1', 'BCD-630WSGVT', 'BCD-452WFK1', 'BCD-560WFK2'];
export const DEMO_FRIDGE_COLORS = ['云砚灰444号', '云砚白445号', '凝月白459号', '星曜灰', '星曜灰456号', '星熠灰439号', '星陨灰444号'];
// 演示用店铺链接：按渠道拼到对应平台的店铺搜索页（正式环境取奥维提供的店铺链接）
const SHOP_SEARCH_URLS: Record<string, string> = {
  京东: 'https://search.jd.com/Search?keyword=',
  天猫: 'https://list.tmall.com/search_product.htm?q=',
  淘天: 'https://list.tmall.com/search_product.htm?q=',
  抖音: 'https://www.douyin.com/search/',
  拼多多: 'https://mobile.yangkeduo.com/search_result.html?search_key=',
  苏宁: 'https://search.suning.com/',
};
/** 演示用店铺链接 */
export function demoShopUrl(channel: string, shopName: string): string {
  const base = SHOP_SEARCH_URLS[channel] || 'https://search.jd.com/Search?keyword=';
  return `${base}${encodeURIComponent(shopName)}`;
}
// 冰箱竞品（品牌 → 型号）
export const DEMO_FRIDGE_COMPETITORS = [
  { brand: '海尔', models: ['BCD-520WGHTD', 'BCD-606WGHTD'] },
  { brand: '西门子', models: ['BCD-502W(KA92)'] },
  { brand: '容声', models: ['BCD-529WD', 'BCD-480WSP'] },
  { brand: '美的', models: ['BCD-516WKPZM'] },
];
const FRIDGE_SHOPS = ['海信冰箱官方旗舰店', '海信京东自营', '容声官方旗舰店', '海信冰洗专卖店'];

// 固定种子的伪随机，保证每次刷新数据一致
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}
const pad = (n: number) => String(n).padStart(2, '0');
const fmtDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const daysAgo = (n: number) => new Date(Date.now() - n * 86400000);
const nowText = () => {
  const d = new Date();
  return `${fmtDate(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
};

const LEVELS = ['SEVERE', 'URGENT', 'GENERAL', 'NORMAL'] as const;
const STATUSES = ['OPEN', 'PROCESSING', 'DONE', 'IGNORED'] as const;

function inspectionRows() {
  const r = rng(7);
  const rows: Record<string, unknown>[] = [];
  let i = 0;
  OWN_MODELS.forEach((model) => {
    CHANNELS.slice(0, 4).forEach((channel) => {
      const shop = SHOPS[Math.floor(r() * SHOPS.length)];
      for (let k = 0; k < 2; k += 1) {
        const base = 3000 + Math.floor(r() * 7000);
        const lvIdx = r() < 0.15 ? 0 : r() < 0.3 ? 1 : r() < 0.5 ? 2 : 3;
        const rate = lvIdx === 3 ? r() * 0.02 : -(0.02 + r() * 0.12) * (lvIdx === 0 ? 1.6 : lvIdx === 1 ? 1.1 : 0.6);
        const finalPrice = Math.round(base * (1 + rate));
        const status = lvIdx === 3 ? null : STATUSES[Math.floor(r() * 4)];
        i += 1;
        rows.push({
          id: `alert-${i}`,
          skuId: `1001${33134000 + i * 37}`,
          dayDt: fmtDate(new Date()),
          dataHour: '10',
          model,
          channel,
          shopName: shop,
          productGroup: '电视',
          midClass: '平板电视',
          smallClass: null,
          pagePrice: Math.round(base * (1 + rate / 2)),
          lowHandPrice: finalPrice,
          basePrice: base,
          priceDiff: finalPrice - base,
          priceDiffRate: Number(rate.toFixed(4)),
          alertLevel: LEVELS[lvIdx],
          processStatus: status,
          dealQty: Math.floor(r() * 300),
          dealAmt: Math.floor(r() * 300) * finalPrice,
          actions: lvIdx === 3 ? [] : ['process', 'ignore'],
        });
      }
    });
  });
  return rows;
}

// 冰箱巡检行：每个型号 × 4 个渠道，颜色轮换
function fridgeInspectionRows(startIndex: number) {
  const r = rng(17);
  const rows: Record<string, unknown>[] = [];
  let i = startIndex;
  DEMO_FRIDGE_MODELS.forEach((model, modelIndex) => {
    CHANNELS.slice(0, 4).forEach((channel, channelIndex) => {
      const base = 2800 + Math.floor(r() * 3500);
      const lvIdx = r() < 0.2 ? 0 : r() < 0.4 ? 1 : r() < 0.6 ? 2 : 3;
      const rate = lvIdx === 3 ? r() * 0.02 : -(0.02 + r() * 0.1) * (lvIdx === 0 ? 1.6 : lvIdx === 1 ? 1.1 : 0.6);
      const finalPrice = Math.round(base * (1 + rate));
      i += 1;
      rows.push({
        id: `alert-${i}`,
        skuId: `1001${34134000 + i * 41}`,
        dayDt: fmtDate(new Date()),
        dataHour: '10',
        model,
        channel,
        shopName: FRIDGE_SHOPS[channelIndex],
        productGroup: '冰箱',
        midClass: '家用冰箱',
        smallClass: null,
        pagePrice: Math.round(base * (1 + rate / 2)),
        lowHandPrice: finalPrice,
        basePrice: base,
        priceDiff: finalPrice - base,
        priceDiffRate: Number(rate.toFixed(4)),
        alertLevel: LEVELS[lvIdx],
        processStatus: lvIdx === 3 ? null : STATUSES[Math.floor(r() * 4)],
        dealQty: Math.floor(r() * 200),
        dealAmt: Math.floor(r() * 200) * finalPrice,
        actions: lvIdx === 3 ? [] : ['process', 'ignore'],
        color: DEMO_FRIDGE_COLORS[(modelIndex * 4 + channelIndex) % DEMO_FRIDGE_COLORS.length],
        // 做过底价维护的行：导出「修改前」sheet 里底价不同
        prevBasePrice: (modelIndex + channelIndex) % 3 === 0 ? base + 150 : null,
      });
    });
  });
  return rows;
}
// 按巡检筛选条件过滤（品类 / 细分 / 渠道 / 等级 / 处理状态 / 店铺 / 型号 / 颜色）
function filterInspection(body: Record<string, unknown>) {
  let rows = [...inspectionRows(), ...fridgeInspectionRows(inspectionRows().length)];
  const has = (key: string, value: unknown) => {
    const list = body[key];
    return !Array.isArray(list) || !list.length || (list as unknown[]).includes(value);
  };
  rows = rows.filter((x) => has('channels', x.channel) && has('midClasses', x.midClass) && has('levels', x.alertLevel));
  rows = rows.filter((x) => has('models', x.model) && has('colors', x.color));
  if (body.productGroup) rows = rows.filter((x) => x.productGroup === body.productGroup);
  if (body.processStatus) rows = rows.filter((x) => x.processStatus === body.processStatus);
  if (body.shopName) rows = rows.filter((x) => x.shopName === body.shopName);
  return rows;
}
/** 巡检店铺下拉候选（按品类过滤） */
export function demoShopNames(group?: string, keyword = ''): string[] {
  const rows = filterInspection(group ? { productGroup: group } : {});
  return Array.from(new Set(rows.map((x) => String(x.shopName)))).filter((name) => name.includes(keyword));
}
function competitorRecords() {
  const r = rng(21);
  const out: Record<string, unknown>[] = [];
  let i = 0;
  COMPETITORS.forEach(({ brand, models }) => {
    models.forEach((model) => {
      CHANNELS.slice(0, 3).forEach((channel) => {
        i += 1;
        const origin = 3500 + Math.floor(r() * 7000);
        const pct = Number(((r() - 0.55) * 24).toFixed(1));
        const current = Math.round(origin * (1 + pct / 100));
        out.push({
          id: `comp-${fmtDate(new Date())}-${100133134000 + i}`,
          dayDt: fmtDate(new Date()),
          competitorBrand: brand,
          competitorModel: model,
          competitorModelCode: `${brand}-${model}`.replace(/\s/g, ''),
          channel,
          shopName: `${brand}官方旗舰店`,
          skuId: `1001${33000000 + i * 91}`,
          currentPrice: current,
          originalPrice: origin,
          maxPrice: Math.round(origin * 1.03),
          minPrice: Math.round(current * 0.97),
          avgPrice: Math.round((origin + current) / 2),
          priceChangePct: pct,
          priceChangeTime: `${fmtDate(daysAgo(1))} 14:20`,
          snapshotUrl: null,
          loadDt: nowText(),
          group: '电视',
        });
      });
    });
  });
  // V1.0 小版本：冰箱竞品（带颜色），追加在电视竞品之后，不影响每日重点工作取前 12 条
  const fr = rng(33);
  DEMO_FRIDGE_COMPETITORS.forEach(({ brand, models }, brandIndex) => {
    models.forEach((model, modelIndex) => {
      CHANNELS.slice(0, 3).forEach((channel, channelIndex) => {
        i += 1;
        const origin = 3200 + Math.floor(fr() * 4000);
        const pct = Number(((fr() - 0.55) * 20).toFixed(1));
        const current = Math.round(origin * (1 + pct / 100));
        out.push({
          id: `comp-${fmtDate(new Date())}-${100233134000 + i}`,
          dayDt: fmtDate(new Date()),
          competitorBrand: brand,
          competitorModel: model,
          competitorModelCode: `${brand}-${model}`.replace(/\s/g, ''),
          channel,
          shopName: `${brand}官方旗舰店`,
          skuId: `1002${33000000 + i * 91}`,
          currentPrice: current,
          originalPrice: origin,
          maxPrice: Math.round(origin * 1.03),
          minPrice: Math.round(current * 0.97),
          avgPrice: Math.round((origin + current) / 2),
          priceChangePct: pct,
          priceChangeTime: `${fmtDate(daysAgo(1))} 20:00`,
          snapshotUrl: null,
          loadDt: nowText(),
          group: '冰箱',
          color: DEMO_FRIDGE_COLORS[(brandIndex + modelIndex + channelIndex) % DEMO_FRIDGE_COLORS.length],
        });
      });
    });
  });
  // V1.1：我品对标型号与价差（竞品当前到手价 − 我品到手价）
  const pr = rng(51);
  out.forEach((rec, index) => {
    const own = rec.group === '冰箱' ? DEMO_FRIDGE_MODELS[index % DEMO_FRIDGE_MODELS.length] : OWN_MODELS[index % OWN_MODELS.length];
    const ownPrice = Math.round(Number(rec.currentPrice) * (1 + (pr() - 0.5) * 0.3));
    rec.ownModel = own;
    rec.ownPrice = ownPrice;
    rec.priceGap = Number(rec.currentPrice) - ownPrice;
    rec.priceGapRate = Number((((Number(rec.currentPrice) - ownPrice) / ownPrice) * 100).toFixed(1));
  });
  return out;
}

function paginate<T>(list: T[], page: number, pageSize: number) {
  const p = Math.max(1, Number(page) || 1);
  const s = Math.max(1, Number(pageSize) || 15);
  return list.slice((p - 1) * s, p * s);
}

function dailyData(path: string) {
  const r = rng(3);
  if (path.endsWith('/core-metrics')) {
    return {
      inspectedSku: 1286,
      planSku: 1350,
      completionRate: 95.3,
      abnormalCount: 86,
      seriousCount: 12,
      urgentCount: 28,
      generalCount: null,
      normalCount: 46,
      violationRate: 6.7,
      violationRateDelta: -1.2,
      channelCount: 4,
      channels: CHANNELS.slice(0, 4),
    };
  }
  if (path.endsWith('/violation-overview')) {
    return {
      trend: Array.from({ length: 7 }, (_, i) => ({
        date: fmtDate(daysAgo(6 - i)).slice(5),
        value: 60 + Math.floor(r() * 50),
      })),
      distribution: CHANNELS.slice(0, 4).map((channel, i) => ({ channel, count: 40 - i * 8 + Math.floor(r() * 6) })),
    };
  }
  if (path.endsWith('/price-warnings')) {
    const levels = ['serious', 'urgent', 'normal'] as const;
    const list = Array.from({ length: 5 }, (_, i) => ({
      id: `alert-${i + 1}`,
      level: levels[i < 3 ? 0 : 1],
      model: OWN_MODELS[i],
      sku: `1001${33134000 + i * 37}`,
      channel: CHANNELS[i % 4],
      description: `到手价低于底价 ${(3 + i * 1.5).toFixed(1)}%，疑似${i % 2 ? '优惠券叠用' : '直播间补贴超范围'}`,
      triggerTime: Date.now() - i * 3600000,
      status: 'pending',
    }));
    return { list, total: 42, stat: { serious: 12, urgent: 28, normal: 2 } };
  }
  if (path.endsWith('/competitor-adjusts')) {
    const list = competitorRecords()
      .slice(0, 12)
      .map((c, i) => ({
        id: `${c.competitorBrand}|${c.competitorModel}|${c.channel}`,
        brand: c.competitorBrand,
        model: c.competitorModel,
        spec: ['Mini LED · 120Hz · 4+64GB', 'Mini LED · 1200nits · 4+64GB', '4K · 120Hz · 鸿鹄画质', 'QD-Mini LED · 144Hz · 4+64GB'][i % 4],
        channel: c.channel,
        currentPrice: c.currentPrice,
        originPrice: c.originalPrice,
        maxPrice: c.maxPrice,
        minPrice: c.minPrice,
        avgPrice: c.avgPrice,
        fluctuation: c.priceChangePct,
        adjustTime: null,
        periodLabel: '0911–0917',
        shopName: c.shopName,
        snapshotUrl: null,
        captureTime: Date.now() - i * 1800000,
      }));
    return { list, total: 30, stat: { down: 18, up: 12 } };
  }
  return null;
}

function categories() {
  return [
    { code: '电视', name: '电视', children: ['平板电视', '激光电视', '商用显示'].map((n) => ({ code: n, name: n, children: [] })) },
    { code: '冰箱', name: '冰箱', children: ['家用冰箱', '冷柜'].map((n) => ({ code: n, name: n, children: [] })) },
    { code: '空调', name: '空调', children: ['挂机', '柜机'].map((n) => ({ code: n, name: n, children: [] })) },
    { code: '洗衣机', name: '洗衣机', children: [] },
    { code: '厨卫', name: '厨卫', children: ['油烟机', '燃气灶', '电热水器', '洗碗机'].map((n) => ({ code: n, name: n, children: [] })) },
  ];
}

export function handleDemoApi(path: string, body: Record<string, unknown>): unknown {
  if (path === '/api/v1/master-data/categories') return categories();
  if (path === '/api/v1/master-data/channels') return CHANNELS.map((c) => ({ code: c, name: c }));
  if (path.startsWith('/gtm/daily/')) return dailyData(path);
  if (path === '/gtm/inspection/alert-ignore') {
    return { id: body.id, status: 'IGNORED', ignoredAt: nowText() };
  }
  if (path === '/gtm/inspection/page') {
    const rows = filterInspection(body);
    const pageSize = Number(body.pageSize) || 15;
    return { total: rows.length, page: Number(body.page) || 1, pageSize, rows: paginate(rows, Number(body.page), pageSize) };
  }
  if (path === '/gtm/inspection/summary') {
    const rows = filterInspection(body);
    const cnt = (lv: string) => rows.filter((x) => x.alertLevel === lv).length;
    return {
      severe: cnt('SEVERE'),
      urgent: cnt('URGENT'),
      general: cnt('GENERAL'),
      normal: cnt('NORMAL'),
      pending: rows.filter((x) => x.processStatus === 'OPEN').length,
      dataUpdatedAt: `${fmtDate(new Date())} 10:00`,
    };
  }
  if (path === '/gtm/inspection/evidence') {
    const all = filterInspection({});
    const row = all.find((x) => x.id === body.id) || all[0];
    return {
      skuId: row.skuId,
      dayDt: row.dayDt,
      dataHour: row.dataHour,
      loadDt: nowText(),
      model: row.model,
      channel: row.channel,
      shopName: row.shopName,
      pagePrice: row.pagePrice,
      lowHandPrice: row.lowHandPrice,
      basePrice: row.basePrice,
      priceDiffRate: row.priceDiffRate,
      alertLevel: row.alertLevel,
      snapshotPicUrl: null,
      integrity: { screenshot: 'MISSING', dataDetail: 'PRESENT', ruleHit: 'PRESENT', captureTime: 'PRESENT', complete: false },
      // V1.1：证据截图下方的店铺跳转链接、数据信息
      shopUrl: demoShopUrl(String(row.channel), String(row.shopName)),
      processStatus: row.processStatus,
      productUrl: `https://item.example.com/${row.skuId}.html`,
      // V1.0 小版本：近 7 日每日最新更新底价
      basePriceTrend: Array.from({ length: 7 }, (_, i) => ({
        date: fmtDate(daysAgo(6 - i)),
        value: Math.round(Number(row.basePrice) * (1 - (6 - i) * 0.01 + (rng(i + 5)() - 0.5) * 0.01)),
      })),
    };
  }
  if (path === '/gtm/inspection/activities') {
    return [
      { activityId: 'act-1', name: '双11 电视大促', productGroup: '电视', midClass: '平板电视', startDate: '2026-11-01', endDate: '2026-11-12', modelCount: 5 },
      { activityId: 'act-2', name: '年货节', productGroup: '电视', midClass: '平板电视', startDate: '2026-12-20', endDate: '2027-01-15', modelCount: 3 },
    ];
  }
  if (path === '/gtm/inspection/activity-models') return OWN_MODELS;
  if (path === '/gtm/inspection/activity') return { activityId: `act-${Date.now()}` };
  if (path === '/api/v1/dashboard/competitor-monitor') {
    let recs = competitorRecords();
    if (body.channel && body.channel !== 'all') recs = recs.filter((x) => x.channel === body.channel);
    if (body.categoryName) recs = recs.filter((x) => x.group === body.categoryName);
    const has = (key: string, value: unknown) => {
      const list = body[key];
      return !Array.isArray(list) || !list.length || (list as unknown[]).includes(value);
    };
    recs = recs.filter((x) => has('colors', x.color) && has('competitorBrands', x.competitorBrand) && has('ownModels', x.ownModel));
    // 价差范围：按价差率绝对值
    const GAP_RANGES: Record<string, [number, number]> = { '0-5': [0, 5], '5-10': [5, 10], '10+': [10, Infinity] };
    const gap = GAP_RANGES[String(body.priceGap || '')];
    if (gap) recs = recs.filter((x) => Math.abs(Number(x.priceGapRate)) >= gap[0] && Math.abs(Number(x.priceGapRate)) < gap[1]);
    if (Array.isArray(body.competitorModels) && body.competitorModels.length) recs = recs.filter((x) => (body.competitorModels as string[]).includes(String(x.competitorModel)));
    const pageSize = Number(body.pageSize) || 15;
    const current = Number(body.page) || 1;
    return { total: recs.length, current, pageSize, dataAsOf: nowText(), records: paginate(recs, current, pageSize) };
  }
  if (path === '/api/v1/dashboard/competitor-monitor/evidence') {
    const recs = competitorRecords();
    const rec = recs.find((x) => x.id === body.id || `${x.competitorBrand}|${x.competitorModel}|${x.channel}` === body.id) || recs[0];
    const yuan = (v: unknown) => `¥${Math.round(Number(v)).toLocaleString('en-US')}`;
    return {
      skuId: rec.skuId,
      title: `${rec.competitorBrand} ${rec.competitorModel} · ${rec.channel} · ${rec.shopName} · 证据链`,
      level: null,
      model: `${rec.competitorBrand} ${rec.competitorModel}`,
      channelShop: `${rec.channel}·${rec.shopName}`,
      metrics: [
        { label: '当前到手价', value: yuan(rec.currentPrice), highlight: false },
        { label: 'T-1到手价', value: yuan(Number(rec.currentPrice) * 1.01), highlight: false },
      ],
      channel: String(rec.channel),
      captureTime: Date.now() - 3600000,
      screenshotUrl: '',
      compositions: [
        { label: '页面价', value: yuan(rec.originalPrice) },
        { label: '限时直降', value: yuan(Math.round(Number(rec.originalPrice) * 0.05)) },
        { label: '叠加平台券', value: yuan(0) },
      ],
      // V1.1：证据截图下方的店铺跳转链接
      shopName: String(rec.shopName),
      shopUrl: demoShopUrl(String(rec.channel), String(rec.shopName)),
      checks: EVIDENCE_CHECKS.map((label) => ({ label, passed: true })),
      // V1.0 小版本：近 7 日趋势与最新调价时间
      trend: Array.from({ length: 7 }, (_, i) => ({
        date: fmtDate(daysAgo(6 - i)),
        value: Math.round(Number(rec.currentPrice) * (1 - (6 - i) * 0.012)),
      })),
      latestAdjustTime: rec.priceChangeTime,
    };
  }
  if (path === '/api/v1/dashboard/competitor-monitor/price-detail') {
    const r = rng(11);
    const start = new Date(String(body.startDate || fmtDate(daysAgo(6))));
    const end = new Date(String(body.endDate || fmtDate(new Date())));
    const records: Record<string, unknown>[] = [];
    let prev = 6000 + Math.floor(r() * 2000);
    for (let d = new Date(start); d <= end && records.length < 120; d = new Date(d.getTime() + 86400000)) {
      const price = Math.round(prev * (1 + (r() - 0.5) * 0.06));
      records.push({
        statDate: fmtDate(d),
        competitorBrand: body.competitorBrand,
        competitorModel: body.competitorModel,
        channel: body.channel,
        skuId: '100133134399',
        shopName: `${body.competitorBrand}官方旗舰店`,
        dailyPrice: price,
        originalPrice: Math.round(price * 1.12),
        priceChangePct: Number((((price - prev) / prev) * 100).toFixed(1)),
        priceChangeTime: `${fmtDate(d)} 09:30`,
      });
      prev = price;
    }
    const pageSize = Number(body.pageSize) || 15;
    const current = Number(body.page) || 1;
    return { total: records.length, current, pageSize, records: paginate(records, current, pageSize) };
  }
  return undefined;
}

