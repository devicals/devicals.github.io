const supabaseClient = window.Devicals.getSupabase();

const DEFAULT_EXPANDED_FOLDERS = ['Index', 'Content', 'Other_Stuff', 'System'];
const COMMITS_API_URL = "https://devicals-commits.3rr0r-d3v.workers.dev";
const COMMITS_CACHE_TTL = 5 * 60 * 1000;
const VALID_BG_MODES = ['particles', 'static', 'starfield', 'matrix', 'constellation', 'aurora', 'none'];
const VALID_FILTERS = ['none', 'scanlines', 'phosphor-bloom', 'vhs', 'noir', 'sepia', 'invert'];
const VALID_EFFECTS = [
    'none', 'auto',
    'stardust', 'shooting-stars', 'embers', 'rain', 'sakura-petals',
    'pride-sparkles', 'pride-confetti',
    'snow', 'christmas', 'halloween', 'easter', 'newyears'
];
const PRESET_TOGGLE_STORAGE_KEY = 'preset-toggle-config';
const SESSION_STORAGE_KEY = 'custom_auth_session';

const SITE_DEFAULT_PRESET = {
    theme: 'primary',
    bg_effect: 'particles',
    site_effect: 'none',
    screen_filter: 'none',
    font: 'default'
};

let currentUser = null;
let currentProfile = null;
let navData = { children: [] };
let flatNodes = [];
let commitPage = 1;
let commitsLoadedPage = 0;
let expandedFolders = (() => {
    try {
        const raw = localStorage.getItem('expandedFolders');
        const parsed = raw ? JSON.parse(raw) : [];
        const list = Array.isArray(parsed) ? parsed : [];
        if (!localStorage.getItem('expandedFoldersDefaulted')) {
            DEFAULT_EXPANDED_FOLDERS.forEach(f => {
                if (!list.includes(f)) list.push(f);
            });
            localStorage.setItem('expandedFolders', JSON.stringify(list));
            localStorage.setItem('expandedFoldersDefaulted', '1');
        }
        return list;
    } catch (e) {
        return [...DEFAULT_EXPANDED_FOLDERS];
    }
})();
let authModalState = 'login';
let activeSettingsTab = 'appearance';
let showChangePassForm = false;
let authVerifiedWithServer = false;
let authSyncStatus = 'local';
let authCheckInFlight = false;
let prevIndicatorLeft = null;
let indicatorSwapTimer = null;
let activeRouteToken = 0;
let validRouteHistory = [];
let cmdPaletteIndex = 0;
let cmdPaletteItems = [];
let isRecordingPresetKeybind = false;
let editingPresetNumber = 1;
let presetSelectorsInitialized = false;

function normalizeBgEffect(val) {
    return VALID_BG_MODES.indexOf(val) !== -1 ? val : 'particles';
}

function normalizeFilter(val) {
    return VALID_FILTERS.indexOf(val) !== -1 ? val : 'none';
}

function normalizeSiteEffect(val) {
    return VALID_EFFECTS.indexOf(val) !== -1 ? val : 'none';
}

function getCurrentAppearanceState() {
    return {
        theme: localStorage.getItem('theme') || 'primary',
        bg_effect: normalizeBgEffect(localStorage.getItem('bg-effect')),
        site_effect: normalizeSiteEffect(localStorage.getItem('site-effect')),
        screen_filter: normalizeFilter(localStorage.getItem('screen-filter')),
        font: localStorage.getItem('site-font') || 'default'
    };
}

function arePresetsEqual(a, b) {
    if (!a || !b) return false;
    return a.theme === b.theme &&
        normalizeBgEffect(a.bg_effect) === normalizeBgEffect(b.bg_effect) &&
        normalizeSiteEffect(a.site_effect) === normalizeSiteEffect(b.site_effect) &&
        normalizeFilter(a.screen_filter) === normalizeFilter(b.screen_filter) &&
        (a.font || 'default') === (b.font || 'default');
}

function normalizeSinglePreset(raw, fallback) {
    const src = raw && typeof raw === 'object' ? raw : {};
    return {
        theme: typeof src.theme === 'string' && src.theme.trim() ? src.theme.trim() : fallback.theme,
        bg_effect: normalizeBgEffect(src.bg_effect || fallback.bg_effect),
        site_effect: normalizeSiteEffect(src.site_effect || fallback.site_effect),
        screen_filter: normalizeFilter(src.screen_filter || fallback.screen_filter),
        font: typeof src.font === 'string' && src.font.trim() ? src.font.trim() : fallback.font
    };
}

function normalizePresetToggleConfig(raw, fallbackP1) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const presetsObj = src.presets && typeof src.presets === 'object' ? src.presets : {};
    const rawKey = typeof src.keybind === 'string' && src.keybind.trim() ? src.keybind.trim().toLowerCase() : 'x';
    const rawLast = Number(src.lastPreset);
    const p1Fallback = fallbackP1 || getCurrentAppearanceState();
    const rawP1 = presetsObj[1] || presetsObj['1'];
    const rawP2 = presetsObj[2] || presetsObj['2'];
    const isLegacyDefaultP2 = Number(src.v || 0) < 2 &&
        rawP2 &&
        rawP2.dark_mode === false &&
        rawP2.theme === 'primary' &&
        rawP2.bg_effect === 'static' &&
        (rawP2.screen_filter || 'none') === 'none' &&
        (rawP2.font || 'default') === 'default';
    const p1Follow = rawP1 && rawP1.follow_last_used !== undefined && rawP1.follow_last_used !== null
        ? (rawP1.follow_last_used !== false && rawP1.follow_last_used !== 'false')
        : true;
    return {
        v: 2,
        enabled: src.enabled !== undefined && src.enabled !== null ? (src.enabled !== false && src.enabled !== 'false') : true,
        keybind: rawKey,
        lastPreset: (rawLast === 1 || rawLast === 2) ? rawLast : 0,
        presets: {
            1: {
                ...normalizeSinglePreset(rawP1, p1Fallback),
                follow_last_used: p1Follow
            },
            2: normalizeSinglePreset(isLegacyDefaultP2 ? null : rawP2, SITE_DEFAULT_PRESET)
        }
    };
}

function getPresetToggleConfig() {
    try {
        const raw = localStorage.getItem(PRESET_TOGGLE_STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            const normalized = normalizePresetToggleConfig(parsed);
            if (Number(parsed?.v || 0) < 2) {
                localStorage.setItem(PRESET_TOGGLE_STORAGE_KEY, JSON.stringify(normalized));
            }
            return normalized;
        }
    } catch (e) {}
    const fresh = normalizePresetToggleConfig(null, getCurrentAppearanceState());
    try { localStorage.setItem(PRESET_TOGGLE_STORAGE_KEY, JSON.stringify(fresh)); } catch (e) {}
    return fresh;
}

function savePresetToggleConfig(cfg, shouldSync = true) {
    const normalized = normalizePresetToggleConfig(cfg);
    try { localStorage.setItem(PRESET_TOGGLE_STORAGE_KEY, JSON.stringify(normalized)); } catch (e) {}
    updatePresetToggleUI();
    if (shouldSync) syncSettingsToServer();
    return normalized;
}

function syncLastUsedIntoPreset1(shouldPersist = true) {
    const cfg = getPresetToggleConfig();
    if (!cfg.presets[1].follow_last_used) return cfg;
    const cur = getCurrentAppearanceState();
    if (!arePresetsEqual(cur, cfg.presets[2]) && !arePresetsEqual(cur, cfg.presets[1])) {
        cfg.presets[1] = {
            ...cur,
            follow_last_used: true
        };
        if (shouldPersist) {
            try { localStorage.setItem(PRESET_TOGGLE_STORAGE_KEY, JSON.stringify(cfg)); } catch (e) {}
        }
    }
    return cfg;
}

function isCurrentMatchingPreset(preset) {
    return arePresetsEqual(getCurrentAppearanceState(), preset);
}

function getNextToggleTarget(cfg) {
    const onP1 = isCurrentMatchingPreset(cfg.presets[1]);
    const onP2 = isCurrentMatchingPreset(cfg.presets[2]);
    if (onP1 && !onP2) return 2;
    if (onP2 && !onP1) return 1;
    return cfg.lastPreset === 1 ? 2 : 1;
}

function getOptionLabel(selectId, value) {
    const sel = document.getElementById(selectId);
    if (sel) {
        for (let i = 0; i < sel.options.length; i++) {
            if (sel.options[i].value === value) return sel.options[i].textContent;
        }
    }
    return value;
}

function formatPresetSummary(preset) {
    const themeLabel = getOptionLabel('theme-selector', preset.theme);
    const bgLabel = getOptionLabel('bg-effect-selector', preset.bg_effect);
    const parts = [themeLabel, bgLabel];
    if (preset.site_effect && preset.site_effect !== 'none') {
        parts.push(getOptionLabel('effect-selector', preset.site_effect));
    }
    if (preset.screen_filter && preset.screen_filter !== 'none') {
        parts.push(getOptionLabel('filter-selector', preset.screen_filter));
    }
    if (preset.font && preset.font !== 'default') {
        parts.push(preset.font);
    }
    return parts.join(' · ');
}

function updatePresetToggleUI() {
    const cfg = getPresetToggleConfig();
    const enabledEl = document.getElementById('preset-toggle-enabled');
    if (enabledEl) enabledEl.checked = cfg.enabled;

    const keyBtn = document.getElementById('preset-keybind-btn');
    if (keyBtn) {
        keyBtn.classList.toggle('is-recording', isRecordingPresetKeybind);
        keyBtn.textContent = isRecordingPresetKeybind ? 'press key...' : `key: ${cfg.keybind}`;
    }

    const onP1 = isCurrentMatchingPreset(cfg.presets[1]);
    const onP2 = isCurrentMatchingPreset(cfg.presets[2]);
    const nextTarget = getNextToggleTarget(cfg);

    [1, 2].forEach(num => {
        const card = document.getElementById(`preset-card-${num}`);
        const badge = document.getElementById(`preset-badge-${num}`);
        const summary = document.getElementById(`preset-summary-${num}`);
        const isActive = num === 1 ? (onP1 && !(onP2 && cfg.lastPreset === 2)) : (onP2 && !(onP1 && cfg.lastPreset !== 2));
        if (card) card.classList.toggle('is-active', isActive);
        if (badge) {
            if (isActive) {
                badge.textContent = 'active';
                badge.style.display = 'inline-flex';
            } else if (cfg.enabled && nextTarget === num) {
                badge.textContent = 'next';
                badge.style.display = 'inline-flex';
            } else {
                badge.style.display = 'none';
            }
        }
        if (summary) {
            const summaryText = window.escapeAttr(formatPresetSummary(cfg.presets[num]));
            if (num === 1 && cfg.presets[1].follow_last_used) {
                summary.innerHTML = `<span class="preset-card-mode">last used theme</span> · ${summaryText}`;
            } else {
                summary.textContent = formatPresetSummary(cfg.presets[num]);
            }
        }
    });
}

function stopRecordingPresetKeybind() {
    if (!isRecordingPresetKeybind) return;
    isRecordingPresetKeybind = false;
    updatePresetToggleUI();
}

window.resetPresetKeybind = function () {
    stopRecordingPresetKeybind();
    const cfg = getPresetToggleConfig();
    cfg.keybind = 'x';
    savePresetToggleConfig(cfg, true);
};

window.switchSettingsTab = function (tab) {
    const valid = ['appearance', 'presets', 'account'];
    const next = valid.includes(tab) ? tab : 'appearance';
    if (next !== 'presets') stopRecordingPresetKeybind();
    activeSettingsTab = next;

    document.querySelectorAll('.settings-tab-btn[data-settings-tab]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.settingsTab === next);
    });
    valid.forEach(key => {
        const panel = document.getElementById(`settings-panel-${key}`);
        if (panel) panel.classList.toggle('is-active', key === next);
    });

    if (next === 'appearance') {
        updateDarkModeUI();
        updateSeasonalThemeStatus();
    } else if (next === 'presets') {
        updatePresetToggleUI();
    } else if (next === 'account') {
        renderAuthModal();
    }
};

window.openSettingsModal = function (tab) {
    const modal = document.getElementById('settings-modal');
    if (!modal) return;
    updateDarkModeUI();
    updateSeasonalThemeStatus();
    updatePresetToggleUI();
    updateAuthStatusIndicators();
    window.switchSettingsTab(tab || activeSettingsTab || 'appearance');
    modal.style.display = 'flex';
};

window.closeSettingsModal = function () {
    stopRecordingPresetKeybind();
    const modal = document.getElementById('settings-modal');
    if (modal) modal.style.display = 'none';
};

function updateDarkModeUI() {
    const isDark = localStorage.getItem('dark-mode') !== 'false';
    const darkBtn = document.getElementById('mode-dark-btn');
    const lightBtn = document.getElementById('mode-light-btn');
    if (darkBtn) darkBtn.classList.toggle('is-active', isDark);
    if (lightBtn) lightBtn.classList.toggle('is-active', !isDark);
}

window.setDarkMode = function (isDark) {
    localStorage.setItem('dark-mode', isDark ? 'true' : 'false');
    updateDarkModeUI();
    applyActiveTheme();
    syncSettingsToServer();
};

window.resetAppearanceToDefaults = async function () {
    const ok = await window.guiConfirm(
        'reset theme, color mode, background, effects, screen filter, and font back to site defaults?',
        'reset appearance'
    );
    if (!ok) return;

    localStorage.setItem('theme', SITE_DEFAULT_PRESET.theme);
    localStorage.setItem('dark-mode', 'true');
    localStorage.setItem('bg-effect', SITE_DEFAULT_PRESET.bg_effect);
    localStorage.setItem('site-effect', SITE_DEFAULT_PRESET.site_effect);
    localStorage.setItem('screen-filter', SITE_DEFAULT_PRESET.screen_filter);
    localStorage.setItem('site-font', SITE_DEFAULT_PRESET.font);
    localStorage.removeItem('bg-lag-dismissed');
    sessionStorage.removeItem('bg-lag-prompted');
    if (window.DevicalsTheme && window.DevicalsTheme.clearSeasonalOverride) {
        window.DevicalsTheme.clearSeasonalOverride();
    }
    syncLastUsedIntoPreset1(true);
    loadSettingsLocally();
    if (window.setBgEffect) window.setBgEffect(SITE_DEFAULT_PRESET.bg_effect);
    if (window.setSiteEffect) window.setSiteEffect(SITE_DEFAULT_PRESET.site_effect);
    syncSettingsToServer();
};

function initPresetEditorSelectors() {
    if (presetSelectorsInitialized) return;
    const pairs = [
        ['theme-selector', 'preset-theme-selector', 'theme'],
        ['bg-effect-selector', 'preset-bg-selector', 'bg_effect'],
        ['effect-selector', 'preset-effect-selector', 'site_effect'],
        ['filter-selector', 'preset-filter-selector', 'screen_filter'],
        ['font-selector', 'preset-font-selector', 'font']
    ];
    pairs.forEach(([srcId, dstId, field]) => {
        const src = document.getElementById(srcId);
        const dst = document.getElementById(dstId);
        if (!src || !dst) return;
        dst.innerHTML = src.innerHTML;
        dst.onchange = (e) => {
            const cfg = getPresetToggleConfig();
            if (editingPresetNumber === 1 && cfg.presets[1].follow_last_used) return;
            let val = e.target.value;
            if (field === 'bg_effect') val = normalizeBgEffect(val);
            if (field === 'site_effect') val = normalizeSiteEffect(val);
            if (field === 'screen_filter') val = normalizeFilter(val);
            cfg.presets[editingPresetNumber][field] = val;
            savePresetToggleConfig(cfg, true);
        };
    });

    const followToggle = document.getElementById('preset-follow-last-toggle');
    if (followToggle) {
        followToggle.onchange = (e) => {
            const cfg = getPresetToggleConfig();
            const isFollow = e.target.checked;
            cfg.presets[1].follow_last_used = isFollow;
            if (isFollow) {
                const cur = getCurrentAppearanceState();
                if (!arePresetsEqual(cur, cfg.presets[2])) {
                    cfg.presets[1] = {
                        ...cur,
                        follow_last_used: true
                    };
                }
            }
            savePresetToggleConfig(cfg, true);
            populatePresetEditorFields(1);
        };
    }

    presetSelectorsInitialized = true;
}

function populatePresetEditorFields(num) {
    initPresetEditorSelectors();
    editingPresetNumber = num === 2 ? 2 : 1;
    const cfg = getPresetToggleConfig();
    const preset = cfg.presets[editingPresetNumber];
    const isFollowMode = editingPresetNumber === 1 && !!preset.follow_last_used;

    const titleEl = document.getElementById('preset-editor-title');
    if (titleEl) titleEl.textContent = `edit preset ${editingPresetNumber}`;

    const tab1 = document.getElementById('preset-tab-1');
    const tab2 = document.getElementById('preset-tab-2');
    if (tab1) tab1.classList.toggle('active', editingPresetNumber === 1);
    if (tab2) tab2.classList.toggle('active', editingPresetNumber === 2);

    const followWrap = document.getElementById('preset-follow-wrap');
    if (followWrap) followWrap.style.display = editingPresetNumber === 1 ? 'block' : 'none';

    const followToggle = document.getElementById('preset-follow-last-toggle');
    if (followToggle) followToggle.checked = !!cfg.presets[1].follow_last_used;

    const customFields = document.getElementById('preset-custom-fields');
    if (customFields) customFields.classList.toggle('is-disabled', isFollowMode);

    const useCurBtn = document.getElementById('preset-use-current-btn');
    if (useCurBtn) useCurBtn.style.display = isFollowMode ? 'none' : 'inline-flex';

    const themeSel = document.getElementById('preset-theme-selector');
    if (themeSel) themeSel.value = preset.theme;

    const bgSel = document.getElementById('preset-bg-selector');
    if (bgSel) bgSel.value = preset.bg_effect;

    const effectSel = document.getElementById('preset-effect-selector');
    if (effectSel) effectSel.value = preset.site_effect;

    const filterSel = document.getElementById('preset-filter-selector');
    if (filterSel) filterSel.value = preset.screen_filter;

    const fontSel = document.getElementById('preset-font-selector');
    if (fontSel) fontSel.value = preset.font;
}

window.openPresetEditor = function (num) {
    stopRecordingPresetKeybind();
    populatePresetEditorFields(num);
    const modal = document.getElementById('preset-editor-modal');
    if (modal) modal.style.display = 'flex';
};

window.closePresetEditor = function () {
    const modal = document.getElementById('preset-editor-modal');
    if (modal) modal.style.display = 'none';
};

window.switchPresetEditorTab = function (num) {
    populatePresetEditorFields(num);
};

window.copyCurrentToEditingPreset = function () {
    const cfg = getPresetToggleConfig();
    if (editingPresetNumber === 1 && cfg.presets[1].follow_last_used) return;
    const cur = getCurrentAppearanceState();
    cfg.presets[editingPresetNumber] = editingPresetNumber === 1
        ? { ...cur, follow_last_used: false }
        : { ...cur };
    savePresetToggleConfig(cfg, true);
    populatePresetEditorFields(editingPresetNumber);
};

window.applyEditingPresetNow = function () {
    window.applyPresetByNumber(editingPresetNumber);
};

function updateAutoOverridesForChosenTheme(chosen) {
    if (!window.DevicalsTheme) return;
    const hEv = window.DevicalsTheme.getActiveHolidayEvent ? window.DevicalsTheme.getActiveHolidayEvent() : null;
    const pEv = window.DevicalsTheme.getActivePrideEvent ? window.DevicalsTheme.getActivePrideEvent() : null;
    if (hEv && window.DevicalsTheme.isHolidayThemesEnabled && window.DevicalsTheme.isHolidayThemesEnabled()) {
        if (chosen !== hEv.theme) window.DevicalsTheme.setSeasonalOverride(hEv);
        else window.DevicalsTheme.clearSeasonalOverride('holiday');
    }
    if (pEv && window.DevicalsTheme.isPrideThemesEnabled && window.DevicalsTheme.isPrideThemesEnabled()) {
        if (chosen !== pEv.theme) window.DevicalsTheme.setSeasonalOverride(pEv);
        else window.DevicalsTheme.clearSeasonalOverride('pride');
    }
}

window.applyPresetByNumber = function (num) {
    const targetNum = num === 2 ? 2 : 1;
    const cfg = getPresetToggleConfig();
    const preset = cfg.presets[targetNum];

    localStorage.setItem('theme', preset.theme);
    localStorage.setItem('bg-effect', normalizeBgEffect(preset.bg_effect));
    localStorage.setItem('site-effect', normalizeSiteEffect(preset.site_effect));
    localStorage.setItem('screen-filter', normalizeFilter(preset.screen_filter));
    localStorage.setItem('site-font', preset.font || 'default');

    updateAutoOverridesForChosenTheme(preset.theme);

    if (preset.bg_effect === 'particles') {
        localStorage.removeItem('bg-lag-dismissed');
        sessionStorage.removeItem('bg-lag-prompted');
    }

    cfg.lastPreset = targetNum;
    try { localStorage.setItem(PRESET_TOGGLE_STORAGE_KEY, JSON.stringify(cfg)); } catch (e) {}

    loadSettingsLocally();
    if (window.setBgEffect) window.setBgEffect(preset.bg_effect);
    if (window.setSiteEffect) window.setSiteEffect(preset.site_effect);
    syncSettingsToServer();
};

function togglePresetViaKeybind() {
    const cfg = getPresetToggleConfig();
    if (!cfg.enabled) return;
    const target = getNextToggleTarget(cfg);
    window.applyPresetByNumber(target);
}

function extractCanonicalKey(e) {
    const raw = e.key || '';
    if (!raw || raw === 'Control' || raw === 'Shift' || raw === 'Alt' || raw === 'Meta' || raw === 'CapsLock' || raw === 'Dead' || raw === 'Unidentified') {
        return null;
    }
    let keyPart = '';
    if (raw === ' ') {
        keyPart = 'space';
    } else if (e.code && /^Key[A-Z]$/.test(e.code)) {
        keyPart = e.code.slice(3).toLowerCase();
    } else {
        keyPart = raw.toLowerCase();
    }
    const parts = [];
    if (e.ctrlKey) parts.push('ctrl');
    if (e.altKey) parts.push('alt');
    if (e.shiftKey) parts.push('shift');
    if (e.metaKey) parts.push('meta');
    parts.push(keyPart);
    return parts.join('+');
}

function isTextInputTarget(target) {
    if (!target) return false;
    if (target.isContentEditable) return true;
    const tag = (target.tagName || '').toUpperCase();
    if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (tag === 'INPUT') {
        const type = (target.type || 'text').toLowerCase();
        return !['checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'color', 'file'].includes(type);
    }
    return false;
}

function recordValidRoute(routeHash) {
    if (!routeHash) return;
    if (validRouteHistory[validRouteHistory.length - 1] !== routeHash) {
        validRouteHistory.push(routeHash);
        if (validRouteHistory.length > 50) validRouteHistory.shift();
    }
}

window.goBackFromNotFound = function () {
    const currentRaw = decodeURIComponent(window.location.hash.substring(1));
    while (validRouteHistory.length && validRouteHistory[validRouteHistory.length - 1] === currentRaw) {
        validRouteHistory.pop();
    }
    if (validRouteHistory.length > 0) {
        window.location.hash = validRouteHistory.pop();
    } else {
        window.location.hash = 'Index/Home';
    }
};

function setIframeUrlNoHistory(iframe, relUrl) {
    const absUrl = new URL(relUrl, window.location.href).href;
    try {
        if (iframe.contentWindow && iframe.contentWindow.location) {
            iframe.contentWindow.location.replace(absUrl);
            return;
        }
    } catch (e) {}
    iframe.src = absUrl;
}

window.isOwner = false;
window.OWNER_EMAIL = '3rr0r.d3v@gmail.com';

marked.use({ breaks: true, gfm: true });

function updateReadingProgressBar(el) {
    const fill = document.getElementById('reading-progress-fill');
    if (!fill) return;
    if (!el) {
        fill.style.width = '0%';
        return;
    }
    const max = el.scrollHeight - el.clientHeight;
    const pct = max > 0 ? Math.min(100, Math.max(0, (el.scrollTop / max) * 100)) : 0;
    fill.style.width = pct + '%';
}

function triggerRouteEnterAnimation(el) {
    if (!el) return;
    el.classList.remove('route-entering');
    void el.offsetWidth;
    el.classList.add('route-entering');
}

function renderNotFoundView(container, routeStr) {
    const safeRoute = window.escapeAttr(routeStr || 'unknown');
    container.style.display = 'flex';
    container.innerHTML = `
        <div class="not-found-wrap">
            <div class="not-found-panel">
                <div class="not-found-titlebar">error 404 // signal lost</div>
                <div class="not-found-code">404</div>
                <div style="font-size:14px; color:var(--fg-main); margin-bottom:6px;">page not found</div>
                <div style="font-size:12px; color:var(--fg-muted);">the requested page does not exist or has been moved.</div>
                <div class="not-found-path">route: #${safeRoute}</div>
                <div style="display:flex; gap:10px; flex-wrap:wrap;">
                    <a href="#Index/Home" class="ui-btn" style="flex:1; width:auto; margin:0; border-color:var(--accent); color:var(--accent) !important;">return home</a>
                    <button type="button" class="ui-btn" style="flex:1; width:auto; margin:0;" onclick="goBackFromNotFound()">go back</button>
                </div>
            </div>
        </div>
    `;
}

function updateNavIndicator() {
    const tree = document.getElementById('nav-tree');
    const indicator = document.getElementById('nav-indicator');
    if (!tree || !indicator) return;

    const active = tree.querySelector('.nav-item.active');
    if (!active || active.offsetParent === null) {
        if (indicatorSwapTimer) {
            clearTimeout(indicatorSwapTimer);
            indicatorSwapTimer = null;
        }
        indicator.style.opacity = '0';
        indicator.style.transform = 'translateX(-8px)';
        prevIndicatorLeft = null;
        return;
    }

    const treeRect = tree.getBoundingClientRect();
    const activeRect = active.getBoundingClientRect();
    const newTop = (activeRect.top - treeRect.top) + tree.scrollTop;
    const newHeight = activeRect.height;
    const newLeft = activeRect.left - treeRect.left;

    if (indicatorSwapTimer) {
        clearTimeout(indicatorSwapTimer);
        indicatorSwapTimer = null;
    }

    if (prevIndicatorLeft === null) {
        indicator.style.transition = 'none';
        indicator.style.top = newTop + 'px';
        indicator.style.height = newHeight + 'px';
        indicator.style.left = newLeft + 'px';
        indicator.style.opacity = '0';
        indicator.style.transform = 'translateX(-8px)';
        void indicator.offsetWidth;
        indicator.style.transition = '';
        indicator.style.opacity = '1';
        indicator.style.transform = 'translateX(0)';
        prevIndicatorLeft = newLeft;
        return;
    }

    if (Math.abs(newLeft - prevIndicatorLeft) < 2) {
        indicator.style.transition = '';
        indicator.style.top = newTop + 'px';
        indicator.style.height = newHeight + 'px';
        indicator.style.left = newLeft + 'px';
        indicator.style.opacity = '1';
        indicator.style.transform = 'translateX(0)';
        prevIndicatorLeft = newLeft;
    } else {
        indicator.style.transition = '';
        indicator.style.opacity = '0';
        indicator.style.transform = 'translateX(-8px)';
        indicatorSwapTimer = setTimeout(() => {
            indicatorSwapTimer = null;
            indicator.style.transition = 'none';
            indicator.style.top = newTop + 'px';
            indicator.style.height = newHeight + 'px';
            indicator.style.left = newLeft + 'px';
            indicator.style.opacity = '0';
            indicator.style.transform = 'translateX(-8px)';
            void indicator.offsetWidth;
            indicator.style.transition = '';
            indicator.style.opacity = '1';
            indicator.style.transform = 'translateX(0)';
            prevIndicatorLeft = newLeft;
        }, 150);
    }
}

async function hashPassword(plainText) {
    if (!plainText) return '';
    const msgUint8 = new TextEncoder().encode(plainText + "_devicals_salt_2026");
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

async function encryptEmail(email) {
    if (!email) return null;
    const text = email.trim().toLowerCase();
    let result = '';
    for (let i = 0; i < text.length; i++) {
        result += String.fromCharCode(text.charCodeAt(i) ^ 42);
    }
    return 'enc_' + btoa(result);
}

async function decryptEmail(enc) {
    if (!enc) return null;
    if (!enc.startsWith('enc_')) return enc;
    try {
        const raw = atob(enc.replace('enc_', ''));
        let result = '';
        for (let i = 0; i < raw.length; i++) {
            result += String.fromCharCode(raw.charCodeAt(i) ^ 42);
        }
        return result;
    } catch (e) {
        return enc;
    }
}

function mergeArrayByNameOrId(serverArr, localArr) {
    const result = Array.isArray(serverArr) ? [...serverArr] : [];
    if (!Array.isArray(localArr)) return result;
    localArr.forEach(localItem => {
        if (!localItem) return;
        const localName = (localItem.name || '').trim().toLowerCase();
        const exists = result.some(item => {
            if (localItem.id && item.id && String(localItem.id) === String(item.id)) return true;
            if (localName && (item.name || '').trim().toLowerCase() === localName) return true;
            return false;
        });
        if (!exists) result.push(localItem);
    });
    return result;
}

function mergeStringArray(serverArr, localArr) {
    const set = new Set();
    const result = [];
    (Array.isArray(serverArr) ? serverArr : []).forEach(x => {
        const str = String(x || '').trim();
        if (str && !set.has(str.toLowerCase())) {
            set.add(str.toLowerCase());
            result.push(str);
        }
    });
    (Array.isArray(localArr) ? localArr : []).forEach(x => {
        const str = String(x || '').trim();
        if (str && !set.has(str.toLowerCase())) {
            set.add(str.toLowerCase());
            result.push(str);
        }
    });
    return result;
}

function safeParseJsonArray(key) {
    try {
        const parsed = JSON.parse(localStorage.getItem(key) || '[]');
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        return [];
    }
}

function getLocalSettingsSnapshot() {
    return {
        theme: localStorage.getItem('theme') || 'primary',
        dark_mode: localStorage.getItem('dark-mode') || 'true',
        bg_effect: normalizeBgEffect(localStorage.getItem('bg-effect')),
        site_effect: normalizeSiteEffect(localStorage.getItem('site-effect')),
        holiday_themes: localStorage.getItem('seasonal-holiday-themes') !== 'false',
        seasonal_themes: localStorage.getItem('seasonal-pride-themes') !== 'false',
        screen_filter: normalizeFilter(localStorage.getItem('screen-filter')),
        font: localStorage.getItem('site-font') || 'default',
        preset_toggle: getPresetToggleConfig(),
        inbox_last_checked: Number(localStorage.getItem('inbox_last_checked_ts') || 0),
        tierlists: safeParseJsonArray('local_tierlists'),
        worldclocks: safeParseJsonArray('user_world_clocks'),
        birthdays: safeParseJsonArray('user_birthdays'),
        events: safeParseJsonArray('user_events'),
        timezones: safeParseJsonArray('user_timezones')
    };
}

function mergeSettingsWithLocal(serverSettings) {
    const s = serverSettings || {};
    const local = getLocalSettingsSnapshot();
    const localInboxTs = Number(localStorage.getItem('inbox_last_checked_ts') || 0);
    const serverInboxTs = Number(s.inbox_last_checked || 0);
    const inboxLastChecked = Math.max(
        Number.isFinite(localInboxTs) ? localInboxTs : 0,
        Number.isFinite(serverInboxTs) ? serverInboxTs : 0
    );

    const rawBg = s.bg_effect || local.bg_effect || 'particles';
    const resolvedDark = s.dark_mode !== undefined && s.dark_mode !== null ? s.dark_mode : local.dark_mode;
    const resolvedTheme = s.theme || local.theme || 'primary';
    const resolvedBg = normalizeBgEffect(rawBg);
    const resolvedEffect = normalizeSiteEffect(s.site_effect || local.site_effect);
    const resolvedFilter = normalizeFilter(s.screen_filter || local.screen_filter);
    const resolvedFont = s.font || local.font || 'default';
    const resolvedAppearance = {
        theme: resolvedTheme,
        bg_effect: resolvedBg,
        site_effect: resolvedEffect,
        screen_filter: resolvedFilter,
        font: resolvedFont
    };

    const mergedPresetToggle = s.preset_toggle
        ? normalizePresetToggleConfig(s.preset_toggle, resolvedAppearance)
        : normalizePresetToggleConfig(local.preset_toggle, resolvedAppearance);

    return {
        theme: resolvedTheme,
        dark_mode: resolvedDark,
        bg_effect: resolvedBg,
        site_effect: resolvedEffect,
        holiday_themes: s.holiday_themes !== undefined && s.holiday_themes !== null
            ? (s.holiday_themes !== false && s.holiday_themes !== 'false')
            : local.holiday_themes,
        seasonal_themes: s.seasonal_themes !== undefined && s.seasonal_themes !== null
            ? (s.seasonal_themes !== false && s.seasonal_themes !== 'false')
            : local.seasonal_themes,
        screen_filter: resolvedFilter,
        font: resolvedFont,
        preset_toggle: mergedPresetToggle,
        inbox_last_checked: inboxLastChecked,
        tierlists: mergeArrayByNameOrId(s.tierlists, local.tierlists),
        worldclocks: mergeStringArray(s.worldclocks, local.worldclocks),
        birthdays: mergeArrayByNameOrId(s.birthdays, local.birthdays),
        events: mergeArrayByNameOrId(s.events, local.events),
        timezones: mergeArrayByNameOrId(s.timezones, local.timezones)
    };
}

function applySettingsToLocalStorage(settings) {
    if (!settings) return;
    try {
        if (settings.theme) localStorage.setItem('theme', settings.theme);
        if (settings.dark_mode !== undefined && settings.dark_mode !== null) localStorage.setItem('dark-mode', String(settings.dark_mode));
        if (settings.bg_effect) localStorage.setItem('bg-effect', normalizeBgEffect(settings.bg_effect));
        if (settings.site_effect) localStorage.setItem('site-effect', normalizeSiteEffect(settings.site_effect));
        if (settings.holiday_themes !== undefined && settings.holiday_themes !== null) {
            localStorage.setItem('seasonal-holiday-themes', settings.holiday_themes ? 'true' : 'false');
        }
        if (settings.seasonal_themes !== undefined && settings.seasonal_themes !== null) {
            localStorage.setItem('seasonal-pride-themes', settings.seasonal_themes ? 'true' : 'false');
        }
        if (settings.screen_filter) localStorage.setItem('screen-filter', normalizeFilter(settings.screen_filter));
        if (settings.font) localStorage.setItem('site-font', settings.font);
        if (settings.preset_toggle) {
            localStorage.setItem(PRESET_TOGGLE_STORAGE_KEY, JSON.stringify(normalizePresetToggleConfig(settings.preset_toggle)));
        }
        if (settings.inbox_last_checked) {
            const cur = Number(localStorage.getItem('inbox_last_checked_ts') || 0);
            const next = Math.max(cur, Number(settings.inbox_last_checked) || 0);
            if (next > 0) localStorage.setItem('inbox_last_checked_ts', String(next));
        }
        if (settings.tierlists) localStorage.setItem('local_tierlists', JSON.stringify(settings.tierlists));
        if (settings.worldclocks) localStorage.setItem('user_world_clocks', JSON.stringify(settings.worldclocks));
        if (settings.birthdays) localStorage.setItem('user_birthdays', JSON.stringify(settings.birthdays));
        if (settings.events) localStorage.setItem('user_events', JSON.stringify(settings.events));
        if (settings.timezones) localStorage.setItem('user_timezones', JSON.stringify(settings.timezones));
    } catch (e) {}
}

function sanitizeSessionForStorage(userObj, includeSettings = true) {
    const clean = {
        id: userObj.id,
        username: userObj.username || '',
        email: userObj.email || null,
        is_owner: userObj.is_owner === true,
        is_admin: userObj.is_admin === true,
        is_banned: userObj.is_banned === true
    };
    if (includeSettings && userObj.settings && typeof userObj.settings === 'object') {
        clean.settings = userObj.settings;
    }
    return clean;
}

function initSynchronousUser() {
    try {
        const sessionStr = localStorage.getItem(SESSION_STORAGE_KEY);
        if (sessionStr) {
            const parsed = JSON.parse(sessionStr);
            if (!parsed || typeof parsed !== 'object' || !parsed.id) {
                localStorage.removeItem(SESSION_STORAGE_KEY);
                return;
            }
            if (parsed.is_banned === true) {
                localStorage.removeItem(SESSION_STORAGE_KEY);
                return;
            }
            const name = (parsed.username || '').trim().toLowerCase();
            const email = (parsed.email || '').trim().toLowerCase();
            if (name === 'error dev' || email === window.OWNER_EMAIL.toLowerCase()) {
                parsed.is_owner = true;
                parsed.is_admin = true;
            }
            currentUser = parsed;
            currentProfile = parsed;
            authSyncStatus = 'cached';
            window.isOwner = parsed.is_owner === true;
            if (window.isOwner) document.body.classList.add('is-owner');
            if (parsed.is_admin || window.isOwner) document.body.classList.add('is-admin');
        }
    } catch (e) {}
}
initSynchronousUser();

window.getUserIdentity = function () {
    let user = currentUser;
    if (!user) {
        try {
            const sessionStr = localStorage.getItem(SESSION_STORAGE_KEY);
            if (sessionStr) {
                const parsed = JSON.parse(sessionStr);
                if (parsed && parsed.id && parsed.is_banned !== true) user = parsed;
            }
        } catch (e) {}
    }
    if (user && user.is_banned === true) {
        return { user: null, profile: null, isOwner: false, isAdmin: false, username: null };
    }
    const name = (user?.username || '').trim().toLowerCase();
    const email = (user?.email || '').trim().toLowerCase();
    const isOwner = user ? (user.is_owner === true || name === 'error dev' || email === window.OWNER_EMAIL.toLowerCase()) : false;
    const isAdmin = user ? (user.is_admin === true || isOwner) : false;
    return {
        user: user,
        profile: user,
        isOwner: isOwner,
        isAdmin: isAdmin,
        username: user ? user.username : null
    };
};

function updateAuthStatusIndicators() {
    const signedIn = !!currentUser;
    const trigger = document.getElementById('settings-trigger');
    const chip = document.getElementById('settings-user-chip');

    if (trigger) {
        trigger.title = signedIn
            ? `settings & account (${currentUser.username || 'signed in'})`
            : 'settings & account';
    }
    if (chip) {
        chip.classList.toggle('is-signed-in', signedIn);
        chip.textContent = signedIn ? (currentUser.username || 'account') : 'guest · sign in';
    }
}

function notifyIframeAuth() {
    const iframe = document.getElementById('iframe-workspace');
    if (iframe && iframe.contentWindow) {
        try {
            if (iframe.contentWindow.onParentAuthChanged) {
                iframe.contentWindow.onParentAuthChanged();
            }
        } catch (e) {}
    }
}

window.getDeviceId = function () {
    let devId = localStorage.getItem('device_id');
    if (!devId) {
        devId = 'dev_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now();
        localStorage.setItem('device_id', devId);
    }
    return devId;
};

window.escapeAttr = function (str) {
    return (str || '').toString()
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
};

window.guiAlert = function (msg, title = "notification") {
    document.getElementById('gui-title').textContent = title;
    document.getElementById('gui-msg').innerHTML = `<div class="markdown-body" style="white-space:normal;">${msg}</div>`;
    document.getElementById('gui-modal').style.display = 'flex';
};

window.closeGuiModal = function () {
    document.getElementById('gui-modal').style.display = 'none';
};

window.guiConfirm = function (msg, title = "confirm action") {
    return new Promise((resolve) => {
        document.getElementById('gui-confirm-title').textContent = title;
        document.getElementById('gui-confirm-msg').textContent = msg;
        const modal = document.getElementById('gui-confirm-modal');
        modal.style.display = 'flex';

        const yesBtn = document.getElementById('gui-confirm-yes');
        const cleanup = () => { modal.style.display = 'none'; yesBtn.onclick = null; };

        yesBtn.onclick = () => { cleanup(); resolve(true); };
        window.closeGuiConfirmModal = () => { cleanup(); resolve(false); };
    });
};

window.guiPrompt = function (msg, defaultValue = "", title = "input required") {
    return new Promise((resolve) => {
        document.getElementById('gui-prompt-title').textContent = title;
        document.getElementById('gui-prompt-msg').textContent = msg;
        const input = document.getElementById('gui-prompt-input');
        input.value = defaultValue;
        const modal = document.getElementById('gui-prompt-modal');
        modal.style.display = 'flex';

        const okBtn = document.getElementById('gui-prompt-ok');
        const cleanup = () => { modal.style.display = 'none'; okBtn.onclick = null; };

        okBtn.onclick = () => { const val = input.value; cleanup(); resolve(val); };
        window.closeGuiPromptModal = () => { cleanup(); resolve(null); };
    });
};

window.guiForm = function (fields, title = "input required") {
    return new Promise((resolve) => {
        document.getElementById('gui-form-title').textContent = title;
        const container = document.getElementById('gui-form-fields');
        container.innerHTML = fields.map(f => `
            <div class="settings-group">
                <label>${window.escapeAttr(f.label || f.key)}</label>
                ${f.type === 'textarea'
                    ? `<textarea id="gf-${f.key}" class="ui-input" rows="${f.rows || 6}" placeholder="${window.escapeAttr(f.placeholder || '')}">${window.escapeAttr(f.value || '')}</textarea>`
                    : `<input type="${f.type === 'password' ? 'password' : 'text'}" id="gf-${f.key}" class="ui-input" placeholder="${window.escapeAttr(f.placeholder || '')}" value="${window.escapeAttr(f.value || '')}">`
                }
            </div>
        `).join('');

        const modal = document.getElementById('gui-form-modal');
        modal.style.display = 'flex';

        const okBtn = document.getElementById('gui-form-ok');
        const cleanup = () => { modal.style.display = 'none'; okBtn.onclick = null; };

        okBtn.onclick = () => {
            const result = {};
            fields.forEach(f => { result[f.key] = document.getElementById(`gf-${f.key}`).value; });
            cleanup();
            resolve(result);
        };
        window.closeGuiFormModal = () => { cleanup(); resolve(null); };
    });
};

window.resolveAuthorsMap = async function (ids) {
    const uniqueIds = [...new Set((ids || []).filter(Boolean))];
    if (!uniqueIds.length) return {};
    try {
        const { data, error } = await supabaseClient.from('profiles').select('id, username, is_owner, is_admin').in('id', uniqueIds);
        if (error) throw error;
        const map = {};
        (data || []).forEach(p => { map[p.id] = p; });
        return map;
    } catch (e) {
        return {};
    }
};

window.authorTagHTML = function (authorProfile) {
    if (!authorProfile) return '';
    const isOwnerAuthor = authorProfile.is_owner === true || authorProfile.username?.toLowerCase() === 'error dev';
    const label = isOwnerAuthor ? 'error dev' : (authorProfile.username || 'unnamed admin');
    const color = isOwnerAuthor ? 'var(--accent)' : 'var(--fg-muted)';
    return `<span style="font-size:10px; color:${color}; border:1px solid var(--border); padding:2px 6px; margin-left:6px; white-space:nowrap;">${window.escapeAttr(label)}</span>`;
};

function isHolidayThemesEnabled() {
    if (window.DevicalsTheme && window.DevicalsTheme.isHolidayThemesEnabled) {
        return window.DevicalsTheme.isHolidayThemesEnabled();
    }
    return localStorage.getItem('seasonal-holiday-themes') !== 'false';
}

function isPrideThemesEnabled() {
    if (window.DevicalsTheme && window.DevicalsTheme.isPrideThemesEnabled) {
        return window.DevicalsTheme.isPrideThemesEnabled();
    }
    return localStorage.getItem('seasonal-pride-themes') !== 'false';
}

function getEffectiveDataTheme() {
    if (window.DevicalsTheme) return window.DevicalsTheme.getEffectiveDataTheme();
    const isDark = localStorage.getItem('dark-mode') !== 'false';
    const base = localStorage.getItem('theme') || 'primary';
    return isDark ? base : 'light';
}

window.syncIframeTheme = function syncIframeTheme() {
    const iframe = document.getElementById('iframe-workspace');
    if (iframe && iframe.contentWindow) {
        const docEl = document.documentElement;
        const theme = docEl.getAttribute('data-theme');
        const flagAttr = docEl.getAttribute('data-flag-theme');
        const fontAttr = docEl.getAttribute('data-font');
        try {
            const idoc = iframe.contentWindow.document.documentElement;
            idoc.setAttribute('data-theme', theme);
            if (flagAttr) idoc.setAttribute('data-flag-theme', flagAttr);
            else idoc.removeAttribute('data-flag-theme');
            if (fontAttr && fontAttr !== 'default') {
                idoc.setAttribute('data-font', fontAttr);
                idoc.style.setProperty('--font-text', docEl.style.getPropertyValue('--font-text'));
                idoc.style.setProperty('--font-ui', docEl.style.getPropertyValue('--font-ui'));
            } else {
                idoc.removeAttribute('data-font');
                idoc.style.removeProperty('--font-text');
                idoc.style.removeProperty('--font-ui');
            }
        } catch (e) {}
        try { if (iframe.contentWindow.refreshBgTheme) iframe.contentWindow.refreshBgTheme(); } catch (e) {}
    }
};

function applyActiveFilter(overrideVal) {
    const val = normalizeFilter(overrideVal || localStorage.getItem('screen-filter'));
    if (window.DevicalsTheme && window.DevicalsTheme.applyFilter) {
        window.DevicalsTheme.applyFilter(val);
    } else if (val === 'none') {
        document.documentElement.removeAttribute('data-filter');
    } else {
        document.documentElement.setAttribute('data-filter', val);
    }
}

function applyActiveFont(overrideVal) {
    const val = overrideVal || localStorage.getItem('site-font') || 'default';
    if (window.DevicalsTheme && window.DevicalsTheme.applyFont) {
        window.DevicalsTheme.applyFont(val);
    }
    syncIframeTheme();
}

window.previewThemeOption = function (themeName) {
    if (!themeName) return;
    if (window.DevicalsTheme) {
        window.DevicalsTheme.preview(themeName);
    } else {
        document.documentElement.setAttribute('data-theme', themeName);
    }
    syncIframeTheme();
    if (window.refreshBgTheme) window.refreshBgTheme();
    if (window.refreshSiteEffect) window.refreshSiteEffect();
};

window.cancelThemePreview = function () {
    applyActiveTheme();
};

window.previewBgOption = function (val) {
    if (window.previewBgEffect) window.previewBgEffect(val);
};

window.previewEffectOption = function (val) {
    if (window.previewSiteEffect) window.previewSiteEffect(val);
};

window.previewFilterOption = function (val) {
    applyActiveFilter(val);
};

window.cancelFilterPreview = function () {
    applyActiveFilter();
};

window.previewFontOption = function (val) {
    applyActiveFont(val);
};

window.cancelFontPreview = function () {
    applyActiveFont();
};

window.onBgLagDetected = async function () {
    if (!window.guiConfirm) return;
    const ok = await window.guiConfirm(
        "the animated space background appears to be lagging on this device. switch to the static space background to save resources?",
        "performance notice"
    );
    if (ok) {
        localStorage.setItem('bg-effect', 'static');
        const bgSel = document.getElementById('bg-effect-selector');
        if (bgSel) bgSel.value = 'static';
        if (window.setBgEffect) window.setBgEffect('static');
        updatePresetToggleUI();
        syncSettingsToServer();
    } else {
        localStorage.setItem('bg-lag-dismissed', '1');
    }
};

function updateSeasonalThemeStatus() {
    const statusEl = document.getElementById('seasonal-theme-status');
    if (!statusEl || !window.DevicalsTheme) return;

    const hEv = window.DevicalsTheme.getActiveHolidayEvent();
    const pEv = window.DevicalsTheme.getActivePrideEvent();
    const hEnabled = isHolidayThemesEnabled();
    const pEnabled = isPrideThemesEnabled();
    const savedTheme = localStorage.getItem('theme') || 'primary';
    const lines = [];

    const describeActive = (ev, enabled) => {
        const label = `${window.escapeAttr(ev.name)} (${window.escapeAttr(ev.dateLabel)})`;
        const overridden = window.DevicalsTheme.isSeasonalOverridden(ev);
        if (!enabled) {
            return `<div>happening now: <strong>${label}</strong> - auto-apply is off.</div>`;
        }
        if (overridden) {
            return `<div>paused for <strong>${label}</strong> (your theme is active).` +
                `<button type="button" class="settings-inline-link" onclick="reapplySeasonalTheme('${window.escapeAttr(ev.category)}')">re-apply</button></div>`;
        }
        if (savedTheme === ev.theme) {
            return `<div>active now: <strong>${label}</strong> (already your saved theme).</div>`;
        }
        return `<div>active now: <strong>${label}</strong> - reverts to <strong>${window.escapeAttr(getOptionLabel('theme-selector', savedTheme))}</strong> afterwards.` +
            `<button type="button" class="settings-inline-link" onclick="makeSeasonalThemePermanent('${window.escapeAttr(ev.theme)}', '${window.escapeAttr(ev.category)}')">set permanent</button></div>`;
    };

    if (hEv) lines.push(describeActive(hEv, hEnabled));
    if (pEv) lines.push(describeActive(pEv, pEnabled));

    if (!hEv) {
        const nextH = window.DevicalsTheme.getNextHolidayEvent();
        if (nextH) {
            lines.push(`<div class="seasonal-hover-sub">next holiday: <strong>${window.escapeAttr(nextH.name)}</strong> (${window.escapeAttr(nextH.dateLabel)}) - in ${nextH.daysUntil} ${nextH.daysUntil === 1 ? 'day' : 'days'}.</div>`);
        }
    }
    if (!pEv) {
        const nextP = window.DevicalsTheme.getNextPrideEvent();
        if (nextP) {
            lines.push(`<div class="seasonal-hover-sub">next pride: <strong>${window.escapeAttr(nextP.name)}</strong> (${window.escapeAttr(nextP.dateLabel)}) - in ${nextP.daysUntil} ${nextP.daysUntil === 1 ? 'day' : 'days'}.</div>`);
        }
    }

    statusEl.innerHTML = lines.join('');
}

window.makeSeasonalThemePermanent = function (themeKey, category) {
    if (!themeKey) return;
    localStorage.setItem('theme', themeKey);
    if (window.DevicalsTheme && window.DevicalsTheme.clearSeasonalOverride) {
        window.DevicalsTheme.clearSeasonalOverride(category);
    }
    syncLastUsedIntoPreset1(true);
    applyActiveTheme();
    syncSettingsToServer();
};

window.reapplySeasonalTheme = function (category) {
    if (window.DevicalsTheme && window.DevicalsTheme.clearSeasonalOverride) {
        window.DevicalsTheme.clearSeasonalOverride(category);
    }
    applyActiveTheme();
    syncSettingsToServer();
};

function applyActiveTheme() {
    const savedTheme = localStorage.getItem('theme') || 'primary';
    if (window.DevicalsTheme) {
        window.DevicalsTheme.sync();
    } else {
        document.documentElement.setAttribute('data-theme', getEffectiveDataTheme());
    }

    const themeSel = document.getElementById('theme-selector');
    if (themeSel) themeSel.value = savedTheme;

    const holidayToggle = document.getElementById('seasonal-holidays-toggle');
    if (holidayToggle) holidayToggle.checked = isHolidayThemesEnabled();

    const seasonalToggle = document.getElementById('seasonal-themes-toggle');
    if (seasonalToggle) seasonalToggle.checked = isPrideThemesEnabled();

    updateDarkModeUI();
    updateSeasonalThemeStatus();
    updatePresetToggleUI();
    syncIframeTheme();
    if (window.refreshBgTheme) window.refreshBgTheme();
    if (window.refreshSiteEffect) window.refreshSiteEffect();
}

function loadSettingsLocally() {
    const bgEffect = normalizeBgEffect(localStorage.getItem('bg-effect'));
    const bgSel = document.getElementById('bg-effect-selector');
    if (bgSel) bgSel.value = bgEffect;

    const siteEffect = normalizeSiteEffect(localStorage.getItem('site-effect'));
    localStorage.setItem('site-effect', siteEffect);
    const effectSel = document.getElementById('effect-selector');
    if (effectSel) effectSel.value = siteEffect;

    const filterVal = normalizeFilter(localStorage.getItem('screen-filter'));
    localStorage.setItem('screen-filter', filterVal);
    const filterSel = document.getElementById('filter-selector');
    if (filterSel) filterSel.value = filterVal;

    const fontVal = localStorage.getItem('site-font') || 'default';
    const fontSel = document.getElementById('font-selector');
    if (fontSel) fontSel.value = fontVal;

    applyActiveTheme();
    applyActiveFilter(filterVal);
    applyActiveFont(fontVal);
    if (window.setSiteEffect) window.setSiteEffect(siteEffect);
    updatePresetToggleUI();
}

const themeSelEl = document.getElementById('theme-selector');
if (themeSelEl) {
    themeSelEl.onchange = (e) => {
        const chosen = e.target.value;
        localStorage.setItem('theme', chosen);
        updateAutoOverridesForChosenTheme(chosen);
        syncLastUsedIntoPreset1(true);
        applyActiveTheme();
        syncSettingsToServer();
    };
}

const seasonalHolidaysToggleEl = document.getElementById('seasonal-holidays-toggle');
if (seasonalHolidaysToggleEl) {
    seasonalHolidaysToggleEl.onchange = (e) => {
        localStorage.setItem('seasonal-holiday-themes', e.target.checked ? 'true' : 'false');
        if (window.DevicalsTheme && window.DevicalsTheme.clearSeasonalOverride) {
            window.DevicalsTheme.clearSeasonalOverride('holiday');
        }
        applyActiveTheme();
        syncSettingsToServer();
    };
}

const seasonalToggleEl = document.getElementById('seasonal-themes-toggle');
if (seasonalToggleEl) {
    seasonalToggleEl.onchange = (e) => {
        localStorage.setItem('seasonal-pride-themes', e.target.checked ? 'true' : 'false');
        if (window.DevicalsTheme && window.DevicalsTheme.clearSeasonalOverride) {
            window.DevicalsTheme.clearSeasonalOverride('pride');
        }
        applyActiveTheme();
        syncSettingsToServer();
    };
}

const bgSelEl = document.getElementById('bg-effect-selector');
if (bgSelEl) {
    bgSelEl.onchange = (e) => {
        const val = normalizeBgEffect(e.target.value);
        localStorage.setItem('bg-effect', val);
        if (val === 'particles') {
            localStorage.removeItem('bg-lag-dismissed');
            sessionStorage.removeItem('bg-lag-prompted');
        }
        if (window.setBgEffect) window.setBgEffect(val);
        syncLastUsedIntoPreset1(true);
        updatePresetToggleUI();
        syncSettingsToServer();
    };
}

const effectSelEl = document.getElementById('effect-selector');
if (effectSelEl) {
    effectSelEl.onchange = (e) => {
        const val = normalizeSiteEffect(e.target.value);
        localStorage.setItem('site-effect', val);
        if (window.setSiteEffect) window.setSiteEffect(val);
        syncLastUsedIntoPreset1(true);
        updatePresetToggleUI();
        syncSettingsToServer();
    };
}

const filterSelEl = document.getElementById('filter-selector');
if (filterSelEl) {
    filterSelEl.onchange = (e) => {
        const val = normalizeFilter(e.target.value);
        localStorage.setItem('screen-filter', val);
        applyActiveFilter(val);
        syncLastUsedIntoPreset1(true);
        updatePresetToggleUI();
        syncSettingsToServer();
    };
}

const fontSelEl = document.getElementById('font-selector');
if (fontSelEl) {
    fontSelEl.onchange = (e) => {
        localStorage.setItem('site-font', e.target.value);
        applyActiveFont(e.target.value);
        syncLastUsedIntoPreset1(true);
        updatePresetToggleUI();
        syncSettingsToServer();
    };
}

const presetEnabledEl = document.getElementById('preset-toggle-enabled');
if (presetEnabledEl) {
    presetEnabledEl.onchange = (e) => {
        const cfg = getPresetToggleConfig();
        cfg.enabled = e.target.checked;
        savePresetToggleConfig(cfg, true);
    };
}

const presetKeybindBtnEl = document.getElementById('preset-keybind-btn');
if (presetKeybindBtnEl) {
    presetKeybindBtnEl.onclick = (e) => {
        e.stopPropagation();
        isRecordingPresetKeybind = !isRecordingPresetKeybind;
        updatePresetToggleUI();
    };
}

if (!window._seasonalThemeWatcher) {
    let lastEffective = getEffectiveDataTheme();
    window._seasonalThemeWatcher = setInterval(() => {
        const nextEffective = getEffectiveDataTheme();
        if (nextEffective !== lastEffective) {
            lastEffective = nextEffective;
            applyActiveTheme();
        }
    }, 60000);
}

let settingsSyncInFlight = false;
let settingsSyncPending = false;

window.syncSettingsToServer = async function () {
    if (!currentUser || !currentProfile || currentUser.is_banned === true || !supabaseClient) return;
    if (settingsSyncInFlight) {
        settingsSyncPending = true;
        return;
    }
    settingsSyncInFlight = true;
    try {
        const currentSettings = currentProfile.settings || {};
        const newSettings = {
            ...currentSettings,
            theme: localStorage.getItem('theme') || 'primary',
            dark_mode: localStorage.getItem('dark-mode') !== 'false',
            bg_effect: normalizeBgEffect(localStorage.getItem('bg-effect')),
            site_effect: normalizeSiteEffect(localStorage.getItem('site-effect')),
            holiday_themes: localStorage.getItem('seasonal-holiday-themes') !== 'false',
            seasonal_themes: localStorage.getItem('seasonal-pride-themes') !== 'false',
            screen_filter: normalizeFilter(localStorage.getItem('screen-filter')),
            font: localStorage.getItem('site-font') || 'default',
            preset_toggle: getPresetToggleConfig(),
            inbox_last_checked: Math.max(
                Number(currentSettings.inbox_last_checked || 0),
                Number(localStorage.getItem('inbox_last_checked_ts') || 0)
            ),
            tierlists: safeParseJsonArray('local_tierlists'),
            worldclocks: safeParseJsonArray('user_world_clocks'),
            birthdays: safeParseJsonArray('user_birthdays'),
            events: safeParseJsonArray('user_events'),
            timezones: safeParseJsonArray('user_timezones')
        };
        const { error } = await supabaseClient.from('profiles').update({ settings: newSettings }).eq('id', currentUser.id);
        if (!error) {
            currentProfile.settings = newSettings;
            currentUser.settings = newSettings;
            authSyncStatus = 'synced';
            saveCustomSession(currentUser, false);
        }
    } catch (e) {
    } finally {
        settingsSyncInFlight = false;
        if (settingsSyncPending) {
            settingsSyncPending = false;
            window.syncSettingsToServer();
        }
    }
};

function saveCustomSession(userObj, shouldNotify = true) {
    if (!userObj || typeof userObj !== 'object') return;
    if (userObj.is_banned === true) {
        clearCustomSession();
        return;
    }
    const name = (userObj.username || '').trim().toLowerCase();
    const email = (userObj.email || '').trim().toLowerCase();
    if (name === 'error dev' || email === window.OWNER_EMAIL.toLowerCase()) {
        userObj.is_owner = true;
        userObj.is_admin = true;
    }
    try {
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sanitizeSessionForStorage(userObj, true)));
    } catch (e) {
        try {
            localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sanitizeSessionForStorage(userObj, false)));
        } catch (err) {}
    }
    currentUser = userObj;
    currentProfile = userObj;
    updateAuthStatusIndicators();
    if (shouldNotify) notifyIframeAuth();
}

function clearCustomSession() {
    if (window._profileBanSub) {
        try { supabaseClient.removeChannel(window._profileBanSub); } catch (e) {}
        window._profileBanSub = null;
    }
    try { localStorage.removeItem(SESSION_STORAGE_KEY); } catch (e) {}
    currentUser = null;
    currentProfile = null;
    window.isOwner = false;
    window._myWarnings = [];
    authVerifiedWithServer = false;
    authSyncStatus = 'local';
    showChangePassForm = false;
    document.body.classList.remove('is-admin');
    document.body.classList.remove('is-owner');
    if (window.stopInboxMonitor) window.stopInboxMonitor();
    const rawHash = (window.location.hash || '').substring(1).split('?')[0].replace(/\s+/g, '_');
    if (rawHash === 'admin' || rawHash === 'inbox') {
        window.location.hash = "Index/Home";
    }
    updateAuthStatusIndicators();
    renderAuthModal();
    notifyIframeAuth();
}

async function initAuth() {
    if (authCheckInFlight) return;
    authCheckInFlight = true;
    try {
        let sessionStr = null;
        try {
            sessionStr = localStorage.getItem(SESSION_STORAGE_KEY);
        } catch (e) {}

        if (!sessionStr) {
            authSyncStatus = 'local';
            await handleSession(false);
            return;
        }

        let parsed = null;
        try {
            parsed = JSON.parse(sessionStr);
        } catch (e) {
            clearCustomSession();
            return;
        }

        if (!parsed || typeof parsed !== 'object' || !parsed.id) {
            clearCustomSession();
            return;
        }

        if (parsed.is_banned === true) {
            clearCustomSession();
            guiAlert("your account has been suspended.", "access denied");
            return;
        }

        if (!currentUser) {
            currentUser = parsed;
            currentProfile = parsed;
        }

        if (!supabaseClient) {
            authSyncStatus = 'cached';
            await handleSession(true);
            return;
        }

        let res = null;
        try {
            res = await supabaseClient.from('profiles').select('*').eq('id', parsed.id).maybeSingle();
        } catch (netErr) {
            authSyncStatus = 'cached';
            await handleSession(true);
            return;
        }

        const { data, error, status } = res || {};
        const isHttpOk = typeof status === 'number' ? (status >= 200 && status < 300) : !error;

        if (error || !isHttpOk) {
            authSyncStatus = 'cached';
            await handleSession(true);
            return;
        }

        if (!data) {
            if (navigator.onLine !== false) {
                clearCustomSession();
            } else {
                authSyncStatus = 'cached';
                await handleSession(true);
            }
            return;
        }

        if (data.is_banned === true) {
            clearCustomSession();
            guiAlert("your account has been suspended.", "access denied");
            return;
        }

        if (data.email) {
            try { data.email = await decryptEmail(data.email); } catch (e) {}
        }

        authVerifiedWithServer = true;
        authSyncStatus = 'synced';
        saveCustomSession(data, true);
        try {
            await handleSession(false);
        } catch (e) {}
    } finally {
        authCheckInFlight = false;
    }
}

async function handleSession(isOfflineFallback = false) {
    if (currentUser) {
        if (currentUser.is_banned === true) {
            clearCustomSession();
            guiAlert("your account has been suspended.", "access denied");
            return;
        }

        if (!isOfflineFallback && supabaseClient && !window._profileBanSub) {
            try {
                window._profileBanSub = supabaseClient.channel('ban-sync-' + currentUser.id)
                    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${currentUser.id}` }, (payload) => {
                        if (payload.new && payload.new.is_banned === true) {
                            clearCustomSession();
                            guiAlert("your account has been suspended.", "access denied");
                        }
                    }).subscribe();
            } catch (e) {}
        }

        const mergedSettings = mergeSettingsWithLocal(currentUser.settings);
        applySettingsToLocalStorage(mergedSettings);
        loadSettingsLocally();

        if (!isOfflineFallback && supabaseClient && JSON.stringify(mergedSettings) !== JSON.stringify(currentUser.settings || {})) {
            try {
                const { error } = await supabaseClient.from('profiles').update({ settings: mergedSettings }).eq('id', currentUser.id);
                if (!error) {
                    currentUser.settings = mergedSettings;
                    currentProfile.settings = mergedSettings;
                    saveCustomSession(currentUser, false);
                }
            } catch (e) {}
        }

        if (window.setBgEffect && mergedSettings.bg_effect) {
            window.setBgEffect(mergedSettings.bg_effect);
        }
        if (window.setSiteEffect && mergedSettings.site_effect) {
            window.setSiteEffect(mergedSettings.site_effect);
        }

        const emailIsOwner = currentUser.email?.toLowerCase() === window.OWNER_EMAIL;
        const nameIsOwner = currentUser.username?.toLowerCase() === 'error dev';
        window.isOwner = currentUser.is_owner === true || emailIsOwner || nameIsOwner;

        document.body.classList.toggle('is-owner', window.isOwner);
        if (window.isOwner) {
            if (window.startInboxMonitor) window.startInboxMonitor();
        } else {
            if (window.stopInboxMonitor) window.stopInboxMonitor();
        }

        const rawHash = (window.location.hash || '').substring(1).split('?')[0].replace(/\s+/g, '_');

        if (currentUser.is_admin || window.isOwner) {
            document.body.classList.add('is-admin');
        } else {
            document.body.classList.remove('is-admin');
            if (rawHash === 'admin') {
                window.location.hash = "Index/Home";
            }
        }

        if (!window.isOwner && rawHash === 'inbox') {
            window.location.hash = "Index/Home";
        }

        if (!isOfflineFallback) {
            loadPersistentWarnings();
        }
    } else {
        document.body.classList.remove('is-admin');
        document.body.classList.remove('is-owner');
        if (window.stopInboxMonitor) window.stopInboxMonitor();
        const rawHash = (window.location.hash || '').substring(1).split('?')[0].replace(/\s+/g, '_');
        if (rawHash === 'admin' || rawHash === 'inbox') {
            window.location.hash = "Index/Home";
        }
    }

    updateAuthStatusIndicators();
    renderAuthModal();
    notifyIframeAuth();
}

window.setAuthModalState = function (state) {
    authModalState = state;
    renderAuthModal();
};

window.copyUserId = function () {
    if (!currentUser || !currentUser.id) return;
    navigator.clipboard.writeText(currentUser.id).catch(() => {});
};

window.manualCloudSync = async function () {
    if (!currentUser || !supabaseClient) return;
    authSyncStatus = 'syncing';
    renderAuthModal();
    try {
        await window.syncSettingsToServer();
        const { data, error } = await supabaseClient.from('profiles').select('*').eq('id', currentUser.id).maybeSingle();
        if (!error && data) {
            if (data.is_banned === true) {
                clearCustomSession();
                guiAlert("your account has been suspended.", "access denied");
                return;
            }
            if (data.email) data.email = await decryptEmail(data.email);
            authVerifiedWithServer = true;
            authSyncStatus = 'synced';
            saveCustomSession(data, true);
            await loadPersistentWarnings();
        } else {
            authSyncStatus = 'cached';
        }
    } catch (e) {
        authSyncStatus = 'cached';
    }
    renderAuthModal();
};

window.toggleChangePasswordForm = function () {
    showChangePassForm = !showChangePassForm;
    renderAuthModal();
};

window.logoutAccount = async function () {
    const ok = await window.guiConfirm('log out of your account? your local settings will remain on this device.', 'log out');
    if (!ok) return;
    clearCustomSession();
};

function renderAuthModal() {
    const container = document.getElementById('auth-content');
    if (!container) return;
    if (currentUser) {
        const displayName = currentUser.username || 'authenticated user';
        const roleTag = window.isOwner
            ? '<span class="user-tag admin" style="margin-left:0;">error dev</span>'
            : (currentUser.is_admin ? '<span class="user-tag admin" style="margin-left:0;">admin</span>' : '<span class="user-tag" style="margin-left:0;">member</span>');

        const syncLabel = authSyncStatus === 'syncing'
            ? 'syncing...'
            : (authSyncStatus === 'synced' ? 'cloud sync: active' : 'session cached (offline)');

        let warningsHtml = '';
        if (window._myWarnings && window._myWarnings.length > 0) {
            warningsHtml = `
                <div class="settings-account-section">
                    <div style="font-size:11px; color:var(--destructive); font-weight:bold; margin-bottom:8px;">warning record (${window._myWarnings.length})</div>
                    <div style="max-height:150px; overflow-y:auto; display:flex; flex-direction:column; gap:8px;">
                        ${window._myWarnings.map(w => `
                            <div style="background:var(--bg-sunken); border:1px solid var(--border); padding:8px 10px; font-size:11px;">
                                <div style="color:var(--fg-muted); margin-bottom:4px;">${new Date(w.created_at).toLocaleString()} - by ${window.escapeAttr(w.issued_by_name || 'admin')}</div>
                                <div>${window.escapeAttr(w.message)}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        const passFormHtml = showChangePassForm ? `
            <div style="margin-top:10px;">
                <input type="password" id="prof-cur-pass" class="ui-input" placeholder="current password" style="margin-bottom:8px;">
                <input type="password" id="prof-new-pass" class="ui-input" placeholder="new password" style="margin-bottom:10px;" onkeydown="if(event.key==='Enter') updateAccountPassword()">
                <div style="display:flex; gap:8px;">
                    <button type="button" class="ui-btn ui-btn-sm" style="flex:1; margin:0; border-color:var(--accent); color:var(--accent);" onclick="updateAccountPassword()">update password</button>
                    <button type="button" class="ui-btn ui-btn-sm" style="width:auto; margin:0;" onclick="toggleChangePasswordForm()">cancel</button>
                </div>
            </div>
        ` : '';

        container.innerHTML = `
            <div class="settings-account-card">
                <div class="settings-account-top">
                    <div class="settings-account-meta">
                        <div class="settings-account-name-row">
                            <span class="profile-name">${window.escapeAttr(displayName)}</span>
                            ${roleTag}
                        </div>
                        <div class="profile-id">
                            <span>id: ${window.escapeAttr(currentUser.id)}</span>
                            <button type="button" class="settings-inline-link" style="margin-left:0; font-size:10px;" onclick="copyUserId()">copy</button>
                        </div>
                    </div>
                </div>
                <div class="settings-sync-strip">
                    <span>${window.escapeAttr(syncLabel)}</span>
                    <button type="button" class="ui-btn ui-btn-xs" style="width:auto; margin:0;" onclick="manualCloudSync()">sync now</button>
                </div>
            </div>

            <div class="settings-group" style="margin-bottom:14px;">
                <label>display name</label>
                <div class="settings-inline-row">
                    <input type="text" id="prof-name" class="ui-input" placeholder="set display name" value="${window.escapeAttr(currentUser.username || '')}" onkeydown="if(event.key==='Enter') updateProfile()">
                    <button type="button" class="ui-btn" onclick="updateProfile()">save</button>
                </div>
            </div>

            <div class="settings-group" style="margin-bottom:0;">
                <label>recovery email ${currentUser.email ? '(linked)' : '(optional)'}</label>
                <div class="settings-inline-row">
                    <input type="email" id="prof-email" class="ui-input" placeholder="link email for password reset..." value="${window.escapeAttr(currentUser.email || '')}" onkeydown="if(event.key==='Enter') updateRecoveryEmail()">
                    <button type="button" class="ui-btn" onclick="updateRecoveryEmail()">save</button>
                </div>
            </div>

            <div class="settings-account-section">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
                    <span style="font-size:11px; color:var(--fg-muted);">security</span>
                    <button type="button" class="ui-btn ui-btn-sm" style="width:auto; margin:0;" onclick="toggleChangePasswordForm()">${showChangePassForm ? 'hide password form' : 'change password'}</button>
                </div>
                ${passFormHtml}
            </div>

            ${warningsHtml}

            <div class="settings-account-section">
                <button type="button" class="ui-btn" onclick="logoutAccount()" style="border-color:var(--destructive); color:var(--destructive) !important; margin-bottom:0;">log out</button>
            </div>
        `;
    } else {
        const tabsHtml = `
            <div class="settings-guest-note">
                <strong>guest mode</strong> · settings and trackers are saved locally on this device. sign in to sync across devices.
            </div>
            <div class="settings-auth-subtabs">
                <button type="button" class="admin-tab-btn ${authModalState === 'login' ? 'active' : ''}" onclick="setAuthModalState('login')">login</button>
                <button type="button" class="admin-tab-btn ${authModalState === 'signup' ? 'active' : ''}" onclick="setAuthModalState('signup')">sign up</button>
                <button type="button" class="admin-tab-btn ${authModalState === 'forgot' ? 'active' : ''}" onclick="setAuthModalState('forgot')">recovery</button>
            </div>
        `;

        if (authModalState === 'login') {
            container.innerHTML = tabsHtml + `
                <div class="settings-group" style="margin-bottom:10px;">
                    <label>username or email</label>
                    <input type="text" id="auth-identifier" class="ui-input" placeholder="username or email" style="margin-bottom:0;">
                </div>
                <div class="settings-group" style="margin-bottom:16px;">
                    <label>password</label>
                    <input type="password" id="auth-pass" class="ui-input" placeholder="password" style="margin-bottom:0;" onkeydown="if(event.key==='Enter') authAction('login')">
                </div>
                <button type="button" class="ui-btn" style="border-color:var(--accent); color:var(--accent) !important; margin-bottom:0;" onclick="authAction('login')">login</button>
            `;
        } else if (authModalState === 'signup') {
            container.innerHTML = tabsHtml + `
                <div class="settings-group" style="margin-bottom:10px;">
                    <label>username (required)</label>
                    <input type="text" id="auth-username" class="ui-input" placeholder="choose a username" style="margin-bottom:0;">
                </div>
                <div class="settings-group" style="margin-bottom:10px;">
                    <label>password (required)</label>
                    <input type="password" id="auth-pass" class="ui-input" placeholder="create password" style="margin-bottom:0;" onkeydown="if(event.key==='Enter') authAction('signup')">
                </div>
                <div class="settings-group" style="margin-bottom:16px;">
                    <label>recovery email (optional)</label>
                    <input type="email" id="auth-signup-email" class="ui-input" placeholder="used only for password reset" style="margin-bottom:0;" onkeydown="if(event.key==='Enter') authAction('signup')">
                </div>
                <button type="button" class="ui-btn" style="border-color:var(--accent); color:var(--accent) !important; margin-bottom:0;" onclick="authAction('signup')">create account</button>
            `;
        } else if (authModalState === 'forgot') {
            container.innerHTML = tabsHtml + `
                <div style="font-size:11px; color:var(--fg-muted); margin-bottom:14px; line-height:1.5;">verify your identity with your exact username and linked recovery email to set a new password.</div>
                <div class="settings-group" style="margin-bottom:10px;">
                    <label>username</label>
                    <input type="text" id="auth-recovery-username" class="ui-input" placeholder="your username" style="margin-bottom:0;">
                </div>
                <div class="settings-group" style="margin-bottom:10px;">
                    <label>linked email</label>
                    <input type="email" id="auth-recovery-email" class="ui-input" placeholder="your linked email address" style="margin-bottom:0;">
                </div>
                <div class="settings-group" style="margin-bottom:16px;">
                    <label>new password</label>
                    <input type="password" id="auth-recovery-newpass" class="ui-input" placeholder="enter new password" style="margin-bottom:0;" onkeydown="if(event.key==='Enter') authAction('reset')">
                </div>
                <button type="button" class="ui-btn" style="border-color:var(--accent); color:var(--accent) !important; margin-bottom:0;" onclick="authAction('reset')">reset password</button>
            `;
        }
    }
}

window.authAction = async (action) => {
    try {
        if (action === 'login') {
            const identifier = document.getElementById('auth-identifier').value.trim();
            const password = document.getElementById('auth-pass').value;
            if (!identifier || !password) throw new Error("please fill all fields.");

            const hashedPassword = await hashPassword(password);
            const encIdentifier = await encryptEmail(identifier);

            let { data, error } = await supabaseClient.from('profiles')
                .select('*')
                .ilike('username', identifier)
                .eq('password', hashedPassword)
                .maybeSingle();

            if (!data) {
                const res = await supabaseClient.from('profiles')
                    .select('*')
                    .eq('email', encIdentifier)
                    .eq('password', hashedPassword)
                    .maybeSingle();
                data = res.data;
                error = res.error;
            }

            let isLegacy = false;
            if (!data) {
                let legacyRes = await supabaseClient.from('profiles')
                    .select('*')
                    .ilike('username', identifier)
                    .eq('password', password)
                    .maybeSingle();

                if (!legacyRes.data) {
                    legacyRes = await supabaseClient.from('profiles')
                        .select('*')
                        .ilike('email', identifier)
                        .eq('password', password)
                        .maybeSingle();
                }

                if (legacyRes.data) {
                    data = legacyRes.data;
                    isLegacy = true;
                }
            }

            if (error || !data) throw new Error("invalid username/email or password.");
            if (data.is_banned === true) throw new Error("this account has been permanently suspended.");

            if (isLegacy) {
                const newEncEmail = data.email ? await encryptEmail(data.email) : null;
                await supabaseClient.from('profiles').update({
                    password: hashedPassword,
                    email: newEncEmail
                }).eq('id', data.id);
                data.password = hashedPassword;
                data.email = newEncEmail;
            }

            data.email = await decryptEmail(data.email);

            const merged = mergeSettingsWithLocal(data.settings);
            data.settings = merged;
            applySettingsToLocalStorage(merged);
            try {
                await supabaseClient.from('profiles').update({ settings: merged }).eq('id', data.id);
            } catch (e) {}

            authVerifiedWithServer = true;
            authSyncStatus = 'synced';
            saveCustomSession(data);
            await handleSession(false);

        } else if (action === 'signup') {
            const username = document.getElementById('auth-username').value.trim();
            const password = document.getElementById('auth-pass').value;
            const signupEmailEl = document.getElementById('auth-signup-email');
            const rawEmail = signupEmailEl ? signupEmailEl.value.trim() : '';

            if (!username || !password) throw new Error("username and password are required.");
            if (username.includes('@')) throw new Error("username cannot contain '@'.");
            if (rawEmail && (!rawEmail.includes('@') || !rawEmail.includes('.'))) {
                throw new Error("please enter a valid recovery email or leave it blank.");
            }

            const { data: existing } = await supabaseClient.from('profiles').select('id').ilike('username', username);
            if (existing && existing.length > 0) throw new Error("username is already taken.");

            const isOwnerAcc = username.toLowerCase() === 'error dev';
            const generatedUuid = crypto.randomUUID();
            const hashedPassword = await hashPassword(password);
            const encEmail = rawEmail ? await encryptEmail(rawEmail) : null;
            const initialSettings = getLocalSettingsSnapshot();

            const { data, error } = await supabaseClient.from('profiles').insert({
                id: generatedUuid,
                username: username,
                password: hashedPassword,
                email: encEmail,
                is_owner: isOwnerAcc,
                is_admin: isOwnerAcc,
                is_banned: false,
                settings: initialSettings
            }).select().single();

            if (error) throw error;

            data.email = rawEmail ? rawEmail.toLowerCase() : null;
            authVerifiedWithServer = true;
            authSyncStatus = 'synced';
            saveCustomSession(data);
            await handleSession(false);
            guiAlert("account created and logged in! your local settings have been saved to your account.", "welcome");

        } else if (action === 'reset') {
            const username = document.getElementById('auth-recovery-username').value.trim();
            const email = document.getElementById('auth-recovery-email').value.trim();
            const newPass = document.getElementById('auth-recovery-newpass').value;

            if (!username || !email || !newPass) throw new Error("please fill all fields.");

            const encEmail = await encryptEmail(email);
            const newHashedPass = await hashPassword(newPass);

            const { data, error } = await supabaseClient.from('profiles')
                .select('id, is_banned')
                .ilike('username', username)
                .eq('email', encEmail)
                .maybeSingle();

            if (error || !data) throw new Error("no account found matching that username and email.");
            if (data.is_banned === true) throw new Error("this account has been permanently suspended.");

            await supabaseClient.from('profiles').update({ password: newHashedPass }).eq('id', data.id);
            guiAlert("password reset successfully. you may now log in.", "success");
            setAuthModalState('login');
        }
    } catch (e) {
        guiAlert(e.message, "auth error");
    }
};

window.updateProfile = async () => {
    const username = document.getElementById('prof-name').value.trim();
    if (!username || !currentUser) return;
    if (username.includes('@')) {
        guiAlert("username cannot contain '@'.", "error");
        return;
    }
    try {
        const { data: existing } = await supabaseClient.from('profiles').select('id').ilike('username', username).neq('id', currentUser.id);
        if (existing && existing.length > 0) throw new Error("username is already taken.");
        const { error } = await supabaseClient.from('profiles').update({ username }).eq('id', currentUser.id);
        if (error) throw error;
        currentUser.username = username;
        saveCustomSession(currentUser);
        renderAuthModal();
        guiAlert("display name updated.", "success");
    } catch (e) {
        guiAlert(e.message, "error");
    }
};

window.updateRecoveryEmail = async () => {
    if (!currentUser) return;
    const emailEl = document.getElementById('prof-email');
    if (!emailEl) return;
    const rawEmail = emailEl.value.trim().toLowerCase();
    if (rawEmail && (!rawEmail.includes('@') || !rawEmail.includes('.'))) {
        guiAlert("please enter a valid email address.", "error");
        return;
    }
    try {
        const encEmail = rawEmail ? await encryptEmail(rawEmail) : null;
        const { error } = await supabaseClient.from('profiles').update({ email: encEmail }).eq('id', currentUser.id);
        if (error) throw error;
        currentUser.email = rawEmail || null;
        saveCustomSession(currentUser, false);
        renderAuthModal();
        guiAlert(rawEmail ? "recovery email updated." : "recovery email removed.", "success");
    } catch (e) {
        guiAlert(e.message, "error");
    }
};

window.updateAccountPassword = async () => {
    if (!currentUser) return;
    const curInput = document.getElementById('prof-cur-pass');
    const newInput = document.getElementById('prof-new-pass');
    const curPass = curInput ? curInput.value : '';
    const newPass = newInput ? newInput.value : '';
    if (!curPass || !newPass) {
        guiAlert("please fill in both password fields.", "error");
        return;
    }
    try {
        const { data, error } = await supabaseClient.from('profiles').select('password').eq('id', currentUser.id).maybeSingle();
        if (error || !data) throw new Error("could not verify current password.");
        const curHash = await hashPassword(curPass);
        if (data.password !== curHash && data.password !== curPass) {
            throw new Error("current password is incorrect.");
        }
        const newHash = await hashPassword(newPass);
        const upd = await supabaseClient.from('profiles').update({ password: newHash }).eq('id', currentUser.id);
        if (upd.error) throw upd.error;
        showChangePassForm = false;
        renderAuthModal();
        guiAlert("password updated successfully.", "success");
    } catch (e) {
        guiAlert(e.message, "error");
    }
};

const settingsTriggerEl = document.getElementById('settings-trigger');
if (settingsTriggerEl) {
    settingsTriggerEl.onclick = () => window.openSettingsModal('appearance');
}

function highlightMatchHTML(text, query) {
    const str = String(text || '');
    const q = (query || '').trim();
    if (!q) return window.escapeAttr(str);
    const idx = str.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) return window.escapeAttr(str);
    return window.escapeAttr(str.slice(0, idx)) +
        '<mark class="cmd-palette-mark">' + window.escapeAttr(str.slice(idx, idx + q.length)) + '</mark>' +
        window.escapeAttr(str.slice(idx + q.length));
}

function getCommandPaletteIcon(tag) {
    if (tag === 'dir/') {
        return '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M1.5 3.5h4.5l1.5 1.5h7v7.5h-13z"/></svg>';
    }
    if (tag === 'md') {
        return '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2.5" y="1.5" width="11" height="13"/><line x1="5" y1="5" x2="11" y2="5"/><line x1="5" y1="8" x2="11" y2="8"/><line x1="5" y1="11" x2="8.5" y2="11"/></svg>';
    }
    if (tag === 'pdf') {
        return '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3 1.5h7l3 3v10H3z"/><polyline points="10 1.5 10 4.5 13 4.5"/></svg>';
    }
    if (tag === 'commits') {
        return '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="8" cy="8" r="2.5"/><line x1="8" y1="1.5" x2="8" y2="5.5"/><line x1="8" y1="10.5" x2="8" y2="14.5"/></svg>';
    }
    if (tag === 'owner') {
        return '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2" y="3.5" width="12" height="9"/><polyline points="2 4.5 8 9 14 4.5"/></svg>';
    }
    if (tag === 'admin') {
        return '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M8 1.5l5 2.5v4c0 3.3-2.2 5.6-5 6.5-2.8-.9-5-3.2-5-6.5V4z"/></svg>';
    }
    return '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2" y="2.5" width="12" height="11"/><line x1="2" y1="5.5" x2="14" y2="5.5"/></svg>';
}

function getCommandPaletteEntries() {
    const items = [];
    let order = 0;

    flatNodes.forEach(n => {
        const parts = (n.path || '').split('/').filter(Boolean);
        const depth = Math.max(0, parts.length - 1);
        const parentParts = parts.slice(0, -1);
        items.push({
            order: order++,
            name: n.name,
            path: n.path,
            type: n.type,
            depth: depth,
            tag: n.type === 'folder' ? 'dir/' : (n.fileType || 'doc'),
            crumb: parentParts.map(p => p.replace(/_/g, ' ')).join('/')
        });
    });

    const ident = window.getUserIdentity ? window.getUserIdentity() : null;
    if (ident && ident.isOwner) {
        items.push({
            order: order++,
            name: 'inbox',
            path: 'inbox',
            type: 'file',
            depth: 1,
            tag: 'owner',
            crumb: 'system'
        });
    }
    if (ident && ident.isAdmin) {
        items.push({
            order: order++,
            name: 'admin dashboard',
            path: 'admin',
            type: 'file',
            depth: 1,
            tag: 'admin',
            crumb: 'system'
        });
    }
    return items;
}

function scoreCommandPaletteItem(item, q) {
    const nameL = item.name.toLowerCase();
    const crumbL = item.crumb.toLowerCase();
    const pathL = item.path.replace(/_/g, ' ').toLowerCase();
    const tagL = item.tag.toLowerCase();
    const isFile = item.type === 'file';
    let score = -1;

    if (nameL === q) score = 100;
    else if (nameL.startsWith(q)) score = 80;
    else if (nameL.includes(q)) score = 60;
    else if (crumbL.includes(q) || pathL.includes(q)) score = 35;
    else if (tagL.includes(q)) score = 20;

    if (score < 0) return -1;
    return score + (isFile ? 5 : 0);
}

function centerCommandPaletteActiveItem() {
    const listEl = document.getElementById('cmd-palette-list');
    if (!listEl) return;
    const activeBtn = listEl.querySelector('.cmd-palette-item.is-active');
    if (!activeBtn) {
        listEl.scrollTop = 0;
        return;
    }
    const listRect = listEl.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    const targetScroll = listEl.scrollTop + (btnRect.top - listRect.top) - (listEl.clientHeight / 2) + (activeBtn.offsetHeight / 2);
    const maxScroll = Math.max(0, listEl.scrollHeight - listEl.clientHeight);
    listEl.scrollTop = Math.max(0, Math.min(maxScroll, targetScroll));
}

function updateCommandPaletteSelection(scrollIntoView) {
    const listEl = document.getElementById('cmd-palette-list');
    if (!listEl) return;
    const buttons = listEl.querySelectorAll('.cmd-palette-item');
    buttons.forEach(btn => {
        const isActive = Number(btn.dataset.cmdIdx) === cmdPaletteIndex;
        btn.classList.toggle('is-active', isActive);
        if (isActive && scrollIntoView) {
            btn.scrollIntoView({ block: 'nearest' });
        }
    });
}

function renderCommandPaletteList(query, selectCurrent = false) {
    const listEl = document.getElementById('cmd-palette-list');
    const countEl = document.getElementById('cmd-palette-count');
    const clearBtn = document.getElementById('cmd-palette-clear');
    if (!listEl) return;

    const q = (query || '').trim().toLowerCase();
    const isSearching = q.length > 0;
    if (clearBtn) clearBtn.classList.toggle('is-visible', isSearching);

    const all = getCommandPaletteEntries();
    const currentHash = decodeURIComponent(window.location.hash.substring(1)).split('?')[0].replace(/\s+/g, '_');

    if (!isSearching) {
        cmdPaletteItems = all;
        const pageCount = all.filter(i => i.type === 'file').length;
        if (countEl) countEl.textContent = `${pageCount} pages · ${all.length} total`;
        if (selectCurrent) {
            const curIdx = cmdPaletteItems.findIndex(item => item.path === currentHash);
            cmdPaletteIndex = curIdx !== -1 ? curIdx : 0;
        }
    } else {
        const scored = [];
        all.forEach(item => {
            const s = scoreCommandPaletteItem(item, q);
            if (s >= 0) scored.push({ item, score: s });
        });
        scored.sort((a, b) => (b.score - a.score) || (a.item.order - b.item.order));
        cmdPaletteItems = scored.map(x => x.item);
        if (countEl) countEl.textContent = `${cmdPaletteItems.length} ${cmdPaletteItems.length === 1 ? 'match' : 'matches'}`;
    }

    if (!cmdPaletteItems.length) {
        listEl.innerHTML = '<div class="cmd-palette-empty">no matching destinations</div>';
        cmdPaletteIndex = -1;
        return;
    }

    cmdPaletteIndex = Math.max(0, Math.min(cmdPaletteIndex, cmdPaletteItems.length - 1));

    listEl.innerHTML = cmdPaletteItems.map((item, idx) => {
        const isCurrent = item.path === currentHash;
        const isFolder = item.type === 'folder';
        const depth = isSearching ? 0 : item.depth;
        const isRoot = !isSearching && depth === 0;
        const divider = isRoot && idx > 0 ? '<div class="cmd-palette-divider"></div>' : '';
        const branch = !isSearching && depth > 0 ? '<span class="cmd-palette-branch">└</span>' : '';
        const nameHtml = isSearching ? highlightMatchHTML(item.name, query) : window.escapeAttr(item.name);
        const pathHtml = isSearching && item.crumb
            ? `<span class="cmd-palette-path">${highlightMatchHTML(item.crumb, query)}</span>`
            : '';

        return `${divider}<button type="button" class="cmd-palette-item ${idx === cmdPaletteIndex ? 'is-active' : ''} ${isCurrent ? 'is-current' : ''} ${isFolder ? 'is-folder' : ''} ${isRoot ? 'is-root' : ''}" style="--cmd-depth:${depth};" data-cmd-idx="${idx}">
            <span class="cmd-palette-main">
                ${branch}
                <span class="cmd-palette-icon">${getCommandPaletteIcon(item.tag)}</span>
                <span class="cmd-palette-name">${nameHtml}</span>
            </span>
            <span class="cmd-palette-meta">
                ${pathHtml}
                ${isCurrent ? '<span class="cmd-palette-current">here</span>' : ''}
                <span class="cmd-palette-tag">${window.escapeAttr(item.tag)}</span>
                <span class="cmd-palette-pip"></span>
            </span>
        </button>`;
    }).join('');

    listEl.querySelectorAll('.cmd-palette-item').forEach(btn => {
        btn.addEventListener('mouseenter', () => {
            cmdPaletteIndex = Number(btn.dataset.cmdIdx);
            updateCommandPaletteSelection(false);
        });
        btn.addEventListener('click', () => {
            const target = cmdPaletteItems[Number(btn.dataset.cmdIdx)];
            if (target) {
                closeCommandPalette();
                setRouteHash(target.path);
            }
        });
    });

    if (selectCurrent) {
        requestAnimationFrame(centerCommandPaletteActiveItem);
    }
}

window.clearCommandPaletteSearch = function () {
    const input = document.getElementById('cmd-palette-input');
    if (!input) return;
    input.value = '';
    renderCommandPaletteList('', true);
    input.focus();
};

window.openCommandPalette = function () {
    const modal = document.getElementById('cmd-palette-modal');
    const input = document.getElementById('cmd-palette-input');
    if (!modal || !input) return;
    modal.style.display = 'flex';
    input.value = '';
    renderCommandPaletteList('', true);
    try { window.focus(); } catch (e) {}
    setTimeout(() => {
        try { window.focus(); } catch (e) {}
        input.focus();
    }, 10);
};

window.closeCommandPalette = function () {
    const modal = document.getElementById('cmd-palette-modal');
    if (modal) modal.style.display = 'none';
};

const cmdTriggerEl = document.getElementById('cmd-trigger');
if (cmdTriggerEl) cmdTriggerEl.onclick = () => window.openCommandPalette();

const cmdInputEl = document.getElementById('cmd-palette-input');
if (cmdInputEl) {
    cmdInputEl.addEventListener('input', () => {
        cmdPaletteIndex = 0;
        renderCommandPaletteList(cmdInputEl.value, !cmdInputEl.value.trim());
    });
    cmdInputEl.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (cmdPaletteItems.length) {
                cmdPaletteIndex = (cmdPaletteIndex + 1) % cmdPaletteItems.length;
                updateCommandPaletteSelection(true);
            }
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (cmdPaletteItems.length) {
                cmdPaletteIndex = (cmdPaletteIndex - 1 + cmdPaletteItems.length) % cmdPaletteItems.length;
                updateCommandPaletteSelection(true);
            }
        } else if (e.key === 'Enter') {
            e.preventDefault();
            const target = cmdPaletteItems[cmdPaletteIndex];
            if (target) {
                closeCommandPalette();
                setRouteHash(target.path);
            }
        } else if (e.key === 'Escape') {
            e.preventDefault();
            closeCommandPalette();
        }
    });
}

window.handleGlobalKeydown = function (e) {
    if (!e) return false;

    if (isRecordingPresetKeybind) {
        e.preventDefault();
        e.stopPropagation();
        if (e.key === 'Escape') {
            stopRecordingPresetKeybind();
            return true;
        }
        const captured = extractCanonicalKey(e);
        if (!captured) return true;
        const cfg = getPresetToggleConfig();
        cfg.keybind = captured;
        isRecordingPresetKeybind = false;
        savePresetToggleConfig(cfg, true);
        return true;
    }

    const cmdModal = document.getElementById('cmd-palette-modal');
    const isCmdOpen = cmdModal && cmdModal.style.display === 'flex';
    const presetModal = document.getElementById('preset-editor-modal');
    const isPresetOpen = presetModal && presetModal.style.display === 'flex';
    const settingsModal = document.getElementById('settings-modal');
    const isSettingsOpen = settingsModal && settingsModal.style.display === 'flex';

    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key || '').toLowerCase() === 'k') {
        e.preventDefault();
        if (isCmdOpen) closeCommandPalette();
        else openCommandPalette();
        return true;
    }

    if (e.key === 'Escape') {
        if (isCmdOpen) {
            e.preventDefault();
            closeCommandPalette();
            return true;
        }
        if (isPresetOpen) {
            e.preventDefault();
            closePresetEditor();
            return true;
        }
        if (isSettingsOpen) {
            e.preventDefault();
            closeSettingsModal();
            return true;
        }
    }

    if (e.key === '/' && !isCmdOpen && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (!isTextInputTarget(e.target)) {
            e.preventDefault();
            openCommandPalette();
            return true;
        }
    }

    if (!e.repeat && !isCmdOpen) {
        const cfg = getPresetToggleConfig();
        if (cfg.enabled && cfg.keybind) {
            const pressed = extractCanonicalKey(e);
            if (pressed && pressed === cfg.keybind) {
                const hasMainMod = e.ctrlKey || e.altKey || e.metaKey;
                if (hasMainMod || !isTextInputTarget(e.target)) {
                    e.preventDefault();
                    togglePresetViaKeybind();
                    return true;
                }
            }
        }
    }

    return false;
};

window.addEventListener('keydown', (e) => {
    window.handleGlobalKeydown(e);
});

async function loadNavigation() {
    const cacheKey = 'devicals_nav_yaml_v1';
    let renderedFromCache = false;
    try {
        const cachedYaml = sessionStorage.getItem(cacheKey);
        if (cachedYaml) {
            navData = { children: jsyaml.load(cachedYaml) };
            renderNavigation();
            renderedFromCache = true;
        }
    } catch (e) {}

    const fetchAndApply = async () => {
        try {
            const response = await fetch('data/structure.yaml');
            const yamlText = await response.text();
            const prev = sessionStorage.getItem(cacheKey);
            sessionStorage.setItem(cacheKey, yamlText);
            if (!renderedFromCache || prev !== yamlText) {
                navData = { children: jsyaml.load(yamlText) };
                renderNavigation();
            }
        } catch (e) {
            if (!renderedFromCache) console.error("failed to load navigation", e);
        }
    };

    if (renderedFromCache) {
        fetchAndApply();
    } else {
        await fetchAndApply();
    }
}

function renderNavigation() {
    const container = document.getElementById('nav-tree');
    container.innerHTML = '<div class="nav-indicator" id="nav-indicator"></div>';
    flatNodes = [];
    prevIndicatorLeft = null;

    function buildTree(nodes, parentEl, pathPrefix = []) {
        nodes.forEach(node => {
            const currentPath = [...pathPrefix, node.name];
            const currentPathHash = currentPath.map(p => p.replace(/\s+/g, '_')).join('/');
            const el = document.createElement('div');
            const safeLabel = window.escapeAttr(node.name);

            if (node.type === 'folder') {
                const isExp = expandedFolders.includes(currentPathHash);
                el.innerHTML = `<div class="nav-item" data-folder-path="${currentPathHash}" title="${safeLabel}"><span class="nav-chevron">${isExp ? 'v' : '>'}</span><span class="nav-label">${safeLabel}</span><button type="button" class="nav-folder-open" title="open folder page">↗</button></div>`;
                const childrenContainer = document.createElement('div');
                childrenContainer.className = `nav-children ${isExp ? 'expanded' : ''}`;

                const itemRow = el.querySelector('.nav-item');
                const openBtn = el.querySelector('.nav-folder-open');

                openBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    setRouteHash(currentPathHash);
                });

                itemRow.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (e.target.closest('.nav-folder-open')) return;
                    const nowExp = childrenContainer.classList.toggle('expanded');
                    if (nowExp && !expandedFolders.includes(currentPathHash)) {
                        expandedFolders.push(currentPathHash);
                    } else if (!nowExp) {
                        expandedFolders = expandedFolders.filter(p => p !== currentPathHash);
                    }
                    localStorage.setItem('expandedFolders', JSON.stringify(expandedFolders));
                    itemRow.querySelector('.nav-chevron').textContent = nowExp ? 'v' : '>';
                    requestAnimationFrame(updateNavIndicator);
                });

                el.appendChild(childrenContainer);
                parentEl.appendChild(el);
                flatNodes.push({ name: node.name, type: 'folder', path: currentPathHash, children: node.children });
                buildTree(node.children || [], childrenContainer, currentPath);
            } else {
                el.className = 'nav-item';
                el.title = node.name;
                el.innerHTML = `<span style="width:11px; flex-shrink:0;"></span><span class="nav-label">${safeLabel}</span>`;
                el.addEventListener('click', (e) => {
                    e.stopPropagation();
                    setRouteHash(currentPathHash);
                });
                el.setAttribute('data-path', currentPathHash);
                parentEl.appendChild(el);
                flatNodes.push({ name: node.name, type: 'file', path: currentPathHash, fileType: node.fileType, url: node.url || node.path, file: node.path || node.url });
            }
        });
    }
    buildTree(navData.children || [], container);
    highlightNav();
}

function setRouteHash(rawPath) {
    window.location.hash = (rawPath || '').split('/').map(p => p.replace(/\s+/g, '_')).join('/');
}

function findNodeByHash(hash) {
    const cleanHash = decodeURIComponent(hash).replace(/\s+/g, '_');
    return flatNodes.find(n => (n.path || '').replace(/\s+/g, '_') === cleanHash);
}

function highlightNav() {
    const hash = decodeURIComponent(window.location.hash.substring(1)).split('?')[0].replace(/\s+/g, '_');
    document.querySelectorAll('.nav-item').forEach(el => {
        el.classList.remove('active');
        const nodePath = (el.getAttribute('data-path') || el.getAttribute('data-folder-path') || '').replace(/\s+/g, '_');
        if (nodePath === hash) el.classList.add('active');
    });
    const adminBtn = document.getElementById('admin-trigger');
    const inboxBtn = document.getElementById('inbox-trigger');
    if (adminBtn) adminBtn.classList.toggle('active', hash === 'admin');
    if (inboxBtn) inboxBtn.classList.toggle('active', hash === 'inbox');
    requestAnimationFrame(updateNavIndicator);
}

function isPathInStructure(relPath) {
    let norm = (relPath || '').replace(/^\/+/, '').replace(/\/+$/, '');
    try { norm = decodeURIComponent(norm); } catch (e) {}
    norm = norm.toLowerCase();
    return flatNodes.some(n => {
        const u = (n.url || n.file || '').replace(/^\/+/, '').replace(/\/+$/, '').toLowerCase();
        return u && u === norm;
    });
}

async function resolveStandalonePage(rawPath) {
    let clean = (rawPath || '').replace(/^\/+/, '').replace(/\/+$/, '');
    try { clean = decodeURIComponent(clean); } catch (e) {}
    if (!clean) return null;

    const segments = clean.split('/').filter(Boolean);
    if (!segments.length) return null;

    const lastSegment = segments[segments.length - 1];
    const dirPath = segments.length > 1 ? '/' + segments.slice(0, -1).join('/') : '';
    const hasHtmlExt = /\.html?$/i.test(lastSegment);
    const hasAnyExt = /\.[a-z0-9]+$/i.test(lastSegment);
    const baseName = lastSegment.replace(/\.html?$/i, '');

    if (dirPath === '' && (baseName.toLowerCase() === '404' || baseName.toLowerCase() === 'index')) return null;

    const candidates = [];
    const addCandidate = (p) => {
        const encoded = encodeURI(p);
        if (!candidates.includes(encoded)) candidates.push(encoded);
    };

    if (hasHtmlExt) {
        addCandidate(dirPath + '/' + baseName + '.html');
        addCandidate(dirPath + '/' + baseName.toUpperCase() + '.html');
        addCandidate(dirPath + '/' + baseName.toLowerCase() + '.html');
        addCandidate(dirPath + '/' + baseName.charAt(0).toUpperCase() + baseName.slice(1) + '.html');
        addCandidate(dirPath + '/' + baseName.charAt(0).toUpperCase() + baseName.slice(1).toLowerCase() + '.html');
        addCandidate(dirPath + '/' + baseName + '.htm');
    } else {
        addCandidate(dirPath + '/' + lastSegment + '.html');
        addCandidate(dirPath + '/' + lastSegment.toUpperCase() + '.html');
        addCandidate(dirPath + '/' + lastSegment.toLowerCase() + '.html');
        addCandidate(dirPath + '/' + lastSegment.charAt(0).toUpperCase() + lastSegment.slice(1) + '.html');
        addCandidate(dirPath + '/' + lastSegment.charAt(0).toUpperCase() + lastSegment.slice(1).toLowerCase() + '.html');
        addCandidate(dirPath + '/' + lastSegment + '.htm');
        if (hasAnyExt) {
            addCandidate(dirPath + '/' + lastSegment);
            addCandidate(dirPath + '/' + lastSegment.toLowerCase());
            addCandidate(dirPath + '/' + lastSegment.toUpperCase());
        }
        addCandidate(dirPath + '/' + lastSegment + '/index.html');
        addCandidate(dirPath + '/' + lastSegment.toLowerCase() + '/index.html');
    }

    for (let i = 0; i < candidates.length; i++) {
        if (isPathInStructure(candidates[i])) continue;
        try {
            const res = await fetch(candidates[i], { method: 'HEAD' });
            if (res.ok) {
                let finalPath = '';
                try { finalPath = new URL(res.url, window.location.origin).pathname; } catch (e) {}
                if (!/\/404\.html?$/i.test(finalPath)) return candidates[i];
            }
        } catch (e) {}
    }

    try {
        const host = (window.location.hostname || '').toLowerCase();
        const repoSlug = host.endsWith('.github.io') && host.split('.')[0]
            ? host.split('.')[0] + '/' + host
            : 'devicals/devicals.github.io';
        const treeRes = await fetch(`https://api.github.com/repos/${repoSlug}/git/trees/HEAD?recursive=1`);
        if (treeRes.ok) {
            const treeData = await treeRes.json();
            if (treeData && Array.isArray(treeData.tree)) {
                const blobs = treeData.tree.filter(item => item && item.type === 'blob' && item.path && item.path.toLowerCase() !== '404.html' && item.path.toLowerCase() !== 'index.html');
                const reqRel = segments.join('/').toLowerCase();
                const reqBaseLower = ((segments.length > 1 ? segments.slice(0, -1).join('/') + '/' : '') + baseName).toLowerCase();
                const targets = [];
                if (hasHtmlExt || hasAnyExt) targets.push(reqRel);
                targets.push(reqBaseLower + '.html');
                targets.push(reqBaseLower + '.htm');
                if (!hasHtmlExt) {
                    targets.push(reqRel + '/index.html');
                    targets.push(reqRel + '/index.htm');
                }
                for (let t = 0; t < targets.length; t++) {
                    const found = blobs.find(b => b.path.toLowerCase() === targets[t]);
                    if (found) {
                        const resolved = '/' + encodeURI(found.path).replace(/^\/+/, '');
                        if (!isPathInStructure(resolved)) return resolved;
                    }
                }
            }
        }
    } catch (e) {}

    return null;
}

async function handleRoute() {
    window.handleRoute = handleRoute;
    const routeToken = ++activeRouteToken;
    let rawHash = decodeURIComponent(window.location.hash.substring(1));
    if (!rawHash) {
        window.history.replaceState(null, null, '#Index/Home');
        rawHash = 'Index/Home';
    }

    let parts = rawHash.split('?');
    let hash = parts[0].replace(/\s+/g, '_');

    if (window.location.hash.includes('%20') || rawHash.includes(' ')) {
        window.history.replaceState(null, null, '#' + hash + (parts[1] ? '?' + parts[1] : ''));
    }

    highlightNav();
    updateReadingProgressBar(null);

    const iframe = document.getElementById('iframe-workspace');
    const mdContainer = document.getElementById('page-content');

    if (hash === 'admin') {
        const ident = window.getUserIdentity();
        if (!ident || !ident.isAdmin) {
            window.location.hash = "Index/Home";
            if (window.guiAlert) window.guiAlert("access denied: admin privileges required.", "restricted");
            return;
        }
        iframe.style.display = 'none';
        setIframeUrlNoHistory(iframe, 'about:blank');
        mdContainer.style.display = 'block';
        mdContainer.scrollTop = 0;
        triggerRouteEnterAnimation(mdContainer);
        recordValidRoute(rawHash);
        if (window.renderAdminPage) window.renderAdminPage();
        return;
    }

    if (hash === 'inbox') {
        const ident = window.getUserIdentity();
        if (!ident || !ident.isOwner) {
            window.location.hash = "Index/Home";
            if (window.guiAlert) window.guiAlert("access denied: owner privileges required.", "restricted");
            return;
        }
        iframe.style.display = 'none';
        setIframeUrlNoHistory(iframe, 'about:blank');
        mdContainer.style.display = 'block';
        mdContainer.scrollTop = 0;
        triggerRouteEnterAnimation(mdContainer);
        recordValidRoute(rawHash);
        if (window.renderInboxPage) window.renderInboxPage();
        return;
    }

    const node = findNodeByHash(hash);

    if (node) {
        if (node.type === 'folder') {
            recordValidRoute(rawHash);
            iframe.style.display = 'none';
            setIframeUrlNoHistory(iframe, 'about:blank');
            mdContainer.style.display = 'block';
            mdContainer.scrollTop = 0;

            let html = `<h1>${window.escapeAttr(node.name)}</h1><p style="color:var(--fg-muted); padding-bottom:12px; border-bottom:1px dashed var(--border);">index directory:</p><div class="folder-toc-list">`;

            if (node.children && node.children.length > 0) {
                node.children.forEach((child, idx) => {
                    const childPath = (node.path + '/' + child.name).split('/').map(s => s.replace(/\s+/g, '_')).join('/');
                    const num = String(idx + 1).padStart(2, '0');
                    const tag = child.type === 'folder' ? 'dir/' : (child.fileType || 'doc');
                    html += `
                        <a href="#${childPath}" class="folder-toc-row">
                            <span class="folder-toc-idx">${num}</span>
                            <span class="folder-toc-name">${window.escapeAttr(child.name)}</span>
                            <span class="folder-toc-dots"></span>
                            <span class="folder-toc-tag">${window.escapeAttr(tag)}</span>
                        </a>
                    `;
                });
            } else {
                html += `<div style="color:var(--fg-muted); font-style:italic;">this folder is empty.</div>`;
            }

            html += `</div>`;
            mdContainer.innerHTML = html;
            triggerRouteEnterAnimation(mdContainer);
            return;
        }

        if (node.fileType === 'commits') {
            recordValidRoute(rawHash);
            iframe.style.display = 'none';
            setIframeUrlNoHistory(iframe, 'about:blank');
            mdContainer.style.display = 'block';
            mdContainer.scrollTop = 0;
            commitPage = 1;
            await renderCommitsPage(mdContainer, true, routeToken);
            if (routeToken !== activeRouteToken) return;
            triggerRouteEnterAnimation(mdContainer);
            return;
        }

        if (node.fileType === 'pdf') {
            const pdfUrl = node.url || node.file || '';
            try {
                const res = await fetch(pdfUrl, { method: 'HEAD' });
                if (routeToken !== activeRouteToken) return;
                if (!res.ok) throw new Error(res.status);
            } catch (e) {
                if (routeToken !== activeRouteToken) return;
                iframe.style.display = 'none';
                setIframeUrlNoHistory(iframe, 'about:blank');
                mdContainer.scrollTop = 0;
                renderNotFoundView(mdContainer, hash);
                triggerRouteEnterAnimation(mdContainer);
                return;
            }
            recordValidRoute(rawHash);
            const pdfSrc = encodeURI(pdfUrl);
            iframe.style.display = 'none';
            setIframeUrlNoHistory(iframe, 'about:blank');
            mdContainer.style.display = 'block';
            mdContainer.scrollTop = 0;
            mdContainer.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; padding-bottom:12px; border-bottom:1px solid var(--border);">
                    <span style="font-family:var(--font-ui); font-size:13px; color:var(--fg-muted);">${window.escapeAttr(node.name)}</span>
                    <a href="${pdfSrc}" target="_blank" download class="ui-btn" style="width:auto; margin:0; padding:8px 14px; text-decoration:none;">open / download pdf ↗</a>
                </div>
                <object data="${pdfSrc}" type="application/pdf" width="100%" height="800px" style="border:1px solid var(--border); background:var(--bg-hover);">
                    <p style="padding:20px; color:var(--fg-muted); font-size:13px;">
                        your device cannot preview this pdf inline.
                        <a href="${pdfSrc}" target="_blank" style="color:var(--accent);">click here to open/download</a>.
                    </p>
                </object>
            `;
            triggerRouteEnterAnimation(mdContainer);
            return;
        }

        if (node.fileType === 'html') {
            try {
                const res = await fetch(node.url);
                if (routeToken !== activeRouteToken) return;
                if (!res.ok) throw new Error(res.status);
            } catch (e) {
                if (routeToken !== activeRouteToken) return;
                iframe.style.display = 'none';
                setIframeUrlNoHistory(iframe, 'about:blank');
                mdContainer.scrollTop = 0;
                renderNotFoundView(mdContainer, hash);
                triggerRouteEnterAnimation(mdContainer);
                return;
            }
            recordValidRoute(rawHash);
            mdContainer.style.display = 'none';
            mdContainer.innerHTML = '';
            iframe.style.display = 'block';
            setIframeUrlNoHistory(iframe, node.url + (parts[1] ? '?' + parts[1] : ''));
            triggerRouteEnterAnimation(iframe);
            return;
        }

        if (node.fileType === 'md') {
            iframe.style.display = 'none';
            setIframeUrlNoHistory(iframe, 'about:blank');
            mdContainer.style.display = 'block';
            mdContainer.scrollTop = 0;
            try {
                const res = await fetch(node.file);
                if (routeToken !== activeRouteToken) return;
                if (!res.ok) {
                    renderNotFoundView(mdContainer, hash);
                } else {
                    const text = await res.text();
                    if (routeToken !== activeRouteToken) return;
                    recordValidRoute(rawHash);
                    mdContainer.innerHTML = window.Devicals.renderMarkdown(text) + `
                        <div class="doc-telemetry-footer">
                            <span>- end of log -</span>
                            <span id="doc-char-count"></span>
                        </div>
                    `;
                    updateWordCount(text);
                }
            } catch (e) {
                if (routeToken !== activeRouteToken) return;
                renderNotFoundView(mdContainer, hash);
            }
            triggerRouteEnterAnimation(mdContainer);
            return;
        }
    }

    iframe.style.display = 'none';
    setIframeUrlNoHistory(iframe, 'about:blank');
    mdContainer.style.display = 'block';
    mdContainer.scrollTop = 0;
    mdContainer.innerHTML = '';
    const standaloneUrl = await resolveStandalonePage(parts[0]);
    if (routeToken !== activeRouteToken) return;
    if (standaloneUrl) {
        window.location.replace(standaloneUrl + (parts[1] ? '?' + parts[1] : ''));
        return;
    }
    renderNotFoundView(mdContainer, hash);
    triggerRouteEnterAnimation(mdContainer);
}

async function renderCommitsPage(container, reset = false, expectedToken = activeRouteToken) {
    if (reset) {
        commitsLoadedPage = 0;
        commitPage = 1;
        container.innerHTML = `
            <h1>commit history</h1>
            <div id="commits-error" style="color:var(--destructive); font-size:12px; font-family:var(--font-ui); margin-top:16px; display:none;"></div>
            <div id="commits-list" style="margin-top:40px;"></div>
            <button id="load-more-commits-btn" class="ui-btn" style="margin-top:20px;" onclick="loadMoreCommits()">load more commits</button>
        `;
    }

    const listEl = document.getElementById('commits-list');
    const errEl = document.getElementById('commits-error');
    const btn = document.getElementById('load-more-commits-btn');
    if (!listEl) return;

    if (errEl) {
        errEl.style.display = 'none';
        errEl.textContent = '';
    }
    if (btn) {
        btn.disabled = true;
        btn.textContent = 'loading...';
    }

    const pageToFetch = commitsLoadedPage + 1;
    const cacheKey = `gh_commits_proxy_p${pageToFetch}`;
    let cachedEntry = null;
    try {
        cachedEntry = JSON.parse(localStorage.getItem(cacheKey) || 'null');
    } catch (e) {}

    let commits = null;
    let usingStaleCache = false;
    let errorMessage = '';

    if (cachedEntry && Array.isArray(cachedEntry.data) && (Date.now() - cachedEntry.ts) < COMMITS_CACHE_TTL) {
        commits = cachedEntry.data;
    } else {
        try {
            const res = await fetch(`${COMMITS_API_URL}/?page=${pageToFetch}&per_page=10`);
            if (expectedToken !== activeRouteToken) return;

            if (!res.ok) {
                errorMessage = `failed to load commits (${res.status}).`;
                if (cachedEntry && Array.isArray(cachedEntry.data)) {
                    commits = cachedEntry.data;
                    usingStaleCache = true;
                } else {
                    throw new Error(errorMessage);
                }
            } else {
                commits = await res.json();
                if (expectedToken !== activeRouteToken) return;
                if (!Array.isArray(commits)) throw new Error('invalid commits response.');
                try {
                    localStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data: commits }));
                } catch (e) {}
            }
        } catch (e) {
            if (expectedToken !== activeRouteToken || !listEl.isConnected) return;
            if (errEl) {
                errEl.textContent = e.message || 'failed to load additional commits.';
                errEl.style.display = 'block';
            }
            if (btn) {
                btn.disabled = false;
                btn.textContent = commitsLoadedPage === 0 ? 'retry' : 'load more commits';
            }
            return;
        }
    }

    if (expectedToken !== activeRouteToken || !listEl.isConnected) return;

    if (usingStaleCache && errEl) {
        errEl.textContent = `${errorMessage} showing cached commits.`;
        errEl.style.display = 'block';
    }

    if (!commits || commits.length === 0) {
        if (btn) btn.style.display = 'none';
        return;
    }

    commitsLoadedPage = pageToFetch;
    commitPage = pageToFetch;

    const escapeHTML = (str) => (str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const rows = commits.map((c) => {
        const sha = (c.sha || '').substring(0, 7);
        const message = escapeHTML((c.commit?.message || '').trim());
        const author = escapeHTML(c.commit?.author?.name || c.author?.login || 'Unknown');
        const dateStr = c.commit?.author?.date;
        const dateDisplay = dateStr ? new Date(dateStr).toLocaleString() : '';

        let filesCreated = 0, filesModified = 0, filesDeleted = 0;
        if (Array.isArray(c.files)) {
            c.files.forEach(f => {
                if (f.status === 'added') filesCreated++;
                else if (f.status === 'removed') filesDeleted++;
                else filesModified++;
            });
        }

        const additions = c.stats?.additions || 0;
        const deletions = c.stats?.deletions || 0;

        const statsHtml = `
            <div style="display:flex; gap:12px; font-size:11px; font-family:var(--font-ui); margin-top:8px; flex-wrap:wrap; align-items:center;">
                ${filesCreated > 0 ? `<span style="color:#5bc98a; font-weight:bold;">+${filesCreated} created</span>` : ''}
                ${filesModified > 0 ? `<span style="color:#e6b450; font-weight:bold;">~${filesModified} modified</span>` : ''}
                ${filesDeleted > 0 ? `<span style="color:#cc5555; font-weight:bold;">-${filesDeleted} deleted</span>` : ''}
                ${additions > 0 ? `<span style="color:#5bc98a; font-weight:bold;">+${additions} lines</span>` : ''}
                ${deletions > 0 ? `<span style="color:#cc5555; font-weight:bold;">-${deletions} lines</span>` : ''}
            </div>
        `;

        return `
            <div style="display: flex; gap: 15px; margin-bottom: 20px;">
                <div style="width: 14px; flex-shrink: 0; display: flex; flex-direction: column; align-items: center;">
                    <div style="width: 2px; flex: 1; background: var(--border);"></div>
                    <div style="color: var(--accent); font-weight: bold; line-height: 1; font-size: 16px;">&#9679;</div>
                    <div style="width: 2px; flex: 1; background: var(--border);"></div>
                </div>
                <div style="flex: 1; min-width: 0; padding-bottom: 20px; border-bottom: 1px dashed var(--border);">
                    <div style="white-space: pre-wrap; word-break: break-word; color: var(--fg-main); font-size: 16px; font-weight: bold;">${message}</div>
                    ${statsHtml}
                    <div style="color: var(--fg-muted); font-size: 12px; margin-top: 10px;">
                        <span style="color:var(--accent);">${sha}</span> &middot; ${author} &middot; ${dateDisplay}
                    </div>
                </div>
            </div>
        `;
    }).join('');

    listEl.innerHTML += rows;

    if (btn) {
        if (commits.length < 10) {
            btn.style.display = 'none';
        } else {
            btn.disabled = false;
            btn.textContent = 'load more commits';
        }
    }
}

window.loadMoreCommits = function () {
    renderCommitsPage(document.getElementById('page-content'), false, activeRouteToken);
};

function updateWordCount(text) {
    const el = document.getElementById('doc-char-count');
    if (!el) return;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const chars = text.length;
    el.textContent = `${words} words · ${chars} chars`;
}

async function loadAnnouncementsToasts() {
    try {
        const { data } = await supabaseClient.from('site_content').select('data').eq('key', 'announcements').single();
        if (data && data.data && data.data.length > 0) {
            const container = document.getElementById('announcement-container');
            data.data.forEach((annText, idx) => {
                if (document.getElementById(`ann-toast-${idx}`)) return;
                const toast = document.createElement('div');
                toast.className = 'announcement-toast';
                toast.id = `ann-toast-${idx}`;
                toast.innerHTML = `
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <span style="color:var(--accent); font-weight:bold; font-size:11px; text-transform:lowercase;">notice</span>
                        <span style="cursor:pointer; color:var(--fg-muted);" onclick="this.closest('.announcement-toast').remove()">✕</span>
                    </div>
                    <div class="announcement-body">${window.Devicals.renderMarkdown(annText)}</div>
                    <div class="announcement-progress-track"><div class="announcement-progress" id="ann-progress-${idx}"></div></div>
                `;
                container.appendChild(toast);

                const bar = toast.querySelector(`#ann-progress-${idx}`);
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        bar.style.transition = 'transform 30s linear';
                        bar.style.transform = 'scaleX(0)';
                    });
                });

                setTimeout(() => {
                    if (toast.isConnected) {
                        toast.style.transition = 'opacity 0.4s ease';
                        toast.style.opacity = '0';
                        setTimeout(() => toast.remove(), 400);
                    }
                }, 30000);
            });
        }
    } catch (e) {}
}

window.dismissWarning = async function (id, el) {
    el.closest('.announcement-toast').remove();
    let dismissed = JSON.parse(localStorage.getItem('dismissed_warnings') || '[]');
    if (!dismissed.includes(id)) dismissed.push(id);
    localStorage.setItem('dismissed_warnings', JSON.stringify(dismissed));
    await supabaseClient.from('warnings').update({ seen: true }).eq('id', id);
};

async function loadPersistentWarnings() {
    if (!currentUser) return;
    try {
        const { data: allWarnings } = await supabaseClient
            .from('warnings')
            .select('*')
            .eq('user_id', currentUser.id)
            .order('created_at', { ascending: false });
        if (allWarnings) window._myWarnings = allWarnings;

        renderAuthModal();

        const { data, error } = await supabaseClient
            .from('warnings')
            .select('*')
            .eq('user_id', currentUser.id)
            .eq('seen', false)
            .order('created_at', { ascending: false });
        if (error || !data) return;

        const container = document.getElementById('announcement-container');
        let dismissed = JSON.parse(localStorage.getItem('dismissed_warnings') || '[]');

        data.forEach((w) => {
            if (dismissed.includes(w.id) || document.getElementById(`warn-toast-${w.id}`)) return;
            const toast = document.createElement('div');
            toast.className = 'announcement-toast warning-toast';
            toast.id = `warn-toast-${w.id}`;
            toast.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <span style="color:var(--destructive); font-weight:bold; font-size:11px; text-transform:lowercase;">warning issued</span>
                    <span style="cursor:pointer; color:var(--fg-muted);" onclick="dismissWarning('${w.id}', this)">✕</span>
                </div>
                <div class="announcement-body">${window.escapeAttr(w.message)}</div>
                ${w.issued_by_name ? `<div style="font-size:10px; color:var(--fg-muted);">- ${window.escapeAttr(w.issued_by_name)}</div>` : ''}
            `;
            container.appendChild(toast);
        });
    } catch (e) {}
}

async function bootApp() {
    initPresetEditorSelectors();
    loadSettingsLocally();
    updateAuthStatusIndicators();
    await loadNavigation();
    window.addEventListener('hashchange', () => {
        document.body.classList.remove('sidebar-open');
        handleRoute();
    });
    window.addEventListener('resize', () => {
        requestAnimationFrame(updateNavIndicator);
    }, { passive: true });
    window.addEventListener('online', () => {
        if (currentUser && !authVerifiedWithServer) {
            initAuth();
        }
    });
    handleRoute();
    initAuth();
    loadAnnouncementsToasts();

    const wsIframe = document.getElementById('iframe-workspace');
    if (wsIframe) {
        wsIframe.addEventListener('load', function () {
            try {
                if (window.syncIframeTheme) window.syncIframeTheme();
                const iwin = this.contentWindow;
                const idoc = this.contentDocument || (iwin && iwin.document);
                if (iwin && !iwin.__devicalsKeyBridge) {
                    iwin.__devicalsKeyBridge = true;
                    iwin.addEventListener('keydown', function (ev) {
                        if (ev.defaultPrevented) return;
                        window.handleGlobalKeydown(ev);
                    });
                }
                if (idoc && !idoc.querySelector('meta[name="viewport"]')) {
                    const meta = idoc.createElement('meta');
                    meta.name = 'viewport';
                    meta.content = 'width=device-width, initial-scale=1.0';
                    idoc.head.appendChild(meta);
                }
                if (idoc) {
                    idoc.addEventListener('scroll', function (ev) {
                        const target = ev.target === idoc ? (idoc.documentElement || idoc.body) : ev.target;
                        if (!target || target.scrollHeight <= target.clientHeight) return;
                        const pct = Math.min(100, Math.max(0, (target.scrollTop / (target.scrollHeight - target.clientHeight)) * 100));
                        const fill = document.getElementById('reading-progress-fill');
                        if (fill) fill.style.width = pct + '%';
                    }, true);
                }
            } catch (e) {}
        });
    }

    const pageEl = document.getElementById('page-content');
    if (pageEl) {
        pageEl.addEventListener('scroll', () => updateReadingProgressBar(pageEl));
    }

    if (!window._globalBanWatcher) {
        window._globalBanWatcher = setInterval(async () => {
            if (!currentUser || !currentUser.id || document.hidden || navigator.onLine === false) return;
            if (!authVerifiedWithServer) {
                initAuth();
                return;
            }
            try {
                const { data, error } = await supabaseClient.from('profiles').select('is_banned').eq('id', currentUser.id).maybeSingle();
                if (!error && data && data.is_banned === true) {
                    clearCustomSession();
                    guiAlert("your account has been suspended.", "access denied");
                }
            } catch (e) {}
        }, 10000);
    }

    document.addEventListener('click', (e) => {
        const link = e.target.closest('a');
        if (!link) return;

        const href = link.getAttribute('href');
        if (!href || href.startsWith('javascript:')) return;
        if (href.startsWith('mailto:') || link.hasAttribute('download')) return;
        if (link.target === '_blank') return;

        let urlObj;
        try {
            urlObj = new URL(link.href, window.location.href);
        } catch (err) {
            return;
        }

        const isSameOrigin = urlObj.origin === window.location.origin;
        const isHashOnly = href.startsWith('#');
        const cleanPath = urlObj.pathname.replace(/^\/+/, '');
        const isIndexRoute = isHashOnly || (isSameOrigin && urlObj.hash && (cleanPath === '' || cleanPath === 'index.html'));

        if (isIndexRoute) {
            e.preventDefault();
            let targetHash = urlObj.hash ? urlObj.hash.substring(1) : 'Index/Home';
            if (targetHash.startsWith('/')) targetHash = targetHash.substring(1);

            if (window.location.hash === '#' + targetHash) {
                if (window.handleRoute) window.handleRoute();
            } else {
                window.location.hash = targetHash;
            }
            return;
        }

        if (isSameOrigin) return;

        e.preventDefault();
        window.open(link.href, '_blank', 'noopener,noreferrer');
    });
}

window.Devicals.ready(bootApp);