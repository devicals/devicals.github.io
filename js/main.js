(function () {
    var FLAG_THEMES = [
        'pride', 'progress', 'devicals',
        'aro', 'ace', 'aroace', 'demisexual', 'demiromantic',
        'bi', 'pan', 'omni', 'polysexual', 'abrosexual', 'lesbian', 'vincian', 'polyam',
        'trans', 'nonbinary', 'genderfluid', 'genderqueer', 'agender', 'intersex',
        'librafem', 'libramasc', 'libranonbinary', 'librafluid',
        'demiboy', 'demigirl', 'deminonbinary', 'bigender', 'pangender', 'xenogender', 'unlabeled'
    ];

    var LIGHT_VARIANT_THEMES = FLAG_THEMES.concat([
        'obsidian', 'phosphor', 'redshift', 'cobalt', 'copper', 'sakura', 'monochrome', 'abyss', 'solar'
    ]);

    function getEarlySeasonalEvent(now) {
        var dObj = now || new Date();
        var y = dObj.getFullYear();
        var m = dObj.getMonth() + 1;
        var d = dObj.getDate();
        var feb15 = new Date(y, 1, 15);
        var aroStart = 15 + ((7 - feb15.getDay()) % 7);
        var oct31Dow = new Date(y, 9, 31).getDay();
        var aceEnd = 31 - ((oct31Dow + 1) % 7);
        var aceStart = aceEnd - 6;

        var list = [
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

        var curVal = m * 100 + d;
        var best = null;
        for (var i = 0; i < list.length; i++) {
            var ev = list[i];
            if (curVal >= ev.sm * 100 + ev.sd && curVal <= ev.em * 100 + ev.ed) {
                if (!best || ev.dur < best.dur) best = ev;
            }
        }
        return best ? { id: y + ':' + best.key, theme: best.theme } : null;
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
            if (localStorage.getItem('seasonal-pride-themes') !== 'false') {
                var activeEv = getEarlySeasonalEvent(new Date());
                if (activeEv && localStorage.getItem('seasonal-override-event') !== activeEv.id) {
                    base = activeEv.theme;
                }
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
            if (savedFilter === 'crt-bend' || savedFilter === 'crt-full') {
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
            body: ['bg-canvas.js', 'custom-select.js', 'app.js', 'admin.js', 'inbox.js']
        },
        '404': {
            libs: [],
            body: ['bg-canvas.js']
        },
        home: {
            libs: ['supabase', 'marked', 'dompurify'],
            body: ['bg-canvas.js']
        },
        blogs: {
            libs: ['supabase', 'marked', 'dompurify'],
            body: ['bg-canvas.js']
        },
        downloads: {
            libs: ['supabase'],
            body: ['bg-canvas.js']
        },
        projects: {
            libs: ['supabase'],
            body: ['bg-canvas.js']
        },
        events: {
            libs: ['supabase', 'luxon'],
            body: ['bg-canvas.js', 'custom-select.js']
        },
        codes: {
            libs: [],
            body: ['bg-canvas.js', 'custom-select.js']
        },
        fxtwitter: {
            libs: [],
            body: ['bg-canvas.js']
        },
        ranking: {
            libs: ['supabase'],
            body: ['bg-canvas.js', 'custom-select.js']
        }
    };

    var manifest = MANIFESTS[pageName] || { libs: [], body: ['bg-canvas.js'] };
    var supabaseInstance = null;
    var readyCallbacks = [];
    var isBootComplete = false;
    var toastTimer = null;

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

    function showCopyToast(text) {
        var toast = document.getElementById('copy-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'copy-toast';
            toast.className = 'copy-toast';
            var mount = document.getElementById('fx-stage') || document.body;
            mount.appendChild(toast);
        }
        toast.textContent = text || 'link copied';
        toast.classList.add('show');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
            toast.classList.remove('show');
        }, 1600);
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
        showCopyToast: showCopyToast,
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