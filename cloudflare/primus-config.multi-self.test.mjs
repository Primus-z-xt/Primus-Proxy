import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const code = await read('cloudflare/primus-config.js');
const app = await read('builder/app.js');
const html = await read('builder/index.html');
const worker = (await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`)).default;

const templates = Object.fromEntries(
  await Promise.all(['mihomo/template.yaml', 'loon/template.lcf', 'VERSION.json'].map(async p => [p, await read(p)]))
);

const records = new Map();
const env = {
  MIHOMO_KV: {
    get: async key => records.get(key),
    put: async (key, value) => records.set(key, value),
  },
};

const bwhNodes = [
  'vless://11111111-1111-4111-8111-111111111111@bwh.example.com:443?security=reality#🇺🇸 US-LAX | BWH-DC9-Reality',
  'hysteria2://pass1@bwh.example.com:8443?sni=bwh.example.com#🇺🇸 US-LAX | BWH-DC9-Hy2',
];
const dmitNodes = [
  'vless://22222222-2222-4222-8222-222222222222@dmit.example.com:443?security=reality#🇺🇸 US-LAX | DMIT-Pro-Reality',
  'hysteria2://pass2@dmit.example.com:8443?sni=dmit.example.com#🇺🇸 US-LAX | DMIT-Pro-Hy2',
];

const realFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url);
  const p = Object.keys(templates).find(k => s.endsWith('/main/' + k));
  if (p) return new Response(templates[p]);
  if (s === 'https://up1.example.com/sub') {
    return new Response(Buffer.from(bwhNodes.join('\n'), 'utf8').toString('base64'));
  }
  if (s === 'https://up2.example.com/sub') {
    // Plain-text URI list with one duplicate line to verify dedup
    return new Response([...dmitNodes, bwhNodes[0]].join('\n'));
  }
  if (s === 'https://fail.example.com/sub') {
    return new Response('upstream error', { status: 502 });
  }
  throw new Error('Unexpected fetch URL: ' + s);
};

function groupBlock(yaml, name) {
  const start = yaml.indexOf(`  - name: "${name}"`);
  assert.ok(start >= 0, `group ${name} missing`);
  const next = yaml.indexOf('\n  - name: "', start + 1);
  return yaml.slice(start, next < 0 ? undefined : next);
}

try {
  // 1) Local builder & remote worker parity for getSourceUrls / sourceProviderNames / buildProviders / buildGroups
  const extractHelper = (source, fnName, nextFnName) => {
    const start = source.indexOf(`function ${fnName}(`);
    const end = source.indexOf(`function ${nextFnName}(`, start);
    return source.slice(start, end);
  };
  const sharedConsts = `
    const SOURCE_ORDER = ["airport", "self", "backup"];
    const SOURCE_META = { airport: { label: "机场", path: "airport" }, self: { label: "自建", path: "self" }, backup: { label: "备用", path: "backup" } };
    const BACKUP_EXCLUDE = "(?i)(Expire)";
    const BACKUP_LARGE_TRAFFIC_REGEX = "(?i)(HOT)";
    const REGIONS = { US: { label: "美国", regex: "(?i)(US)" }, JP: { label: "日本", regex: "(?i)(JP)" } };
    const AUTO_TEST_URL = "https://www.gstatic.com/generate_204";
    function yamlEscape(v) { return String(v).replace(/\\\\/g, "\\\\\\\\").replace(/"/g, '\\\\"'); }
    function providerCachePath(k, r, u) { return './proxy_provider/' + k + '-' + encodeURIComponent(u).slice(0, 12) + '.yaml'; }
    const ISP_NODE_REGEX = "(?i)(?:ISP|静态|家宽|住宅)";
    function regexBody(pattern) { const s = String(pattern || ""); return s.startsWith("(?i)(") && s.endsWith(")") ? s.slice(5, -1) : s; }
    function combinedRegionRegex() { return "(?i)(US)"; }
    function selfFirst(keys) { return [...keys].sort((a, b) => (a === "self" ? -1 : b === "self" ? 1 : 0)); }
    function groupTypeLines() { return ["    type: select"]; }
    function realityProviderOverrideLines(prefix = "") { return ["    override:", ...(prefix ? ['      additional-prefix: "' + prefix + '"'] : [])]; }
  `;
  const buildLocal = vm.runInNewContext(
    sharedConsts +
    extractHelper(app, 'getSourceUrls', 'appendMultiUrlRow') +
    app.slice(app.indexOf('function ispRegionRegex('), app.indexOf('const AUTO_TEST_URL')) +
    extractHelper(app, 'buildProviders', 'selfFirst') +
    extractHelper(app, 'buildGroups', 'renderMihomo') +
    '\n({ buildProviders, buildGroups })'
  );
  const buildRemote = vm.runInNewContext(
    sharedConsts +
    extractHelper(code, 'getSourceUrls', 'normalizeNewPayload') +
    code.slice(code.indexOf('function ispRegionRegex('), code.indexOf('const AUTO_TEST_URL')) +
    extractHelper(code, 'buildProviders', 'selfFirst') +
    extractHelper(code, 'buildGroups', 'sameArray') +
    '\n({ buildProviders, buildGroups })'
  );

  const multiSelfCfg = {
    version: 3,
    sources: {
      airport: { enabled: true, url: 'https://airport.example.com/sub' },
      self: {
        enabled: true,
        url: 'https://self1.example.com/clash',
        urls: ['https://self1.example.com/clash', 'https://self2.example.com/clash'],
      },
      backup: { enabled: false, url: '' },
    },
    daily_sources: ['self', 'airport'],
    daily_regions: ['US'],
    ai_sources: ['self'],
    emby: { enabled: true, targets: ['media.example.com'], sources: ['self'], regions: ['US'] },
  };
  assert.equal(buildLocal.buildProviders(multiSelfCfg), buildRemote.buildProviders(multiSelfCfg));
  assert.equal(buildLocal.buildGroups(multiSelfCfg), buildRemote.buildGroups(multiSelfCfg));

  // 2) Single self URL keeps exact legacy provider name `自建`
  const singleRes = await worker.fetch(new Request('https://example.com/api/mihomo', {
    method: 'POST',
    body: JSON.stringify({
      version: 3,
      sources: {
        airport: { enabled: false, url: '' },
        self: { enabled: true, url: 'https://self1.example.com/clash' },
        backup: { enabled: false, url: '' },
      },
      daily_sources: ['self'],
      daily_regions: ['US'],
      ai_sources: ['self'],
    }),
  }), env);
  assert.equal(singleRes.status, 200);
  const singleSub = await (await worker.fetch(new Request((await singleRes.json()).subscription_url), env)).text();
  assert.match(singleSub, /^  自建:\n/m);
  assert.doesNotMatch(singleSub, /自建-1/);

  // 3) Multi-self Mihomo POST + GET expands `自建-1` and `自建-2` in providers and groups
  const multiRes = await worker.fetch(new Request('https://example.com/api/mihomo', {
    method: 'POST',
    body: JSON.stringify(multiSelfCfg),
  }), env);
  assert.equal(multiRes.status, 200);
  const multiJson = await multiRes.json();
  const multiToken = new URL(multiJson.subscription_url).pathname.split('/')[2];
  const storedMihomo = JSON.parse(records.get(`mihomo:${multiToken}`));
  assert.deepEqual(storedMihomo.sources.self.urls, ['https://self1.example.com/clash', 'https://self2.example.com/clash']);

  const multiYaml = await (await worker.fetch(new Request(multiJson.subscription_url), env)).text();
  const providersPart = multiYaml.split(/^proxy-providers:/m)[1].split(/^rule-providers:/m)[0];
  assert.match(providersPart, /^  自建-1:\n/m);
  assert.match(providersPart, /^  自建-2:\n/m);
  assert.equal((providersPart.match(/support-x25519mlkem768/g) || []).length, 3);
  for (const g of ['🚀 日用节点', '🤖 AI', '📺 Emby']) {
    assert.match(groupBlock(multiYaml, g), /use:\n      - "自建-1"\n      - "自建-2"/);
  }

  // Invalid 2nd self URL & >10 URLs rejected
  const badMulti = await worker.fetch(new Request('https://example.com/api/mihomo', {
    method: 'POST',
    body: JSON.stringify({
      ...multiSelfCfg,
      sources: { ...multiSelfCfg.sources, self: { enabled: true, urls: ['https://ok.example.com/1', 'not-a-url'] } },
    }),
  }), env);
  assert.equal(badMulti.status, 400);

  const tooMany = await worker.fetch(new Request('https://example.com/api/mihomo', {
    method: 'POST',
    body: JSON.stringify({
      ...multiSelfCfg,
      sources: {
        ...multiSelfCfg.sources,
        self: { enabled: true, urls: Array.from({ length: 11 }, (_, i) => `https://s${i}.example.com/sub`) },
      },
    }),
  }), env);
  assert.equal(tooMany.status, 400);

  // 4) Aggregated /api/self and /self/<token> for Loon
  const selfPost = await worker.fetch(new Request('https://example.com/api/self', {
    method: 'POST',
    body: JSON.stringify({ urls: ['https://up1.example.com/sub', 'https://up2.example.com/sub'], profile_name: '自建' }),
  }), env);
  assert.equal(selfPost.status, 200);
  const selfPostData = await selfPost.json();
  assert.equal(selfPostData.count, 2);

  const selfGet = await worker.fetch(new Request(selfPostData.subscription_url), env);
  assert.equal(selfGet.status, 200);
  assert.equal(selfGet.headers.get('X-Primus-Worker-Revision'), '2026-12-builder-v2-http-probe');
  assert.equal(selfGet.headers.get('X-Primus-Self-Upstreams'), '2/2');
  const decoded = Buffer.from(await selfGet.text(), 'base64').toString('utf8').split('\n');
  assert.deepEqual(decoded, [...bwhNodes, ...dmitNodes]);

  // Partial upstream failure still succeeds (1/2)
  const partialPost = await worker.fetch(new Request('https://example.com/api/self', {
    method: 'POST',
    body: JSON.stringify({ urls: ['https://up1.example.com/sub', 'https://fail.example.com/sub'] }),
  }), env);
  assert.equal(partialPost.status, 200);
  const partialGet = await worker.fetch(new Request((await partialPost.json()).subscription_url), env);
  assert.equal(partialGet.status, 200);
  assert.equal(partialGet.headers.get('X-Primus-Self-Upstreams'), '1/2');
  assert.deepEqual(Buffer.from(await partialGet.text(), 'base64').toString('utf8').split('\n'), bwhNodes);

  // All upstreams fail -> 502
  const allFailPost = await worker.fetch(new Request('https://example.com/api/self', {
    method: 'POST',
    body: JSON.stringify({ urls: ['https://fail.example.com/sub'] }),
  }), env);
  assert.equal(allFailPost.status, 200);
  const allFailGet = await worker.fetch(new Request((await allFailPost.json()).subscription_url), env);
  assert.equal(allFailGet.status, 502);

  // Validation: empty, invalid, and self-recursion rejected
  for (const badBody of [
    {},
    { urls: [] },
    { urls: ['ftp://bad.example.com'] },
    { urls: ['https://config.primusz.top/self/12345678'] },
  ]) {
    const r = await worker.fetch(new Request('https://example.com/api/self', {
      method: 'POST',
      body: JSON.stringify(badBody),
    }), env);
    assert.equal(r.status, 400);
  }
  assert.equal((await worker.fetch(new Request('https://example.com/self/missingtoken123'), env)).status, 404);

  // 5) Builder HTML/JS invariants: no default checked inputs, and URLs never saved to localStorage
  assert.doesNotMatch(html, /<input[^>]*\bchecked\b[^>]*>/);
  assert.ok(html.includes('id="add-airport-url"') && html.includes('id="add-self-url"') && html.includes('id="add-backup-url"') && html.includes('id="create-loon-self-sub"'));
  assert.ok(html.includes('id="emby-exclude-jp"') && html.includes('id="loon-emby-exclude-jp"'));
  assert.match(app, /CORE_REGIONS\s*=\s*\["HK",\s*"TW",\s*"SG",\s*"JP",\s*"US"\]/, 'core regions exclude GB');
  assert.ok(html.includes('id="mihomo-core-mode"'));
  const saveFn = app.slice(app.indexOf('  function saveSelections('), app.indexOf('  function restoreSelections('));
  assert.ok(!saveFn.includes('self-url') && !saveFn.includes('.urls'));

  // 6) Dual-core compatibility: Concord (FlClash v0.9.6+) vs Mihomo (v1.19.29+)
  const extractOverrideFn = src => {
    const start = src.indexOf('function realityProviderOverrideLines(');
    const end = src.indexOf('\n}', start) + 2;
    return vm.runInNewContext('(' + src.slice(start, end) + ')');
  };
  const localOverride = extractOverrideFn(app);
  const remoteOverride = extractOverrideFn(code);
  for (const prefix of ['', '🛟 ']) {
    assert.equal(JSON.stringify(localOverride(prefix, true)), JSON.stringify(remoteOverride(prefix, true)));
    assert.equal(JSON.stringify(localOverride(prefix, false)), JSON.stringify(remoteOverride(prefix, false)));
  }
  assert.equal(JSON.stringify(localOverride('', false)), JSON.stringify([]));
  assert.equal(JSON.stringify(localOverride('🛟 ', false)), JSON.stringify(['    override:', '      additional-prefix: "🛟 "']));

  const flclashHeaders = { 'User-Agent': 'FlClash/v0.9.6 clash-verge/v1.6.6 Platform/windows' };
  const flclashActualHeaders = { 'User-Agent': 'clash/v0.9.6 clash-verge Platform/windows' };
  const concordHeaders = { 'User-Agent': 'Concord/0.1.0' };
  const mihomoHeaders = { 'User-Agent': 'Mihomo/1.19.32' };
  const clashVergeRevHeaders = { 'User-Agent': 'clash-verge/v2.2.3' };

  const flRes = await worker.fetch(new Request(multiJson.subscription_url, { headers: flclashHeaders }), env);
  assert.equal(flRes.status, 200);
  assert.equal(flRes.headers.get('X-Primus-Core-Mode'), 'concord');
  assert.equal(flRes.headers.get('Vary'), 'User-Agent');
  const flYaml = await flRes.text();
  assert.ok(!flYaml.includes('override-expr:'));
  assert.ok(!flYaml.includes('support-x25519mlkem768'));
  assert.ok(!flYaml.includes('override:'), 'providers without backup prefix omit empty override block in concord mode');

  records.set('mihomo:backupcompat', JSON.stringify({
    ...multiSelfCfg,
    sources: { ...multiSelfCfg.sources, backup: { enabled: true, url: 'https://backup.example.com/sub' } },
  }));
  const flBackupYaml = await (await worker.fetch(new Request('https://example.com/mihomo/backupcompat', { headers: flclashHeaders }), env)).text();
  assert.ok(flBackupYaml.includes('additional-prefix: "🛟 "'));
  assert.ok(!flBackupYaml.includes('override-expr:'));

  const ccRes = await worker.fetch(new Request(multiJson.subscription_url, { headers: concordHeaders }), env);
  assert.equal(ccRes.status, 200);
  assert.equal(ccRes.headers.get('X-Primus-Core-Mode'), 'concord');
  assert.ok(!(await ccRes.text()).includes('override-expr:'));

  const flActualRes = await worker.fetch(new Request(multiJson.subscription_url, { headers: flclashActualHeaders }), env);
  assert.equal(flActualRes.status, 200);
  assert.equal(flActualRes.headers.get('X-Primus-Core-Mode'), 'concord');
  assert.ok(!(await flActualRes.text()).includes('override-expr:'));

  for (const mhHeaders of [mihomoHeaders, clashVergeRevHeaders]) {
    const mhRes = await worker.fetch(new Request(multiJson.subscription_url, { headers: mhHeaders }), env);
    assert.equal(mhRes.status, 200);
    assert.equal(mhRes.headers.get('X-Primus-Core-Mode'), 'mihomo');
    assert.ok((await mhRes.text()).includes('override-expr:'));
  }

  const queryConcordRes = await worker.fetch(new Request(`${multiJson.subscription_url}?core=concord`, { headers: mihomoHeaders }), env);
  assert.equal(queryConcordRes.headers.get('X-Primus-Core-Mode'), 'concord');
  assert.ok(!(await queryConcordRes.text()).includes('override-expr:'));

  const queryMihomoRes = await worker.fetch(new Request(`${multiJson.subscription_url}?core=mihomo`, { headers: flclashHeaders }), env);
  assert.equal(queryMihomoRes.headers.get('X-Primus-Core-Mode'), 'mihomo');
  assert.ok((await queryMihomoRes.text()).includes('override-expr:'));

  // Explicit core_mode in POST /api/mihomo + validation
  const explicitConcordPost = await worker.fetch(new Request('https://example.com/api/mihomo', {
    method: 'POST',
    body: JSON.stringify({ ...multiSelfCfg, core_mode: 'concord' }),
  }), env);
  assert.equal(explicitConcordPost.status, 200);
  const explicitConcordUrl = (await explicitConcordPost.json()).subscription_url;
  const ecDefault = await worker.fetch(new Request(explicitConcordUrl, { headers: mihomoHeaders }), env);
  assert.equal(ecDefault.headers.get('X-Primus-Core-Mode'), 'concord');
  assert.ok(!(await ecDefault.text()).includes('override-expr:'));
  const ecOverride = await worker.fetch(new Request(`${explicitConcordUrl}?core=mihomo`, { headers: mihomoHeaders }), env);
  assert.equal(ecOverride.headers.get('X-Primus-Core-Mode'), 'mihomo');
  assert.ok((await ecOverride.text()).includes('override-expr:'));

  const explicitMihomoPost = await worker.fetch(new Request('https://example.com/api/mihomo', {
    method: 'POST',
    body: JSON.stringify({ ...multiSelfCfg, core_mode: 'mihomo' }),
  }), env);
  assert.equal(explicitMihomoPost.status, 200);
  const explicitMihomoUrl = (await explicitMihomoPost.json()).subscription_url;
  const emFlClash = await worker.fetch(new Request(explicitMihomoUrl, { headers: flclashHeaders }), env);
  assert.equal(emFlClash.headers.get('X-Primus-Core-Mode'), 'mihomo');
  assert.ok((await emFlClash.text()).includes('override-expr:'));
  const emOverride = await worker.fetch(new Request(`${explicitMihomoUrl}?core=concord`, { headers: mihomoHeaders }), env);
  assert.equal(emOverride.headers.get('X-Primus-Core-Mode'), 'concord');
  assert.ok(!(await emOverride.text()).includes('override-expr:'));

  const badCorePost = await worker.fetch(new Request('https://example.com/api/mihomo', {
    method: 'POST',
    body: JSON.stringify({ ...multiSelfCfg, core_mode: 'bogus' }),
  }), env);
  assert.equal(badCorePost.status, 400);

  // Legacy KV record compatibility under FlClash UA
  records.set('mihomo:legacycompat', JSON.stringify({
    self_url: 'https://example.com/self?format=clash',
    airport_a_url: 'https://example.com/airport',
    backup_url: 'https://example.com/backup',
  }));
  const legacyFlRes = await worker.fetch(new Request('https://example.com/mihomo/legacycompat', { headers: flclashHeaders }), env);
  assert.equal(legacyFlRes.status, 200);
  assert.equal(legacyFlRes.headers.get('X-Primus-Core-Mode'), 'concord');
  const legacyFlYaml = await legacyFlRes.text();
  assert.ok(!legacyFlYaml.includes('override-expr:'));
  assert.ok(!legacyFlYaml.includes('override:'));

  // 7) Optional ai_isp_only split mode (Daily/Emby exclude ISP nodes, AI uses US ISP nodes only)
  assert.ok(html.includes('id="ai-isp-only"') && html.includes('id="loon-ai-isp-only"'));
  const ispCfg = { ...multiSelfCfg, ai_isp_only: true };
  assert.equal(buildLocal.buildGroups(ispCfg), buildRemote.buildGroups(ispCfg));

  const ispMihomoPost = await worker.fetch(new Request('https://example.com/api/mihomo', {
    method: 'POST',
    body: JSON.stringify(ispCfg),
  }), env);
  assert.equal(ispMihomoPost.status, 200);
  const ispMihomoUrl = (await ispMihomoPost.json()).subscription_url;
  const ispMihomoYaml = await (await worker.fetch(new Request(ispMihomoUrl, { headers: flclashActualHeaders }), env)).text();
  const dailyGrp = ispMihomoYaml.slice(ispMihomoYaml.indexOf('  - name: "🚀 日用节点"'), ispMihomoYaml.indexOf('  - name: "🤖 AI"'));
  assert.match(dailyGrp, /exclude-filter: '\(\?i\)\(\?:ISP\|静态\|家宽\|住宅\)'/);
  const aiGrp = ispMihomoYaml.slice(ispMihomoYaml.indexOf('  - name: "🤖 AI"'), ispMihomoYaml.indexOf('  - name: "📲 Telegram"'));
  const aiFilterMatch = aiGrp.match(/filter: '([^']+)'/);
  assert.ok(aiFilterMatch);
  const aiRegex = new RegExp(aiFilterMatch[1].replace(/^\(\?i\)/, ''), 'i');
  assert.ok(aiRegex.test('🇺🇸 US | DMIT-Pro-Reality-ISP'));
  assert.ok(aiRegex.test('🇺🇸 US | DMIT-Pro-Hy2-ISP'));
  assert.ok(!aiRegex.test('🇺🇸 US | DMIT-Pro-Reality'));
  assert.ok(!aiRegex.test('🇺🇸 US | DMIT-Pro-Hy2'));

  const ispLoonPost = await worker.fetch(new Request('https://example.com/api/loon', {
    method: 'POST',
    body: JSON.stringify({
      enabled_sources: ['self'],
      daily_sources: ['self'],
      daily_regions: ['US'],
      ai_sources: ['self'],
      ai_isp_only: true,
    }),
  }), env);
  assert.equal(ispLoonPost.status, 200);
  const ispLoonLcf = await (await worker.fetch(new Request((await ispLoonPost.json()).config_url), env)).text();
  const loonUsFilter = ispLoonLcf.match(/自建 · 美国 = NameRegex,自建, FilterKey = "([^"]+)"/)?.[1];
  const loonUsIspFilter = ispLoonLcf.match(/自建 · 美国 ISP = NameRegex,自建, FilterKey = "([^"]+)"/)?.[1];
  assert.ok(loonUsFilter && loonUsIspFilter);
  const loonDailyRe = new RegExp(loonUsFilter.replace(/^\(\?i\)/, ''), 'i');
  const loonIspRe = new RegExp(loonUsIspFilter.replace(/^\(\?i\)/, ''), 'i');
  assert.ok(loonDailyRe.test('🇺🇸 US | DMIT-Pro-Reality') && !loonDailyRe.test('🇺🇸 US | DMIT-Pro-Reality-ISP'));
  assert.ok(loonIspRe.test('🇺🇸 US | DMIT-Pro-Reality-ISP') && !loonIspRe.test('🇺🇸 US | DMIT-Pro-Reality'));
  assert.match(ispLoonLcf, /AI = select,自建 · 美国 ISP/);

  // 8) Multi-URL airport & backup + empty regions + exclude_jp parity
  const multiAllCfg = {
    version: 3,
    sources: {
      airport: { enabled: true, url: 'https://a1.example.com/sub', urls: ['https://a1.example.com/sub', 'https://a2.example.com/sub'] },
      self: { enabled: true, url: 'https://s1.example.com/sub' },
      backup: { enabled: true, url: 'https://b1.example.com/sub', urls: ['https://b1.example.com/sub', 'https://b2.example.com/sub'] },
    },
    daily_sources: ['self', 'airport'],
    daily_regions: [],
    ai_sources: ['self'],
    emby: { enabled: true, targets: ['media.example.com'], sources: ['self', 'backup'], regions: [], exclude_jp: true },
  };
  assert.equal(buildLocal.buildProviders(multiAllCfg), buildRemote.buildProviders(multiAllCfg));
  assert.equal(buildLocal.buildGroups(multiAllCfg), buildRemote.buildGroups(multiAllCfg));

  const multiAllPost = await worker.fetch(new Request('https://example.com/api/mihomo', {
    method: 'POST',
    body: JSON.stringify(multiAllCfg),
  }), env);
  assert.equal(multiAllPost.status, 200);
  const multiAllYaml = await (await worker.fetch(new Request((await multiAllPost.json()).subscription_url), env)).text();
  assert.match(multiAllYaml, /^  机场-1:\n/m);
  assert.match(multiAllYaml, /^  机场-2:\n/m);
  assert.match(multiAllYaml, /^  备用-1:\n/m);
  assert.match(multiAllYaml, /^  备用-2:\n/m);
  assert.match(groupBlock(multiAllYaml, '🛟 备用节点'), /use:\n      - "备用-1"\n      - "备用-2"/);

  console.log('PASS: multi-self/airport/backup Mihomo providers/groups, /api/self aggregation, UTF-8 Base64, partial failure, validation, dual-core compatibility, ai_isp_only split, and UI privacy invariants');
} finally {
  globalThis.fetch = realFetch;
}
