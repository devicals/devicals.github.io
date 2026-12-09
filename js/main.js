(function () {
    var API_BASE = 'https://devicals-api.3rr0r-d3v.workers.dev';
    var SESSION_KEY = 'custom_auth_session';
    var REPO_TREE_CACHE_KEY = 'devicals_repo_tree_v1';
    var REPO_TREE_TTL = 10 * 60 * 1000;

    function getTodayDateKey() {
        var d = new Date();
        return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    }

    function applyEarlyAppearance() {
        var effective = null;
        var flagAttr = null;
        var savedFont = null;
        var savedStyle = null;
        var savedNavPos = null;
        var savedStartBtn = null;
        var savedTopbar = null;
        var savedTaskbar = null;
        if (window.self !== window.top) {
            try {
                var pDoc = window.parent && window.parent.document.documentElement;
                if (pDoc) {
                    effective = pDoc.getAttribute('data-theme');
                    flagAttr = pDoc.getAttribute('data-flag-theme');
                    savedFont = pDoc.getAttribute('data-font');
                    savedStyle = pDoc.getAttribute('data-style') || 'default';
                    savedNavPos = pDoc.getAttribute('data-nav-pos');
                    savedStartBtn = pDoc.getAttribute('data-start-btn');
                    savedTopbar = pDoc.getAttribute('data-topbar');
                    savedTaskbar = pDoc.getAttribute('data-taskbar');
                }
            } catch (e) {}
        }
        if (!effective) {
            try {
                var cached = JSON.parse(localStorage.getItem('devicals-cached-theme') || 'null');
                if (cached && cached.date === getTodayDateKey() && cached.theme) {
                    effective = cached.theme;
                    flagAttr = cached.isFlag ? '1' : null;
                }
            } catch (e) {}
        }
        if (!effective) {
            var base = localStorage.getItem('theme') || 'primary';
            var isDark = localStorage.getItem('dark-mode') !== 'false';
            effective = isDark ? base : (base === 'primary' ? 'light' : base + '-light');
        }
        document.documentElement.setAttribute('data-theme', effective);
        if (flagAttr === '1') {
            document.documentElement.setAttribute('data-flag-theme', '1');
        } else {
            document.documentElement.removeAttribute('data-flag-theme');
        }

        savedStyle = savedStyle || localStorage.getItem('site-style') || 'default';
        if (savedStyle === 'editorial') savedStyle = 'default';
        if (savedStyle && savedStyle !== 'default') {
            document.documentElement.setAttribute('data-style', savedStyle);
        } else {
            document.documentElement.removeAttribute('data-style');
        }

        var taskbarOff = savedTaskbar === 'off' || (savedTaskbar === null && localStorage.getItem('taskbar-enabled') === 'false');
        var topbarOff = savedTopbar === 'off' || (savedTopbar === null && localStorage.getItem('topbar-enabled') === 'false');

        if (!savedNavPos) {
            if ((savedStyle === 'win95' || savedStyle === 'aero') && !taskbarOff) {
                savedNavPos = localStorage.getItem('taskbar-pos') === 'top' ? 'top' : 'bottom';
            } else {
                savedNavPos = localStorage.getItem('sidebar-pos') === 'right' ? 'right' : 'left';
            }
        }
        document.documentElement.setAttribute('data-nav-pos', savedNavPos);

        if (savedStartBtn === 'off' || (savedStartBtn === null && localStorage.getItem('start-btn-enabled') === 'false')) {
            document.documentElement.setAttribute('data-start-btn', 'off');
        } else {
            document.documentElement.removeAttribute('data-start-btn');
        }

        if (topbarOff) {
            document.documentElement.setAttribute('data-topbar', 'off');
        } else {
            document.documentElement.removeAttribute('data-topbar');
        }

        if (taskbarOff) {
            document.documentElement.setAttribute('data-taskbar', 'off');
        } else {
            document.documentElement.removeAttribute('data-taskbar');
        }

        savedFont = savedFont || localStorage.getItem('site-font') || 'default';
        if (savedFont && savedFont !== 'default') {
            var quoted = '"' + savedFont.replace(/"/g, '\\"') + '"';
            document.documentElement.setAttribute('data-font', savedFont);
            document.documentElement.style.setProperty('--font-text', quoted + ', serif');
            document.documentElement.style.setProperty('--font-ui', quoted + ', monospace');
        }

        if (window.self === window.top) {
            var savedFilter = localStorage.getItem('screen-filter') || 'none';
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

    var CDN = {
        marked: { src: 'https://cdnjs.cloudflare.com/ajax/libs/marked/11.1.1/marked.min.js' },
        dompurify: { src: 'https://cdnjs.cloudflare.com/ajax/libs/dompurify/3.1.6/purify.min.js' },
        jsyaml: {
            src: 'https://cdnjs.cloudflare.com/ajax/libs/js-yaml/4.1.0/js-yaml.min.js',
            integrity: 'sha384-+pxiN6T7yvpryuJmE1gM9PX7yQit15auDb+ZwwvJOd/4be2Cie5/IuVXgQb/S9du'
        },
        luxon: { src: 'https://cdn.jsdelivr.net/npm/luxon@3.4.4/build/global/luxon.min.js' }
    };

    var MANIFESTS = {
        index: {
            libs: ['marked', 'dompurify', 'jsyaml'],
            body: ['bg-canvas.js', 'effects.js', 'sounds.js', 'custom-select.js', 'app.js', 'admin.js', 'inbox.js']
        },
        '404': {
            libs: [],
            body: ['bg-canvas.js', 'effects.js', 'sounds.js']
        },
        home: {
            libs: ['marked', 'dompurify'],
            body: ['bg-canvas.js', 'effects.js', 'sounds.js']
        },
        blogs: {
            libs: ['marked', 'dompurify'],
            body: ['bg-canvas.js', 'effects.js', 'sounds.js']
        },
        downloads: {
            libs: [],
            body: ['bg-canvas.js', 'effects.js', 'sounds.js']
        },
        projects: {
            libs: [],
            body: ['bg-canvas.js', 'effects.js', 'sounds.js']
        },
        events: {
            libs: ['luxon'],
            body: ['bg-canvas.js', 'effects.js', 'sounds.js', 'custom-select.js']
        },
        codes: {
            libs: [],
            body: ['bg-canvas.js', 'effects.js', 'sounds.js', 'custom-select.js']
        },
        fxtwitter: {
            libs: [],
            body: ['bg-canvas.js', 'effects.js', 'sounds.js']
        },
        ranking: {
            libs: [],
            body: ['bg-canvas.js', 'effects.js', 'sounds.js', 'custom-select.js']
        }
    };

    var manifest = MANIFESTS[pageName] || { libs: [], body: ['bg-canvas.js', 'effects.js', 'sounds.js'] };
    var readyCallbacks = [];
    var isBootComplete = false;
    var markedConfigured = false;

    function loadScript(entry, isCrossOrigin) {
        var src = typeof entry === 'string' ? entry : entry.src;
        var integrity = typeof entry === 'object' && entry.integrity ? entry.integrity : '';
        return new Promise(function (resolve, reject) {
            var s = document.createElement('script');
            s.src = src;
            s.async = false;
            if (isCrossOrigin) s.crossOrigin = 'anonymous';
            if (integrity) s.integrity = integrity;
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
            .replace(/'/g, '&#39;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    function renderMarkdown(md) {
        var raw = (md || '').toString();
        if (!window.marked || typeof window.marked.parse !== 'function') {
            return escapeHTML(raw);
        }
        if (!markedConfigured && typeof window.marked.use === 'function') {
            window.marked.use({ breaks: true, gfm: true });
            markedConfigured = true;
        }
        var normalized = raw.replace(/(^|[\s\n])(data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+)/gi, '$1![image]($2)');
        var parsed = window.marked.parse(normalized);
        if (window.DOMPurify && typeof window.DOMPurify.sanitize === 'function') {
            return window.DOMPurify.sanitize(parsed, {
                ADD_TAGS: ['center'],
                ADD_DATA_URI_TAGS: ['img']
            });
        }
        return parsed;
    }

    function compressImageFile(file, options) {
        var opts = options || {};
        var maxDim = opts.maxDim || 1000;
        var quality = opts.quality || 0.80;
        var maxGifBytes = opts.maxGifBytes || 768000;
        return new Promise(function (resolve, reject) {
            if (!file) {
                reject(new Error('no file'));
                return;
            }
            if (file.type === 'image/gif' && file.size <= maxGifBytes) {
                var gifReader = new FileReader();
                gifReader.onload = function () { resolve(gifReader.result); };
                gifReader.onerror = function () { reject(new Error('failed to read gif')); };
                gifReader.readAsDataURL(file);
                return;
            }
            var reader = new FileReader();
            reader.onerror = function () { reject(new Error('failed to read image')); };
            reader.onload = function () {
                var img = new Image();
                img.onerror = function () { reject(new Error('invalid image')); };
                img.onload = function () {
                    var w = img.naturalWidth || img.width;
                    var h = img.naturalHeight || img.height;
                    if (w > maxDim || h > maxDim) {
                        var scale = Math.min(maxDim / w, maxDim / h);
                        w = Math.max(1, Math.round(w * scale));
                        h = Math.max(1, Math.round(h * scale));
                    }
                    var c = document.createElement('canvas');
                    c.width = w;
                    c.height = h;
                    var ctx = c.getContext('2d');
                    ctx.drawImage(img, 0, 0, w, h);
                    var webp = c.toDataURL('image/webp', quality);
                    if (webp && webp.indexOf('data:image/webp') === 0) {
                        resolve(webp);
                        return;
                    }
                    resolve(c.toDataURL('image/png'));
                };
                img.src = reader.result;
            };
            reader.readAsDataURL(file);
        });
    }

    function enhanceMarkdownEditor(textareaEl, options) {
        if (!textareaEl || textareaEl.dataset.mdEditorBound === '1') return;
        textareaEl.dataset.mdEditorBound = '1';

        var opts = options || {};
        var desc = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');
        var doc = textareaEl.ownerDocument || document;
        var win = doc.defaultView || window;
        var imgTokenRegex = /!\[([^\]]*)\]\((data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+)\)|(^|[\s\n])(data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+)/gi;
        var validDataImgRegex = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

        var wrap = doc.createElement('div');
        wrap.className = 'md-editor-wrap';

        var editor = doc.createElement('div');
        editor.className = 'md-inline-editor ui-input';
        editor.contentEditable = 'true';
        editor.spellcheck = true;
        editor.setAttribute('data-placeholder', textareaEl.placeholder || 'write markdown or paste images inline...');
        var rows = parseInt(textareaEl.getAttribute('rows') || '4', 10) || 4;
        editor.style.minHeight = Math.max(90, rows * 22) + 'px';

        var bar = doc.createElement('div');
        bar.className = 'md-editor-bar';

        var hint = doc.createElement('span');
        hint.textContent = 'markdown · paste or drop images inline';

        var fileInput = doc.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = 'image/*';
        fileInput.multiple = true;
        fileInput.style.display = 'none';

        var pickBtn = doc.createElement('button');
        pickBtn.type = 'button';
        pickBtn.className = 'ui-btn md-editor-img-btn';
        pickBtn.textContent = '+ image';

        bar.appendChild(hint);
        bar.appendChild(pickBtn);
        bar.appendChild(fileInput);

        wrap.appendChild(editor);
        wrap.appendChild(bar);

        textareaEl.style.display = 'none';
        textareaEl.parentNode.insertBefore(wrap, textareaEl.nextSibling);

        function createImageChip(src, alt) {
            var cleanAlt = (alt || 'image').replace(/[\[\]]/g, '').trim() || 'image';
            var chip = doc.createElement('span');
            chip.className = 'md-inline-img-chip';
            chip.contentEditable = 'false';
            chip.setAttribute('data-md-src', src);
            chip.setAttribute('data-md-alt', cleanAlt);

            var img = doc.createElement('img');
            img.src = src;
            img.alt = cleanAlt;

            var delBtn = doc.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'md-inline-img-del';
            delBtn.title = 'remove image';
            delBtn.textContent = '✕';
            delBtn.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                chip.remove();
                ensureTrailingSentinel();
                syncToTextarea();
                editor.focus();
            });

            chip.appendChild(img);
            chip.appendChild(delBtn);
            return chip;
        }

        function serializeNode(node) {
            if (!node) return '';
            if (node.nodeType === 3) {
                return (node.nodeValue || '').replace(/\u200B/g, '');
            }
            if (node.nodeType !== 1) return '';
            if (node.hasAttribute('data-md-sentinel') || node.classList.contains('md-inline-img-loading')) {
                return '';
            }
            if (node.classList.contains('md-inline-img-chip')) {
                var src = node.getAttribute('data-md-src') || '';
                var alt = (node.getAttribute('data-md-alt') || 'image').replace(/[\[\]]/g, '');
                return src ? '![' + alt + '](' + src + ')' : '';
            }
            if (node.tagName === 'IMG') {
                var imgSrc = node.getAttribute('src') || '';
                if (validDataImgRegex.test(imgSrc)) {
                    var imgAlt = (node.getAttribute('alt') || 'image').replace(/[\[\]]/g, '');
                    return '![' + imgAlt + '](' + imgSrc + ')';
                }
                return '';
            }
            if (node.tagName === 'BR') {
                return '\n';
            }
            var out = '';
            for (var i = 0; i < node.childNodes.length; i++) {
                var child = node.childNodes[i];
                var chunk = serializeNode(child);
                if (child.nodeType === 1 && (child.tagName === 'DIV' || child.tagName === 'P')) {
                    if (out.length > 0 && out.charAt(out.length - 1) !== '\n') {
                        out += '\n';
                    }
                    out += chunk;
                } else {
                    out += chunk;
                }
            }
            return out;
        }

        function serializeEditor() {
            return serializeNode(editor);
        }

        function syncToTextarea() {
            desc.set.call(textareaEl, serializeEditor());
        }

        function ensureTrailingSentinel() {
            var oldSentinels = editor.querySelectorAll('[data-md-sentinel="1"]');
            for (var i = 0; i < oldSentinels.length; i++) {
                oldSentinels[i].remove();
            }
            var rawText = serializeEditor();
            if (!rawText) {
                editor.innerHTML = '';
                return;
            }
            if (rawText.charAt(rawText.length - 1) === '\n') {
                var br = doc.createElement('br');
                br.setAttribute('data-md-sentinel', '1');
                editor.appendChild(br);
            }
        }

        function buildNodesFromMarkdown(mdStr) {
            var nodes = [];
            var normalized = (mdStr || '').toString().replace(/\r\n/g, '\n').replace(/\r/g, '\n');
            imgTokenRegex.lastIndex = 0;
            var lastIdx = 0;
            var m;
            while ((m = imgTokenRegex.exec(normalized)) !== null) {
                if (m.index > lastIdx) {
                    nodes.push(doc.createTextNode(normalized.slice(lastIdx, m.index)));
                }
                if (m[2]) {
                    nodes.push(createImageChip(m[2], m[1] || 'image'));
                } else if (m[4]) {
                    if (m[3]) nodes.push(doc.createTextNode(m[3]));
                    nodes.push(createImageChip(m[4], 'image'));
                }
                lastIdx = imgTokenRegex.lastIndex;
            }
            if (lastIdx < normalized.length) {
                nodes.push(doc.createTextNode(normalized.slice(lastIdx)));
            }
            return nodes;
        }

        function renderMarkdownToEditor(mdStr) {
            editor.innerHTML = '';
            var nodes = buildNodesFromMarkdown(mdStr);
            for (var i = 0; i < nodes.length; i++) {
                editor.appendChild(nodes[i]);
            }
            ensureTrailingSentinel();
        }

        function getSafeRange() {
            var sel = win.getSelection();
            if (sel && sel.rangeCount > 0) {
                var r = sel.getRangeAt(0);
                if (editor.contains(r.commonAncestorContainer)) {
                    return r;
                }
            }
            var fallback = doc.createRange();
            var sentinel = editor.querySelector('[data-md-sentinel="1"]');
            if (sentinel) {
                fallback.setStartBefore(sentinel);
            } else {
                fallback.selectNodeContents(editor);
                fallback.collapse(false);
            }
            return fallback;
        }

        function insertNodesAtSelection(nodes) {
            if (!nodes || !nodes.length) return;
            var sel = win.getSelection();
            var range = getSafeRange();
            range.deleteContents();
            var lastInserted = null;
            for (var i = 0; i < nodes.length; i++) {
                var n = nodes[i];
                range.insertNode(n);
                range.setStartAfter(n);
                range.collapse(true);
                lastInserted = n;
            }
            if (sel && lastInserted) {
                var afterRange = doc.createRange();
                afterRange.setStartAfter(lastInserted);
                afterRange.collapse(true);
                sel.removeAllRanges();
                sel.addRange(afterRange);
            }
            ensureTrailingSentinel();
            syncToTextarea();
        }

        function handleImageFiles(files) {
            var list = [];
            for (var i = 0; i < files.length; i++) {
                if (files[i] && files[i].type && files[i].type.indexOf('image/') === 0) {
                    list.push(files[i]);
                }
            }
            if (!list.length) return;
            list.forEach(function (file) {
                var placeholder = doc.createElement('span');
                placeholder.className = 'md-inline-img-loading';
                placeholder.contentEditable = 'false';
                placeholder.textContent = 'loading image...';
                insertNodesAtSelection([placeholder]);

                compressImageFile(file, opts).then(function (dataUrl) {
                    if (!placeholder.isConnected) return;
                    if (typeof dataUrl === 'string' && validDataImgRegex.test(dataUrl)) {
                        var chip = createImageChip(dataUrl, 'image');
                        placeholder.parentNode.replaceChild(chip, placeholder);
                        var sel = win.getSelection();
                        if (sel) {
                            var r = doc.createRange();
                            r.setStartAfter(chip);
                            r.collapse(true);
                            sel.removeAllRanges();
                            sel.addRange(r);
                        }
                    } else {
                        placeholder.remove();
                    }
                    ensureTrailingSentinel();
                    syncToTextarea();
                }).catch(function () {
                    if (placeholder.isConnected) placeholder.remove();
                    ensureTrailingSentinel();
                    syncToTextarea();
                });
            });
        }

        editor.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) {
                e.preventDefault();
                insertNodesAtSelection([doc.createTextNode('\n')]);
            }
        });

        editor.addEventListener('paste', function (e) {
            var cd = e.clipboardData;
            if (!cd) return;
            var imageFiles = [];
            if (cd.items && cd.items.length) {
                for (var i = 0; i < cd.items.length; i++) {
                    var item = cd.items[i];
                    if (item.kind === 'file' && item.type && item.type.indexOf('image/') === 0) {
                        var f = item.getAsFile();
                        if (f) imageFiles.push(f);
                    }
                }
            }
            if (!imageFiles.length && cd.files && cd.files.length) {
                for (var j = 0; j < cd.files.length; j++) {
                    if (cd.files[j].type && cd.files[j].type.indexOf('image/') === 0) {
                        imageFiles.push(cd.files[j]);
                    }
                }
            }
            e.preventDefault();
            if (imageFiles.length) {
                handleImageFiles(imageFiles);
                return;
            }
            var text = cd.getData('text/plain') || '';
            if (text) {
                insertNodesAtSelection(buildNodesFromMarkdown(text));
            }
        });

        editor.addEventListener('dragover', function (e) {
            if (e.dataTransfer && e.dataTransfer.types && Array.prototype.indexOf.call(e.dataTransfer.types, 'Files') !== -1) {
                e.preventDefault();
                editor.classList.add('is-drag-over');
            }
        });

        editor.addEventListener('dragleave', function () {
            editor.classList.remove('is-drag-over');
        });

        editor.addEventListener('drop', function (e) {
            editor.classList.remove('is-drag-over');
            var dt = e.dataTransfer;
            if (!dt || !dt.files || !dt.files.length) return;
            var hasImg = false;
            for (var i = 0; i < dt.files.length; i++) {
                if (dt.files[i].type && dt.files[i].type.indexOf('image/') === 0) {
                    hasImg = true;
                    break;
                }
            }
            if (!hasImg) return;
            e.preventDefault();
            editor.focus();
            handleImageFiles(dt.files);
        });

        editor.addEventListener('input', function () {
            ensureTrailingSentinel();
            syncToTextarea();
        });

        pickBtn.addEventListener('click', function () {
            fileInput.click();
        });

        fileInput.addEventListener('change', function () {
            if (fileInput.files && fileInput.files.length) {
                editor.focus();
                handleImageFiles(fileInput.files);
                fileInput.value = '';
            }
        });

        Object.defineProperty(textareaEl, 'value', {
            get: function () {
                var val = serializeEditor();
                desc.set.call(textareaEl, val);
                return val;
            },
            set: function (val) {
                var str = val == null ? '' : String(val);
                desc.set.call(textareaEl, str);
                renderMarkdownToEditor(str);
            },
            configurable: true
        });

        renderMarkdownToEditor(desc.get.call(textareaEl) || '');
    }

    function readStoredSession() {
        try {
            var raw = localStorage.getItem(SESSION_KEY);
            if (!raw) return null;
            var parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object') return null;
            if (parsed.user && typeof parsed.user === 'object') {
                return { token: parsed.token || null, user: parsed.user };
            }
            if (parsed.id) {
                return { token: null, user: parsed };
            }
        } catch (e) {}
        return null;
    }

    function getToken() {
        try {
            if (window.parent && window.parent !== window && window.parent.getAuthToken) {
                return window.parent.getAuthToken();
            }
        } catch (e) {}
        var s = readStoredSession();
        return s ? s.token : null;
    }

    function getIdentity() {
        try {
            if (window.parent && window.parent !== window && window.parent.getUserIdentity) {
                return window.parent.getUserIdentity();
            }
        } catch (e) {}
        var s = readStoredSession();
        var u = s && s.user && !s.user.is_banned ? s.user : null;
        if (!u || !s.token) {
            return { user: null, profile: null, token: null, isOwner: false, isAdmin: false, username: null };
        }
        var name = (u.username || '').trim().toLowerCase();
        var isOwner = u.is_owner === true || name === 'error dev';
        var isAdmin = u.is_admin === true || isOwner;
        return { user: u, profile: u, token: s.token, isOwner: isOwner, isAdmin: isAdmin, username: u.username || null };
    }

    function getDeviceId() {
        var devId = localStorage.getItem('device_id');
        if (!devId) {
            devId = 'dev_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now();
            localStorage.setItem('device_id', devId);
        }
        return devId;
    }

    function api(path, options) {
        var opts = options || {};
        var headers = Object.assign({}, opts.headers || {});
        var token = opts.token !== undefined ? opts.token : getToken();
        if (token && !headers['Authorization']) {
            headers['Authorization'] = 'Bearer ' + token;
        }
        var body = opts.body;
        if (body !== undefined && typeof body !== 'string') {
            headers['Content-Type'] = 'application/json';
            body = JSON.stringify(body);
        } else if (body !== undefined && !headers['Content-Type']) {
            headers['Content-Type'] = 'application/json';
        }
        return fetch(API_BASE + path, {
            method: opts.method || 'GET',
            headers: headers,
            body: body
        }).then(function (res) {
            return res.text().then(function (txt) {
                var data = null;
                if (txt) {
                    try { data = JSON.parse(txt); } catch (e) { data = { error: txt }; }
                }
                if (!res.ok) {
                    var err = new Error((data && data.error) || ('request failed (' + res.status + ')'));
                    err.status = res.status;
                    err.data = data;
                    throw err;
                }
                return data;
            });
        });
    }

    function getContent(key) {
        return api('/content/' + encodeURIComponent(key)).then(function (res) {
            return res ? res.data : null;
        });
    }

    function saveContent(key, data) {
        return api('/content/' + encodeURIComponent(key), {
            method: 'PUT',
            body: { data: data }
        }).then(function (res) {
            return res ? res.data : data;
        });
    }

    function safeParseArray(key) {
        try {
            var parsed = JSON.parse(localStorage.getItem(key) || '[]');
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            return [];
        }
    }

    function syncSettings() {
        try {
            if (window.parent && window.parent !== window && typeof window.parent.syncSettingsToServer === 'function') {
                return window.parent.syncSettingsToServer();
            }
        } catch (e) {}
        if (typeof window.syncSettingsToServer === 'function') {
            return window.syncSettingsToServer();
        }
        var ident = getIdentity();
        if (!ident.user || !ident.token) return Promise.resolve();
        var prev = ident.user.settings || {};
        var merged = Object.assign({}, prev, {
            tierlists: safeParseArray('local_tierlists'),
            worldclocks: safeParseArray('user_world_clocks'),
            birthdays: safeParseArray('user_birthdays'),
            events: safeParseArray('user_events'),
            timezones: safeParseArray('user_timezones')
        });
        return api('/auth/profile', { method: 'PATCH', body: { settings: merged } }).then(function (res) {
            if (res && res.user) {
                try {
                    localStorage.setItem(SESSION_KEY, JSON.stringify({ token: ident.token, user: res.user }));
                } catch (e) {}
            }
        }).catch(function () {});
    }

    function copyText(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            return navigator.clipboard.writeText(String(text || '')).catch(function () {});
        }
        return Promise.resolve();
    }

    var icons = {
        edit: function (size) {
            var s = size || 13;
            return '<svg viewBox="0 0 16 16" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M11.5 2.5l2 2L5 13H3v-2l8.5-8.5z"/></svg>';
        },
        del: function (size) {
            var s = size || 13;
            return '<svg viewBox="0 0 16 16" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2.5 4h11M6 4V2.5h4V4M4.5 4l.7 9.5h5.6l.7-9.5"/></svg>';
        }
    };

    function formPrompt(fields, title) {
        try {
            if (window.parent && window.parent !== window && window.parent.guiForm) {
                return window.parent.guiForm(fields, title);
            }
            if (window.guiForm) return window.guiForm(fields, title);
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
            if (window.guiConfirm) return window.guiConfirm(msg, title);
        } catch (e) {}
        return Promise.resolve(confirm(msg));
    }

    function alertAction(msg, title) {
        try {
            if (window.parent && window.parent !== window && window.parent.guiAlert) {
                window.parent.guiAlert(msg, title);
                return;
            }
            if (window.guiAlert) {
                window.guiAlert(msg, title);
                return;
            }
        } catch (e) {}
        alert(msg);
    }

    function promptAction(msg, defaultValue, title) {
        try {
            if (window.parent && window.parent !== window && window.parent.guiPrompt) {
                return window.parent.guiPrompt(msg, defaultValue, title);
            }
            if (window.guiPrompt) return window.guiPrompt(msg, defaultValue, title);
        } catch (e) {}
        return Promise.resolve(prompt(msg, defaultValue || ''));
    }

    function authorTag(profile) {
        if (!profile) return '';
        var isOwnerAuthor = profile.is_owner === true || (profile.username || '').toLowerCase() === 'error dev';
        var label = isOwnerAuthor ? 'error dev' : (profile.username || 'unnamed');
        var color = isOwnerAuthor ? 'var(--accent)' : 'var(--fg-muted)';
        return '<span style="font-size:10px; color:' + color + '; border:1px solid var(--border); padding:2px 6px; margin-left:6px; white-space:nowrap;">' + escapeHTML(label) + '</span>';
    }

    function getRepoSlug() {
        var host = (window.location.hostname || '').toLowerCase();
        if (host.endsWith('.github.io')) {
            var owner = host.split('.')[0];
            if (owner) return owner + '/' + host;
        }
        return 'devicals/devicals.github.io';
    }

    function fetchCachedRepoBlobs() {
        try {
            var cached = JSON.parse(sessionStorage.getItem(REPO_TREE_CACHE_KEY) || 'null');
            if (cached && Array.isArray(cached.blobs) && (Date.now() - cached.ts) < REPO_TREE_TTL) {
                return Promise.resolve(cached.blobs);
            }
        } catch (e) {}
        return fetch('https://api.github.com/repos/' + getRepoSlug() + '/git/trees/HEAD?recursive=1')
            .then(function (res) {
                if (!res.ok) return null;
                return res.json();
            })
            .then(function (data) {
                if (!data || !Array.isArray(data.tree)) return null;
                var blobs = data.tree
                    .filter(function (item) {
                        return item && item.type === 'blob' && item.path &&
                            item.path.toLowerCase() !== '404.html' &&
                            item.path.toLowerCase() !== 'index.html';
                    })
                    .map(function (item) { return item.path; });
                try {
                    sessionStorage.setItem(REPO_TREE_CACHE_KEY, JSON.stringify({ ts: Date.now(), blobs: blobs }));
                } catch (e) {}
                return blobs;
            })
            .catch(function () { return null; });
    }

    function resolveRepoPage(rawPath, options) {
        var opts = options || {};
        var excludeFn = typeof opts.excludeFn === 'function' ? opts.excludeFn : null;
        var currentPath = opts.currentPath || '';
        var clean = String(rawPath || '').replace(/^\/+/, '').replace(/\/+$/, '');
        try { clean = decodeURIComponent(clean); } catch (e) {}
        if (!clean) return Promise.resolve(null);

        var segments = clean.split('/').filter(Boolean);
        if (!segments.length) return Promise.resolve(null);

        var lastSegment = segments[segments.length - 1];
        var dirPath = segments.length > 1 ? '/' + segments.slice(0, -1).join('/') : '';
        var hasHtmlExt = /\.html?$/i.test(lastSegment);
        var hasAnyExt = /\.[a-z0-9]+$/i.test(lastSegment);
        var baseName = lastSegment.replace(/\.html?$/i, '');

        if (dirPath === '' && (baseName.toLowerCase() === '404' || baseName.toLowerCase() === 'index')) {
            return Promise.resolve(null);
        }

        return fetchCachedRepoBlobs().then(function (blobs) {
            if (Array.isArray(blobs)) {
                var reqRel = segments.join('/').toLowerCase();
                var reqBaseLower = ((segments.length > 1 ? segments.slice(0, -1).join('/') + '/' : '') + baseName).toLowerCase();
                var targets = [];
                if (hasHtmlExt || hasAnyExt) targets.push(reqRel);
                targets.push(reqBaseLower + '.html');
                targets.push(reqBaseLower + '.htm');
                if (!hasHtmlExt) {
                    targets.push(reqRel + '/index.html');
                    targets.push(reqRel + '/index.htm');
                }
                for (var t = 0; t < targets.length; t++) {
                    var found = blobs.find(function (b) { return b.toLowerCase() === targets[t]; });
                    if (found) {
                        var resolved = '/' + encodeURI(found).replace(/^\/+/, '');
                        if (resolved !== currentPath && (!excludeFn || !excludeFn(resolved))) {
                            return resolved;
                        }
                    }
                }
                return null;
            }

            var candidates = [];
            var addCandidate = function (p) {
                var encoded = encodeURI(p);
                if (candidates.indexOf(encoded) === -1 && encoded !== currentPath && (!excludeFn || !excludeFn(encoded))) {
                    candidates.push(encoded);
                }
            };
            addCandidate(dirPath + '/' + baseName + '.html');
            addCandidate(dirPath + '/' + baseName.toLowerCase() + '.html');
            addCandidate(dirPath + '/' + baseName.toUpperCase() + '.html');
            addCandidate(dirPath + '/' + baseName.charAt(0).toUpperCase() + baseName.slice(1).toLowerCase() + '.html');
            if (!hasHtmlExt) addCandidate(dirPath + '/' + lastSegment + '/index.html');

            return Promise.all(candidates.map(function (cand) {
                return fetch(cand, { method: 'HEAD' }).then(function (res) {
                    if (!res.ok) return null;
                    var finalPath = '';
                    try { finalPath = new URL(res.url, window.location.origin).pathname; } catch (e) {}
                    return /\/404\.html?$/i.test(finalPath) ? null : cand;
                }).catch(function () { return null; });
            })).then(function (results) {
                for (var i = 0; i < results.length; i++) {
                    if (results[i]) return results[i];
                }
                return null;
            });
        });
    }

    function bindLinkNavigation(doc, isSubpage) {
        (doc || document).addEventListener('click', function (e) {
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
                var targetWin = isSubpage ? window.parent : window;
                if (targetWin.location.hash === '#' + targetHash) {
                    if (targetWin.handleRoute) targetWin.handleRoute();
                } else {
                    targetWin.location.hash = targetHash;
                }
                return;
            }

            if (isSameOrigin) {
                if (isSubpage) {
                    e.preventDefault();
                    window.top.location.href = urlObj.href;
                }
                return;
            }

            e.preventDefault();
            window.open(link.href, '_blank', 'noopener,noreferrer');
        });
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

        bindLinkNavigation(document, true);
    }

    window.Devicals = {
        page: pageName,
        apiBase: API_BASE,
        SESSION_KEY: SESSION_KEY,
        api: api,
        getToken: getToken,
        getIdentity: getIdentity,
        getDeviceId: getDeviceId,
        escapeHTML: escapeHTML,
        renderMarkdown: renderMarkdown,
        compressImageFile: compressImageFile,
        enhanceMarkdownEditor: enhanceMarkdownEditor,
        copyText: copyText,
        icons: icons,
        getContent: getContent,
        saveContent: saveContent,
        syncSettings: syncSettings,
        formPrompt: formPrompt,
        confirmAction: confirmAction,
        alertAction: alertAction,
        promptAction: promptAction,
        authorTag: authorTag,
        resolveRepoPage: resolveRepoPage,
        bindLinkNavigation: bindLinkNavigation,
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