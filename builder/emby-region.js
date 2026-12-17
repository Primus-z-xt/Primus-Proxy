(() => {
  const EMBY_REGION_DEFAULT = "";
  const NON_JP_EMBY_REGIONS = ["HK", "TW", "SG", "US"];

  function renderEmbyRegionOptions(rootId, className, defaultCode = EMBY_REGION_DEFAULT) {
    renderRegionPicker(rootId, className, { includeJpWarn: true });
    if (defaultCode) {
      document.querySelectorAll(`.${className}`).forEach(el => {
        el.checked = el.dataset.region === defaultCode;
      });
    }
  }

  function embyRegions(selector) {
    return selectedValues(selector, "region");
  }

  renderEmbyRegionOptions("emby-region-options", "emby-region");
  renderEmbyRegionOptions("loon-emby-region-options", "loon-emby-region");
  upgradeFlagImages();

  const baseGetConfigFromUi = window.getConfigFromUi;
  const baseGetLoonConfigFromUi = window.getLoonConfigFromUi;
  const baseRestoreSelections = window.restoreSelections;
  const baseRestoreLoonSelections = window.restoreLoonSelections;
  const baseLoonFingerprint = window.loonFingerprint;

  window.getConfigFromUi = function () {
    const config = baseGetConfigFromUi();
    const excludeJp = document.getElementById("emby-exclude-jp")?.checked === true;
    config.emby = {
      ...config.emby,
      regions: embyRegions(".emby-region"),
      ...(excludeJp ? { exclude_jp: true } : {})
    };
    return config;
  };

  window.saveSelections = function () {
    const config = window.getConfigFromUi();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      enabled: Object.fromEntries(SOURCE_ORDER.map(key => [key, config.sources[key].enabled])),
      daily_sources: config.daily_sources,
      daily_regions: config.daily_regions,
      ai_sources: config.ai_sources,
      emby_sources: config.emby.sources,
      emby_regions: config.emby.regions,
      emby_exclude_jp: config.emby.exclude_jp === true,
      fallback: config.fallback,
      auto_select: config.auto_select,
      core_mode: config.core_mode || "auto",
      ai_isp_only: config.ai_isp_only === true
    }));
  };

  window.restoreSelections = function () {
    baseRestoreSelections();
    let saved;
    try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); } catch (_) { return; }
    if (Array.isArray(saved?.emby_regions)) {
      document.querySelectorAll(".emby-region").forEach(el => { el.checked = saved.emby_regions.includes(el.dataset.region); });
    }
    const excludeJpEl = document.getElementById("emby-exclude-jp");
    if (excludeJpEl) excludeJpEl.checked = saved?.emby_exclude_jp === true;
  };

  window.getLoonConfigFromUi = function () {
    const config = baseGetLoonConfigFromUi();
    const excludeJp = document.getElementById("loon-emby-exclude-jp")?.checked === true;
    config.emby = {
      ...config.emby,
      regions: embyRegions(".loon-emby-region"),
      ...(excludeJp ? { exclude_jp: true } : {})
    };
    return config;
  };

  window.loonFingerprint = function (config) {
    const base = JSON.parse(baseLoonFingerprint(config));
    base.emby = {
      ...(base.emby || {}),
      regions: config.emby.regions,
      ...(config.emby.exclude_jp ? { exclude_jp: true } : {})
    };
    return JSON.stringify(base);
  };

  window.saveLoonSelections = function () {
    const config = window.getLoonConfigFromUi();
    localStorage.setItem(LOON_STORAGE_KEY, JSON.stringify({
      enabled_sources: config.enabled_sources,
      daily_sources: config.daily_sources,
      daily_regions: config.daily_regions,
      ai_sources: config.ai_sources,
      emby_sources: config.emby.sources,
      emby_regions: config.emby.regions,
      emby_exclude_jp: config.emby.exclude_jp === true,
      fallback: config.fallback,
      auto_select: config.auto_select,
      ai_isp_only: config.ai_isp_only === true
    }));
  };

  window.restoreLoonSelections = function () {
    baseRestoreLoonSelections();
    let saved;
    try { saved = JSON.parse(localStorage.getItem(LOON_STORAGE_KEY) || "null"); } catch (_) { return; }
    if (Array.isArray(saved?.emby_regions)) {
      document.querySelectorAll(".loon-emby-region").forEach(el => { el.checked = saved.emby_regions.includes(el.dataset.region); });
    }
    const excludeJpEl = document.getElementById("loon-emby-exclude-jp");
    if (excludeJpEl) excludeJpEl.checked = saved?.emby_exclude_jp === true;
  };

  // app.js already ran its initial restore before this file. Apply persisted Emby regions now.
  window.restoreSelections();
  window.restoreLoonSelections();
  if (typeof updateModeBadges === "function") updateModeBadges();
  if (typeof updateRegionDrawerBadges === "function") updateRegionDrawerBadges();
  window.saveSelections();
  window.saveLoonSelections();

  document.querySelectorAll(".emby-region").forEach(el => el.addEventListener("change", () => {
    if (typeof updateRegionDrawerBadges === "function") updateRegionDrawerBadges();
    window.saveSelections();
  }));
  document.getElementById("emby-exclude-jp")?.addEventListener("change", () => window.saveSelections());
  document.getElementById("emby-non-jp-regions")?.addEventListener("click", () => {
    document.querySelectorAll(".emby-region").forEach(el => { el.checked = NON_JP_EMBY_REGIONS.includes(el.dataset.region); });
    const excludeJpEl = document.getElementById("emby-exclude-jp");
    if (excludeJpEl) excludeJpEl.checked = true;
    if (typeof updateRegionDrawerBadges === "function") updateRegionDrawerBadges();
    window.saveSelections();
  });
  document.getElementById("emby-clear-regions")?.addEventListener("click", () => {
    document.querySelectorAll(".emby-region").forEach(el => { el.checked = false; });
    if (typeof updateRegionDrawerBadges === "function") updateRegionDrawerBadges();
    window.saveSelections();
  });

  document.querySelectorAll(".loon-emby-region").forEach(el => el.addEventListener("change", () => {
    if (typeof updateRegionDrawerBadges === "function") updateRegionDrawerBadges();
    window.saveLoonSelections();
    invalidateLoonGeneration("Loon Emby 地区选择已变更，请重新生成配置");
  }));
  document.getElementById("loon-emby-exclude-jp")?.addEventListener("change", () => {
    window.saveLoonSelections();
    invalidateLoonGeneration("Loon Emby 排除日本设置已变更，请重新生成配置");
  });
  document.getElementById("loon-emby-non-jp-regions")?.addEventListener("click", () => {
    document.querySelectorAll(".loon-emby-region").forEach(el => { el.checked = NON_JP_EMBY_REGIONS.includes(el.dataset.region); });
    const excludeJpEl = document.getElementById("loon-emby-exclude-jp");
    if (excludeJpEl) excludeJpEl.checked = true;
    if (typeof updateRegionDrawerBadges === "function") updateRegionDrawerBadges();
    window.saveLoonSelections();
    invalidateLoonGeneration("Loon Emby 地区选择已变更，请重新生成配置");
  });
  document.getElementById("loon-emby-clear-regions")?.addEventListener("click", () => {
    document.querySelectorAll(".loon-emby-region").forEach(el => { el.checked = false; });
    if (typeof updateRegionDrawerBadges === "function") updateRegionDrawerBadges();
    window.saveLoonSelections();
    invalidateLoonGeneration("Loon Emby 地区选择已变更，请重新生成配置");
  });
})();
