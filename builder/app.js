
  const MIHOMO_API = "https://config.primusz.top/api/mihomo";
  const LOON_API = "https://config.primusz.top/api/loon";
  const SELF_SUB_API = "https://config.primusz.top/api/self";
  const MAX_SELF_URLS = 10;
  const LOON_IMPORT_BASE = "https://www.nsloon.com/openloon/import?sub=";
  const STORAGE_KEY = "primus-proxy-builder-v3";
  const LOON_STORAGE_KEY = "primus-proxy-loon-builder-v2";
  const PROFILE_NAME_KEY = "primus-proxy-profile-name";

  function normalizeProfileName(value) {
    const text = (typeof value === "string" ? value : "").normalize("NFC")
      .replace(/[\u0000-\u001f\u007f-\u009f<>:"/\\|?*]/g, "_")
      .trim().replace(/\.(?:ya?ml|lcf)$/i, "").replace(/^\.+|[. ]+$/g, "");
    const name = Array.from(text).filter(c => c.codePointAt(0) < 0xd800 || c.codePointAt(0) > 0xdfff).slice(0, 64).join("").trim();
    if (!name) return "Primus";
    return /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name) ? "_" + name : name;
  }

  function getProfileName() {
    return normalizeProfileName(document.getElementById("profile-name").value);
  }
  const SOURCE_ORDER = ["airport", "self", "backup"];
  const SOURCE_META = {
    airport: { label: "机场", path: "airport", enableId: "enable-airport", urlId: "airport-url", listId: "airport-url-list", inputClass: "airport-url-input", removeClass: "remove-airport-url", addId: "add-airport-url", boxId: "source-box-airport", placeholder: "粘贴另一条机场 Clash / Mihomo 订阅链接" },
    self: { label: "自建", path: "self", enableId: "enable-self", urlId: "self-url", listId: "self-url-list", inputClass: "self-url-input", removeClass: "remove-self-url", addId: "add-self-url", boxId: "source-box-self", placeholder: "粘贴另一台自建 Clash / Mihomo 订阅链接" },
    backup: { label: "备用", path: "backup", enableId: "enable-backup", urlId: "backup-url", listId: "backup-url-list", inputClass: "backup-url-input", removeClass: "remove-backup-url", addId: "add-backup-url", boxId: "source-box-backup", placeholder: "粘贴另一条备用 Clash / Mihomo 订阅链接" }
  };
  const BACKUP_EXCLUDE = "(?i)(Expire|Traffic|Sync|流量|到期|过期|剩余|已用|总量|重置|订阅信息|官网|客服|套餐)";
  const CORE_REGIONS = ["HK", "TW", "SG", "JP", "US"];
  const MORE_REGION_GROUPS = [
    { title: "亚太其他", codes: ["KR", "MY", "TH", "VN", "PH", "ID", "AU", "IN"] },
    { title: "欧美 / 其他", codes: ["CA", "GB", "DE", "NL", "FR", "CH", "IT", "TR"] }
  ];
  const REGIONS = {
    HK: { flag: "🇭🇰", label: "香港", regex: "(?i)(🇭🇰|香港|Hong[ _-]?Kong|(^|[^A-Za-z])(HKG|HK)([^A-Za-z]|$))" },
    TW: { flag: "🇹🇼", label: "台湾", regex: "(?i)(🇹🇼|台湾|台灣|Taiwan|Taipei|台北|(^|[^A-Za-z])(TWN|TW|TPE)([^A-Za-z]|$))" },
    JP: { flag: "🇯🇵", label: "日本", regex: "(?i)(🇯🇵|日本|Japan|Tokyo|Osaka|东京|東京|大阪|(^|[^A-Za-z])(JPN|JP|NRT|HND|KIX)([^A-Za-z]|$))" },
    KR: { flag: "🇰🇷", label: "韩国", regex: "(?i)(🇰🇷|韩国|韓國|Korea|Seoul|首尔|首爾|(^|[^A-Za-z])(KOR|KR|ICN)([^A-Za-z]|$))" },
    SG: { flag: "🇸🇬", label: "新加坡", regex: "(?i)(🇸🇬|新加坡|Singapore|(^|[^A-Za-z])(SGP|SIN|SG)([^A-Za-z]|$))" },
    MY: { flag: "🇲🇾", label: "马来西亚", regex: "(?i)(🇲🇾|马来西亚|馬來西亞|Malaysia|Kuala[ _-]?Lumpur|吉隆坡|(^|[^A-Za-z])(MYS|MY|KUL)([^A-Za-z]|$))" },
    TH: { flag: "🇹🇭", label: "泰国", regex: "(?i)(🇹🇭|泰国|泰國|Thailand|Bangkok|曼谷|(^|[^A-Za-z])(THA|TH|BKK)([^A-Za-z]|$))" },
    VN: { flag: "🇻🇳", label: "越南", regex: "(?i)(🇻🇳|越南|Vietnam|Ho[ _-]?Chi[ _-]?Minh|Hanoi|河内|河內|(^|[^A-Za-z])(VNM|VN|SGN|HAN)([^A-Za-z]|$))" },
    PH: { flag: "🇵🇭", label: "菲律宾", regex: "(?i)(🇵🇭|菲律宾|菲律賓|Philippines|Manila|马尼拉|馬尼拉|(^|[^A-Za-z])(PHL|PH|MNL)([^A-Za-z]|$))" },
    ID: { flag: "🇮🇩", label: "印度尼西亚", regex: "(?i)(🇮🇩|印度尼西亚|印尼|Indonesia|Jakarta|雅加达|雅加達|(^|[^A-Za-z])(IDN|ID|CGK)([^A-Za-z]|$))" },
    US: { flag: "🇺🇸", label: "美国", regex: "(?i)(🇺🇸|美国|United[ _-]?States|Los[ _-]?Angeles|San[ _-]?Jose|Seattle|Dallas|Chicago|Portland|Phoenix|Silicon[ _-]?Valley|Santa[ _-]?Clara|洛杉矶|圣何塞|西雅图|达拉斯|芝加哥|波特兰|凤凰城|硅谷|圣克拉拉|(^|[^A-Za-z])(USA|US|LAX|SJC|SEA)([^A-Za-z]|$))" },
    CA: { flag: "🇨🇦", label: "加拿大", regex: "(?i)(🇨🇦|加拿大|Canada|Toronto|Vancouver|Montreal|多伦多|多倫多|温哥华|溫哥華|蒙特利尔|(^|[^A-Za-z])(CAN|CA|YYZ|YVR)([^A-Za-z]|$))" },
    GB: { flag: "🇬🇧", label: "英国", regex: "(?i)(🇬🇧|英国|英國|United[ _-]?Kingdom|Britain|London|伦敦|倫敦|(^|[^A-Za-z])(GBR|UK|GB|LHR)([^A-Za-z]|$))" },
    DE: { flag: "🇩🇪", label: "德国", regex: "(?i)(🇩🇪|德国|德國|Germany|Frankfurt|法兰克福|法蘭克福|(^|[^A-Za-z])(DEU|DE|FRA)([^A-Za-z]|$))" },
    NL: { flag: "🇳🇱", label: "荷兰", regex: "(?i)(🇳🇱|荷兰|荷蘭|Netherlands|Amsterdam|阿姆斯特丹|(^|[^A-Za-z])(NLD|NL|AMS)([^A-Za-z]|$))" },
    FR: { flag: "🇫🇷", label: "法国", regex: "(?i)(🇫🇷|法国|法國|France|Paris|巴黎|(^|[^A-Za-z])(FRA|FR|CDG)([^A-Za-z]|$))" },
    CH: { flag: "🇨🇭", label: "瑞士", regex: "(?i)(🇨🇭|瑞士|Switzerland|Zurich|苏黎世|蘇黎世|(^|[^A-Za-z])(CHE|CH|ZRH)([^A-Za-z]|$))" },
    IT: { flag: "🇮🇹", label: "意大利", regex: "(?i)(🇮🇹|意大利|Italy|Milan|Rome|米兰|米蘭|罗马|羅馬|(^|[^A-Za-z])(ITA|IT|MXP|FCO)([^A-Za-z]|$))" },
    AU: { flag: "🇦🇺", label: "澳大利亚", regex: "(?i)(🇦🇺|澳大利亚|澳洲|Australia|Sydney|Melbourne|悉尼|墨尔本|墨爾本|(^|[^A-Za-z])(AUS|AU|SYD|MEL)([^A-Za-z]|$))" },
    IN: { flag: "🇮🇳", label: "印度", regex: "(?i)(🇮🇳|印度|India|Mumbai|Delhi|孟买|孟買|德里|(^|[^A-Za-z])(IND|IN|BOM|DEL)([^A-Za-z]|$))" },
    TR: { flag: "🇹🇷", label: "土耳其", regex: "(?i)(🇹🇷|土耳其|Turkey|Türkiye|Istanbul|伊斯坦布尔|伊斯坦堡|(^|[^A-Za-z])(TUR|TR|IST)([^A-Za-z]|$))" }
  };

  let mihomoTemplate = "";
  let loonTemplate = "";
  let loonConfig = "";
  let loonGeneratedFingerprint = "";
  let currentSubscriptionUrl = "";
  let versionManifest = null;

  const output = document.getElementById("output");
  const status = document.getElementById("status");
  const subscriptionUrlInput = document.getElementById("subscription-url");
  const createSubscriptionButton = document.getElementById("create-subscription");
  const copySubscriptionButton = document.getElementById("copy-subscription");
  const importClashButton = document.getElementById("import-clash");
  const importLoonButton = document.getElementById("import-loon");
  const loonSelfSubUrlInput = document.getElementById("loon-self-sub-url");
  const createLoonSelfSubButton = document.getElementById("create-loon-self-sub");
  const copyLoonSelfSubButton = document.getElementById("copy-loon-self-sub");
  let currentLoonSelfSubUrl = "";

  function flagSvgUrl(code) {
    return `https://cdn.jsdelivr.net/gh/lipis/flag-icons@7.3.2/flags/4x3/${String(code).toLowerCase()}.svg`;
  }

  function appendRegionLabel(label, input, code) {
    const region = REGIONS[code];
    const flag = document.createElement("span");
    flag.className = "region-flag";
    flag.dataset.code = code;
    flag.dataset.emoji = region.flag;
    flag.textContent = region.flag;

    const name = document.createElement("span");
    name.className = "region-name";
    name.textContent = region.label;

    label.append(input, flag, name);
  }

  function upgradeFlagImages() {
    document.querySelectorAll(".region-flag[data-code]").forEach(flag => {
      if (flag.dataset.rendered === "svg") return;
      const emoji = flag.dataset.emoji || flag.textContent || "";
      const img = document.createElement("img");
      img.className = "region-flag-img";
      img.alt = emoji;
      img.src = flagSvgUrl(flag.dataset.code);
      img.decoding = "async";
      img.loading = "lazy";
      img.addEventListener("error", () => {
        flag.textContent = emoji;
        flag.dataset.rendered = "emoji";
      }, { once: true });
      flag.textContent = "";
      flag.appendChild(img);
      flag.dataset.rendered = "svg";
    });
  }

  function renderRegionPicker(rootId, inputClass, { includeJpWarn = false } = {}) {
    const root = document.getElementById(rootId);
    if (!root) return;
    root.innerHTML = "";

    const coreGrid = document.createElement("div");
    coreGrid.className = "option-grid region-grid";
    for (const code of CORE_REGIONS) {
      const label = document.createElement("label");
      label.className = "check-item";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.className = inputClass;
      input.dataset.region = code;
      input.checked = false;
      appendRegionLabel(label, input, code);
      if (includeJpWarn && code === "JP") {
        const warn = document.createElement("span");
        warn.className = "jp-warn-pill";
        warn.textContent = "易屏蔽";
        label.appendChild(warn);
      }
      coreGrid.appendChild(label);
    }
    root.appendChild(coreGrid);

    const drawer = document.createElement("details");
    drawer.className = "region-drawer";
    const summary = document.createElement("summary");
    const count = MORE_REGION_GROUPS.reduce((sum, g) => sum + g.codes.length, 0);
    summary.innerHTML = `<span>更多国家 / 地区 (${count}) <span class="region-drawer-count" data-for="${inputClass}"></span></span><span class="summary-arrow">▶</span>`;
    drawer.appendChild(summary);

    const body = document.createElement("div");
    body.className = "region-drawer-body";
    for (const group of MORE_REGION_GROUPS) {
      const title = document.createElement("div");
      title.className = "group-title";
      title.textContent = group.title;
      body.appendChild(title);
      const grid = document.createElement("div");
      grid.className = "option-grid region-grid more-grid";
      for (const code of group.codes) {
        const label = document.createElement("label");
        label.className = "check-item";
        const input = document.createElement("input");
        input.type = "checkbox";
        input.className = inputClass;
        input.dataset.region = code;
        input.checked = false;
        appendRegionLabel(label, input, code);
        grid.appendChild(label);
      }
      body.appendChild(grid);
    }
    drawer.appendChild(body);
    root.appendChild(drawer);
  }

  function updateRegionDrawerBadges() {
    document.querySelectorAll(".region-drawer-count[data-for]").forEach(badge => {
      const cls = badge.dataset.for;
      const moreCodes = new Set(MORE_REGION_GROUPS.flatMap(g => g.codes));
      const selectedMore = [...document.querySelectorAll(`.${cls}`)].filter(el => el.checked && moreCodes.has(el.dataset.region)).length;
      badge.textContent = selectedMore ? `· 已选 ${selectedMore}` : "";
    });
  }

  function renderLoonRegionOptions() {
    if (!document.getElementById("loon-region-options")) return;
    renderRegionPicker("loon-region-options", "loon-daily-region");
  }

  function renderRegionOptions() {
    if (!document.getElementById("region-options")) return;
    renderRegionPicker("region-options", "daily-region");
  }

  function normalizeVersionManifest(data) {
    const normalize = (key) => {
      const value = data?.[key];
      const version = Number(value?.version);
      const updatedAt = String(value?.updated_at || "").trim();
      if (!Number.isInteger(version) || version < 1 || !updatedAt) {
        throw new Error(`VERSION.json 中的 ${key} 版本信息无效`);
      }
      return { version, updated_at: updatedAt };
    };
    return { mihomo: normalize("mihomo"), loon: normalize("loon") };
  }

  function applyVersionMetadata(template, product) {
    const meta = versionManifest?.[product];
    if (!meta) return template;
    return template
      .replace(/^# 版本：v.*$/m, `# 版本：v${meta.version}`)
      .replace(/^# 更新日期：.*$/m, `# 更新日期：${meta.updated_at}`);
  }

  function updateVersionBadges() {
    document.getElementById("mihomo-version").textContent = `v${versionManifest.mihomo.version}`;
    document.getElementById("loon-version").textContent = `v${versionManifest.loon.version}`;
  }

  async function loadAssets() {
    try {
      const [m, l, v] = await Promise.all([
        fetch("./template.yaml", { cache: "no-store" }),
        fetch("./Loon-template.lcf", { cache: "no-store" }),
        fetch("./VERSION.json", { cache: "no-store" })
      ]);
      if (!m.ok || !l.ok || !v.ok) throw new Error("配置资源载入失败");
      versionManifest = normalizeVersionManifest(await v.json());
      mihomoTemplate = applyVersionMetadata(await m.text(), "mihomo");
      loonTemplate = applyVersionMetadata(await l.text(), "loon");
      updateVersionBadges();
      status.textContent = "模板已载入";
    } catch (e) {
      status.textContent = e.message;
    }
  }

  function validUrl(value) {
    try {
      const u = new URL(value.trim());
      return u.protocol === "https:" || u.protocol === "http:";
    } catch (_) {
      return false;
    }
  }

  function yamlEscape(value) {
    return String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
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

  function selectedValues(selector, dataKey) {
    return [...document.querySelectorAll(selector)]
      .filter(el => el.checked)
      .map(el => el.dataset[dataKey]);
  }

  function parsePrivateTargets(value) {
    const raw = String(value || "").trim();
    if (!raw) return { targets: [], invalid: [] };

    const targets = [];
    const invalid = [];
    for (const part of raw.split(/[\n,;]+/).map(x => x.trim()).filter(Boolean)) {
      try {
        const url = new URL(part.includes("://") ? part : `https://${part}`);
        if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("unsupported protocol");
        const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
        if (!host) throw new Error("empty host");
        if (!targets.includes(host)) targets.push(host);
      } catch (_) {
        invalid.push(part);
      }
    }
    return { targets, invalid };
  }

  function parsePlexConfig(domainValue, ipValue) {
    const rawDomain = String(domainValue || "").trim();
    const rawIp = String(ipValue || "").trim().replace(/^\[|\]$/g, "");
    if (!rawDomain && !rawIp) return { enabled: false, domain: "", ip: "", invalid: "" };
    if (!rawDomain || !rawIp) return { enabled: false, domain: "", ip: "", invalid: "Plex 域名和源 IP 必须同时填写" };

    const parsed = parsePrivateTargets(rawDomain);
    if (parsed.invalid.length || parsed.targets.length !== 1) {
      return { enabled: false, domain: "", ip: "", invalid: "Plex 域名格式无效" };
    }
    const domain = parsed.targets[0];
    if (isIPv4(domain) || isIPv6(domain)) {
      return { enabled: false, domain: "", ip: "", invalid: "Plex 域名不能直接填写 IP" };
    }
    if (!isIPv4(rawIp) && !isIPv6(rawIp)) {
      return { enabled: false, domain: "", ip: "", invalid: "Plex 源 IP 格式无效" };
    }
    return { enabled: true, domain, ip: rawIp, invalid: "" };
  }

  function parseOfficeSsids(value) {
    const rawList = String(value || "").split(/[,，\r\n]+/);
    const ssids = [];
    for (const item of rawList) {
      const ssid = item.trim();
      if (!ssid) continue;
      if (ssid.length > 64 || /[\u0000-\u001f\u007f"=,]/.test(ssid)) {
        return { ssids: [], invalid: "公司 Wi-Fi 名称（SSID）包含不支持的字符或长度超限" };
      }
      if (/^(?:default|cellular)$/i.test(ssid)) {
        return { ssids: [], invalid: "公司 Wi-Fi 名称不能为保留关键字 default 或 cellular" };
      }
      if (!ssids.includes(ssid)) ssids.push(ssid);
    }
    if (ssids.length > 10) return { ssids: [], invalid: "公司 Wi-Fi 名称最多支持填写 10 个" };
    return { ssids, invalid: "" };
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

  function extractMultiUrls(selector) {
    const urls = [];
    document.querySelectorAll(selector).forEach(el => {
      for (const part of String(el.value || "").split(/[\r\n]+/)) {
        const value = part.trim();
        if (value && !urls.includes(value)) urls.push(value);
      }
    });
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

  function appendMultiUrlRow(listId, inputClass, removeClass, placeholder, isVisible, value = "") {
    const list = document.getElementById(listId);
    if (!list) return null;
    if (list.querySelectorAll(`.${inputClass}`).length >= MAX_SELF_URLS) {
      status.textContent = `每个来源最多支持 ${MAX_SELF_URLS} 条链接`;
      return null;
    }
    const row = document.createElement("div");
    row.className = "multi-url-row";
    const input = document.createElement("input");
    input.className = inputClass;
    input.type = isVisible ? "text" : "password";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.placeholder = placeholder;
    input.value = value;
    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = `secondary mini ${removeClass}`;
    removeBtn.textContent = "删除";
    removeBtn.addEventListener("click", () => {
      row.remove();
      if (listId === "loon-self-url-list") resetLoonSelfSubResult();
    });
    row.append(input, removeBtn);
    list.appendChild(row);
    return input;
  }

  function bindMultiUrlPaste(listId, inputClass, removeClass, placeholder, showCheckboxId, onChange) {
    const list = document.getElementById(listId);
    if (!list) return;
    list.addEventListener("paste", event => {
      const target = event.target;
      if (!target || !target.classList?.contains(inputClass)) return;
      const text = event.clipboardData?.getData("text") || "";
      const parts = text.split(/[\r\n]+/).map(x => x.trim()).filter(Boolean);
      if (parts.length <= 1) return;
      event.preventDefault();
      target.value = parts[0];
      const show = document.getElementById(showCheckboxId)?.checked === true;
      for (const extra of parts.slice(1)) {
        const next = appendMultiUrlRow(listId, inputClass, removeClass, placeholder, show, extra);
        if (!next) break;
      }
      if (onChange) onChange();
    });
    if (onChange) {
      list.addEventListener("input", event => {
        if (event.target?.classList?.contains(inputClass)) onChange();
      });
    }
  }

  function normalizeCoreMode(value) {
    const mode = String(value ?? "").trim().toLowerCase();
    if (!mode || mode === "auto") return "auto";
    if (mode === "mihomo") return "mihomo";
    if (mode === "concord" || mode === "compat" || mode === "flclash") return "concord";
    return "auto";
  }

  function getConfigFromUi() {
    const sources = {};
    for (const key of SOURCE_ORDER) {
      const meta = SOURCE_META[key];
      const enabled = document.getElementById(meta.enableId).checked;
      const urls = extractMultiUrls(`.${meta.inputClass}`);
      sources[key] = {
        enabled,
        url: urls[0] || "",
        ...(urls.length > 1 ? { urls } : {})
      };
    }
    const embyParsed = parsePrivateTargets(document.getElementById("emby-target").value);
    const plex = parsePlexConfig(
      document.getElementById("plex-domain").value,
      document.getElementById("plex-origin-ip").value
    );
    const embySources = selectedValues(".emby-source", "source").filter(key => sources[key].enabled);
    const coreMode = normalizeCoreMode(document.getElementById("mihomo-core-mode")?.value);
    const aiIspOnly = document.getElementById("ai-isp-only")?.checked === true;
    const embyExcludeJp = document.getElementById("emby-exclude-jp")?.checked === true;
    return {
      version: 3,
      profile_name: getProfileName(),
      ...(coreMode !== "auto" ? { core_mode: coreMode } : {}),
      ...(aiIspOnly ? { ai_isp_only: true } : {}),
      sources,
      daily_sources: selectedValues(".daily-source", "source").filter(key => sources[key].enabled),
      daily_regions: selectedValues(".daily-region", "region"),
      ai_sources: selectedValues(".ai-source", "source").filter(key => sources[key].enabled),
      auto_select: {
        daily: document.getElementById("auto-daily")?.checked === true,
        backup: document.getElementById("auto-backup")?.checked === true,
        ai: document.getElementById("auto-ai")?.checked === true,
        emby: document.getElementById("auto-emby")?.checked === true
      },
      fallback: Object.fromEntries(["daily", "backup", "ai", "emby"].map(key => [key, document.getElementById("fallback-" + key)?.checked === true])),
      emby: {
        enabled: embyParsed.targets.length > 0 || plex.enabled,
        targets: embyParsed.targets,
        sources: embySources,
        regions: selectedValues(".emby-region", "region"),
        ...(embyExcludeJp ? { exclude_jp: true } : {}),
        invalid: embyParsed.invalid,
        plex
      }
    };
  }

  function validateConfig(config) {
    const enabled = SOURCE_ORDER.filter(key => config.sources[key].enabled);
    if (!enabled.length) return "至少启用一个节点来源";
    for (const key of enabled) {
      const urls = getSourceUrls(config.sources[key]);
      if (!urls.length) return `${SOURCE_META[key].label}已启用，请填写有效订阅链接`;
      if (urls.length > MAX_SELF_URLS) return `${SOURCE_META[key].label}订阅最多支持 ${MAX_SELF_URLS} 条链接`;
      for (const u of urls) {
        if (!validUrl(u)) return urls.length === 1 ? `${SOURCE_META[key].label}已启用，请填写有效订阅链接` : `${SOURCE_META[key].label}包含无效订阅链接`;
      }
    }
    if (!config.daily_sources.length) return "日用节点至少选择一个已启用来源";
    if (!config.ai_sources.length) return "AI 至少选择一个已启用来源";
    if (config.emby.invalid.length) return `Emby 播放线路格式无效：${config.emby.invalid[0]}`;
    if (config.emby.plex?.invalid) return config.emby.plex.invalid;
    if (config.emby.enabled && !config.emby.sources.length) return "Emby 至少选择一个已启用来源";
    return "";
  }

  function providerName(sourceKey, regionCode) {
    return `${SOURCE_META[sourceKey].label} · ${REGIONS[regionCode].label}`;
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

  function buildProviders(config) {
    const includeOverrideExpr = config.core_mode !== "concord";
    const lines = [];
    for (const sourceKey of SOURCE_ORDER) {
      if (!config.sources[sourceKey].enabled) continue;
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
    const dailyProviders = selfFirst(config.daily_sources).flatMap(key => sourceProviderNames(config, key));
    const aiProviders = selfFirst(config.ai_sources).flatMap(key => sourceProviderNames(config, key));
    const hasBackup = config.sources.backup.enabled;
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
      ``, `  - name: "🏢 办公分流"`, `    type: select`, `    proxies:`, `      - DIRECT`, `      - "🌐 全球代理策略"`,
      ``, `  - name: "🍎 Apple"`, `    type: select`, `    proxies:`, `      - DIRECT`, `      - "🌐 全球代理策略"`
    );
    return lines.join("\n");
  }

  function renderMihomo(config) {
    if (!mihomoTemplate.includes("__PROXY_PROVIDERS__") || !mihomoTemplate.includes("__PROXY_GROUPS__")) {
      throw new Error("Mihomo 模板缺少动态区块占位符");
    }
    const rendered = mihomoTemplate
      .replace("__PROXY_PROVIDERS__", buildProviders(config))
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

  function saveSelections() {
    const config = getConfigFromUi();
    const safe = {
      enabled: Object.fromEntries(SOURCE_ORDER.map(key => [key, config.sources[key].enabled])),
      daily_sources: config.daily_sources,
      daily_regions: config.daily_regions,
      ai_sources: config.ai_sources,
      emby_sources: config.emby.sources,
      emby_regions: config.emby.regions
    };
    safe.auto_select = config.auto_select;
    safe.fallback = config.fallback;
    safe.core_mode = config.core_mode || "auto";
    safe.ai_isp_only = config.ai_isp_only === true;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(safe));
  }

  function restoreSelections() {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); } catch (_) { return; }
    if (!saved) return;
    for (const key of SOURCE_ORDER) {
      if (typeof saved.enabled?.[key] === "boolean") document.getElementById(SOURCE_META[key].enableId).checked = saved.enabled[key];
    }
    if (Array.isArray(saved.daily_sources)) document.querySelectorAll(".daily-source").forEach(el => { el.checked = saved.daily_sources.includes(el.dataset.source); });
    if (Array.isArray(saved.ai_sources)) document.querySelectorAll(".ai-source").forEach(el => { el.checked = saved.ai_sources.includes(el.dataset.source); });
    if (Array.isArray(saved.emby_sources)) document.querySelectorAll(".emby-source").forEach(el => { el.checked = saved.emby_sources.includes(el.dataset.source); });
    if (Array.isArray(saved.daily_regions)) document.querySelectorAll(".daily-region").forEach(el => { el.checked = saved.daily_regions.includes(el.dataset.region); });
    for (const key of ["daily", "backup", "ai", "emby"]) {
      const el = document.getElementById("auto-" + key);
      if (el && typeof saved.auto_select?.[key] === "boolean") el.checked = saved.auto_select[key];
      const fallback = document.getElementById("fallback-" + key);
      if (fallback) fallback.checked = saved.fallback?.[key] === true;
      if (fallback?.checked && el) el.checked = false;
    }
    const coreModeEl = document.getElementById("mihomo-core-mode");
    if (coreModeEl && typeof saved.core_mode === "string") {
      coreModeEl.value = normalizeCoreMode(saved.core_mode);
    }
    const aiIspEl = document.getElementById("ai-isp-only");
    if (aiIspEl) aiIspEl.checked = saved.ai_isp_only === true;
  }

  function syncSourceUi() {
    for (const key of SOURCE_ORDER) {
      const meta = SOURCE_META[key];
      const enabled = document.getElementById(meta.enableId).checked;
      document.getElementById(meta.boxId)?.classList.toggle("hidden", !enabled);
      document.querySelectorAll(`.${meta.inputClass},.${meta.removeClass}`).forEach(el => { el.disabled = !enabled; });
      const addBtn = document.getElementById(meta.addId);
      if (addBtn) addBtn.disabled = !enabled;
      document.querySelectorAll(`[data-source="${key}"]`).forEach(el => { el.disabled = !enabled; });
    }
    const backupEnabled = document.getElementById("enable-backup")?.checked === true;
    document.getElementById("backup-strategy-card")?.classList.toggle("hidden", !backupEnabled);
    updateRegionDrawerBadges();
    saveSelections();
  }

  function resetLoonSelfSubResult() {
    currentLoonSelfSubUrl = "";
    if (loonSelfSubUrlInput) loonSelfSubUrlInput.value = "";
    if (copyLoonSelfSubButton) copyLoonSelfSubButton.disabled = true;
    const fillBtn = document.getElementById("fill-mihomo-self-from-agg");
    if (fillBtn) fillBtn.disabled = true;
  }

  async function createLoonSelfSubscription() {
    const urls = extractMultiUrls(".loon-self-url-input");
    if (!urls.length) { status.textContent = "请至少填写 1 条有效的自建订阅链接"; return; }
    if (urls.length > MAX_SELF_URLS) { status.textContent = `聚合订阅最多支持 ${MAX_SELF_URLS} 条链接`; return; }
    for (const u of urls) {
      if (!validUrl(u)) { status.textContent = "聚合订阅包含无效链接"; return; }
    }

    const profileName = document.getElementById("loon-self-profile-name")?.value || "自建";
    createLoonSelfSubButton.disabled = true;
    copyLoonSelfSubButton.disabled = true;
    const fillBtn = document.getElementById("fill-mihomo-self-from-agg");
    if (fillBtn) fillBtn.disabled = true;
    status.textContent = "正在生成聚合订阅链接…";

    try {
      const response = await fetch(SELF_SUB_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls, profile_name: profileName })
      });
      let data = {};
      try { data = await response.json(); } catch (_) {}
      if (!response.ok) throw new Error(data.error || `后端请求失败 (${response.status})`);
      if (!validUrl(data.subscription_url || "")) throw new Error("后端未返回有效聚合订阅链接");
      currentLoonSelfSubUrl = data.subscription_url;
      loonSelfSubUrlInput.value = currentLoonSelfSubUrl;
      copyLoonSelfSubButton.disabled = false;
      if (fillBtn) fillBtn.disabled = false;
      status.textContent = `聚合订阅已生成（合并 ${data.count || urls.length} 条上游）`;
    } catch (e) {
      resetLoonSelfSubResult();
      status.textContent = `生成聚合订阅失败：${e.message}`;
    } finally {
      createLoonSelfSubButton.disabled = false;
    }
  }

  function generateMihomo() {
    const config = getConfigFromUi();
    const error = validateConfig(config);
    if (error) { status.textContent = error; return; }
    if (!mihomoTemplate) { status.textContent = "模板尚未载入"; return; }
    try {
      output.value = renderMihomo(config);
      const preview = document.getElementById("preview-drawer");
      if (preview) preview.open = true;
      saveSelections();
      status.textContent = "Mihomo / Clash 配置已生成";
    } catch (e) {
      status.textContent = e.message;
    }
  }

  async function createSubscription() {
    const config = getConfigFromUi();
    const error = validateConfig(config);
    if (error) { status.textContent = error; return; }

    createSubscriptionButton.disabled = true;
    copySubscriptionButton.disabled = true;
    importClashButton.disabled = true;
    status.textContent = "正在生成 Primus 订阅链接…";

    try {
      const response = await fetch(MIHOMO_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config)
      });
      let data = {};
      try { data = await response.json(); } catch (_) {}
      if (!response.ok) throw new Error(data.error || `后端请求失败 (${response.status})`);
      if (!validUrl(data.subscription_url || "")) throw new Error("后端未返回有效订阅链接");
      currentSubscriptionUrl = data.subscription_url;
      subscriptionUrlInput.value = currentSubscriptionUrl;
      copySubscriptionButton.disabled = false;
      importClashButton.disabled = false;
      saveSelections();
      status.textContent = "Primus 订阅链接已生成";
    } catch (e) {
      currentSubscriptionUrl = "";
      subscriptionUrlInput.value = "";
      status.textContent = `生成订阅链接失败：${e.message}`;
    } finally {
      createSubscriptionButton.disabled = false;
    }
  }


  function getLoonConfigFromUi() {
    const enabledSources = selectedValues(".loon-enabled-source", "source");
    const embyParsed = parsePrivateTargets(document.getElementById("loon-emby-target").value);
    const plex = parsePlexConfig(
      document.getElementById("loon-plex-domain").value,
      document.getElementById("loon-plex-origin-ip").value
    );
    const officeParsed = parseOfficeSsids(document.getElementById("loon-office-ssids")?.value || "");
    const aiIspOnly = document.getElementById("loon-ai-isp-only")?.checked === true;
    const embyExcludeJp = document.getElementById("loon-emby-exclude-jp")?.checked === true;
    return {
      version: 2,
      profile_name: getProfileName(),
      ...(aiIspOnly ? { ai_isp_only: true } : {}),
      enabled_sources: enabledSources,
      daily_sources: selectedValues(".loon-daily-source", "source").filter(key => enabledSources.includes(key)),
      daily_regions: selectedValues(".loon-daily-region", "region"),
      ai_sources: selectedValues(".loon-ai-source", "source").filter(key => enabledSources.includes(key)),
      auto_select: {
        backup: document.getElementById("loon-auto-backup")?.checked === true,
        daily: document.getElementById("loon-auto-daily")?.checked === true,
        ai: document.getElementById("loon-auto-ai")?.checked === true,
        emby: document.getElementById("loon-auto-emby")?.checked === true
      },
      fallback: Object.fromEntries(["daily", "backup", "ai", "emby"].map(key => [key, document.getElementById("loon-fallback-" + key)?.checked === true])),
      emby: {
        enabled: embyParsed.targets.length > 0 || plex.enabled,
        targets: embyParsed.targets,
        sources: selectedValues(".loon-emby-source", "source").filter(key => enabledSources.includes(key)),
        regions: selectedValues(".loon-emby-region", "region"),
        ...(embyExcludeJp ? { exclude_jp: true } : {}),
        invalid: embyParsed.invalid,
        plex
      },
      office_ssids: officeParsed.ssids,
      office_ssids_invalid: officeParsed.invalid
    };
  }

  function validateLoonConfig(config) {
    if (!config.enabled_sources.length) return "Loon 至少启用一个节点来源";
    if (!config.daily_sources.length) return "Loon 日用节点至少选择一个已启用来源";
    if (!config.ai_sources.length) return "Loon AI 至少选择一个已启用来源";
    if (config.emby.invalid.length) return `Loon Emby 播放线路格式无效：${config.emby.invalid[0]}`;
    if (config.emby.plex?.invalid) return config.emby.plex.invalid;
    if (config.office_ssids_invalid) return config.office_ssids_invalid;
    if (config.emby.enabled && !config.emby.sources.length) return "Loon Emby 至少选择一个已启用来源";
    return "";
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
        const pattern = aiIspOnly ? excludeIspRegionRegex(REGIONS[regionCode].regex) : REGIONS[regionCode].regex;
        lines.push(`${providerName(sourceKey, regionCode)} = NameRegex,${SOURCE_META[sourceKey].label}, FilterKey = "${pattern}"`);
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

  function renderLoon(config) {
    if (!loonTemplate.includes("__REMOTE_FILTERS__") || !loonTemplate.includes("__PROXY_GROUPS__")) {
      throw new Error("Loon 模板缺少动态区块占位符");
    }
    const rendered = loonTemplate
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

  function loonFingerprint(config) {
    return JSON.stringify({
      profile_name: config.profile_name,
      enabled_sources: config.enabled_sources,
      daily_sources: config.daily_sources,
      daily_regions: config.daily_regions,
      ai_sources: config.ai_sources,
      emby: {
        targets: config.emby.targets,
        sources: config.emby.sources,
        regions: config.emby.regions,
        plex: config.emby.plex
      },
      office_ssids: config.office_ssids || [],
      ai_isp_only: Boolean(config.ai_isp_only),
      fallback: config.fallback,
      auto_select: config.auto_select
    });
  }

  function saveLoonSelections() {
    const config = getLoonConfigFromUi();
    const safe = {
      enabled_sources: config.enabled_sources,
      daily_sources: config.daily_sources,
      daily_regions: config.daily_regions,
      ai_sources: config.ai_sources,
      emby_sources: config.emby.sources,
      fallback: config.fallback,
      auto_select: config.auto_select,
      ai_isp_only: config.ai_isp_only === true
    };
    localStorage.setItem(LOON_STORAGE_KEY, JSON.stringify(safe));
  }

  function restoreLoonSelections() {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(LOON_STORAGE_KEY) || "null"); } catch (_) { return; }
    if (!saved) return;
    if (Array.isArray(saved.enabled_sources)) document.querySelectorAll(".loon-enabled-source").forEach(el => { el.checked = saved.enabled_sources.includes(el.dataset.source); });
    if (Array.isArray(saved.daily_sources)) document.querySelectorAll(".loon-daily-source").forEach(el => { el.checked = saved.daily_sources.includes(el.dataset.source); });
    if (Array.isArray(saved.daily_regions)) document.querySelectorAll(".loon-daily-region").forEach(el => { el.checked = saved.daily_regions.includes(el.dataset.region); });
    if (Array.isArray(saved.ai_sources)) document.querySelectorAll(".loon-ai-source").forEach(el => { el.checked = saved.ai_sources.includes(el.dataset.source); });
    if (Array.isArray(saved.emby_sources)) document.querySelectorAll(".loon-emby-source").forEach(el => { el.checked = saved.emby_sources.includes(el.dataset.source); });
    if (Array.isArray(saved.emby_regions)) document.querySelectorAll(".loon-emby-region").forEach(el => { el.checked = saved.emby_regions.includes(el.dataset.region); });
    for (const key of ["daily", "backup", "ai", "emby"]) {
      const el = document.getElementById("loon-auto-" + key);
      if (el && typeof saved.auto_select?.[key] === "boolean") el.checked = saved.auto_select[key];
      const fallback = document.getElementById("loon-fallback-" + key);
      if (fallback) fallback.checked = saved.fallback?.[key] === true;
      if (fallback?.checked && el) el.checked = false;
    }
    const loonAiIspEl = document.getElementById("loon-ai-isp-only");
    if (loonAiIspEl) loonAiIspEl.checked = saved.ai_isp_only === true;
  }

  function invalidateLoonGeneration(message = "") {
    loonConfig = "";
    loonGeneratedFingerprint = "";
    importLoonButton.disabled = true;
    if (message) status.textContent = message;
  }

  function syncLoonSourceUi(invalidate = true) {
    const enabled = selectedValues(".loon-enabled-source", "source");
    document.querySelectorAll(".loon-daily-source,.loon-ai-source,.loon-emby-source").forEach(el => {
      el.disabled = !enabled.includes(el.dataset.source);
    });
    document.getElementById("loon-backup-strategy-card")?.classList.toggle("hidden", !enabled.includes("backup"));
    updateRegionDrawerBadges();
    saveLoonSelections();
    if (invalidate) invalidateLoonGeneration("Loon 选择已变更，请重新生成配置");
  }

  function generateLoon() {
    const config = getLoonConfigFromUi();
    const error = validateLoonConfig(config);
    if (error) { status.textContent = error; return; }
    if (!loonTemplate) { status.textContent = "Loon 模板尚未载入"; return; }

    try {
      loonConfig = renderLoon(config);
      loonGeneratedFingerprint = loonFingerprint(config);
      output.value = loonConfig;
      const preview = document.getElementById("preview-drawer");
      if (preview) preview.open = true;
      importLoonButton.disabled = false;
      saveLoonSelections();
      status.textContent = "Loon 配置已生成。下一步点击「一键导入 Loon」或下载 .lcf。";
    } catch (e) {
      invalidateLoonGeneration();
      status.textContent = e.message;
    }
  }

  async function importLoon() {
    const config = getLoonConfigFromUi();
    const error = validateLoonConfig(config);
    if (error) { status.textContent = error; return; }

    if (!loonConfig || loonGeneratedFingerprint !== loonFingerprint(config)) {
      invalidateLoonGeneration();
      status.textContent = "当前选择与已生成配置不一致，请先重新生成 Loon 配置";
      return;
    }

    importLoonButton.disabled = true;
    status.textContent = "正在准备 Loon 配置导入链接…";

    try {
      const { office_ssids_invalid: _ignoredSsidErr, ...payload } = config;
      const response = await fetch(LOON_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      let data = {};
      try { data = await response.json(); } catch (_) {}
      if (!response.ok) throw new Error(data.error || `后端请求失败 (${response.status})`);
      if (!validUrl(data.config_url || "")) throw new Error("后端未返回有效 Loon 配置地址");

      status.textContent = "正在打开 Loon 配置导入。导入完成后再添加节点资源。";
      window.location.href = LOON_IMPORT_BASE + encodeURIComponent(data.config_url);
    } catch (e) {
      status.textContent = `Loon 导入准备失败：${e.message}`;
    } finally {
      importLoonButton.disabled = false;
    }
  }

  async function copyText(text, ok) {
    if (!text) { status.textContent = "当前没有可复制的内容"; return; }
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = ok;
    } catch (_) {
      const temp = document.createElement("textarea");
      temp.value = text;
      temp.style.position = "fixed";
      temp.style.opacity = "0";
      document.body.appendChild(temp);
      temp.focus(); temp.select(); document.execCommand("copy"); temp.remove();
      status.textContent = ok;
    }
  }

  function downloadText(text, filename) {
    if (!text) { status.textContent = "当前没有可下载的配置"; return; }
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function importClashClient() {
    if (!currentSubscriptionUrl) { status.textContent = "请先生成订阅链接"; return; }
    status.textContent = "正在唤起 Mihomo / Clash 客户端…";
    window.location.href = `clash://install-config?url=${encodeURIComponent(currentSubscriptionUrl)}&name=${encodeURIComponent(getProfileName())}`;
  }

  const profileNameInput = document.getElementById("profile-name");
  profileNameInput.value = normalizeProfileName(localStorage.getItem(PROFILE_NAME_KEY));
  profileNameInput.addEventListener("input", () => {
    localStorage.setItem(PROFILE_NAME_KEY, getProfileName());
    currentSubscriptionUrl = "";
    subscriptionUrlInput.value = "";
    copySubscriptionButton.disabled = true;
    importClashButton.disabled = true;
    invalidateLoonGeneration("配置名称已变更，请重新生成订阅或配置");
  });

  renderRegionOptions();
  renderLoonRegionOptions();
  upgradeFlagImages();
  restoreSelections();
  restoreLoonSelections();
  syncSourceUi();
  syncLoonSourceUi(false);
  loadAssets();

  document.getElementById("generate").addEventListener("click", generateMihomo);
  document.getElementById("copy").addEventListener("click", () => copyText(output.value, "YAML 已复制"));
  document.getElementById("download").addEventListener("click", () => downloadText(output.value, getProfileName() + ".yaml"));
  createSubscriptionButton.addEventListener("click", createSubscription);
  copySubscriptionButton.addEventListener("click", () => copyText(currentSubscriptionUrl, "订阅链接已复制"));
  importClashButton.addEventListener("click", importClashClient);

  document.getElementById("generate-loon").addEventListener("click", generateLoon);
  importLoonButton.addEventListener("click", importLoon);
  document.getElementById("copy-loon").addEventListener("click", () => copyText(loonConfig, "Loon 配置已复制"));
  document.getElementById("download-loon").addEventListener("click", () => downloadText(loonConfig, getProfileName() + ".lcf"));
  for (const key of SOURCE_ORDER) {
    const meta = SOURCE_META[key];
    document.getElementById(meta.addId)?.addEventListener("click", () => {
      const show = document.getElementById("show-urls")?.checked === true;
      const input = appendMultiUrlRow(meta.listId, meta.inputClass, meta.removeClass, meta.placeholder, show);
      if (input) {
        input.disabled = !document.getElementById(meta.enableId)?.checked;
        input.focus();
      }
    });
    bindMultiUrlPaste(meta.listId, meta.inputClass, meta.removeClass, meta.placeholder, "show-urls");
  }
  document.getElementById("add-loon-self-url")?.addEventListener("click", () => {
    const show = document.getElementById("show-loon-self-urls")?.checked === true;
    const input = appendMultiUrlRow("loon-self-url-list", "loon-self-url-input", "remove-loon-self-url", "粘贴另一条 3x-ui 通用订阅链接", show);
    if (input) {
      resetLoonSelfSubResult();
      input.focus();
    }
  });
  bindMultiUrlPaste("loon-self-url-list", "loon-self-url-input", "remove-loon-self-url", "粘贴另一条 3x-ui 通用订阅链接", "show-loon-self-urls", resetLoonSelfSubResult);
  createLoonSelfSubButton?.addEventListener("click", createLoonSelfSubscription);
  copyLoonSelfSubButton?.addEventListener("click", () => copyText(currentLoonSelfSubUrl, "聚合订阅链接已复制"));
  document.getElementById("fill-mihomo-self-from-agg")?.addEventListener("click", () => {
    if (!currentLoonSelfSubUrl) return;
    const enableSelf = document.getElementById("enable-self");
    if (enableSelf) enableSelf.checked = true;
    const selfList = document.getElementById("self-url-list");
    if (selfList) {
      const rows = [...selfList.querySelectorAll(".multi-url-row")];
      rows.slice(1).forEach(r => r.remove());
    }
    const selfUrlInput = document.getElementById("self-url");
    if (selfUrlInput) selfUrlInput.value = currentLoonSelfSubUrl;
    syncSourceUi();
    status.textContent = "已将聚合订阅填入上方「自建」框";
  });

  function updateModeBadges() {
    for (const prefix of ["", "loon-"]) {
      for (const key of ["daily", "backup", "ai", "emby"]) {
        const badge = document.getElementById(`mode-badge-${prefix}${key}`);
        if (!badge) continue;
        const auto = document.getElementById(`${prefix}auto-${key}`)?.checked === true;
        const fb = document.getElementById(`${prefix}fallback-${key}`)?.checked === true;
        badge.classList.remove("is-auto", "is-fallback");
        if (auto) {
          badge.textContent = "当前：自动测速";
          badge.classList.add("is-auto");
        } else if (fb) {
          badge.textContent = "当前：故障转移";
          badge.classList.add("is-fallback");
        } else {
          badge.textContent = "当前：手动选择";
        }
      }
    }
  }

  function bindGroupModeSwitches(prefix = "") {
    for (const key of ["daily", "backup", "ai", "emby"]) {
      for (const mode of ["auto", "fallback"]) {
        const input = document.getElementById(prefix + mode + "-" + key);
        input.addEventListener("change", () => {
          if (input.checked) document.getElementById(prefix + (mode === "auto" ? "fallback" : "auto") + "-" + key).checked = false;
          if (typeof updateModeBadges === "function") updateModeBadges();
          if (!prefix) {
            currentSubscriptionUrl = "";
            subscriptionUrlInput.value = "";
            copySubscriptionButton.disabled = true;
            importClashButton.disabled = true;
          }
        });
      }
    }
  }
  bindGroupModeSwitches();
  bindGroupModeSwitches("loon-");
  updateModeBadges();
  updateRegionDrawerBadges();
  document.getElementById("mihomo-core-mode")?.addEventListener("change", () => {
    currentSubscriptionUrl = "";
    subscriptionUrlInput.value = "";
    copySubscriptionButton.disabled = true;
    importClashButton.disabled = true;
    window.saveSelections();
  });
  document.getElementById("ai-isp-only")?.addEventListener("change", () => {
    currentSubscriptionUrl = "";
    subscriptionUrlInput.value = "";
    copySubscriptionButton.disabled = true;
    importClashButton.disabled = true;
    window.saveSelections();
  });
  document.getElementById("loon-ai-isp-only")?.addEventListener("change", () => {
    saveLoonSelections();
    invalidateLoonGeneration("Loon AI 静态 IP 分流已变更，请重新生成配置");
  });

  document.querySelectorAll(".loon-enabled-source").forEach(el => el.addEventListener("change", () => syncLoonSourceUi(true)));
  document.querySelectorAll(".loon-daily-source,.loon-daily-region,.loon-ai-source,.loon-emby-source").forEach(el => el.addEventListener("change", () => {
    saveLoonSelections();
    invalidateLoonGeneration("Loon 选择已变更，请重新生成配置");
  }));
  document.querySelectorAll("#loon-auto-backup,#loon-auto-daily,#loon-auto-ai,#loon-auto-emby,#loon-fallback-backup,#loon-fallback-daily,#loon-fallback-ai,#loon-fallback-emby").forEach(el => el.addEventListener("change", () => {
    saveLoonSelections();
    invalidateLoonGeneration("Loon 节点选择方式已变更，请重新生成配置");
  }));
  document.getElementById("loon-select-all-regions").addEventListener("click", () => {
    document.querySelectorAll(".loon-daily-region").forEach(el => { el.checked = CORE_REGIONS.includes(el.dataset.region); });
    updateRegionDrawerBadges();
    saveLoonSelections();
    invalidateLoonGeneration("Loon 地区选择已变更，请重新生成配置");
  });
  document.getElementById("loon-clear-regions").addEventListener("click", () => {
    document.querySelectorAll(".loon-daily-region").forEach(el => { el.checked = false; });
    updateRegionDrawerBadges();
    saveLoonSelections();
    invalidateLoonGeneration("Loon 地区选择已变更，请重新生成配置");
  });

  document.getElementById("show-urls").addEventListener("change", e => {
    const t = e.target.checked ? "text" : "password";
    for (const key of SOURCE_ORDER) {
      document.querySelectorAll(`.${SOURCE_META[key].inputClass}`).forEach(el => { el.type = t; });
    }
  });
  document.getElementById("show-loon-self-urls")?.addEventListener("change", e => {
    const t = e.target.checked ? "text" : "password";
    document.querySelectorAll(".loon-self-url-input").forEach(el => { el.type = t; });
  });
  document.getElementById("show-emby-target").addEventListener("change", e => {
    document.getElementById("emby-target").type = e.target.checked ? "text" : "password";
  });
  document.getElementById("show-plex-origin-ip").addEventListener("change", e => {
    document.getElementById("plex-origin-ip").type = e.target.checked ? "text" : "password";
  });
  document.getElementById("show-loon-emby-target").addEventListener("change", e => {
    document.getElementById("loon-emby-target").type = e.target.checked ? "text" : "password";
  });
  document.getElementById("show-loon-plex-origin-ip").addEventListener("change", e => {
    document.getElementById("loon-plex-origin-ip").type = e.target.checked ? "text" : "password";
  });
  document.getElementById("show-loon-office-ssids")?.addEventListener("change", e => {
    document.getElementById("loon-office-ssids").type = e.target.checked ? "text" : "password";
  });
  document.getElementById("loon-emby-target").addEventListener("input", () => {
    invalidateLoonGeneration("Loon Emby 线路已变更，请重新生成配置");
  });
  document.getElementById("loon-plex-domain").addEventListener("input", () => {
    invalidateLoonGeneration("Loon Plex 固定解析已变更，请重新生成配置");
  });
  document.getElementById("loon-plex-origin-ip").addEventListener("input", () => {
    invalidateLoonGeneration("Loon Plex 固定解析已变更，请重新生成配置");
  });
  document.getElementById("loon-office-ssids")?.addEventListener("input", () => {
    invalidateLoonGeneration("Loon 公司 Wi-Fi 设置已变更，请重新生成配置");
  });
  for (const key of SOURCE_ORDER) document.getElementById(SOURCE_META[key].enableId).addEventListener("change", syncSourceUi);
  document.querySelectorAll(".daily-source,.daily-region,.ai-source,.emby-source").forEach(el => el.addEventListener("change", () => {
    updateRegionDrawerBadges();
    window.saveSelections();
  }));
  document.querySelectorAll(".loon-daily-region").forEach(el => el.addEventListener("change", () => {
    updateRegionDrawerBadges();
  }));
  document.querySelectorAll("#auto-backup,#auto-daily,#auto-ai,#auto-emby,#fallback-backup,#fallback-daily,#fallback-ai,#fallback-emby").forEach(el => el.addEventListener("change", () => window.saveSelections()));
  document.getElementById("select-all-regions").addEventListener("click", () => {
    document.querySelectorAll(".daily-region").forEach(el => { el.checked = CORE_REGIONS.includes(el.dataset.region); });
    updateRegionDrawerBadges();
    saveSelections();
  });
  document.getElementById("clear-regions").addEventListener("click", () => {
    document.querySelectorAll(".daily-region").forEach(el => { el.checked = false; });
    updateRegionDrawerBadges();
    saveSelections();
  });

  function placeAggDrawer(isMihomo) {
    const drawer = document.getElementById("self-agg-drawer");
    const slot = document.getElementById(isMihomo ? "mihomo-agg-slot" : "loon-agg-slot");
    const fillBtn = document.getElementById("fill-mihomo-self-from-agg");
    if (drawer && slot && drawer.parentElement !== slot) {
      slot.appendChild(drawer);
    }
    if (drawer) drawer.open = !isMihomo;
    if (fillBtn) fillBtn.classList.toggle("hidden", !isMihomo);
  }
  placeAggDrawer(true);

  document.querySelectorAll(".tab").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach(x => x.classList.remove("active"));
      btn.classList.add("active");
      const isMihomo = btn.dataset.tab === "mihomo";
      document.getElementById("mihomo-panel").classList.toggle("hidden", !isMihomo);
      document.getElementById("loon-panel").classList.toggle("hidden", isMihomo);
      placeAggDrawer(isMihomo);
      output.value = "";
      const preview = document.getElementById("preview-drawer");
      if (preview) preview.open = false;
      status.textContent = isMihomo ? "Mihomo / Clash" : "Loon";
    });
  });
