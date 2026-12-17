// Primus Config Worker v6
// Dynamic source + daily region selection for Mihomo and Loon.
// Mihomo remains backward compatible with legacy KV records created by v1/v2.
// Deployment marker: verify this header on private config responses after upload.
// Upstream credentials remain in KV; S-UI Mihomo URLs must request format=clash.
const WORKER_REVISION = "2026-12-builder-v2-http-probe";

const MIHOMO_TEMPLATE_URL = "https://raw.githubusercontent.com/Primus-z-xt/Primus-Proxy/main/mihomo/template.yaml";
const LOON_TEMPLATE_URL = "https://raw.githubusercontent.com/Primus-z-xt/Primus-Proxy/main/loon/template.lcf";
const VERSION_URL = "https://raw.githubusercontent.com/Primus-z-xt/Primus-Proxy/main/VERSION.json";
const ALLOWED_ORIGIN = "https://primus-z-xt.github.io";
const SOURCE_ORDER = ["airport", "self", "backup"];
const SOURCE_META = {
  airport: { label: "机场", path: "airport" },
  self: { label: "自建", path: "self" },
  backup: { label: "备用", path: "backup" }
};
const BACKUP_EXCLUDE = "(?i)(Expire|Traffic|Sync|流量|到期|过期|剩余|已用|总量|重置|订阅信息|官网|客服|套餐)";
const REGIONS = {
  HK: { label: "香港", regex: "(?i)(🇭🇰|香港|Hong[ _-]?Kong|(^|[^A-Za-z])(HKG|HK)([^A-Za-z]|$))" },
  TW: { label: "台湾", regex: "(?i)(🇹🇼|台湾|台灣|Taiwan|Taipei|台北|(^|[^A-Za-z])(TWN|TW|TPE)([^A-Za-z]|$))" },
  JP: { label: "日本", regex: "(?i)(🇯🇵|日本|Japan|Tokyo|Osaka|东京|東京|大阪|(^|[^A-Za-z])(JPN|JP|NRT|HND|KIX)([^A-Za-z]|$))" },
  KR: { label: "韩国", regex: "(?i)(🇰🇷|韩国|韓國|Korea|Seoul|首尔|首爾|(^|[^A-Za-z])(KOR|KR|ICN)([^A-Za-z]|$))" },
  SG: { label: "新加坡", regex: "(?i)(🇸🇬|新加坡|Singapore|(^|[^A-Za-z])(SGP|SIN|SG)([^A-Za-z]|$))" },
  MY: { label: "马来西亚", regex: "(?i)(🇲🇾|马来西亚|馬來西亞|Malaysia|Kuala[ _-]?Lumpur|吉隆坡|(^|[^A-Za-z])(MYS|MY|KUL)([^A-Za-z]|$))" },
  TH: { label: "泰国", regex: "(?i)(🇹🇭|泰国|泰國|Thailand|Bangkok|曼谷|(^|[^A-Za-z])(THA|TH|BKK)([^A-Za-z]|$))" },
  VN: { label: "越南", regex: "(?i)(🇻🇳|越南|Vietnam|Ho[ _-]?Chi[ _-]?Minh|Hanoi|河内|河內|(^|[^A-Za-z])(VNM|VN|SGN|HAN)([^A-Za-z]|$))" },
  PH: { label: "菲律宾", regex: "(?i)(🇵🇭|菲律宾|菲律賓|Philippines|Manila|马尼拉|馬尼拉|(^|[^A-Za-z])(PHL|PH|MNL)([^A-Za-z]|$))" },
  ID: { label: "印度尼西亚", regex: "(?i)(🇮🇩|印度尼西亚|印尼|Indonesia|Jakarta|雅加达|雅加達|(^|[^A-Za-z])(IDN|ID|CGK)([^A-Za-z]|$))" },
  US: { label: "美国", regex: "(?i)(🇺🇸|美国|United[ _-]?States|Los[ _-]?Angeles|San[ _-]?Jose|Seattle|Dallas|Chicago|Portland|Phoenix|Silicon[ _-]?Valley|Santa[ _-]?Clara|洛杉矶|圣何塞|西雅图|达拉斯|芝加哥|波特兰|凤凰城|硅谷|圣克拉拉|(^|[^A-Za-z])(USA|US|LAX|SJC|SEA)([^A-Za-z]|$))" },
  CA: { label: "加拿大", regex: "(?i)(🇨🇦|加拿大|Canada|Toronto|Vancouver|Montreal|多伦多|多倫多|温哥华|溫哥華|蒙特利尔|(^|[^A-Za-z])(CAN|CA|YYZ|YVR)([^A-Za-z]|$))" },
  GB: { label: "英国", regex: "(?i)(🇬🇧|英国|英國|United[ _-]?Kingdom|Britain|London|伦敦|倫敦|(^|[^A-Za-z])(GBR|UK|GB|LHR)([^A-Za-z]|$))" },
  DE: { label: "德国", regex: "(?i)(🇩🇪|德国|德國|Germany|Frankfurt|法兰克福|法蘭克福|(^|[^A-Za-z])(DEU|DE|FRA)([^A-Za-z]|$))" },
  NL: { label: "荷兰", regex: "(?i)(🇳🇱|荷兰|荷蘭|Netherlands|Amsterdam|阿姆斯特丹|(^|[^A-Za-z])(NLD|NL|AMS)([^A-Za-z]|$))" },
  FR: { label: "法国", regex: "(?i)(🇫🇷|法国|法國|France|Paris|巴黎|(^|[^A-Za-z])(FRA|FR|CDG)([^A-Za-z]|$))" },
  CH: { label: "瑞士", regex: "(?i)(🇨🇭|瑞士|Switzerland|Zurich|苏黎世|蘇黎世|(^|[^A-Za-z])(CHE|CH|ZRH)([^A-Za-z]|$))" },
  IT: { label: "意大利", regex: "(?i)(🇮🇹|意大利|Italy|Milan|Rome|米兰|米蘭|罗马|羅馬|(^|[^A-Za-z])(ITA|IT|MXP|FCO)([^A-Za-z]|$))" },
  AU: { label: "澳大利亚", regex: "(?i)(🇦🇺|澳大利亚|澳洲|Australia|Sydney|Melbourne|悉尼|墨尔本|墨爾本|(^|[^A-Za-z])(AUS|AU|SYD|MEL)([^A-Za-z]|$))" },
  IN: { label: "印度", regex: "(?i)(🇮🇳|印度|India|Mumbai|Delhi|孟买|孟買|德里|(^|[^A-Za-z])(IND|IN|BOM|DEL)([^A-Za-z]|$))" },
  TR: { label: "土耳其", regex: "(?i)(🇹🇷|土耳其|Turkey|Türkiye|Istanbul|伊斯坦布尔|伊斯坦堡|(^|[^A-Za-z])(TUR|TR|IST)([^A-Za-z]|$))" }
};

function corsHeaders(origin = "") {
  return {
    "Access-Control-Allow-Origin": origin === ALLOWED_ORIGIN ? ALLOWED_ORIGIN : ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

function json(data, status = 200, origin = "") {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(origin), "Cache-Control": "no-store" }
  });
}

function validUrl(value) {
  try {
    const u = new URL(String(value || "").trim());
    return u.protocol === "https:" || u.protocol === "http:";
  } catch (_) {
    return false;
  }
}

function yamlEscape(value) {
  return String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function normalizeProfileName(value) {
  const text = (typeof value === "string" ? value : "").normalize("NFC")
    .replace(/[\u0000-\u001f\u007f-\u009f<>:"/\\|?*]/g, "_")
    .trim().replace(/\.(?:ya?ml|lcf)$/i, "").replace(/^\.+|[. ]+$/g, "");
  const name = Array.from(text).filter(c => c.codePointAt(0) < 0xd800 || c.codePointAt(0) > 0xdfff).slice(0, 64).join("").trim();
  if (!name) return "Primus";
  return /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name) ? "_" + name : name;
}

function profileDownloadHeaders(config, extension) {
  const name = normalizeProfileName(config.profile_name);
  const filename = name + extension;
  const ascii = filename.replace(/[^\x20-\x7e]/g, "_");
  const encoded = encodeURIComponent(filename).replace(/['()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
  const utf8 = new TextEncoder().encode(name);
  return {
    "Content-Disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`,
    "profile-title": "base64:" + btoa(String.fromCharCode(...utf8))
  };
}

function applyVersionMetadata(template, manifest, product) {
  const meta = manifest?.[product];
  const version = Number(meta?.version);
  const updatedAt = String(meta?.updated_at || "").trim();
  if (!Number.isInteger(version) || version < 1 || !updatedAt) return template;
  return template
    .replace(/^# 版本：v.*$/m, `# 版本：v${version}`)
    .replace(/^# 更新日期：.*$/m, `# 更新日期：${updatedAt}`);
}

async function fetchVersionManifest() {
  try {
    const response = await fetch(VERSION_URL, { cf: { cacheTtl: 0, cacheEverything: false } });
    if (!response.ok) return null;
    return await response.json();
  } catch (_) {
    return null;
  }
}

function shortHash(value) {
  let hash = 2166136261;
  const text = String(value || "");
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function providerCachePath(sourceKey, regionCode, url) {
  return `./proxy_provider/${SOURCE_META[sourceKey].path}-${shortHash(url)}-${String(regionCode || "all").toLowerCase()}.yaml`;
}

function uniqueAllowed(values, allowed) {
  const result = [];
  for (const value of Array.isArray(values) ? values : []) {
    if (allowed.includes(value) && !result.includes(value)) result.push(value);
  }
  return result;
}

function normalizePrivateTarget(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  try {
    const url = new URL(raw.includes("://") ? raw : `https://${raw}`);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    return url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  } catch (_) {
    return "";
  }
}

function normalizePlex(value) {
  const rawDomain = String(value?.domain || "").trim();
  const rawIp = String(value?.ip || "").trim().replace(/^\[|\]$/g, "");
  const requested = Boolean(value?.enabled) || rawDomain || rawIp;
  if (!requested) return { enabled: false, domain: "", ip: "" };
  if (!rawDomain || !rawIp) throw new Error("Plex 域名和源 IP 必须同时填写");

  const domain = normalizePrivateTarget(rawDomain);
  if (!domain || isIPv4(domain) || isIPv6(domain)) throw new Error("Plex 域名格式无效");
  if (!isIPv4(rawIp) && !isIPv6(rawIp)) throw new Error("Plex 源 IP 格式无效");
  return { enabled: true, domain, ip: rawIp };
}

function normalizeEmby(value, enabledSources) {
  const rawTargets = Array.isArray(value?.targets) ? value.targets : [];
  const targets = [];
  for (const item of rawTargets) {
    const target = normalizePrivateTarget(item);
    if (!target) throw new Error("Emby 播放线路格式无效");
    if (!targets.includes(target)) targets.push(target);
  }
  const sources = uniqueAllowed(value?.sources, SOURCE_ORDER).filter(key => enabledSources.includes(key));
  const regions = Array.isArray(value?.regions) ? uniqueAllowed(value.regions, Object.keys(REGIONS)) : [];
  const excludeJp = value?.exclude_jp === true;
  const plex = normalizePlex(value?.plex);
  const enabled = targets.length > 0 || plex.enabled;
  if (enabled && !sources.length) throw new Error("Emby 至少选择一个已启用来源");
  return { enabled, targets, sources, regions, ...(excludeJp ? { exclude_jp: true } : {}), plex };
}

function isIPv4(value) {
  const parts = String(value).split(".");
  return parts.length === 4 && parts.every(part => /^\d{1,3}$/.test(part) && Number(part) >= 0 && Number(part) <= 255);
}

function isIPv6(value) {
  return String(value).includes(":") && /^[0-9a-f:]+$/i.test(String(value));
}

function buildPrivateRuleLines(targets, policy) {
  return (targets || []).map(target => {
    if (isIPv4(target)) return `IP-CIDR,${target}/32,${policy},no-resolve`;
    if (isIPv6(target)) return `IP-CIDR6,${target}/128,${policy},no-resolve`;
    return `DOMAIN-SUFFIX,${target},${policy}`;
  });
}

function injectPrivateRules(template, rules, prefix = "") {
  return template.replace(/^([\t ]*)# __PRIVATE_RULES__[\t ]*$/m, (_, indent) => {
    if (!rules.length) return `${indent}# 私有 Emby / Plex 分流未启用`;
    return rules.map(rule => `${indent}${prefix}${rule}`).join("\n");
  });
}

function injectPrivateHosts(template, lines) {
  return template.replace(/^# __PRIVATE_HOSTS__$/m, () => {
    if (!lines.length) return "# 私有 Plex 固定解析未启用";
    return lines.join("\n");
  });
}

function buildMihomoPlexHostLines(plex) {
  if (!plex?.enabled) return [];
  return [
    "hosts:",
    `  "${yamlEscape(plex.domain)}": "${yamlEscape(plex.ip)}"`
  ];
}

function buildLoonPlexHostLines(plex) {
  if (!plex?.enabled) return [];
  return [`${plex.domain} = ${plex.ip},use-in-proxy=true`];
}

const PROXY_URI_LINE_RE = /^(?:vless|vmess|trojan|ss|ssr|hysteria2?|hy2|tuic|socks5?|anytls|wireguard|snell):\/\//i;
const MAX_SELF_URLS = 10;

function utf8ToBase64(text) {
  const bytes = new TextEncoder().encode(String(text || ""));
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

function decodeBase64Utf8(encoded) {
  const cleaned = String(encoded || "").trim().replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  if (!cleaned) return "";
  const padded = cleaned + "=".repeat((4 - (cleaned.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}

function decodeSubscriptionLines(rawText) {
  const text = String(rawText || "").trim();
  if (!text) return [];
  const rawLines = text.split(/\r?\n/).map(line => line.trim()).filter(line => PROXY_URI_LINE_RE.test(line));
  if (rawLines.length) return rawLines;
  try {
    const decoded = decodeBase64Utf8(text);
    return decoded.split(/\r?\n/).map(line => line.trim()).filter(line => PROXY_URI_LINE_RE.test(line));
  } catch (_) {
    return [];
  }
}

function extractRawSourceUrls(incoming) {
  const rawItems = Array.isArray(incoming?.urls)
    ? incoming.urls
    : (incoming?.url !== undefined ? [incoming.url] : []);
  const urls = [];
  for (const item of rawItems) {
    for (const part of String(item ?? "").split(/[\r\n]+/)) {
      const value = part.trim();
      if (value && !urls.includes(value)) urls.push(value);
    }
  }
  return urls;
}

function parseSourceUrls(incoming, label, { allowMultiple = false, max = MAX_SELF_URLS } = {}) {
  const urls = extractRawSourceUrls(incoming);
  if (!urls.length) throw new Error(`${label}已启用，请填写有效订阅链接`);
  if (!allowMultiple && urls.length > 1) throw new Error(`${label}仅支持填写 1 条订阅链接`);
  if (urls.length > max) throw new Error(`${label}最多支持 ${max} 条订阅链接`);
  for (const u of urls) {
    if (!validUrl(u)) {
      throw new Error(urls.length === 1 ? `${label}已启用，请填写有效订阅链接` : `${label}包含无效订阅链接`);
    }
  }
  return urls;
}

function getSourceUrls(source) {
  if (Array.isArray(source?.urls) && source.urls.length) return source.urls;
  return source?.url ? [source.url] : [];
}

function sourceProviderNames(config, sourceKey) {
  const urls = getSourceUrls(config.sources?.[sourceKey]);
  const label = SOURCE_META[sourceKey].label;
  if (urls.length <= 1) return [label];
  return urls.map((_, index) => `${label}-${index + 1}`);
}

function normalizeCoreMode(value) {
  const mode = String(value ?? "").trim().toLowerCase();
  if (!mode || mode === "auto") return "auto";
  if (mode === "mihomo") return "mihomo";
  if (mode === "concord" || mode === "compat" || mode === "flclash") return "concord";
  throw new Error("不支持的内核兼容模式");
}

function resolveCoreMode(config, request) {
  let queryCore = "";
  try {
    queryCore = new URL(request?.url || "https://config.primusz.top/").searchParams.get("core") || "";
  } catch (_) {}
  const q = queryCore.trim().toLowerCase();
  if (q === "concord" || q === "compat" || q === "flclash") return "concord";
  if (q === "mihomo") return "mihomo";

  if (q !== "auto") {
    if (config?.core_mode === "concord") return "concord";
    if (config?.core_mode === "mihomo") return "mihomo";
  }

  const ua = request?.headers?.get("User-Agent") || "";
  return (/(?:flclash|concord)/i.test(ua) || /^clash\/v?\d+\.\d+(?:\.\d+)*\s+clash-verge\b.*\bPlatform\//i.test(ua))
    ? "concord"
    : "mihomo";
}

function normalizeNewPayload(body) {
  const sources = {};
  for (const key of SOURCE_ORDER) {
    const incoming = body?.sources?.[key] || {};
    const enabled = Boolean(incoming.enabled);
    if (!enabled) {
      sources[key] = { enabled: false, url: String(incoming.url || "").trim() };
      continue;
    }
    const urls = parseSourceUrls(incoming, SOURCE_META[key].label, { allowMultiple: true });
    sources[key] = {
      enabled: true,
      url: urls[0],
      ...(urls.length > 1 ? { urls } : {})
    };
  }

  const enabledKeys = SOURCE_ORDER.filter(key => sources[key].enabled);
  if (!enabledKeys.length) throw new Error("至少启用一个节点来源");

  const dailySources = uniqueAllowed(body.daily_sources, SOURCE_ORDER).filter(key => sources[key].enabled);
  const dailyRegions = uniqueAllowed(body.daily_regions, Object.keys(REGIONS));
  const aiSources = uniqueAllowed(body.ai_sources, SOURCE_ORDER).filter(key => sources[key].enabled);
  const autoSelect = {
    daily: Boolean(body?.auto_select?.daily),
    backup: Boolean(body?.auto_select?.backup),
    ai: Boolean(body?.auto_select?.ai),
    emby: Boolean(body?.auto_select?.emby)
  };
  const fallback = Object.fromEntries(["daily", "backup", "ai", "emby"].map(key => [key, body?.fallback?.[key] === true]));
  for (const key of Object.keys(fallback)) if (fallback[key]) autoSelect[key] = false;

  if (!dailySources.length) throw new Error("日用节点至少选择一个已启用来源");
  if (!aiSources.length) throw new Error("AI 至少选择一个已启用来源");

  const emby = normalizeEmby(body?.emby, enabledKeys);
  const coreMode = normalizeCoreMode(body?.core_mode);
  const aiIspOnly = body?.ai_isp_only === true;
  return {
    version: 3,
    profile_name: normalizeProfileName(body?.profile_name),
    ...(coreMode !== "auto" ? { core_mode: coreMode } : {}),
    ...(aiIspOnly ? { ai_isp_only: true } : {}),
    sources,
    daily_sources: dailySources,
    daily_regions: dailyRegions,
    ai_sources: aiSources,
    auto_select: autoSelect,
    fallback,
    emby
  };
}

function normalizeLegacy(record) {
  const selfUrl = String(record?.self_url || "").trim();
  const airportUrl = String(record?.airport_url || record?.airport_a_url || "").trim();
  const backupUrl = String(record?.backup_url || "").trim();
  const sources = {
    airport: { enabled: validUrl(airportUrl), url: airportUrl },
    self: { enabled: validUrl(selfUrl), url: selfUrl },
    backup: { enabled: validUrl(backupUrl), url: backupUrl }
  };
  const enabled = SOURCE_ORDER.filter(key => sources[key].enabled);
  return {
    version: 2,
    profile_name: normalizeProfileName(record?.profile_name),
    sources,
    daily_sources: ["self", "airport"].filter(key => sources[key].enabled),
    daily_regions: ["SG"],
    ai_sources: ["airport", "self", "backup"].filter(key => sources[key].enabled),
    emby: { enabled: false, targets: [], sources: [], regions: [], plex: { enabled: false, domain: "", ip: "" } },
    _legacy: true,
    _enabled: enabled
  };
}

function normalizeStored(record) {
  if (Number(record?.version) >= 2 && record?.sources) {
    try { return normalizeNewPayload(record); } catch (_) {}
  }
  return normalizeLegacy(record || {});
}

function providerName(sourceKey, regionCode) {
  return `${SOURCE_META[sourceKey].label} · ${REGIONS[regionCode].label}`;
}

function buildProvidersLegacy(config, { includeOverrideExpr = true } = {}) {
  const needed = new Map();
  for (const sourceKey of config.daily_sources) {
    // Legacy v1 behavior was: 自建全部 + 机场新加坡.
    // Preserve that exactly for old KV tokens instead of incorrectly filtering 自建 by SG.
    if (config._legacy && sourceKey === "self") continue;
    for (const regionCode of config.daily_regions) needed.set(`${sourceKey}:${regionCode}`, [sourceKey, regionCode]);
  }
  for (const sourceKey of config.ai_sources) needed.set(`${sourceKey}:US`, [sourceKey, "US"]);

  const lines = [];

  if (config._legacy && config.sources.self?.enabled) {
    lines.push(
      `  自建:`,
      `    type: http`,
      `    url: "${yamlEscape(config.sources.self.url)}"`,
      `    path: ${providerCachePath("self", "all", config.sources.self.url)}`,
      `    interval: 600`,
      ...realityProviderOverrideLines("", includeOverrideExpr),
      ``
    );
  }

  for (const sourceKey of SOURCE_ORDER) {
    if (!config.sources[sourceKey]?.enabled) continue;
    if (sourceKey === "backup") {
      lines.push(`  备用:`, `    type: http`, `    url: "${yamlEscape(config.sources.backup.url)}"`, `    path: ${providerCachePath("backup", "all", config.sources.backup.url)}`, `    interval: 600`, `    exclude-filter: '${BACKUP_EXCLUDE}'`, ...realityProviderOverrideLines("", includeOverrideExpr), ``);
    }
    for (const regionCode of Object.keys(REGIONS)) {
      if (!needed.has(`${sourceKey}:${regionCode}`)) continue;
      const region = REGIONS[regionCode];
      lines.push(
        `  ${providerName(sourceKey, regionCode)}:`,
        `    type: http`,
        `    url: "${yamlEscape(config.sources[sourceKey].url)}"`,
        `    path: ${providerCachePath(sourceKey, regionCode, config.sources[sourceKey].url)}`,
        `    interval: 600`,
        `    filter: '${region.regex}'`
      );
      if (sourceKey === "backup") lines.push(`    exclude-filter: '${BACKUP_EXCLUDE}'`);
      lines.push(...realityProviderOverrideLines("", includeOverrideExpr));
      lines.push("");
    }
  }
  return lines.join("\n").trimEnd();
}

function buildGroupsLegacy(config) {
  const dailyProviders = [];
  for (const sourceKey of config.daily_sources) {
    if (config._legacy && sourceKey === "self") {
      dailyProviders.push("自建");
      continue;
    }
    for (const regionCode of config.daily_regions) dailyProviders.push(providerName(sourceKey, regionCode));
  }
  const aiProviders = config.ai_sources.map(sourceKey => providerName(sourceKey, "US"));
  const hasBackup = Boolean(config.sources.backup?.enabled);
  const lines = [
    `  - name: "🌐 全球代理策略"`,
    `    type: select`,
    `    proxies:`,
    `      - "🚀 日用节点"`
  ];
  if (hasBackup) lines.push(`      - "🛟 备用节点"`);
  lines.push(
    ``,
    `  - name: "🚀 日用节点"`,
    `    type: select`,
    `    use:`
  );
  for (const name of dailyProviders) lines.push(`      - "${name}"`);
  if (hasBackup) {
    lines.push(``, `  - name: "🛟 备用节点"`, `    type: select`, `    use:`, `      - 备用`);
  }
  lines.push(``, `  - name: "🤖 AI"`, `    type: select`, `    use:`);
  for (const name of aiProviders) lines.push(`      - "${name}"`);
  lines.push(
    ``,
    `  - name: "📲 Telegram"`,
    `    type: select`,
    `    proxies:`,
    `      - "🚀 日用节点"`
  );
  if (hasBackup) lines.push(`      - "🛟 备用节点"`);
  lines.push(
    ``,
    `  - name: "🏢 办公分流"`,
    `    type: select`,
    `    proxies:`,
    `      - DIRECT`,
    `      - "🌐 全球代理策略"`,
    ``,
    `  - name: "🍎 Apple"`,
    `    type: select`,
    `    proxies:`,
    `      - DIRECT`,
    `      - "🌐 全球代理策略"`
  );
  return lines.join("\n");
}


function combinedRegionRegex(codes) {
  const parts = codes
    .map(code => REGIONS[code]?.regex || "")
    .filter(Boolean)
    .map(pattern => pattern.replace(/^\(\?i\)/, ""));
  return `(?i)(${parts.join("|")})`;
}

function realityProviderOverrideLines(prefix = "", includeExpr = true) {
  if (!includeExpr) {
    return prefix ? ["    override:", `      additional-prefix: "${prefix}"`] : [];
  }
  return [
    "    override:",
    ...(prefix ? [`      additional-prefix: "${prefix}"`] : []),
    "      override-expr:",
    `        - '(select(.type == "vless" and .["reality-opts"] != null) | .["reality-opts"]["support-x25519mlkem768"]) = true'`,
    `        - '(select(.type == "vless" and .["reality-opts"] != null) | .["client-fingerprint"]) = "chrome"'`
  ];
}

function buildProviders(config, { includeOverrideExpr = true } = {}) {
  if (config._legacy) return buildProvidersLegacy(config, { includeOverrideExpr });

  const lines = [];
  for (const sourceKey of SOURCE_ORDER) {
    if (!config.sources[sourceKey]?.enabled) continue;
    const urls = getSourceUrls(config.sources[sourceKey]);
    const names = sourceProviderNames(config, sourceKey);
    for (let i = 0; i < urls.length; i++) {
      const providerUrl = urls[i];
      const providerLabel = names[i];
      lines.push(
        `  ${providerLabel}:`,
        `    type: http`,
        `    url: "${yamlEscape(providerUrl)}"`,
        `    path: ${providerCachePath(sourceKey, "all", providerUrl)}`,
        `    interval: 600`
      );
      if (sourceKey === "backup") lines.push(`    exclude-filter: '${BACKUP_EXCLUDE}'`);
      lines.push(...realityProviderOverrideLines(sourceKey === "backup" ? "🛟 " : "", includeOverrideExpr));
      lines.push("");
    }
  }
  return lines.join("\n").trimEnd();
}

function selfFirst(keys) {
  return [...keys].sort((a, b) => (a === "self" ? -1 : b === "self" ? 1 : 0));
}


function regexBody(pattern) {
  return String(pattern || "").replace(/^\(\?i\)\(/, "").replace(/\)$/, "");
}

const ISP_NODE_REGEX = "(?i)(?:ISP|静态|家宽|住宅)";

function ispRegionRegex(regionRegex) {
  const body = regexBody(regionRegex);
  return `(?i)(?:(?:${body}).*(?:ISP|静态|家宽|住宅)|(?:ISP|静态|家宽|住宅).*(?:${body}))`;
}

function excludeIspRegionRegex(regionRegex) {
  const body = regexBody(regionRegex);
  return `(?i)^(?=.*(?:${body}))(?!.*(?:ISP|静态|家宽|住宅))`;
}

function buildMihomoExcludeFilter({ excludeIsp = false, excludeJp = false } = {}) {
  const parts = [];
  if (excludeIsp) parts.push("ISP|静态|家宽|住宅");
  if (excludeJp) parts.push(regexBody(REGIONS.JP.regex));
  if (!parts.length) return "";
  if (parts.length === 1) return excludeIsp ? ISP_NODE_REGEX : REGIONS.JP.regex;
  return `(?i)(?:${parts.join("|")})`;
}

const AUTO_TEST_URL = "https://www.gstatic.com/generate_204";

function groupTypeLines(auto, fallback = false) {
  if (!auto && !fallback) return [`    type: select`];
  return [
    `    type: ${fallback ? "fallback" : "url-test"}`,
    `    url: "${AUTO_TEST_URL}"`,
    `    interval: 60`,
    ...(fallback ? [`    timeout: 5000`] : [`    tolerance: 50`]),
    `    lazy: false`
  ];
}

function buildGroups(config) {
  if (config._legacy) return buildGroupsLegacy(config);

  const dailyProviders = selfFirst(config.daily_sources).flatMap(key => sourceProviderNames(config, key));
  const aiProviders = selfFirst(config.ai_sources).flatMap(key => sourceProviderNames(config, key));
  const hasBackup = Boolean(config.sources.backup?.enabled);
  const aiIspOnly = config.ai_isp_only === true;
  const dailyFilter = config.daily_regions.length ? combinedRegionRegex(config.daily_regions) : "";
  const aiFilter = aiIspOnly ? ispRegionRegex(REGIONS.US.regex) : REGIONS.US.regex;

  const lines = [
    `  - name: "🌐 全球代理策略"`,
    `    type: select`,
    `    proxies:`,
    `      - "🚀 日用节点"`
  ];
  if (hasBackup) lines.push(`      - "🛟 备用节点"`);

  lines.push(
    ``,
    `  - name: "🚀 日用节点"`,
    ...groupTypeLines(config.auto_select?.daily, config.fallback?.daily),
    `    use:`
  );
  for (const name of dailyProviders) lines.push(`      - "${name}"`);
  if (dailyFilter) lines.push(`    filter: '${dailyFilter}'`);
  if (aiIspOnly) lines.push(`    exclude-filter: '${ISP_NODE_REGEX}'`);

  if (hasBackup) {
    lines.push(
      ``,
      `  - name: "🛟 备用节点"`,
      ...groupTypeLines(config.auto_select?.backup, config.fallback?.backup),
      `    use:`
    );
    for (const name of sourceProviderNames(config, "backup")) lines.push(`      - "${name}"`);
  }

  lines.push(
    ``,
    `  - name: "🤖 AI"`,
    ...groupTypeLines(config.auto_select?.ai, config.fallback?.ai),
    `    use:`
  );
  for (const name of aiProviders) lines.push(`      - "${name}"`);
  lines.push(`    filter: '${aiFilter}'`);

  if (config.emby?.enabled) {
    lines.push(
      ``,
      `  - name: "📺 Emby"`,
      ...groupTypeLines(config.auto_select?.emby, config.fallback?.emby),
      `    use:`
    );
    for (const name of selfFirst(config.emby.sources).flatMap(key => sourceProviderNames(config, key))) lines.push(`      - "${name}"`);
    if (config.emby.regions?.length) lines.push(`    filter: '${combinedRegionRegex(config.emby.regions)}'`);
    const embyExclude = buildMihomoExcludeFilter({ excludeIsp: aiIspOnly, excludeJp: config.emby.exclude_jp === true });
    if (embyExclude) lines.push(`    exclude-filter: '${embyExclude}'`);
  }

  lines.push(
    ``,
    `  - name: "📲 Telegram"`,
    `    type: select`,
    `    proxies:`,
    `      - "🚀 日用节点"`
  );
  if (hasBackup) lines.push(`      - "🛟 备用节点"`);

  lines.push(
    ``,
    `  - name: "🏢 办公分流"`,
    `    type: select`,
    `    proxies:`,
    `      - DIRECT`,
    `      - "🌐 全球代理策略"`,
    ``,
    `  - name: "🍎 Apple"`,
    `    type: select`,
    `    proxies:`,
    `      - DIRECT`,
    `      - "🌐 全球代理策略"`
  );
  return lines.join("\n");
}

function sameArray(a, b) {
  return Array.isArray(a) && a.length === b.length && a.every((value, index) => value === b[index]);
}

function isLegacyDefault(config) {
  return sameArray(config.daily_sources, ["self", "airport"])
    && sameArray(config.daily_regions, ["SG"])
    && sameArray(config.ai_sources, ["airport", "self", "backup"])
    && SOURCE_ORDER.every(key => config.sources[key]?.enabled && validUrl(config.sources[key]?.url));
}

function renderTemplate(template, config, { includeOverrideExpr = true } = {}) {
  if (template.includes("__PROXY_PROVIDERS__") && template.includes("__PROXY_GROUPS__")) {
    const rendered = template
      .replace("__PROXY_PROVIDERS__", buildProviders(config, { includeOverrideExpr }))
      .replace("__PROXY_GROUPS__", buildGroups(config));
    const builtinEmbyPolicy = config.emby?.enabled ? "📺 Emby" : "🌐 全球代理策略";
    const privateRules = [
      `DOMAIN-KEYWORD,ufvvlvbs,${builtinEmbyPolicy}`,
      `DOMAIN-KEYWORD,023168,${builtinEmbyPolicy}`,
      ...(config.emby?.enabled ? buildPrivateRuleLines(config.emby.targets, "📺 Emby") : [])
    ];
    if (config.emby?.plex?.enabled) privateRules.push(`DOMAIN,${config.emby.plex.domain},📺 Emby`);
    const withRules = injectPrivateRules(rendered, privateRules, "- ");
    return injectPrivateHosts(withRules, buildMihomoPlexHostLines(config.emby?.plex));
  }

  // Zero-downtime rollout: before main switches to the v2 template, keep legacy
  // tokens and the v1 Builder working against the old three-placeholder template.
  if (template.includes("__SELF_URL__") && template.includes("__AIRPORT_A_URL__") && template.includes("__BACKUP_URL__")) {
    if (!isLegacyDefault(config)) throw new Error("Mihomo v2 模板尚未发布到 main");
    return template
      .replaceAll("__SELF_URL__", yamlEscape(config.sources.self.url))
      .replaceAll("__AIRPORT_A_URL__", yamlEscape(config.sources.airport.url))
      .replaceAll("__BACKUP_URL__", yamlEscape(config.sources.backup.url));
  }

  throw new Error("GitHub Mihomo 模板格式无法识别");
}


function normalizeOfficeSsids(value) {
  const rawList = Array.isArray(value)
    ? value
    : (typeof value === "string" ? value.split(/[,，\r\n]+/) : []);
  const ssids = [];
  for (const item of rawList) {
    const ssid = String(item ?? "").trim();
    if (!ssid) continue;
    if (ssid.length > 64 || /[\u0000-\u001f\u007f"=,]/.test(ssid)) {
      throw new Error("公司 Wi-Fi 名称（SSID）包含不支持的字符或长度超限");
    }
    if (/^(?:default|cellular)$/i.test(ssid)) {
      throw new Error("公司 Wi-Fi 名称不能为保留关键字 default 或 cellular");
    }
    if (!ssids.includes(ssid)) ssids.push(ssid);
  }
  if (ssids.length > 10) throw new Error("公司 Wi-Fi 名称最多支持填写 10 个");
  return ssids;
}

function normalizeLoonPayload(body) {
  const enabledSources = uniqueAllowed(body?.enabled_sources, SOURCE_ORDER);
  if (!enabledSources.length) throw new Error("Loon 至少启用一个节点来源");

  const dailySources = uniqueAllowed(body?.daily_sources, SOURCE_ORDER).filter(key => enabledSources.includes(key));
  const dailyRegions = uniqueAllowed(body?.daily_regions, Object.keys(REGIONS));
  const aiSources = uniqueAllowed(body?.ai_sources, SOURCE_ORDER).filter(key => enabledSources.includes(key));
  const autoSelect = {
    backup: Boolean(body?.auto_select?.backup),
    daily: Boolean(body?.auto_select?.daily),
    ai: Boolean(body?.auto_select?.ai),
    emby: Boolean(body?.auto_select?.emby)
  };
  const fallback = Object.fromEntries(["daily", "backup", "ai", "emby"].map(key => [key, body?.fallback?.[key] === true]));
  for (const key of Object.keys(fallback)) if (fallback[key]) autoSelect[key] = false;

  if (!dailySources.length) throw new Error("Loon 日用节点至少选择一个已启用来源");
  if (!aiSources.length) throw new Error("Loon AI 至少选择一个已启用来源");

  const emby = normalizeEmby(body?.emby, enabledSources);
  const officeSsids = normalizeOfficeSsids(body?.office_ssids);
  const aiIspOnly = body?.ai_isp_only === true;
  return {
    version: 2,
    profile_name: normalizeProfileName(body?.profile_name),
    ...(aiIspOnly ? { ai_isp_only: true } : {}),
    enabled_sources: enabledSources,
    daily_sources: dailySources,
    daily_regions: dailyRegions,
    ai_sources: aiSources,
    auto_select: autoSelect,
    fallback,
    emby,
    office_ssids: officeSsids
  };
}

function buildLoonEmbyPattern(emby, aiIspOnly) {
  const hasRegions = Array.isArray(emby?.regions) && emby.regions.length > 0;
  const excludeParts = [];
  if (aiIspOnly) excludeParts.push("ISP|静态|家宽|住宅");
  if (emby?.exclude_jp === true) excludeParts.push(regexBody(REGIONS.JP.regex));
  if (!hasRegions && !excludeParts.length) return ".*";
  if (hasRegions && !excludeParts.length) return combinedRegionRegex(emby.regions);
  if (!hasRegions) return `(?i)^(?!.*(?:${excludeParts.join("|")})).*`;
  return `(?i)^(?=.*(?:${regexBody(combinedRegionRegex(emby.regions))}))(?!.*(?:${excludeParts.join("|")}))`;
}

function loonDailyAllFilterName(sourceKey, aiIspOnly) {
  if (sourceKey === "backup" && aiIspOnly) return "备用 · 日用";
  return `${SOURCE_META[sourceKey].label} · 全部`;
}

function buildLoonFilters(config) {
  const aiIspOnly = config.ai_isp_only === true;
  const needed = new Map();

  for (const sourceKey of config.daily_sources) {
    for (const regionCode of config.daily_regions) {
      needed.set(`${sourceKey}:${regionCode}`, [sourceKey, regionCode]);
    }
  }
  if (!aiIspOnly) {
    for (const sourceKey of config.ai_sources) {
      needed.set(`${sourceKey}:US`, [sourceKey, "US"]);
    }
  }
  const dailyAllSources = new Set(config.daily_regions.length ? [] : config.daily_sources);
  const embyAllSources = new Set(config.emby?.enabled ? config.emby.sources : []);
  const aiSourceSet = new Set(config.ai_sources);

  const lines = [];
  for (const sourceKey of SOURCE_ORDER) {
    if (!config.enabled_sources.includes(sourceKey)) continue;

    if (sourceKey === "backup") {
      lines.push(`备用 · 全部 = NameRegex,备用, FilterKey = ".*"`);
    }
    if (dailyAllSources.has(sourceKey) && (sourceKey !== "backup" || aiIspOnly)) {
      const dailyAllPattern = aiIspOnly ? "(?i)^(?!.*(?:ISP|静态|家宽|住宅)).*" : ".*";
      lines.push(`${loonDailyAllFilterName(sourceKey, aiIspOnly)} = NameRegex,${SOURCE_META[sourceKey].label}, FilterKey = "${dailyAllPattern}"`);
    }
    if (embyAllSources.has(sourceKey)) {
      lines.push(`${SOURCE_META[sourceKey].label} · Emby = NameRegex,${SOURCE_META[sourceKey].label}, FilterKey = "${buildLoonEmbyPattern(config.emby, aiIspOnly)}"`);
    }

    for (const regionCode of Object.keys(REGIONS)) {
      if (!needed.has(`${sourceKey}:${regionCode}`)) continue;
      const name = providerName(sourceKey, regionCode);
      const pattern = aiIspOnly ? excludeIspRegionRegex(REGIONS[regionCode].regex) : REGIONS[regionCode].regex;
      lines.push(`${name} = NameRegex,${SOURCE_META[sourceKey].label}, FilterKey = "${pattern}"`);
    }

    if (aiIspOnly && aiSourceSet.has(sourceKey)) {
      lines.push(`${providerName(sourceKey, "US")} ISP = NameRegex,${SOURCE_META[sourceKey].label}, FilterKey = "${ispRegionRegex(REGIONS.US.regex)}"`);
    }
  }

  return lines.join("\n");
}

const LOON_AUTO_SUFFIX = ",url = http://www.gstatic.com/generate_204,interval = 60";

function loonGroup(auto, members, fallback = false) {
  const type = fallback ? "fallback" : auto ? "url-test" : "select";
  return type + "," + members + ((auto || fallback) ? LOON_AUTO_SUFFIX : "") + (fallback ? ",max-timeout = 5000" : "");
}

function buildLoonOfficeGroup(ssids) {
  const icon = "img-url = https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Domestic.png";
  if (!Array.isArray(ssids) || !ssids.length) {
    return `办公分流 = select,DIRECT,全球代理策略,${icon}`;
  }
  const rules = ssids.map(name => `"${name}" = 全球代理策略`).join(", ");
  return `办公分流 = ssid, default = DIRECT, cellular = DIRECT, ${rules}, ${icon}`;
}

function buildLoonGroups(config) {
  const aiIspOnly = config.ai_isp_only === true;
  const dailyFilters = [];
  for (const sourceKey of selfFirst(config.daily_sources)) {
    if (config.daily_regions.length) {
      for (const regionCode of config.daily_regions) {
        dailyFilters.push(providerName(sourceKey, regionCode));
      }
    } else {
      dailyFilters.push(loonDailyAllFilterName(sourceKey, aiIspOnly));
    }
  }

  const aiFilters = selfFirst(config.ai_sources).map(sourceKey => `${providerName(sourceKey, "US")}${aiIspOnly ? " ISP" : ""}`);
  const hasBackup = config.enabled_sources.includes("backup");

  const globalItems = ["主力节点"];
  if (hasBackup) globalItems.push("备用节点");

  const lines = [
    `全球代理策略 = select,${globalItems.join(",")},img-url = https://raw.githubusercontent.com/Orz-3/mini/master/Color/Global.png`,
    `主力节点 = ${loonGroup(config.auto_select?.daily, dailyFilters.join(","), config.fallback?.daily)},img-url = https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Server.png`
  ];

  if (hasBackup) {
    lines.push(`备用节点 = ${loonGroup(config.auto_select?.backup, "备用 · 全部", config.fallback?.backup)},img-url = https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Available.png`);
  }

  lines.push(
    `AI = ${loonGroup(config.auto_select?.ai, aiFilters.join(","), config.fallback?.ai)},img-url = https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/AI.png`
  );

  if (config.emby?.enabled) {
    const embyFilters = selfFirst(config.emby.sources).map(sourceKey => `${SOURCE_META[sourceKey].label} · Emby`);
    lines.push(`Emby = ${loonGroup(config.auto_select?.emby, embyFilters.join(","), config.fallback?.emby)},img-url = https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Media.png`);
  }

  lines.push(
    `Telegram = select,${globalItems.join(",")},img-url = https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Telegram.png`,
    buildLoonOfficeGroup(config.office_ssids),
    `Apple = select,DIRECT,全球代理策略,img-url = https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Apple.png`
  );

  return lines.join("\n");
}

function renderLoonTemplate(template, config) {
  if (!template.includes("__REMOTE_FILTERS__") || !template.includes("__PROXY_GROUPS__")) {
    throw new Error("GitHub Loon 模板缺少动态区块占位符");
  }
  const rendered = template
    .replace("__REMOTE_FILTERS__", buildLoonFilters(config))
    .replace("__PROXY_GROUPS__", buildLoonGroups(config));
  const builtinEmbyPolicy = config.emby?.enabled ? "Emby" : "全球代理策略";
  const privateRules = [
    `DOMAIN-KEYWORD,ufvvlvbs,${builtinEmbyPolicy}`,
    `DOMAIN-KEYWORD,023168,${builtinEmbyPolicy}`,
    ...(config.emby?.enabled ? buildPrivateRuleLines(config.emby.targets, "Emby") : [])
  ];
  if (config.emby?.plex?.enabled) privateRules.push(`DOMAIN,${config.emby.plex.domain},Emby`);
  const withRules = injectPrivateRules(rendered, privateRules);
  return injectPrivateHosts(withRules, buildLoonPlexHostLines(config.emby?.plex));
}

async function handleLoonPost(request, env) {
  const origin = request.headers.get("Origin") || "";
  let body;
  try {
    body = await request.json();
  } catch (_) {
    return json({ error: "请求体必须是 JSON" }, 400, origin);
  }

  let config;
  try {
    config = normalizeLoonPayload(body);
  } catch (e) {
    return json({ error: e.message }, 400, origin);
  }

  const token = crypto.randomUUID().replaceAll("-", "");
  await env.MIHOMO_KV.put(`loon:${token}`, JSON.stringify(config));

  return json({
    config_url: `https://config.primusz.top/loon/${token}/${encodeURIComponent(config.profile_name)}.lcf`
  }, 200, origin);
}

async function handleLoonGet(token, env) {
  const raw = await env.MIHOMO_KV.get(`loon:${token}`);
  if (!raw) {
    return new Response("Loon config not found", {
      status: 404,
      headers: { "Cache-Control": "no-store" }
    });
  }

  let record;
  try {
    record = JSON.parse(raw);
  } catch (_) {
    return new Response("Invalid Loon config data", {
      status: 500,
      headers: { "Cache-Control": "no-store" }
    });
  }

  let config;
  try {
    config = normalizeLoonPayload(record);
  } catch (e) {
    return new Response(`Invalid Loon config: ${e.message}`, {
      status: 500,
      headers: { "Cache-Control": "no-store" }
    });
  }

  const [templateResponse, versionManifest] = await Promise.all([
    fetch(LOON_TEMPLATE_URL, { cf: { cacheTtl: 0, cacheEverything: false } }),
    fetchVersionManifest()
  ]);
  if (!templateResponse.ok) {
    return new Response("Failed to fetch Loon template", {
      status: 502,
      headers: { "Cache-Control": "no-store" }
    });
  }

  try {
    const template = applyVersionMetadata(await templateResponse.text(), versionManifest, "loon");
    const lcf = renderLoonTemplate(template, config);
    return new Response(lcf, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Primus-Worker-Revision": WORKER_REVISION,
        ...profileDownloadHeaders(config, ".lcf"),
        "Cache-Control": "no-store"
      }
    });
  } catch (e) {
    return new Response(`Loon config render failed: ${e.message}`, {
      status: 500,
      headers: { "Cache-Control": "no-store" }
    });
  }
}

async function handlePost(request, env) {
  const origin = request.headers.get("Origin") || "";
  let body;
  try { body = await request.json(); } catch (_) { return json({ error: "请求体必须是 JSON" }, 400, origin); }

  let config;
  try {
    if (body?.version === 2 || body?.sources) config = normalizeNewPayload(body);
    else {
      const legacy = normalizeLegacy(body || {});
      if (!legacy._enabled.length) throw new Error("请至少提供一个有效订阅链接");
      config = legacy;
      delete config._legacy;
      delete config._enabled;
    }
  } catch (e) {
    return json({ error: e.message }, 400, origin);
  }

  const token = crypto.randomUUID().replaceAll("-", "");
  await env.MIHOMO_KV.put(`mihomo:${token}`, JSON.stringify(config));
  return json({ subscription_url: `https://config.primusz.top/mihomo/${token}`, profile_name: config.profile_name }, 200, origin);
}

async function handleGet(token, env, request) {
  const raw = await env.MIHOMO_KV.get(`mihomo:${token}`);
  if (!raw) return new Response("Subscription not found", { status: 404, headers: { "Cache-Control": "no-store" } });

  let record;
  try { record = JSON.parse(raw); } catch (_) { return new Response("Invalid subscription data", { status: 500, headers: { "Cache-Control": "no-store" } }); }
  const config = normalizeStored(record);
  if (!config.daily_sources.length || !config.ai_sources.length) return new Response("Subscription has no usable sources", { status: 500, headers: { "Cache-Control": "no-store" } });

  const [templateResponse, versionManifest] = await Promise.all([
    fetch(MIHOMO_TEMPLATE_URL, { cf: { cacheTtl: 0, cacheEverything: false } }),
    fetchVersionManifest()
  ]);
  if (!templateResponse.ok) return new Response("Failed to fetch template", { status: 502, headers: { "Cache-Control": "no-store" } });

  try {
    const resolvedCore = resolveCoreMode(config, request);
    const template = applyVersionMetadata(await templateResponse.text(), versionManifest, "mihomo");
    const yaml = renderTemplate(template, config, { includeOverrideExpr: resolvedCore !== "concord" });
    return new Response(yaml, {
      status: 200,
      headers: {
        "Content-Type": "text/yaml; charset=utf-8",
        "X-Primus-Worker-Revision": WORKER_REVISION,
        "X-Primus-Core-Mode": resolvedCore,
        "Vary": "User-Agent",
        ...profileDownloadHeaders(config, ".yaml"),
        "Cache-Control": "no-store"
      }
    });
  } catch (e) {
    return new Response(`Config render failed: ${e.message}`, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}

async function handleStaticSub(token, env, origin) {
  const raw = await env.MIHOMO_KV.get(`sub:${token}`);
  if (!raw) {
    return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store", ...corsHeaders(origin) } });
  }
  return new Response(raw, {
    status: 200,
    headers: {
      "Content-Type": "text/yaml; charset=utf-8",
      "Cache-Control": "no-store",
      ...corsHeaders(origin)
    }
  });
}

function normalizeSelfSubPayload(body) {
  const urls = extractRawSourceUrls(body);
  if (!urls.length) throw new Error("请至少填写 1 条有效的自建订阅链接");
  if (urls.length > MAX_SELF_URLS) throw new Error(`自建聚合订阅最多支持 ${MAX_SELF_URLS} 条链接`);
  for (const u of urls) {
    if (!validUrl(u)) throw new Error("自建聚合订阅包含无效链接");
    const host = new URL(u).hostname.toLowerCase();
    if (host === "config.primusz.top") throw new Error("不能将聚合链接自身作为上游订阅");
  }
  const rawName = String(body?.profile_name || "").trim();
  return {
    version: 1,
    profile_name: rawName ? normalizeProfileName(rawName) : "自建",
    urls
  };
}

async function handleSelfSubPost(request, env) {
  const origin = request.headers.get("Origin") || "";
  let body;
  try {
    body = await request.json();
  } catch (_) {
    return json({ error: "请求体必须是 JSON" }, 400, origin);
  }

  let record;
  try {
    record = normalizeSelfSubPayload(body);
  } catch (e) {
    return json({ error: e.message }, 400, origin);
  }

  const token = crypto.randomUUID().replaceAll("-", "");
  await env.MIHOMO_KV.put(`self:${token}`, JSON.stringify(record));
  return json({
    subscription_url: `https://config.primusz.top/self/${token}`,
    count: record.urls.length,
    profile_name: record.profile_name
  }, 200, origin);
}

async function fetchSelfUpstream(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": "Loon/3.0" },
      cf: { cacheTtl: 0, cacheEverything: false },
      signal: controller.signal
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return decodeSubscriptionLines(await response.text());
  } finally {
    clearTimeout(timer);
  }
}

async function handleSelfSubGet(token, env) {
  const raw = await env.MIHOMO_KV.get(`self:${token}`);
  if (!raw) return new Response("Self subscription not found", { status: 404, headers: { "Cache-Control": "no-store" } });

  let record;
  try {
    record = normalizeSelfSubPayload(JSON.parse(raw));
  } catch (_) {
    return new Response("Invalid self subscription data", { status: 500, headers: { "Cache-Control": "no-store" } });
  }

  const results = await Promise.allSettled(record.urls.map(u => fetchSelfUpstream(u)));
  let okCount = 0;
  const merged = [];
  const seen = new Set();
  for (const res of results) {
    if (res.status !== "fulfilled") continue;
    okCount += 1;
    for (const line of res.value) {
      if (!seen.has(line)) {
        seen.add(line);
        merged.push(line);
      }
    }
  }

  if (!okCount || !merged.length) {
    return new Response("Failed to fetch upstream self subscriptions", { status: 502, headers: { "Cache-Control": "no-store" } });
  }

  return new Response(utf8ToBase64(merged.join("\n")), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Primus-Worker-Revision": WORKER_REVISION,
      "X-Primus-Self-Upstreams": `${okCount}/${record.urls.length}`,
      "profile-title": "base64:" + utf8ToBase64(record.profile_name),
      "Cache-Control": "no-store"
    }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(origin) });
    if (request.method === "POST" && url.pathname === "/api/mihomo") return handlePost(request, env);
    if (request.method === "POST" && url.pathname === "/api/loon") return handleLoonPost(request, env);
    if (request.method === "POST" && url.pathname === "/api/self") return handleSelfSubPost(request, env);

    const mihomoMatch = url.pathname.match(/^\/mihomo\/([A-Za-z0-9_-]+)$/);
    if (request.method === "GET" && mihomoMatch) return handleGet(mihomoMatch[1], env, request);

    const staticMatch = url.pathname.match(/^\/s\/([A-Za-z0-9_-]{8,64})$/);
    if (request.method === "GET" && staticMatch) return handleStaticSub(staticMatch[1], env, origin);

    const selfMatch = url.pathname.match(/^\/self\/([A-Za-z0-9_-]{8,64})$/);
    if (request.method === "GET" && selfMatch) return handleSelfSubGet(selfMatch[1], env);

    const loonMatch = url.pathname.match(/^\/loon\/([A-Za-z0-9_-]+)(?:\/[^/]+\.lcf)?$/);
    if (request.method === "GET" && loonMatch) return handleLoonGet(loonMatch[1], env);

    return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  }
};
