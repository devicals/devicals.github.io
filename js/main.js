(function () {
    var FLAG_THEMES = [
        'pride', 'progress', 'devicals',
        'aro', 'ace', 'aroace', 'demisexual', 'demiromantic',
        'bi', 'pan', 'omni', 'polysexual', 'abrosexual', 'lesbian', 'vincian', 'polyam',
        'trans', 'nonbinary', 'genderfluid', 'genderqueer', 'agender', 'intersex',
        'librafem', 'libramasc', 'libranonbinary', 'librafluid',
        'demiboy', 'demigirl', 'deminonbinary', 'bigender', 'pangender', 'xenogender', 'unlabeled'
    ];

    var HOLIDAY_THEMES = ['easter', 'halloween', 'christmas', 'newyears'];

    var LIGHT_VARIANT_THEMES = FLAG_THEMES.concat(HOLIDAY_THEMES).concat([
        'obsidian', 'phosphor', 'redshift', 'cobalt', 'copper', 'sakura', 'monochrome', 'abyss', 'solar'
    ]);

    function getEarlyEasterDate(y) {
        var a = y % 19;
        var b = Math.floor(y / 100);
        var c = y % 100;
        var d = Math.floor(b / 4);
        var e = b % 4;
        var f = Math.floor((b + 8) / 25);
        var g = Math.floor((b - f + 1) / 3);
        var h = (19 * a + b - d - g + 15) % 30;
        var i = Math.floor(c / 4);
        var k = c % 4;
        var l = (32 + 2 * e + 2 * i - h - k) % 7;
        var m = Math.floor((a + 11 * h + 22 * l) / 451);
        var month = Math.floor((h + l - 7 * m + 114) / 31);
        var day = ((h + l - 7 * m + 114) % 31) + 1;
        return new Date(y, month - 1, day);
    }

    function getEarlyAutoEvent(now) {
        var dObj = now || new Date();
        var y = dObj.getFullYear();
        var m = dObj.getMonth() + 1;
        var d = dObj.getDate();
        var today = new Date(y, m - 1, d);
        var curVal = m * 100 + d;

        var holidayEnabled = localStorage.getItem('seasonal-holiday-themes') !== 'false';
        var prideEnabled = localStorage.getItem('seasonal-pride-themes') !== 'false';
        var holidayOverride = localStorage.getItem('seasonal-override-holiday');
        var prideOverride = localStorage.getItem('seasonal-override-pride') || localStorage.getItem('seasonal-override-event');

        var candidates = [];

        if (holidayEnabled) {
            var easter = getEarlyEasterDate(y);
            var easterStart = new Date(y, easter.getMonth(), easter.getDate() - 6);
            var holidays = [
                { id: y + ':new-years', theme: 'newyears', start: new Date(y, 0, 1), end: new Date(y, 0, 1), dur: 2 },
                { id: y + ':easter-week', theme: 'easter', start: easterStart, end: easter, dur: 7 },
                { id: y + ':halloween', theme: 'halloween', start: new Date(y, 9, 31), end: new Date(y, 9, 31), dur: 1 },
                { id: y + ':christmas', theme: 'christmas', start: new Date(y, 11, 24), end: new Date(y, 11, 26), dur: 3 },
                { id: (y + 1) + ':new-years', theme: 'newyears', start: new Date(y, 11, 31), end: new Date(y, 11, 31), dur: 2 }
            ];
            for (var hi = 0; hi < holidays.length; hi++) {
                var hev = holidays[hi];
                if (today >= hev.start && today <= hev.end && holidayOverride !== hev.id) {
                    candidates.push({ id: hev.id, theme: hev.theme, dur: hev.dur, priority: 0 });
                }
            }
        }

        if (prideEnabled) {
            var feb15 = new Date(y, 1, 15);
            var aroStart = 15 + ((7 - feb15.getDay()) % 7);
            var oct31Dow = new Date(y, 9, 31).getDay();
            var aceEnd = 31 - ((oct31Dow + 1) % 7);
            var aceStart = aceEnd - 6;

            var prides = [
                { key: 'trans-visibility', theme: 'trans', sm: 3, sd: 31, em: 3, ed: 31, dur: 1 },
                { key: 'ace-day', theme: 'ace', sm: 4, sd: 6, em: 4, ed: 6, dur: 1 },
                { key: 'lesbian-visibility', theme: 'lesbian', sm: 4, sd: 26, em: 4, ed: 26, dur: 1 },
                { key: 'agender-day', theme: 'agender', sm: 5, sd: 19, em: 5, ed: 19, dur: 1 },
                { key: 'pan-visibility', theme: 'pan', sm: 5, sd: 24, em: 5, ed: 24, dur: 1 },
                { key: 'omni-visibility', theme: 'omni', sm: 7, sd: 6, em: 7, ed: 6, dur: 1 },
                { key: 'nonbinary-day', theme: 'nonbinary', sm: 7, sd: 14, em: 7, ed: 14, dur: 1 },
                { key: 'bi-visibility', theme: 'bi', sm: 9, sd: 23, em: 9, ed: 23, dur: 1 },
                { key: 'intersex-awareness', theme: 'intersex', sm: 10, sd: 26, em: 10, ed: 26, dur: 1 },
                { key: 'intersex-remembrance', theme: 'intersex', sm: 11, sd: 8, em: 11, ed: 8, dur: 1 },
                { key: 'trans-remembrance', theme: 'trans', sm: 11, sd: 20, em: 11, ed: 20, dur: 1 },
                { key: 'pan-pride', theme: 'pan', sm: 12, sd: 8, em: 12, ed: 8, dur: 1 },
                { key: 'aro-week', theme: 'aro', sm: 2, sd: aroStart, em: 2, ed: aroStart + 6, dur: 7 },
                { key: 'ace-week', theme: 'ace', sm: 10, sd: aceStart, em: 10, ed: aceEnd, dur: 7 },
                { key: 'trans-week', theme: 'trans', sm: 11, sd: 13, em: 11, ed: 19, dur: 7 },
                { key: 'pride-month', theme: 'pride', sm: 6, sd: 1, em: 6, ed: 30, dur: 30 }
            ];
            for (var pi = 0; pi < prides.length; pi++) {
                var pev = prides[pi];
                var pid = y + ':' + pev.key;
                if (curVal >= pev.sm * 100 + pev.sd && curVal <= pev.em * 100 + pev.ed && prideOverride !== pid) {
                    candidates.push({ id: pid, theme: pev.theme, dur: pev.dur, priority: 1 });
                }
            }
        }

        if (!candidates.length) return null;
        candidates.sort(function (a, b) {
            return (a.dur - b.dur) || (a.priority - b.priority);
        });
        return candidates[0];
    }

    function applyEarlyAppearance() {
        var effective = null;
        var savedFont = null;
        var savedFilter = null;
        if (window.self !== window.top) {
            try {
                var pDoc = window.parent && window.parent.document.documentElement;
                if (pDoc) {
                    effective = pDoc.getAttribute('data-theme');
                    savedFont = pDoc.getAttribute('data-font');
                }
            } catch (e) {}
        }
        if (!effective) {
            var base = localStorage.getItem('theme') || 'primary';
            var activeEv = getEarlyAutoEvent(new Date());
            if (activeEv) {
                base = activeEv.theme;
            }
            var isDark = localStorage.getItem('dark-mode') !== 'false';
            effective = isDark ? base : (LIGHT_VARIANT_THEMES.indexOf(base) !== -1 ? base + '-light' : 'light');
        }
        document.documentElement.setAttribute('data-theme', effective);
        var cleanBase = effective.replace(/-light$/, '');
        if (FLAG_THEMES.indexOf(cleanBase) !== -1) {
            document.documentElement.setAttribute('data-flag-theme', '1');
        } else {
            document.documentElement.removeAttribute('data-flag-theme');
        }

        savedFont = savedFont || localStorage.getItem('site-font') || 'default';
        if (savedFont && savedFont !== 'default') {
            var quoted = '"' + savedFont.replace(/"/g, '\\"') + '"';
            document.documentElement.setAttribute('data-font', savedFont);
            document.documentElement.style.setProperty('--font-text', quoted + ', serif');
            document.documentElement.style.setProperty('--font-ui', quoted + ', monospace');
        }

        if (window.self === window.top) {
            savedFilter = localStorage.getItem('screen-filter') || 'none';
            if (savedFilter === 'crt-bend' || savedFilter === 'crt-full' || savedFilter === 'pixelate') {
                savedFilter = 'none';
                localStorage.setItem('screen-filter', 'none');
            }
            if (savedFilter && savedFilter !== 'none') {
                document.documentElement.setAttribute('data-filter', savedFilter);
            }
        }
    }

    applyEarlyAppearance();

    var currentScript = document.currentScript;
    var jsBase = currentScript && currentScript.src
        ? new URL('.', currentScript.src).href
        : new URL('/js/', window.location.href).href;

    var pageName = (currentScript && currentScript.getAttribute('data-page')) || '';
    if (!pageName) {
        var p = (window.location.pathname || '').toLowerCase();
        if (p.endsWith('/404.html') || p === '/404') pageName = '404';
        else if (p.indexOf('/pages/') !== -1) pageName = p.split('/').pop().replace(/\.html?$/, '');
        else pageName = 'index';
    }

    var SUPABASE_URL = 'https://wtasesmqwpnbwzdynnas.supabase.co';
    var SUPABASE_KEY = 'sb_publishable_ay0PuIePjZwrEgP5XpD5iQ_W5wC-5g9';

    var CDN = {
        supabase: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',
        marked: 'https://cdnjs.cloudflare.com/ajax/libs/marked/11.1.1/marked.min.js',
        dompurify: 'https://cdnjs.cloudflare.com/ajax/libs/dompurify/3.1.6/purify.min.js',
        jsyaml: 'https://cdnjs.cloudflare.com/ajax/libs/js-yaml/4.1.0/js-yaml.min.js',
        luxon: 'https://cdn.jsdelivr.net/npm/luxon@3.4.4/build/global/luxon.min.js'
    };

    var MANIFESTS = {
        index: {
            libs: ['supabase', 'marked', 'dompurify', 'jsyaml'],
            body: ['bg-canvas.js', 'effects.js', 'custom-select.js', 'app.js', 'admin.js', 'inbox.js']
        },
        '404': {
            libs: [],
            body: ['bg-canvas.js', 'effects.js']
        },
        home: {
            libs: ['supabase', 'marked', 'dompurify'],
            body: ['bg-canvas.js', 'effects.js']
        },
        blogs: {
            libs: ['supabase', 'marked', 'dompurify'],
            body: ['bg-canvas.js', 'effects.js']
        },
        downloads: {
            libs: ['supabase'],
            body: ['bg-canvas.js', 'effects.js']
        },
        projects: {
            libs: ['supabase'],
            body: ['bg-canvas.js', 'effects.js']
        },
        events: {
            libs: ['supabase', 'luxon'],
            body: ['bg-canvas.js', 'effects.js', 'custom-select.js']
        },
        codes: {
            libs: [],
            body: ['bg-canvas.js', 'effects.js', 'custom-select.js']
        },
        fxtwitter: {
            libs: [],
            body: ['bg-canvas.js', 'effects.js']
        },
        ranking: {
            libs: ['supabase'],
            body: ['bg-canvas.js', 'effects.js', 'custom-select.js']
        }
    };

    var manifest = MANIFESTS[pageName] || { libs: [], body: ['bg-canvas.js', 'effects.js'] };
    var supabaseInstance = null;
    var readyCallbacks = [];
    var isBootComplete = false;

    function loadScript(src, isCrossOrigin) {
        return new Promise(function (resolve, reject) {
            var s = document.createElement('script');
            s.src = src;
            s.async = false;
            if (isCrossOrigin) s.crossOrigin = 'anonymous';
            s.onload = function () { resolve(); };
            s.onerror = function (err) { reject(err); };
            document.head.appendChild(s);
        });
    }

    function waitDomReady() {
        return new Promise(function (resolve) {
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', resolve, { once: true });
            } else {
                resolve();
            }
        });
    }

    function escapeHTML(str) {
        return (str || '').toString()
            .replace(/&/g, '&amp;')
            .replace(/"/g, '&quot;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    function renderMarkdown(md) {
        var raw = (md || '').toString();
        if (!window.marked || typeof window.marked.parse !== 'function') {
            return escapeHTML(raw);
        }
        var parsed = window.marked.parse(raw);
        if (window.DOMPurify && typeof window.DOMPurify.sanitize === 'function') {
            return window.DOMPurify.sanitize(parsed, { ADD_TAGS: ['center'] });
        }
        return parsed;
    }

    function getSupabase() {
        if (supabaseInstance) return supabaseInstance;
        if (window.supabase && window.supabase.createClient) {
            supabaseInstance = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
        }
        return supabaseInstance;
    }

    function getIdentity() {
        try {
            if (window.parent && window.parent !== window && window.parent.getUserIdentity) {
                return window.parent.getUserIdentity();
            }
        } catch (e) {}
        try {
            var sessionStr = localStorage.getItem('custom_auth_session');
            if (sessionStr) {
                var u = JSON.parse(sessionStr);
                if (u && !u.is_banned) {
                    var name = (u.username || '').trim().toLowerCase();
                    var email = (u.email || '').trim().toLowerCase();
                    var isOwner = u.is_owner === true || name === 'error dev' || email === '3rr0r.d3v@gmail.com';
                    var isAdmin = u.is_admin === true || isOwner;
                    return { user: u, profile: u, isOwner: isOwner, isAdmin: isAdmin, username: u.username || null };
                }
            }
        } catch (e) {}
        return { user: null, profile: null, isOwner: false, isAdmin: false, username: null };
    }

    function formPrompt(fields, title) {
        try {
            if (window.parent && window.parent !== window && window.parent.guiForm) {
                return window.parent.guiForm(fields, title);
            }
        } catch (e) {}
        var result = {};
        for (var i = 0; i < fields.length; i++) {
            var f = fields[i];
            var val = prompt(f.label, f.value || '');
            if (val === null) return Promise.resolve(null);
            result[f.key] = val;
        }
        return Promise.resolve(result);
    }

    function confirmAction(msg, title) {
        try {
            if (window.parent && window.parent !== window && window.parent.guiConfirm) {
                return window.parent.guiConfirm(msg, title);
            }
        } catch (e) {}
        return Promise.resolve(confirm(msg));
    }

    function alertAction(msg, title) {
        try {
            if (window.parent && window.parent !== window && window.parent.guiAlert) {
                window.parent.guiAlert(msg, title);
                return;
            }
        } catch (e) {}
        alert(msg);
    }

    function authorTag(profile) {
        try {
            if (window.parent && window.parent !== window && window.parent.authorTagHTML) {
                return window.parent.authorTagHTML(profile);
            }
        } catch (e) {}
        if (!profile) return '';
        var isOwnerAuthor = profile.is_owner === true || (profile.username || '').toLowerCase() === 'error dev';
        var label = isOwnerAuthor ? 'error dev' : (profile.username || 'unnamed');
        var color = isOwnerAuthor ? 'var(--accent)' : 'var(--fg-muted)';
        return '<span style="font-size:10px; color:' + color + '; border:1px solid var(--border); padding:2px 6px; margin-left:6px; white-space:nowrap;">' + escapeHTML(label) + '</span>';
    }

    function resolveAuthors(ids) {
        try {
            if (window.parent && window.parent !== window && window.parent.resolveAuthorsMap) {
                return window.parent.resolveAuthorsMap(ids);
            }
        } catch (e) {}
        var uniqueIds = [];
        (ids || []).forEach(function (id) {
            if (id && uniqueIds.indexOf(id) === -1) uniqueIds.push(id);
        });
        if (!uniqueIds.length) return Promise.resolve({});
        var sb = getSupabase();
        if (!sb) return Promise.resolve({});
        return sb.from('profiles').select('id, username, is_owner, is_admin').in('id', uniqueIds).then(function (res) {
            var map = {};
            (res.data || []).forEach(function (p) { map[p.id] = p; });
            return map;
        }).catch(function () { return {}; });
    }

    function setupSubpageBridge() {
        if (window.self === window.top) return;

        window.__devicalsKeyBridge = true;
        window.addEventListener('keydown', function (e) {
            if (e.defaultPrevented) return;
            try {
                if (window.parent && typeof window.parent.handleGlobalKeydown === 'function') {
                    window.parent.handleGlobalKeydown(e);
                }
            } catch (err) {}
        });

        document.addEventListener('click', function (e) {
            if (e.defaultPrevented) return;
            var link = e.target.closest('a');
            if (!link) return;
            var href = link.getAttribute('href');
            if (!href || href.startsWith('javascript:') || href.startsWith('mailto:') || link.hasAttribute('download')) return;
            if (link.target === '_blank') return;

            var urlObj;
            try {
                urlObj = new URL(link.href, window.location.href);
            } catch (err) {
                return;
            }

            var isSameOrigin = urlObj.origin === window.location.origin;
            var isHashOnly = href.startsWith('#');
            var cleanPath = urlObj.pathname.replace(/^\/+/, '');
            var isIndexRoute = isHashOnly || (isSameOrigin && urlObj.hash && (cleanPath === '' || cleanPath === 'index.html'));

            if (isIndexRoute) {
                e.preventDefault();
                var targetHash = urlObj.hash ? urlObj.hash.substring(1) : 'Index/Home';
                if (targetHash.startsWith('/')) targetHash = targetHash.substring(1);
                if (window.parent.location.hash === '#' + targetHash) {
                    if (window.parent.handleRoute) window.parent.handleRoute();
                } else {
                    window.parent.location.hash = targetHash;
                }
                return;
            }

            if (isSameOrigin) {
                e.preventDefault();
                window.top.location.href = urlObj.href;
                return;
            }

            e.preventDefault();
            window.open(link.href, '_blank', 'noopener,noreferrer');
        });
    }

    window.Devicals = {
        page: pageName,
        supabaseUrl: SUPABASE_URL,
        supabaseKey: SUPABASE_KEY,
        getSupabase: getSupabase,
        getIdentity: getIdentity,
        escapeHTML: escapeHTML,
        renderMarkdown: renderMarkdown,
        formPrompt: formPrompt,
        confirmAction: confirmAction,
        alertAction: alertAction,
        authorTag: authorTag,
        resolveAuthors: resolveAuthors,
        ready: function (fn) {
            if (typeof fn !== 'function') return;
            if (isBootComplete) fn();
            else readyCallbacks.push(fn);
        }
    };

    var headLoads = [loadScript(jsBase + 'theme.js', false)];
    manifest.libs.forEach(function (key) {
        if (CDN[key]) headLoads.push(loadScript(CDN[key], true));
    });

    Promise.all([Promise.all(headLoads), waitDomReady()]).then(function () {
        if (pageName !== 'index' && pageName !== '404') {
            setupSubpageBridge();
        }
        var chain = Promise.resolve();
        manifest.body.forEach(function (file) {
            chain = chain.then(function () {
                return loadScript(jsBase + file, false);
            });
        });
        return chain;
    }).then(function () {
        isBootComplete = true;
        while (readyCallbacks.length) {
            var cb = readyCallbacks.shift();
            try { cb(); } catch (e) { console.error(e); }
        }
    }).catch(function (err) {
        console.error('loader error:', err);
    });
})();