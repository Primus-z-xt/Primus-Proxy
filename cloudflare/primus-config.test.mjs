import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const code = await readFile(new URL('./primus-config.js', import.meta.url), 'utf8');
const worker = (await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`)).default;
const templates = {
  'mihomo/template.yaml': await readFile(new URL('../mihomo/template.yaml', import.meta.url), 'utf8'),
  'loon/template.lcf': await readFile(new URL('../loon/template.lcf', import.meta.url), 'utf8'),
  'VERSION.json': await readFile(new URL('../VERSION.json', import.meta.url), 'utf8'),
};
const originalFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const match = Object.keys(templates).find(path => String(url).endsWith(`/main/${path}`));
  assert.ok(match, 'Worker should fetch only its repository templates/manifest');
  return new Response(templates[match]);
};
const records = new Map();
const env = { MIHOMO_KV: { get: async key => records.get(key), put: async (key, value) => records.set(key, value) } };
const source = url => ({ enabled: true, url });
const modern = {
  version: 3,
  sources: { airport: source('https://example.com/airport'), self: source('https://example.com/sub/client?format=clash'), backup: source('https://example.com/backup') },
  daily_sources: ['self', 'airport'], daily_regions: ['SG', 'US'], ai_sources: ['airport', 'self', 'backup'],
  emby: { enabled: true, targets: ['media.example.com'], sources: ['self', 'backup'], regions: ['US'], plex: { enabled: true, domain: 'plex.example.com', ip: '192.0.2.10' } },
};
async function get(path) { return worker.fetch(new Request(`https://example.com${path}`), env); }
try {
  records.set('mihomo:modern', JSON.stringify(modern));
  const response = await get('/mihomo/modern');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('X-Primus-Worker-Revision'), '2026-12-dual-core-compat-2');
  const yaml = await response.text();
  for (const value of ['format=clash', '机场:', '自建:', '备用:', '🌐 全球代理策略', '📺 Emby', 'DOMAIN,plex.example.com,📺 Emby', '"plex.example.com": "192.0.2.10"']) assert.ok(yaml.includes(value), value);
  for (const dnsSetting of ['respect-rules: true', 'direct-nameserver:', 'nameserver-policy:', 'https://1.1.1.1/dns-query', 'https://8.8.8.8/dns-query', 'proxy-server-nameserver:']) assert.ok(yaml.includes(dnsSetting), dnsSetting);
  for (const tunSetting of ['tun:', 'enable: false', 'strict-route: true', '"any:53"', '"tcp://any:53"']) assert.ok(yaml.includes(tunSetting), tunSetting);
  for (const appleSetting of ['🍎 Apple', 'GEOSITE,apple,🍎 Apple']) assert.ok(yaml.includes(appleSetting), appleSetting);
  for (const officeEmby of ['📲 Telegram', 'RULE-SET,AI,🤖 AI', 'RULE-SET,Telegram,📲 Telegram', 'RULE-SET,TelegramIP,📲 Telegram,no-resolve', 'cdn.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/', '🏢 办公分流', 'DOMAIN-SUFFIX,xiekeyun.com,DIRECT', 'DOMAIN-KEYWORD,223789,DIRECT', 'DOMAIN-KEYWORD,duckb1rd,DIRECT', 'DOMAIN-KEYWORD,ufvvlvbs,📺 Emby', 'DOMAIN-KEYWORD,023168,📺 Emby', 'RULE-SET,DouYin,🏢 办公分流', 'RULE-SET,XiaoHongShu,🏢 办公分流', 'RULE-SET,SpeedtestInternational,🌐 全球代理策略']) assert.ok(yaml.includes(officeEmby), officeEmby);
  for (const removed of ['kelee.one', 'GEOSITE,douyin', 'GEOSITE,xiaohongshu']) assert.ok(!yaml.includes(removed), 'removed kelee/unsupported geosite: ' + removed);
  for (const removedGroup of ['🍅 番茄', '🎵 抖音', '📕 小红书']) assert.ok(!yaml.includes(removedGroup), 'removed group: ' + removedGroup);
  assert.ok(!yaml.includes('__PROXY_'));
  assert.match(yaml, /^  - DOMAIN-SUFFIX,media\.example\.com,📺 Emby$/m);
  assert.match(yaml, /^  - DOMAIN,plex\.example\.com,📺 Emby$/m);
  assert.doesNotMatch(yaml, /^  DOMAIN(?:-SUFFIX)?,/m);
  assert.doesNotMatch(yaml, /name: "(?:🛟 备用大流量|📺 Emby ·)/);
  assert.match(yaml, /additional-prefix: "🛟 "/);
  const embyBlock = yaml.slice(yaml.indexOf('  - name: "📺 Emby"'), yaml.indexOf('  - name: "📲 Telegram"'));
  assert.match(embyBlock, /use:\n      - "自建"\n      - "备用"/);
  assert.doesNotMatch(embyBlock, /proxies:/);
  const tgBlock = yaml.slice(yaml.indexOf('  - name: "📲 Telegram"'), yaml.indexOf('  - name: "🏢 办公分流"'));
  assert.ok(tgBlock.includes('- "🚀 日用节点"') && tgBlock.includes('- "🛟 备用节点"'), 'Telegram group offers daily and backup nodes when backup enabled');
  const providers = yaml.split(/^proxy-providers:/m)[1].split(/^rule-providers:/m)[0];
  assert.equal((providers.match(/    type: http/g) || []).length, 3, 'one provider per source');
  records.set('mihomo:nobackup', JSON.stringify({
    version: 3,
    sources: { airport: source('https://example.com/airport'), self: source('https://example.com/sub/client?format=clash'), backup: { enabled: false, url: '' } },
    daily_sources: ['self'], daily_regions: ['US'], ai_sources: ['self'], emby: { targets: [] },
  }));
  const noBackupYaml = await (await get('/mihomo/nobackup')).text();
  const noBackupTg = noBackupYaml.slice(noBackupYaml.indexOf('  - name: "📲 Telegram"'), noBackupYaml.indexOf('  - name: "🏢 办公分流"'));
  assert.ok(noBackupTg.includes('- "🚀 日用节点"') && !noBackupTg.includes('🛟 备用节点'), 'Telegram omits backup when disabled');
  for (const legacy of [
    { self_url: 'https://example.com/self?format=clash', airport_a_url: 'https://example.com/airport', backup_url: 'https://example.com/backup' },
    { ...modern, version: 2 },
  ]) {
    records.set('mihomo:legacy', JSON.stringify(legacy));
    const legacyRes = await get('/mihomo/legacy');
    assert.equal(legacyRes.status, 200);
    const legacyYaml = await legacyRes.text();
    assert.ok(legacyYaml.includes('🏢 办公分流'));
    const expectedEmbyPolicy = legacy.emby?.enabled ? '📺 Emby' : '🌐 全球代理策略';
    assert.ok(legacyYaml.includes(`DOMAIN-KEYWORD,ufvvlvbs,${expectedEmbyPolicy}`));
    assert.ok(legacyYaml.includes(`DOMAIN-KEYWORD,023168,${expectedEmbyPolicy}`));
  }
  const loon = { enabled_sources: ['airport', 'self', 'backup'], daily_sources: ['self', 'airport'], daily_regions: ['US', 'SG'], ai_sources: ['self', 'airport', 'backup'], emby: modern.emby };
  records.set('loon:existing', JSON.stringify(loon));
  const loonResponse = await get('/loon/existing/Primus-Loon.lcf');
  assert.equal(loonResponse.status, 200);
  assert.equal(loonResponse.headers.get('X-Primus-Worker-Revision'), '2026-12-dual-core-compat-2');
  const lcf = await loonResponse.text();
  // Loon 逐字快照：2026-12-15 已核对 v38 全量 MetaCubeX 规则集 + 独立 Telegram 分组输出。
  // 仅规范化模板的两处说明性注释，确保其余 Loon 输出仍与已审阅快照逐字一致。
  const normalizedLcf = lcf
    .replace('# Primus Loon 动态配置模板', '# Primus Loon 动态手动版')
    .replace('# 节点组默认手动选择；可在生成器中按组启用 url-test 或 fallback', '# 全部使用手动选择，不使用 url-test / fallback');
  assert.equal((await import('node:crypto')).createHash('sha256').update(normalizedLcf).digest('hex'),
    '16b5a7459c3caaf043e572e79dae7fec2404dbf5ddbfb936064a3a9409ed6c17', 'Loon output must match the reviewed v38 metacubex-telegram snapshot');
  for (const value of [
    '自建 · 美国', '机场 · 美国', 'use-in-proxy=true', 'DOMAIN,plex.example.com,Emby', 'resource-parser =', 'Prevent_DNS_Leaks',
    'dns-server = 223.5.5.5, 119.29.29.29', 'doh-server = https://dns.alidns.com/dns-query, https://doh.pub/dns-query', 'hijack-dns = *:53',
    'Telegram = select,主力节点,备用节点,img-url = https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Telegram.png',
    'meta/geo/geosite/classical/category-ai-!cn.list', 'meta/geo/geosite/classical/telegram.list',
    'meta/geo/geosite/classical/douyin.list', 'meta/geo/geosite/classical/xiaohongshu.list',
    'meta/geo/geosite/classical/ookla-speedtest.list', 'meta/geo/geosite/classical/apple-cn.list',
    'meta/geo/geosite/classical/microsoft@cn.list', 'meta/geo/geosite/classical/private.list', 'meta/geo/geosite/classical/cn.list',
    'IP-CIDR,149.154.160.0/20,Telegram,no-resolve', 'GEOIP,CN,DIRECT,no-resolve'
  ]) assert.ok(lcf.includes(value), value);
  for (const removedUrl of ['kelee.one/Tool/Loon/Lsr/', 'rule.kelee.one/', 'lateautumn2/ruleset_geodata']) assert.ok(!lcf.includes(removedUrl), 'removed legacy ruleset: ' + removedUrl);
  records.set('loon:nobackup', JSON.stringify({ enabled_sources: ['self'], daily_sources: ['self'], daily_regions: ['US'], ai_sources: ['self'], emby: { targets: [] } }));
  const loonNoBackup = await (await get('/loon/nobackup/Primus-Loon.lcf')).text();
  assert.ok(loonNoBackup.includes('Telegram = select,主力节点,img-url = https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Telegram.png'), 'Loon Telegram omits backup when disabled');
  assert.ok(lcf.includes('https://raw.githubusercontent.com/githubdulong/Script/master/BabyBackup/siri-llm/Siri.LLM.lpx, enabled=true'));
  assert.ok(lcf.includes('https://rucu6.pages.dev/Plugins/nodecheck.lpx, enabled=true'));
  assert.ok(!lcf.includes('Node_detection_tool.lpx'));
  assert.ok(!lcf.includes('dns-server = system'));
  for (const appleSetting of ['Apple = select,DIRECT,全球代理策略', 'policy=Apple, tag=Apple, enabled=true', 'captive.apple.com,*.push.apple.com']) assert.ok(lcf.includes(appleSetting), appleSetting);
  for (const officeEmby of ['办公分流 = select,DIRECT,全球代理策略', 'DOMAIN-SUFFIX,xiekeyun.com,DIRECT', 'DOMAIN-KEYWORD,223789,DIRECT', 'DOMAIN-KEYWORD,duckb1rd,DIRECT', 'DOMAIN-KEYWORD,ufvvlvbs,Emby', 'DOMAIN-KEYWORD,023168,Emby', 'policy=办公分流, tag=小红书', 'policy=办公分流, tag=抖音']) assert.ok(lcf.includes(officeEmby), officeEmby);
  for (const removedGroup of ['番茄 = select', '抖音 = select', '小红书 = select']) assert.ok(!lcf.includes(removedGroup), 'removed group: ' + removedGroup);
  assert.ok(!lcf.includes('example.com/sub/client'), 'Loon keeps private resource URLs separate');
  assert.ok(!lcf.includes('__REMOTE_FILTERS__') && !lcf.includes('__PROXY_GROUPS__'));
  assert.match(lcf, /^DOMAIN,plex\.example\.com,Emby$/m);
  assert.doesNotMatch(lcf, /^- DOMAIN/m);
  // Exercise the actual browser helper too; local download and Worker must agree.
  const builder = await readFile(new URL('../builder/app.js', import.meta.url), 'utf8');
  const helper = builder.slice(builder.indexOf('  function injectPrivateRules('), builder.indexOf('  function injectPrivateHosts('));
  const inject = vm.runInNewContext(`(${helper.trim()})`);
  assert.equal(inject('rules:\n  # __PRIVATE_RULES__\n', ['DOMAIN,plex.example.com,Emby'], '- '), 'rules:\n  - DOMAIN,plex.example.com,Emby\n');
  assert.equal(inject('[Rule]\n# __PRIVATE_RULES__\n', ['DOMAIN,plex.example.com,Emby']), '[Rule]\nDOMAIN,plex.example.com,Emby\n');
  assert.ok(inject('rules:\n\n  # __PRIVATE_RULES__\n', [], '- ').includes('rules:\n\n'));
  assert.equal((await get('/mihomo/missing')).status, 404);
  assert.equal((await get('/loon/missing')).status, 404);
  for (const kind of ['mihomo', 'loon']) {
    const body = kind === 'mihomo' ? modern : loon;
    const created = await worker.fetch(new Request(`https://example.com/api/${kind}`, { method: 'POST', body: JSON.stringify(body) }), env);
    assert.equal(created.status, 200);
    const result = await created.json();
    assert.ok(result.subscription_url || result.config_url);
  }
  assert.equal((await worker.fetch(new Request('https://example.com/api/mihomo', { method: 'POST', body: '{}' }), env)).status, 400);
  // Loon office_ssids switches 办公分流 to ssid group without affecting Apple or persisting to localStorage.
  const ssidCreated = await worker.fetch(new Request('https://example.com/api/loon', {
    method: 'POST',
    body: JSON.stringify({ ...loon, office_ssids: ['Corp-5G', 'Corp WiFi', 'Corp-5G'] })
  }), env);
  assert.equal(ssidCreated.status, 200);
  const ssidToken = new URL((await ssidCreated.json()).config_url).pathname.split('/')[2];
  const ssidLcf = await (await get(`/loon/${ssidToken}/Primus.lcf`)).text();
  assert.ok(ssidLcf.includes('办公分流 = ssid, default = DIRECT, cellular = DIRECT, "Corp-5G" = 全球代理策略, "Corp WiFi" = 全球代理策略, img-url = https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Domestic.png'));
  assert.ok(ssidLcf.includes('Apple = select,DIRECT,全球代理策略'));
  for (const badSsids of [['bad"ssid'], ['default'], ['a=b']]) {
    const badRes = await worker.fetch(new Request('https://example.com/api/loon', {
      method: 'POST',
      body: JSON.stringify({ ...loon, office_ssids: badSsids })
    }), env);
    assert.equal(badRes.status, 400);
  }
  assert.ok(builder.includes('loon-office-ssids'));
  const saveLoonFn = builder.slice(builder.indexOf('  function saveLoonSelections('), builder.indexOf('  function restoreLoonSelections('));
  assert.ok(!saveLoonFn.includes('office_ssids'), 'office_ssids must not persist in localStorage');
  console.log('PASS: modern/legacy KV, Mihomo/Loon rendering, provider/group preservation, Plex hosts, deployment marker, create and missing-record behavior');
} finally { globalThis.fetch = originalFetch; }

await import('./primus-config.multi-self.test.mjs');
