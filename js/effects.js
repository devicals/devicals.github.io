(function () {
    if (window.self !== window.top) {
        try {
            if (window.parent && window.parent.setSiteEffect) {
                window.setSiteEffect = function (val) { window.parent.setSiteEffect(val); };
                window.previewSiteEffect = function (val) { window.parent.previewSiteEffect(val); };
                window.cancelEffectPreview = function () { window.parent.cancelEffectPreview(); };
                window.refreshSiteEffect = function () { window.parent.refreshSiteEffect(); };
                return;
            }
        } catch (e) {}
    }

    var INTERACT_KEY = 'effect-interact';
    var VALID_EFFECTS = (window.DevicalsTheme && window.DevicalsTheme.VALID_EFFECTS) || [
        'none', 'auto',
        'stardust', 'shooting-stars', 'embers', 'rain', 'sakura-petals',
        'pride-sparkles', 'pride-confetti',
        'snow', 'christmas', 'halloween', 'easter', 'newyears'
    ];

    var TOP_BOX_SELECTOR = '.announcement-toast, .admin-card, .admin-user-card, .folder-toc-row, .doc-nav-btn, .not-found-panel, .markdown-body pre, .markdown-body blockquote';
    var TOP_TEXT_CONTAINERS = '#page-content h1, #page-content h2, #page-content h3, #page-content .admin-section-title';
    var IFRAME_BOX_SELECTOR = '.about-column, .anon-msg-window, .latest-blog-window, .proj-card, .code-app-win, .ev-window, .dl-card, .fx-search-win, .flat-list-item, .bday-card, .tz-card, .tweet-card, .quote-block, .tier-row, .pool-area, .cloud-sync-note, .notif-bar, .pronoun-badge, .ui-btn, .markdown-body pre, .markdown-body blockquote';
    var IFRAME_TEXT_CONTAINERS = 'h1, h2, h3, .flat-title, .panel-section-title, .tl-title, #about-bio-container p, #about-pronouns-note p';

    var MAX_SPLASHES = 120;
    var MAX_DRIPS = 75;
    var MAX_RESTING = 70;
    var MAX_SPARKS = 64;
    var SNOW_COL_W = 5;
    var MAX_BOX_SNOW_H = 10;
    var MAX_GLYPH_SNOW_H = 4.2;
    var INTERACTIVE_MODES = ['embers', 'rain', 'sakura-petals', 'pride-confetti', 'snow', 'christmas', 'easter'];

    function modeUsesBoxes(mode) {
        return INTERACTIVE_MODES.indexOf(mode) !== -1;
    }

    function normalizeSetting(val) {
        return VALID_EFFECTS.indexOf(val) !== -1 ? val : 'none';
    }

    function isInteractEnabled() {
        return localStorage.getItem(INTERACT_KEY) !== 'false';
    }

    function resolveActiveEffect(setting) {
        if (window.DevicalsTheme && window.DevicalsTheme.resolveEffectiveEffect) {
            return window.DevicalsTheme.resolveEffectiveEffect(setting);
        }
        return setting === 'auto' ? 'stardust' : setting;
    }

    function getThemeContext() {
        var theme = document.documentElement.getAttribute('data-theme') || 'primary';
        var pal = (window.DevicalsTheme && window.DevicalsTheme.getBgPalette)
            ? window.DevicalsTheme.getBgPalette(theme)
            : { amber: '#e2a94b', oxyBright: '#6fc2db', hot: '#ffebc2', starWarm: '#ffd296', starCool: '#a8dcff', starWhite: '#f4eee2', isLight: 0 };
        var prideColors = (window.DevicalsTheme && window.DevicalsTheme.getPrideColors)
            ? window.DevicalsTheme.getPrideColors(theme)
            : ['#ff595e', '#ff924c', '#ffca3a', '#52d681', '#4ea8de', '#b565f7'];
        return {
            theme: theme,
            isLight: pal.isLight > 0.5,
            pal: pal,
            prideColors: prideColors
        };
    }

    function hexToRgba(hex, alpha) {
        if (window.DevicalsTheme && window.DevicalsTheme.hexToRgba) {
            return window.DevicalsTheme.hexToRgba(hex, alpha);
        }
        var c = (hex || '#ffffff').replace('#', '');
        if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
        var r = parseInt(c.substring(0, 2), 16) || 255;
        var g = parseInt(c.substring(2, 4), 16) || 255;
        var b = parseInt(c.substring(4, 6), 16) || 255;
        return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
    }

    function lerpHex(hexA, hexB, t) {
        var a = (hexA || '#ffffff').replace('#', '');
        var b = (hexB || '#ffffff').replace('#', '');
        var r1 = parseInt(a.substring(0, 2), 16) || 255;
        var g1 = parseInt(a.substring(2, 4), 16) || 255;
        var b1 = parseInt(a.substring(4, 6), 16) || 255;
        var r2 = parseInt(b.substring(0, 2), 16) || 255;
        var g2 = parseInt(b.substring(2, 4), 16) || 255;
        var b2 = parseInt(b.substring(4, 6), 16) || 255;
        var r = Math.round(r1 + (r2 - r1) * t);
        var g = Math.round(g1 + (g2 - g1) * t);
        var bl = Math.round(b1 + (b2 - b1) * t);
        return 'rgb(' + r + ',' + g + ',' + bl + ')';
    }

    function makeRadialSprite(size, innerCol, midCol, outerCol) {
        var c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        var gctx = c.getContext('2d');
        var half = size * 0.5;
        var grad = gctx.createRadialGradient(half, half, 0, half, half, half);
        grad.addColorStop(0, innerCol);
        grad.addColorStop(0.45, midCol);
        grad.addColorStop(1, outerCol);
        gctx.fillStyle = grad;
        gctx.fillRect(0, 0, size, size);
        return c;
    }

    var snowSpriteLight = makeRadialSprite(24, 'rgba(107,148,184,1)', 'rgba(107,148,184,0.55)', 'rgba(107,148,184,0)');
    var snowSpriteDark = makeRadialSprite(24, 'rgba(255,255,255,1)', 'rgba(255,255,255,0.55)', 'rgba(255,255,255,0)');
    var emberSprites = [
        makeRadialSprite(24, 'rgba(255,247,214,0.92)', 'rgba(194,64,18,0.58)', 'rgba(168,40,11,0)'),
        makeRadialSprite(24, 'rgba(255,247,214,0.92)', 'rgba(255,146,36,0.62)', 'rgba(255,146,36,0)'),
        makeRadialSprite(24, 'rgba(255,250,224,0.95)', 'rgba(255,224,132,0.65)', 'rgba(255,180,66,0)')
    ];

    var canvas = document.createElement('canvas');
    canvas.id = 'fx-effect-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    var mount = document.getElementById('fx-stage') || document.body;
    mount.appendChild(canvas);

    var ctx = canvas.getContext('2d');
    var width = 0;
    var height = 0;
    var rafId = 0;
    var running = !document.hidden;
    var lastTs = 0;
    var lastDrawTs = 0;

    var glyphCanvas = document.createElement('canvas');
    var glyphCtx = glyphCanvas.getContext('2d', { willReadFrequently: true });

    var savedSetting = normalizeSetting(localStorage.getItem('site-effect'));
    var activeSetting = savedSetting;
    var resolvedMode = resolveActiveEffect(activeSetting);
    var themeCtx = getThemeContext();

    var particles = [];
    var meteors = [];
    var sparks = [];
    var splashes = [];
    var drips = [];
    var restingBits = [];
    var nextSpawnAt = 0;

    var boxList = [];
    var boxStateMap = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
    var boxIdSeq = 0;
    var lastBoxScanAt = 0;
    var lastRectUpdateAt = 0;
    var boxesDirty = true;
    var rectsDirty = false;

    var pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false };
    var lastMouseAt = 0;

    function updatePointer(px, py) {
        var now = performance.now();
        var dt = Math.max(0.008, (now - lastMouseAt) * 0.001);
        if (pointer.active && dt < 0.25) {
            pointer.vx = Math.max(-450, Math.min(450, (px - pointer.x) / dt));
            pointer.vy = Math.max(-450, Math.min(450, (py - pointer.y) / dt));
        } else {
            pointer.vx = 0;
            pointer.vy = 0;
        }
        pointer.x = px;
        pointer.y = py;
        pointer.active = true;
        lastMouseAt = now;
    }

    window.addEventListener('mousemove', function (e) {
        updatePointer(e.clientX, e.clientY);
    }, { passive: true });
    document.addEventListener('mouseleave', function () {
        pointer.active = false;
    }, { passive: true });

    var pageContentEl = document.getElementById('page-content');
    if (pageContentEl) {
        pageContentEl.addEventListener('scroll', function () {
            rectsDirty = true;
        }, { passive: true });
    }

    var wsIframe = document.getElementById('iframe-workspace');
    if (wsIframe) {
        wsIframe.addEventListener('load', function () {
            try {
                var iwin = wsIframe.contentWindow;
                var idoc = wsIframe.contentDocument || (iwin && iwin.document);
                if (iwin && !iwin.__fxPointerBridge) {
                    iwin.__fxPointerBridge = true;
                    var cachedFr = { left: 0, top: 0 };
                    var frCheckedAt = -2000;
                    iwin.addEventListener('mousemove', function (e) {
                        var now = performance.now();
                        if (now - frCheckedAt > 1500) {
                            cachedFr = wsIframe.getBoundingClientRect();
                            frCheckedAt = now;
                        }
                        updatePointer(cachedFr.left + e.clientX, cachedFr.top + e.clientY);
                    }, { passive: true });
                    iwin.addEventListener('scroll', function () {
                        rectsDirty = true;
                    }, { passive: true });
                }
                if (idoc && !idoc.__fxScrollBridge) {
                    idoc.__fxScrollBridge = true;
                    idoc.addEventListener('scroll', function () {
                        rectsDirty = true;
                    }, { capture: true, passive: true });
                }
            } catch (e) {}
            boxesDirty = true;
            lastBoxScanAt = 0;
        });
    }

    function rand(min, max) {
        return min + Math.random() * (max - min);
    }

    function pick(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    }

    function getPersistentState(node, isIframe, isGlyphBox) {
        var st = boxStateMap ? boxStateMap.get(node) : null;
        if (!st) {
            st = {
                id: ++boxIdSeq,
                node: node,
                isIframe: isIframe,
                isGlyphBox: !!isGlyphBox,
                visible: true,
                left: 0,
                right: 0,
                top: 0,
                bottom: 0,
                clipTop: 0,
                clipBottom: 0,
                width: 0,
                height: 0,
                snowCols: null,
                snowCol: '#ffffff',
                ripple: 0,
                rippleX: 0,
                rippleCol: '#9ec2e6',
                wetTop: 0,
                wetTopX: 0,
                wetTopCol: '#9ec2e6',
                glyphTop: null,
                glyphBot: null,
                glyphW: 0,
                glyphSig: '',
                glyphLastText: '',
                glyphLastW: 0,
                glyphLastH: 0
            };
            if (boxStateMap) boxStateMap.set(node, st);
        }
        st.isIframe = isIframe;
        st.isGlyphBox = !!isGlyphBox;
        return st;
    }

    function clearInteractions() {
        splashes = [];
        drips = [];
        restingBits = [];
        sparks = [];
        for (var i = 0; i < boxList.length; i++) {
            boxList[i].snowCols = null;
            boxList[i].ripple = 0;
            boxList[i].wetTop = 0;
        }
    }

    function buildGlyphMaskForState(st, text, cs, w, h) {
        var gw = Math.max(8, Math.min(1200, Math.ceil(w)));
        var gh = Math.max(8, Math.min(160, Math.ceil(h)));
        var fontStr = (cs.fontStyle || 'normal') + ' ' + (cs.fontWeight || '400') + ' ' + (cs.fontSize || '16px') + ' ' + (cs.fontFamily || 'monospace');
        var renderedText = cs.textTransform === 'lowercase' ? text.toLowerCase() : (cs.textTransform === 'uppercase' ? text.toUpperCase() : text);
        var sig = fontStr + '|' + renderedText + '|' + gw + 'x' + gh;
        if (st.glyphSig === sig && st.glyphTop && st.glyphBot) return;

        st.glyphSig = sig;
        st.glyphW = gw;
        st.glyphTop = new Int16Array(gw);
        st.glyphBot = new Int16Array(gw);
        for (var i = 0; i < gw; i++) {
            st.glyphTop[i] = -1;
            st.glyphBot[i] = -1;
        }

        if (!glyphCtx) return;
        glyphCtx.font = fontStr;
        var m = glyphCtx.measureText(renderedText);
        var mw = Math.max(8, Math.ceil(m.width || gw));
        if (glyphCanvas.width < mw + 4) glyphCanvas.width = mw + 4;
        if (glyphCanvas.height < gh + 4) glyphCanvas.height = gh + 4;
        glyphCtx.clearRect(0, 0, mw + 4, gh + 4);
        glyphCtx.font = fontStr;
        glyphCtx.fillStyle = '#ffffff';
        glyphCtx.textBaseline = 'alphabetic';

        var fSize = parseFloat(cs.fontSize) || 16;
        var asc = m.fontBoundingBoxAscent || m.actualBoundingBoxAscent || (fSize * 0.78);
        var desc = m.fontBoundingBoxDescent || m.actualBoundingBoxDescent || (fSize * 0.22);
        var baseLine = Math.round((gh - (asc + desc)) * 0.5 + asc);
        glyphCtx.fillText(renderedText, 0, baseLine);

        var imgData = glyphCtx.getImageData(0, 0, mw, gh).data;
        var rawTop = new Int16Array(mw);
        var rawBot = new Int16Array(mw);
        for (var cx = 0; cx < mw; cx++) {
            var tY = -1;
            var bY = -1;
            for (var cy = 0; cy < gh; cy++) {
                if (imgData[(cy * mw + cx) * 4 + 3] > 38) {
                    if (tY === -1) tY = cy;
                    bY = cy;
                }
            }
            rawTop[cx] = tY;
            rawBot[cx] = bY;
        }

        for (var dx = 0; dx < gw; dx++) {
            var srcX = Math.min(mw - 1, Math.floor((dx / gw) * mw));
            var bestT = rawTop[srcX];
            var bestB = rawBot[srcX];
            if (bestT === -1 && srcX > 0 && rawTop[srcX - 1] !== -1 && srcX + 1 < mw && rawTop[srcX + 1] !== -1) {
                bestT = Math.min(rawTop[srcX - 1], rawTop[srcX + 1]);
                bestB = Math.max(rawBot[srcX - 1], rawBot[srcX + 1]);
            }
            st.glyphTop[dx] = bestT;
            st.glyphBot[dx] = bestB;
        }
    }

    function measureTextNodeTrimmed(textNode) {
        var raw = textNode.nodeValue || '';
        var startIdx = 0;
        var endIdx = raw.length - 1;
        while (startIdx <= endIdx && /\s/.test(raw[startIdx])) startIdx++;
        while (endIdx >= startIdx && /\s/.test(raw[endIdx])) endIdx--;
        if (startIdx > endIdx) return null;

        try {
            var doc = textNode.ownerDocument || document;
            var range = doc.createRange();
            range.setStart(textNode, startIdx);
            range.setEnd(textNode, endIdx + 1);
            var rects = range.getClientRects();
            if (!rects || rects.length !== 1) return null;
            var r = rects[0];
            if (r.width < 12 || r.height < 8) return null;
            return { rect: r, text: raw.slice(startIdx, endIdx + 1) };
        } catch (e) {
            return null;
        }
    }

    function syncStateRect(st, fr) {
        if (!st.node || !st.node.isConnected) {
            st.visible = false;
            return false;
        }

        var r = null;
        var textStr = '';
        var parentEl = st.isGlyphBox ? st.node.parentElement : st.node;
        if (!parentEl || parentEl.offsetParent === null) {
            st.visible = false;
            return false;
        }

        if (st.isGlyphBox) {
            var measured = measureTextNodeTrimmed(st.node);
            if (!measured) {
                st.visible = false;
                return false;
            }
            r = measured.rect;
            textStr = measured.text;
        } else {
            r = st.node.getBoundingClientRect();
            if (r.width < 16 || r.height < 10) {
                st.visible = false;
                return false;
            }
        }

        if (st.isIframe) {
            if (!fr) {
                st.visible = false;
                return false;
            }
            var top = fr.top + r.top;
            var bottom = fr.top + r.bottom;
            var left = fr.left + r.left;
            var right = fr.left + r.right;
            if (bottom < fr.top + 2 || top > fr.bottom - 2 || right < fr.left + 8 || left > fr.right - 8) {
                st.visible = false;
                return false;
            }
            st.left = left;
            st.right = right;
            st.top = top;
            st.bottom = bottom;
            st.clipTop = fr.top;
            st.clipBottom = fr.bottom;
            st.width = right - left;
            st.height = bottom - top;
        } else {
            if (r.bottom < 0 || r.top > height || r.right < 0 || r.left > width) {
                st.visible = false;
                return false;
            }
            st.left = r.left;
            st.right = r.right;
            st.top = r.top;
            st.bottom = r.bottom;
            st.clipTop = 0;
            st.clipBottom = height;
            st.width = r.width;
            st.height = r.height;
        }

        if (st.isGlyphBox) {
            var needsGlyphRebuild = !st.glyphTop ||
                st.glyphLastText !== textStr ||
                Math.abs((st.glyphLastW || 0) - st.width) > 1 ||
                Math.abs((st.glyphLastH || 0) - st.height) > 1;
            if (needsGlyphRebuild) {
                var win = (parentEl.ownerDocument && parentEl.ownerDocument.defaultView) || window;
                var cs = win.getComputedStyle(parentEl);
                buildGlyphMaskForState(st, textStr, cs, st.width, st.height);
                st.glyphLastText = textStr;
                st.glyphLastW = st.width;
                st.glyphLastH = st.height;
            }
        }

        st.visible = true;
        return true;
    }

    function collectTextNodesInContainers(rootDoc, selector, isIframe, fr, outList, maxCount) {
        var containers = rootDoc.querySelectorAll(selector);
        for (var i = 0; i < containers.length && outList.length < maxCount; i++) {
            var container = containers[i];
            if (container.offsetParent === null) continue;
            if (container.closest && container.closest('.win-titlebar, .anon-canvas-wrap, .modal')) continue;
            var walker = rootDoc.createTreeWalker(container, NodeFilter.SHOW_TEXT, null, false);
            var tn;
            while ((tn = walker.nextNode()) && outList.length < maxCount) {
                if (!tn.nodeValue || !tn.nodeValue.trim()) continue;
                var st = getPersistentState(tn, isIframe, true);
                if (syncStateRect(st, fr)) outList.push(st);
            }
        }
    }

    function scanInteractiveBoxes(now) {
        lastBoxScanAt = now;
        for (var k = 0; k < boxList.length; k++) {
            boxList[k].visible = false;
        }
        boxList = [];
        if (!isInteractEnabled() || resolvedMode === 'none' || !modeUsesBoxes(resolvedMode)) return;

        var topEls = document.querySelectorAll(TOP_BOX_SELECTOR);
        for (var i = 0; i < topEls.length && boxList.length < 90; i++) {
            var st = getPersistentState(topEls[i], false, false);
            if (syncStateRect(st, null)) boxList.push(st);
        }
        collectTextNodesInContainers(document, TOP_TEXT_CONTAINERS, false, null, boxList, 95);

        var iframe = document.getElementById('iframe-workspace');
        if (iframe && iframe.style.display !== 'none') {
            try {
                var idoc = iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document);
                if (idoc) {
                    var fr = iframe.getBoundingClientRect();
                    if (fr.width >= 40 && fr.height >= 40) {
                        var iEls = idoc.querySelectorAll(IFRAME_BOX_SELECTOR);
                        for (var j = 0; j < iEls.length && boxList.length < 110; j++) {
                            var iel = iEls[j];
                            if (iel.closest && iel.closest('.win-titlebar, .anon-canvas-wrap, .modal')) continue;
                            var ist = getPersistentState(iel, true, false);
                            if (syncStateRect(ist, fr)) boxList.push(ist);
                        }
                        collectTextNodesInContainers(idoc, IFRAME_TEXT_CONTAINERS, true, fr, boxList, 120);
                    }
                }
            } catch (e) {}
        }

        boxList.sort(function (a, b) { return a.top - b.top; });
    }

    function updateLiveBoxRects() {
        if (!boxList.length) return;
        var iframe = document.getElementById('iframe-workspace');
        var fr = (iframe && iframe.style.display !== 'none') ? iframe.getBoundingClientRect() : null;
        for (var i = boxList.length - 1; i >= 0; i--) {
            if (!syncStateRect(boxList[i], fr)) {
                boxList.splice(i, 1);
            }
        }
    }

    function isBoxEdgeVisible(b, y) {
        if (!b || !b.visible) return false;
        if (y < 0 || y > height) return false;
        if (b.isIframe && (y < b.clipTop || y > b.clipBottom)) return false;
        if (b.left > width || b.right < 0) return false;
        return b.width > 10;
    }

    function getSurfaceTopY(b, x) {
        if (x < b.left || x > b.right) return null;
        if (b.isGlyphBox) {
            if (!b.glyphTop || !b.glyphW) return null;
            var gx = Math.max(0, Math.min(b.glyphW - 1, Math.floor(((x - b.left) / b.width) * b.glyphW)));
            var off = b.glyphTop[gx];
            if (off < 0) return null;
            return b.top + off;
        }
        return b.top;
    }

    function getSurfaceBotY(b, x) {
        if (x < b.left || x > b.right) return null;
        if (b.isGlyphBox) {
            if (!b.glyphBot || !b.glyphW) return null;
            var gx = Math.max(0, Math.min(b.glyphW - 1, Math.floor(((x - b.left) / b.width) * b.glyphW)));
            var off = b.glyphBot[gx];
            if (off < 0) return null;
            return b.top + off;
        }
        return b.bottom;
    }

    function resize() {
        width = Math.max(1, window.innerWidth);
        height = Math.max(1, window.innerHeight);
        if (resolvedMode === 'none') {
            if (canvas.width !== 1 || canvas.height !== 1) {
                canvas.width = 1;
                canvas.height = 1;
            }
            return;
        }
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
    }

    function spawnMeteor(initial) {
        var fromLeft = Math.random() < 0.25;
        var sx = fromLeft ? rand(-20, width * 0.40) : rand(width * 0.35, width + 30);
        var sy = initial ? rand(20, height * 0.30) : rand(-20, height * 0.26);
        var angle = fromLeft ? rand(0.28, 0.56) : rand(2.44, 2.78);
        var speed = rand(460, 740);
        var cols = [themeCtx.pal.hot, '#ffffff', themeCtx.pal.starCool, themeCtx.pal.starWarm];
        meteors.push({
            x: sx,
            y: sy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            curve: rand(50, 120),
            latAcc: rand(-30, 30),
            life: 0,
            maxLife: rand(0.85, 1.45),
            width: rand(1.1, 1.9),
            col: pick(cols),
            trail: [{ x: sx, y: sy }],
            maxTrail: Math.floor(rand(14, 22))
        });
    }

    function spawnSpark(x, y, vx, vy, col, size, maxLife) {
        if (sparks.length >= MAX_SPARKS) return;
        sparks.push({
            x: x,
            y: y,
            vx: vx,
            vy: vy,
            col: col,
            size: size,
            life: 0,
            maxLife: maxLife
        });
    }

    function spawnRainSplash(x, y, col, b, isSecondary) {
        var count = isSecondary ? 2 : (2 + Math.floor(Math.random() * 2));
        for (var i = 0; i < count; i++) {
            if (splashes.length >= MAX_SPLASHES) break;
            var dir = i === 0 ? -1 : (i === 1 ? 1 : (Math.random() < 0.5 ? -1 : 1));
            splashes.push({
                x: x + rand(-1, 1),
                y: y,
                vx: dir * rand(18, 56),
                vy: rand(-85, -34),
                r: rand(0.6, 0.95),
                life: 0,
                maxLife: rand(0.14, 0.28),
                col: col
            });
        }

        if (b && !b.isGlyphBox) {
            b.ripple = 1.0;
            b.rippleX = Math.max(4, Math.min(b.width - 4, x - b.left));
            b.rippleCol = col;
            b.wetTop = Math.min(1, b.wetTop + 0.28);
            b.wetTopX = b.rippleX;
            b.wetTopCol = col;
        }

        if (!isSecondary && drips.length < MAX_DRIPS && b && b.width >= 14 && b.height >= 12) {
            var chance = b.isGlyphBox ? 0.28 : 0.44;
            if (Math.random() < chance) {
                var relX = Math.max(2, Math.min(b.width - 2, x - b.left));
                var sTop = getSurfaceTopY(b, x);
                var sBot = getSurfaceBotY(b, x);
                if (sTop === null || sBot === null || sBot - sTop < 6) return;
                var startRelY = sTop - b.top;
                var botRelY = sBot - b.top;
                var spanH = botRelY - startRelY;
                var reachesBot = b.isGlyphBox ? true : (Math.random() < 0.58);
                var endRelY = reachesBot ? botRelY : (startRelY + spanH * rand(0.30, 0.85));

                drips.push({
                    box: b,
                    phase: 'trickle',
                    relX: relX,
                    startRelY: startRelY,
                    relY: startRelY,
                    targetRelY: endRelY,
                    reachesBottom: reachesBot,
                    vy: rand(42, 88),
                    seed: rand(0, 50),
                    w: rand(0.75, 1.05),
                    life: 0,
                    maxLife: rand(3.2, 6.2),
                    fadeTime: rand(1.2, 2.4),
                    fadeElapsed: 0,
                    hangTime: rand(0.25, 0.85),
                    hangElapsed: 0,
                    col: col
                });
            }
        }
    }

    function snowHeightAt(b, x) {
        if (!b.snowCols || !b.snowCols.length) return 0;
        var idx = Math.max(0, Math.min(b.snowCols.length - 1, Math.floor((x - b.left) / SNOW_COL_W)));
        return b.snowCols[idx] || 0;
    }

    function accumulateSnowOnBox(x, b, r, col) {
        var colCount = Math.max(4, Math.ceil(b.width / SNOW_COL_W));
        if (!b.snowCols || b.snowCols.length !== colCount) {
            var nextCols = new Float32Array(colCount);
            if (b.snowCols) {
                var copyLen = Math.min(colCount, b.snowCols.length);
                for (var c = 0; c < copyLen; c++) nextCols[c] = b.snowCols[c];
            }
            b.snowCols = nextCols;
        }
        b.snowCol = col;

        var maxH = b.isGlyphBox ? MAX_GLYPH_SNOW_H : MAX_BOX_SNOW_H;
        var relX = Math.max(0, Math.min(b.width - 1, x - b.left));
        var idx = Math.max(0, Math.min(colCount - 1, Math.floor(relX / SNOW_COL_W)));
        var add = b.isGlyphBox ? Math.min(1.3, r * 0.52) : Math.min(2.1, r * 0.72);

        b.snowCols[idx] = Math.min(maxH, b.snowCols[idx] + add);
        if (idx > 0) b.snowCols[idx - 1] = Math.min(maxH, b.snowCols[idx - 1] + add * 0.55);
        if (idx < colCount - 1) b.snowCols[idx + 1] = Math.min(maxH, b.snowCols[idx + 1] + add * 0.55);
        if (!b.isGlyphBox) {
            if (idx > 1) b.snowCols[idx - 2] = Math.min(maxH, b.snowCols[idx - 2] + add * 0.22);
            if (idx < colCount - 2) b.snowCols[idx + 2] = Math.min(maxH, b.snowCols[idx + 2] + add * 0.22);
        }
    }

    function spawnRestingBit(x, b, col, size, rot, kind) {
        if (restingBits.length >= MAX_RESTING) {
            restingBits.shift();
        }
        var sTop = getSurfaceTopY(b, x);
        if (sTop === null) return;
        var relX = Math.max(2, Math.min(b.width - 2, x - b.left));
        var distL = relX;
        var distR = b.width - relX;
        var nearEdge = Math.min(distL, distR) < 18;
        restingBits.push({
            box: b,
            relX: relX,
            relY: sTop - b.top,
            slideVx: nearEdge ? (distL < distR ? -rand(8, 18) : rand(8, 18)) : 0,
            size: size,
            rot: rot,
            col: col,
            kind: kind,
            falling: false,
            x: x,
            y: sTop,
            vy: 0,
            life: 0,
            maxLife: rand(4.5, 8.5)
        });
    }

    function applyCursorWake(p, dt, strength) {
        if (!pointer.active) return;
        var dx = p.x - pointer.x;
        var dy = p.y - pointer.y;
        var distSq = dx * dx + dy * dy;
        if (distSq > 7200 || distSq < 4) return;
        var dist = Math.sqrt(distSq);
        var falloff = (1 - dist / 85) * strength;
        p.x += ((dx / dist) * 28 + pointer.vx * 0.08) * falloff * dt;
        p.y += ((dy / dist) * 18 + pointer.vy * 0.06) * falloff * dt;
    }

    function seedParticles() {
        particles = [];
        meteors = [];
        clearInteractions();
        nextSpawnAt = 0;

        if (resolvedMode === 'none') {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            return;
        }

        var cols = [themeCtx.pal.amber, themeCtx.pal.oxyBright, themeCtx.pal.starWarm, themeCtx.pal.starCool, themeCtx.pal.hot];
        var i, depth;

        if (resolvedMode === 'stardust') {
            for (i = 0; i < 56; i++) {
                depth = i < 18 ? 0 : (i < 42 ? 1 : 2);
                particles.push({
                    x: rand(0, width),
                    y: rand(0, height),
                    vx: rand(-8, 8) * (0.6 + depth * 0.35),
                    vy: rand(-14, -4) * (0.6 + depth * 0.35),
                    r: depth === 0 ? rand(0.7, 1.3) : (depth === 1 ? rand(1.3, 2.2) : rand(2.2, 3.2)),
                    phase: rand(0, Math.PI * 2),
                    speed: rand(0.9, 2.2),
                    col: pick(cols),
                    depth: depth
                });
            }
        } else if (resolvedMode === 'shooting-stars') {
            for (i = 0; i < 32; i++) {
                particles.push({
                    x: rand(0, width),
                    y: rand(0, height),
                    r: rand(0.8, 1.8),
                    phase: rand(0, Math.PI * 2),
                    speed: rand(1.1, 2.8),
                    col: pick(cols)
                });
            }
            spawnMeteor(true);
            nextSpawnAt = performance.now() + rand(2200, 4800);
        } else if (resolvedMode === 'embers') {
            for (i = 0; i < 82; i++) {
                depth = i < 24 ? 0 : (i < 60 ? 1 : 2);
                particles.push({
                    x: rand(0, width),
                    y: rand(0, height),
                    vy: depth === 2 ? rand(-72, -38) : (depth === 1 ? rand(-52, -24) : rand(-34, -14)),
                    vx: rand(-14, 14),
                    r: depth === 2 ? rand(2.2, 3.8) : (depth === 1 ? rand(1.4, 2.4) : rand(0.9, 1.5)),
                    phase: rand(0, Math.PI * 2),
                    sway: rand(14, 42),
                    flickerSpeed: rand(4.5, 9.5),
                    depth: depth,
                    heat: rand(0.35, 1.0),
                    canHit: depth >= 1 && Math.random() < 0.78
                });
            }
        } else if (resolvedMode === 'rain') {
            for (i = 0; i < 96; i++) {
                depth = i < 24 ? 0 : (i < 66 ? 1 : 2);
                particles.push({
                    x: rand(0, width),
                    y: rand(0, height),
                    depth: depth,
                    len: depth === 0 ? rand(10, 16) : (depth === 1 ? rand(16, 26) : rand(26, 38)),
                    vy: depth === 0 ? rand(340, 440) : (depth === 1 ? rand(480, 620) : rand(640, 820)),
                    canHit: depth >= 1
                });
            }
        } else if (resolvedMode === 'sakura-petals') {
            var sakuraCols = ['#f7b2d4', '#ffc7e2', '#e882b0', '#ffe3f0'];
            for (i = 0; i < 40; i++) {
                depth = i < 12 ? 0 : (i < 30 ? 1 : 2);
                particles.push({
                    x: rand(0, width),
                    y: rand(0, height),
                    depth: depth,
                    vx: rand(14, 38) * (0.7 + depth * 0.25),
                    vy: rand(18, 42) * (0.7 + depth * 0.25),
                    size: depth === 0 ? rand(2.5, 4.0) : (depth === 1 ? rand(4.0, 5.8) : rand(5.8, 7.6)),
                    rot: rand(0, Math.PI * 2),
                    vrot: rand(-2.2, 2.2),
                    tilt: rand(0, Math.PI * 2),
                    vtilt: rand(2.0, 4.5),
                    phase: rand(0, Math.PI * 2),
                    col: pick(sakuraCols),
                    canHit: depth >= 1
                });
            }
        } else if (resolvedMode === 'pride-sparkles') {
            for (i = 0; i < 44; i++) {
                particles.push({
                    x: rand(0, width),
                    y: rand(0, height),
                    vx: rand(-10, 10),
                    vy: rand(-16, -4),
                    size: rand(3.5, 8.2),
                    phase: rand(0, Math.PI * 2),
                    speed: rand(1.6, 3.4),
                    col: pick(themeCtx.prideColors)
                });
            }
        } else if (resolvedMode === 'pride-confetti') {
            for (i = 0; i < 56; i++) {
                depth = i < 18 ? 0 : 1;
                particles.push({
                    x: rand(0, width),
                    y: rand(0, height),
                    depth: depth,
                    vx: rand(-18, 18),
                    vy: rand(32, 70),
                    w: depth === 0 ? rand(3.2, 5.0) : rand(5.0, 8.0),
                    h: depth === 0 ? rand(1.8, 3.0) : rand(2.6, 4.5),
                    rot: rand(0, Math.PI * 2),
                    vrot: rand(-3.5, 3.5),
                    flip: rand(0, Math.PI * 2),
                    vflip: rand(2.5, 6.0),
                    col: pick(themeCtx.prideColors),
                    canHit: depth >= 1
                });
            }
        } else if (resolvedMode === 'snow' || resolvedMode === 'christmas') {
            var count = resolvedMode === 'christmas' ? 82 : 96;
            for (i = 0; i < count; i++) {
                depth = i < 24 ? 0 : (i < 66 ? 1 : 2);
                particles.push({
                    x: rand(0, width),
                    y: rand(0, height),
                    depth: depth,
                    vy: depth === 0 ? rand(18, 32) : (depth === 1 ? rand(34, 54) : rand(52, 78)),
                    r: depth === 0 ? rand(1.1, 2.0) : (depth === 1 ? rand(2.2, 3.6) : rand(3.6, 5.2)),
                    phase: rand(0, Math.PI * 2),
                    sway: depth === 0 ? rand(6, 14) : rand(12, 28),
                    alpha: depth === 0 ? rand(0.24, 0.48) : (depth === 1 ? rand(0.48, 0.78) : rand(0.62, 0.90)),
                    canHit: depth >= 1
                });
            }
        } else if (resolvedMode === 'halloween') {
            var pCount = Math.max(8, Math.min(14, Math.floor((width * height) / 115000)));
            for (i = 0; i < pCount; i++) {
                particles.push({
                    x: rand(40, width - 40),
                    y: rand(40, height - 40),
                    vx: rand(-12, 12),
                    vy: rand(-16, -6),
                    size: rand(20, 38),
                    phase: rand(0, Math.PI * 2),
                    pulseSpeed: rand(1.1, 2.2),
                    sway: rand(10, 24),
                    baseAlpha: rand(0.16, 0.30)
                });
            }
        } else if (resolvedMode === 'easter') {
            var easterCols = ['#e8a7d4', '#a6f0d0', '#f5df86', '#a8d8ff', '#ffc4d6'];
            for (i = 0; i < 38; i++) {
                depth = i < 12 ? 0 : 1;
                particles.push({
                    kind: 'petal',
                    depth: depth,
                    x: rand(0, width),
                    y: rand(0, height),
                    vx: rand(10, 32),
                    vy: rand(18, 42),
                    size: depth === 0 ? rand(2.8, 4.2) : rand(4.2, 6.8),
                    rot: rand(0, Math.PI * 2),
                    vrot: rand(-2.2, 2.2),
                    tilt: rand(0, Math.PI * 2),
                    vtilt: rand(2.0, 4.5),
                    phase: rand(0, Math.PI * 2),
                    col: pick(easterCols),
                    canHit: depth >= 1
                });
            }
            for (i = 0; i < 18; i++) {
                particles.push({
                    kind: 'sparkle',
                    x: rand(0, width),
                    y: rand(0, height),
                    vx: rand(-8, 8),
                    vy: rand(-12, -3),
                    size: rand(3.5, 7.0),
                    phase: rand(0, Math.PI * 2),
                    speed: rand(1.6, 3.2),
                    col: pick(easterCols)
                });
            }
        } else if (resolvedMode === 'newyears') {
            var nyCols = themeCtx.isLight
                ? ['#b58512', '#d4a62a', '#2c4f94', '#8c691c']
                : ['#f5d76e', '#fff4c2', '#9cc4ff', '#ffffff'];
            for (i = 0; i < 52; i++) {
                particles.push({
                    kind: i % 3 === 0 ? 'star' : 'bubble',
                    x: rand(0, width),
                    y: rand(0, height),
                    vy: i % 3 === 0 ? rand(-32, -14) : rand(-56, -22),
                    size: i % 3 === 0 ? rand(4, 8.2) : rand(1.5, 4.0),
                    phase: rand(0, Math.PI * 2),
                    speed: rand(2.0, 4.2),
                    sway: rand(8, 22),
                    col: pick(nyCols)
                });
            }
        }
    }

    function drawFourPointStar(x, y, size, color, alpha) {
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = hexToRgba(color, alpha);
        ctx.beginPath();
        ctx.moveTo(0, -size);
        ctx.quadraticCurveTo(0, 0, size, 0);
        ctx.quadraticCurveTo(0, 0, 0, size);
        ctx.quadraticCurveTo(0, 0, -size, 0);
        ctx.quadraticCurveTo(0, 0, 0, -size);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    function drawPetal(x, y, size, rot, col, alpha, tiltVal) {
        var aspect = tiltVal !== undefined ? (0.30 + 0.32 * Math.abs(Math.cos(tiltVal))) : 0.52;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.fillStyle = hexToRgba(col, alpha);
        ctx.beginPath();
        ctx.ellipse(0, 0, size, size * aspect, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function drawPumpkinFace(p, elapsed) {
        var s = p.size;
        var pulse = 0.65 + 0.35 * Math.sin(elapsed * p.pulseSpeed + p.phase);
        var alpha = p.baseAlpha * pulse;
        var tilt = Math.sin(elapsed * 0.85 + p.phase) * 0.12;
        var glowHex = themeCtx.isLight ? '#d95300' : '#ff7b24';
        var coreHex = themeCtx.isLight ? '#c74a00' : '#ffcf5c';

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(tilt);

        var aura = ctx.createRadialGradient(0, 0, s * 0.1, 0, 0, s * 1.15);
        aura.addColorStop(0, hexToRgba(glowHex, alpha * 0.65));
        aura.addColorStop(0.55, hexToRgba(glowHex, alpha * 0.22));
        aura.addColorStop(1, hexToRgba(glowHex, 0));
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, s * 1.15, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = hexToRgba(glowHex, alpha * 0.55);
        ctx.fillStyle = hexToRgba(glowHex, alpha * 0.14);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(0, s * 0.04, s * 0.68, s * 0.54, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-s * 0.07, -s * 0.48);
        ctx.quadraticCurveTo(0, -s * 0.68, s * 0.1, -s * 0.62);
        ctx.lineTo(s * 0.06, -s * 0.48);
        ctx.closePath();
        ctx.fillStyle = hexToRgba(glowHex, alpha * 0.45);
        ctx.fill();

        ctx.shadowColor = hexToRgba(glowHex, alpha * 1.4);
        ctx.shadowBlur = s * 0.38;
        ctx.fillStyle = hexToRgba(coreHex, Math.min(0.85, alpha * 2.1));

        ctx.beginPath();
        ctx.moveTo(-s * 0.36, -s * 0.04);
        ctx.lineTo(-s * 0.12, -s * 0.01);
        ctx.lineTo(-s * 0.24, -s * 0.24);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(s * 0.36, -s * 0.04);
        ctx.lineTo(s * 0.12, -s * 0.01);
        ctx.lineTo(s * 0.24, -s * 0.24);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(0, -s * 0.05);
        ctx.lineTo(-s * 0.07, s * 0.08);
        ctx.lineTo(s * 0.07, s * 0.08);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(-s * 0.38, s * 0.13);
        ctx.lineTo(-s * 0.22, s * 0.24);
        ctx.lineTo(-s * 0.11, s * 0.17);
        ctx.lineTo(0, s * 0.27);
        ctx.lineTo(s * 0.11, s * 0.17);
        ctx.lineTo(s * 0.22, s * 0.24);
        ctx.lineTo(s * 0.38, s * 0.13);
        ctx.lineTo(s * 0.26, s * 0.34);
        ctx.lineTo(s * 0.12, s * 0.29);
        ctx.lineTo(0, s * 0.38);
        ctx.lineTo(-s * 0.12, s * 0.29);
        ctx.lineTo(-s * 0.26, s * 0.34);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    }

    function drawChristmasLights(elapsed) {
        var spacing = 54;
        var count = Math.ceil(width / spacing) + 1;
        var bulbColors = ['#ff5252', '#ffd166', '#52d681', '#67b8ff', '#fff4d4'];

        ctx.save();
        ctx.strokeStyle = themeCtx.isLight ? 'rgba(35, 58, 42, 0.45)' : 'rgba(130, 170, 145, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (var i = 0; i < count; i++) {
            var x0 = i * spacing;
            var x1 = (i + 1) * spacing;
            var midX = (x0 + x1) * 0.5;
            if (i === 0) ctx.moveTo(x0, 2);
            ctx.quadraticCurveTo(midX, 17, x1, 2);
        }
        ctx.stroke();

        for (var b = 0; b < count; b++) {
            var bx = b * spacing + spacing * 0.5;
            var by = 11.5;
            var col = bulbColors[b % bulbColors.length];
            var tw = 0.55 + 0.45 * Math.sin(elapsed * 2.4 + b * 1.15);

            ctx.fillStyle = hexToRgba(col, 0.22 * tw);
            ctx.beginPath();
            ctx.arc(bx, by, 9, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = hexToRgba(col, 0.72 + 0.25 * tw);
            ctx.beginPath();
            ctx.arc(bx, by, 2.7, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    function drawSnowDriftsAndRipples(dt) {
        var meltPerFrame = 0.22 * dt;
        var isSnow = resolvedMode === 'snow' || resolvedMode === 'christmas';

        for (var bi = 0; bi < boxList.length; bi++) {
            var b = boxList[bi];
            if (!b.visible) continue;

            if (!b.isGlyphBox && b.wetTop > 0 && isBoxEdgeVisible(b, b.top)) {
                var wAlpha = b.wetTop * 0.28;
                var wx = b.left + b.wetTopX;
                ctx.strokeStyle = hexToRgba(b.wetTopCol, wAlpha);
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.moveTo(Math.max(b.left, wx - 14), b.top);
                ctx.lineTo(Math.min(b.right, wx + 14), b.top);
                ctx.stroke();
                b.wetTop = Math.max(0, b.wetTop - dt * 0.35);
            }

            if (!b.isGlyphBox && b.ripple > 0 && isBoxEdgeVisible(b, b.top)) {
                var rAlpha = b.ripple * 0.45;
                var rx = b.left + b.rippleX;
                var span = (1 - b.ripple) * 18 + 3;
                ctx.strokeStyle = hexToRgba(b.rippleCol, rAlpha);
                ctx.lineWidth = 1.0;
                ctx.beginPath();
                ctx.moveTo(Math.max(b.left, rx - span), b.top);
                ctx.lineTo(Math.min(b.right, rx + span), b.top);
                ctx.stroke();
                b.ripple = Math.max(0, b.ripple - dt * 3.0);
            }

            if (b.snowCols && b.snowCols.length > 1) {
                var cols = b.snowCols;
                var hasAny = false;
                for (var c = 0; c < cols.length; c++) {
                    if (!isSnow || !isInteractEnabled()) {
                        cols[c] = Math.max(0, cols[c] - dt * 2.6);
                    } else if (cols[c] > 0) {
                        cols[c] = Math.max(0, cols[c] - meltPerFrame);
                    }
                    if (cols[c] > 0.08) hasAny = true;
                }
                if (!hasAny) {
                    b.snowCols = null;
                    continue;
                }
                if (!isBoxEdgeVisible(b, b.top)) continue;

                var n = cols.length;
                var stepW = b.width / (n - 1);

                if (b.isGlyphBox && b.glyphTop && b.glyphW > 0) {
                    ctx.fillStyle = hexToRgba(b.snowCol, themeCtx.isLight ? 0.78 : 0.88);
                    for (var gc = 0; gc < n; gc++) {
                        var hVal = cols[gc];
                        if (hVal <= 0.15) continue;
                        var colCenterX = b.left + gc * stepW;
                        var sTop = getSurfaceTopY(b, colCenterX);
                        if (sTop === null) continue;
                        ctx.beginPath();
                        ctx.ellipse(colCenterX, sTop - hVal * 0.35, stepW * 0.72, hVal * 0.65, 0, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    continue;
                }

                var edgeTaper = function (idx) {
                    if (idx === 0 || idx === n - 1) return 0.15;
                    if (idx === 1 || idx === n - 2) return 0.58;
                    return 1.0;
                };

                ctx.fillStyle = hexToRgba(b.snowCol, themeCtx.isLight ? 0.32 : 0.34);
                ctx.beginPath();
                ctx.moveTo(b.left, b.top + 1);
                ctx.lineTo(b.left, b.top - cols[0] * edgeTaper(0) - 1.2);
                for (var ci = 1; ci < n; ci++) {
                    var px0 = b.left + (ci - 1) * stepW;
                    var py0 = b.top - cols[ci - 1] * edgeTaper(ci - 1) - 1.2;
                    var px1 = b.left + ci * stepW;
                    var py1 = b.top - cols[ci] * edgeTaper(ci) - 1.2;
                    ctx.quadraticCurveTo(px0, py0, (px0 + px1) * 0.5, (py0 + py1) * 0.5);
                }
                ctx.lineTo(b.right, b.top - cols[n - 1] * edgeTaper(n - 1) - 1.2);
                ctx.lineTo(b.right, b.top + 1);
                ctx.closePath();
                ctx.fill();

                ctx.fillStyle = hexToRgba(b.snowCol, themeCtx.isLight ? 0.72 : 0.85);
                ctx.beginPath();
                ctx.moveTo(b.left, b.top + 1);
                ctx.lineTo(b.left, b.top - cols[0] * edgeTaper(0));
                for (var cj = 1; cj < n; cj++) {
                    var qx0 = b.left + (cj - 1) * stepW;
                    var qy0 = b.top - cols[cj - 1] * edgeTaper(cj - 1);
                    var qx1 = b.left + cj * stepW;
                    var qy1 = b.top - cols[cj] * edgeTaper(cj);
                    ctx.quadraticCurveTo(qx0, qy0, (qx0 + qx1) * 0.5, (qy0 + qy1) * 0.5);
                }
                ctx.lineTo(b.right, b.top - cols[n - 1] * edgeTaper(n - 1));
                ctx.lineTo(b.right, b.top + 1);
                ctx.closePath();
                ctx.fill();
            }
        }
    }

    function stepSecondaryParticles(dt, elapsed) {
        var i, s, d, rb;

        for (i = sparks.length - 1; i >= 0; i--) {
            s = sparks[i];
            s.life += dt;
            if (s.life >= s.maxLife) {
                sparks.splice(i, 1);
                continue;
            }
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            var sf = 1 - s.life / s.maxLife;
            ctx.fillStyle = hexToRgba(s.col, sf * 0.85);
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.size * (0.4 + 0.6 * sf), 0, Math.PI * 2);
            ctx.fill();
        }

        for (i = splashes.length - 1; i >= 0; i--) {
            s = splashes[i];
            s.life += dt;
            if (s.life >= s.maxLife) {
                splashes.splice(i, 1);
                continue;
            }
            var px = s.x;
            var py = s.y;
            s.vy += 420 * dt;
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            var spAlpha = (1 - s.life / s.maxLife) * 0.65;
            ctx.strokeStyle = hexToRgba(s.col, spAlpha);
            ctx.lineWidth = s.r;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(s.x, s.y);
            ctx.stroke();
        }

        for (i = drips.length - 1; i >= 0; i--) {
            d = drips[i];
            d.life += dt;
            if (d.life >= d.maxLife || (!d.free && (!d.box || !d.box.visible))) {
                drips.splice(i, 1);
                continue;
            }

            if (d.phase === 'trickle') {
                var spurt = 0.15 + 0.95 * Math.pow(0.5 + 0.5 * Math.sin(elapsed * 5.5 + d.seed), 2.2);
                d.relY = Math.min(d.targetRelY, d.relY + d.vy * spurt * dt);

                var drawX = d.box.left + d.relX;
                var topY = d.box.top + d.startRelY;
                var curY = d.box.top + d.relY;
                if (!isBoxEdgeVisible(d.box, curY)) {
                    drips.splice(i, 1);
                    continue;
                }

                ctx.strokeStyle = hexToRgba(d.col, 0.24);
                ctx.lineWidth = d.w;
                ctx.beginPath();
                ctx.moveTo(drawX, topY);
                ctx.lineTo(drawX, curY);
                ctx.stroke();

                ctx.fillStyle = hexToRgba('#ffffff', 0.55);
                ctx.fillRect(drawX - 0.5, curY - 0.8, 1.1, 1.4);

                if (d.relY >= d.targetRelY - 0.2) {
                    if (d.reachesBottom) {
                        d.phase = 'drip-wait';
                        d.hangElapsed = 0;
                    } else {
                        d.phase = 'evaporate';
                        d.fadeElapsed = 0;
                    }
                }
            } else if (d.phase === 'evaporate') {
                d.fadeElapsed += dt;
                if (d.fadeElapsed >= d.fadeTime) {
                    drips.splice(i, 1);
                    continue;
                }
                var evFade = 1 - (d.fadeElapsed / d.fadeTime);
                var ex = d.box.left + d.relX;
                var ey0 = d.box.top + d.startRelY;
                var ey1 = d.box.top + d.relY;
                if (!isBoxEdgeVisible(d.box, ey1)) continue;
                ctx.strokeStyle = hexToRgba(d.col, 0.22 * evFade);
                ctx.lineWidth = d.w * evFade;
                ctx.beginPath();
                ctx.moveTo(ex, ey0);
                ctx.lineTo(ex, ey1);
                ctx.stroke();
            } else if (d.phase === 'drip-wait') {
                d.hangElapsed += dt;
                var wx = d.box.left + d.relX;
                var wy0 = d.box.top + d.startRelY;
                var wy1 = d.box.top + d.targetRelY;
                if (!isBoxEdgeVisible(d.box, wy1)) {
                    drips.splice(i, 1);
                    continue;
                }

                var trailFade = Math.max(0, 1 - d.hangElapsed * 1.4);
                if (trailFade > 0.02) {
                    ctx.strokeStyle = hexToRgba(d.col, 0.28 * trailFade);
                    ctx.lineWidth = d.w * 0.85;
                    ctx.beginPath();
                    ctx.moveTo(wx, wy0);
                    ctx.lineTo(wx, wy1);
                    ctx.stroke();
                }

                ctx.fillStyle = hexToRgba(d.col, 0.72);
                ctx.fillRect(wx - 0.6, wy1, 1.2, 1.8);

                if (d.hangElapsed >= d.hangTime) {
                    d.phase = 'falling';
                    d.free = true;
                    d.x = wx;
                    d.y = wy1 + 1.5;
                    d.vy = 180;
                }
            } else {
                var prevDy = d.y;
                d.vy += 560 * dt;
                d.y += d.vy * dt;
                if (isInteractEnabled() && boxList.length) {
                    var hitLower = false;
                    for (var db = 0; db < boxList.length; db++) {
                        var tb = boxList[db];
                        if (tb === d.box || d.x < tb.left || d.x > tb.right) continue;
                        var tSurf = getSurfaceTopY(tb, d.x);
                        if (tSurf !== null && prevDy <= tSurf && d.y >= tSurf && isBoxEdgeVisible(tb, tSurf)) {
                            spawnRainSplash(d.x, tSurf, d.col, tb, true);
                            drips.splice(i, 1);
                            hitLower = true;
                            break;
                        }
                    }
                    if (hitLower) continue;
                }
                if (d.y > height + 20) {
                    drips.splice(i, 1);
                    continue;
                }
                var sLen = Math.min(18, Math.max(6, d.vy * 0.026));
                ctx.strokeStyle = hexToRgba(d.col, 0.48);
                ctx.lineWidth = 0.95;
                ctx.beginPath();
                ctx.moveTo(d.x, d.y - sLen);
                ctx.lineTo(d.x, d.y);
                ctx.stroke();
            }
        }

        for (i = restingBits.length - 1; i >= 0; i--) {
            rb = restingBits[i];
            rb.life += dt;
            if (rb.life >= rb.maxLife || (!rb.falling && (!rb.box || !rb.box.visible))) {
                restingBits.splice(i, 1);
                continue;
            }
            var rx, ry;
            if (!rb.falling) {
                rb.relX += rb.slideVx * dt;
                var curX = rb.box.left + rb.relX;
                var surfTop = getSurfaceTopY(rb.box, curX);
                if (rb.relX <= 0 || rb.relX >= rb.box.width || surfTop === null) {
                    rb.falling = true;
                    rb.x = curX;
                    rb.y = rb.box.top + (rb.relY || 0);
                    rb.vy = 24;
                    continue;
                }
                rx = curX;
                ry = surfTop - 1;
                if (!isBoxEdgeVisible(rb.box, ry)) continue;
            } else {
                rb.vy = Math.min(90, rb.vy + 120 * dt);
                rb.y += rb.vy * dt;
                rb.x += rb.slideVx * dt;
                rb.rot += 2.2 * dt;
                rx = rb.x;
                ry = rb.y;
                if (ry > height + 16) {
                    restingBits.splice(i, 1);
                    continue;
                }
            }
            var rFade = Math.min(1, (rb.maxLife - rb.life) / 1.4);
            if (rb.kind === 'confetti') {
                ctx.save();
                ctx.translate(rx, ry);
                ctx.rotate(rb.rot);
                ctx.fillStyle = hexToRgba(rb.col, 0.74 * rFade);
                ctx.fillRect(-rb.size * 0.5, -1.5, rb.size, 2.8);
                ctx.restore();
            } else {
                drawPetal(rx, ry, rb.size, rb.rot, rb.col, 0.68 * rFade);
            }
        }
    }

    function step(ts) {
        rafId = 0;
        if (!running || resolvedMode === 'none') return;

        if (lastDrawTs && (ts - lastDrawTs) < 25) {
            schedule();
            return;
        }
        lastDrawTs = ts;

        var dt = lastTs ? Math.min(0.05, (ts - lastTs) * 0.001) : 0.025;
        lastTs = ts;
        var elapsed = ts * 0.001;
        var interactOn = isInteractEnabled() && modeUsesBoxes(resolvedMode);

        if (interactOn) {
            if (boxesDirty || (ts - lastBoxScanAt > 2500)) {
                scanInteractiveBoxes(ts);
                boxesDirty = false;
                rectsDirty = false;
                lastRectUpdateAt = ts;
            } else if (rectsDirty && (ts - lastRectUpdateAt > 48)) {
                updateLiveBoxRects();
                rectsDirty = false;
                lastRectUpdateAt = ts;
            }
        } else if (boxList.length) {
            boxList = [];
        }

        ctx.clearRect(0, 0, width, height);
        var i, b, p, prevY;
        var globalWind = Math.sin(elapsed * 0.42) * 18 + Math.sin(elapsed * 0.17) * 10;

        if (boxList.length) drawSnowDriftsAndRipples(dt);

        if (resolvedMode === 'stardust') {
            for (i = 0; i < particles.length; i++) {
                p = particles[i];
                var swirl = Math.sin(elapsed * 0.6 + p.y * 0.01 + p.phase) * 7;
                p.x += (p.vx + swirl) * dt;
                p.y += p.vy * dt;
                applyCursorWake(p, dt, 0.55);
                if (p.y < -10) { p.y = height + 10; p.x = rand(0, width); }
                if (p.x < -10) p.x = width + 10;
                if (p.x > width + 10) p.x = -10;
                var a = (0.16 + 0.36 * (0.5 + 0.5 * Math.sin(elapsed * p.speed + p.phase))) * (themeCtx.isLight ? 0.8 : 1) * (0.55 + p.depth * 0.22);
                ctx.fillStyle = hexToRgba(p.col, a);
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (resolvedMode === 'shooting-stars') {
            for (i = 0; i < particles.length; i++) {
                p = particles[i];
                var sa = 0.14 + 0.38 * (0.5 + 0.5 * Math.sin(elapsed * p.speed + p.phase));
                ctx.fillStyle = hexToRgba(p.col, sa);
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
            }
            if (ts > nextSpawnAt && meteors.length < 2) {
                spawnMeteor(false);
                nextSpawnAt = ts + rand(2500, 5600);
            }
            for (i = meteors.length - 1; i >= 0; i--) {
                var m = meteors[i];
                m.life += dt;
                m.vx += m.latAcc * dt;
                m.vy += m.curve * dt;
                m.x += m.vx * dt;
                m.y += m.vy * dt;
                m.trail.push({ x: m.x, y: m.y });
                if (m.trail.length > m.maxTrail) m.trail.shift();

                var prog = m.life / m.maxLife;
                if (prog >= 1 || m.x < -220 || m.x > width + 220 || m.y > height + 220) {
                    meteors.splice(i, 1);
                    continue;
                }

                var fade = Math.sin(prog * Math.PI);
                if (Math.random() < 0.22) {
                    spawnSpark(
                        m.x + rand(-1.5, 1.5),
                        m.y + rand(-1.5, 1.5),
                        -m.vx * 0.04 + rand(-10, 10),
                        -m.vy * 0.04 + rand(-10, 10),
                        m.col,
                        rand(0.7, 1.3),
                        rand(0.22, 0.45)
                    );
                }

                var tLen = m.trail.length;
                if (tLen >= 2) {
                    ctx.lineCap = 'round';
                    for (var ti = 1; ti < tLen; ti++) {
                        var frac = ti / (tLen - 1);
                        var p0 = m.trail[ti - 1];
                        var p1 = m.trail[ti];
                        ctx.strokeStyle = hexToRgba(m.col, frac * frac * 0.30 * fade);
                        ctx.lineWidth = m.width * (1.1 + frac * 2.1);
                        ctx.beginPath();
                        ctx.moveTo(p0.x, p0.y);
                        ctx.lineTo(p1.x, p1.y);
                        ctx.stroke();

                        ctx.strokeStyle = hexToRgba('#ffffff', frac * frac * 0.88 * fade);
                        ctx.lineWidth = m.width * (0.25 + frac * 0.72);
                        ctx.beginPath();
                        ctx.moveTo(p0.x, p0.y);
                        ctx.lineTo(p1.x, p1.y);
                        ctx.stroke();
                    }
                }

                var halo = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.width * 4.5);
                halo.addColorStop(0, hexToRgba('#ffffff', 0.96 * fade));
                halo.addColorStop(0.35, hexToRgba(m.col, 0.48 * fade));
                halo.addColorStop(1, hexToRgba(m.col, 0));
                ctx.fillStyle = halo;
                ctx.beginPath();
                ctx.arc(m.x, m.y, m.width * 4.5, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (resolvedMode === 'embers') {
            for (i = 0; i < particles.length; i++) {
                p = particles[i];
                var prevEx = p.x;
                prevY = p.y;
                var turbX = Math.sin(elapsed * 1.9 + p.y * 0.014 + p.phase) * p.sway + globalWind * 0.55;
                p.y += p.vy * dt;
                p.x += (p.vx + turbX) * dt;
                applyCursorWake(p, dt, 0.7);

                if (interactOn && p.canHit && boxList.length) {
                    for (var eb = 0; eb < boxList.length; eb++) {
                        b = boxList[eb];
                        if (p.x < b.left || p.x > b.right) continue;
                        var eBot = getSurfaceBotY(b, p.x);
                        if (eBot !== null && prevY >= eBot && p.y <= eBot && isBoxEdgeVisible(b, eBot)) {
                            p.y = eBot + 1.5;
                            var pushDir = (p.x - b.left) < b.width * 0.5 ? -1 : 1;
                            p.vx = pushDir * rand(46, 94);
                            if (Math.random() < 0.55) {
                                spawnSpark(p.x, eBot + 1, rand(-55, 55), rand(14, 48), '#ffd573', rand(1.1, 2.0), rand(0.25, 0.52));
                            }
                            break;
                        }
                    }
                }

                if (p.y < -18) { p.y = height + rand(4, 24); p.x = rand(0, width); p.vx = rand(-14, 14); p.heat = rand(0.45, 1.0); }
                if (p.x < -18) p.x = width + 18;
                if (p.x > width + 18) p.x = -18;

                var hRatio = Math.max(0.12, Math.min(1, p.y / height));
                var temp = Math.max(0, Math.min(1, hRatio * p.heat));
                var emberColor = temp > 0.65
                    ? lerpHex('#ff9224', '#fff0b3', (temp - 0.65) / 0.35)
                    : lerpHex('#a8280b', '#ff9224', temp / 0.65);
                var flk = 0.55 + 0.45 * Math.sin(elapsed * p.flickerSpeed + p.phase);
                var ea = Math.min(1, (0.42 + 0.58 * flk) * (0.28 + 0.72 * hRatio) * (0.55 + p.depth * 0.22));

                ctx.strokeStyle = hexToRgba(emberColor, ea * 0.42);
                ctx.lineWidth = p.r * 0.85;
                ctx.beginPath();
                ctx.moveTo(prevEx, prevY);
                ctx.lineTo(p.x, p.y);
                ctx.stroke();

                var glowR = p.r * (p.depth === 2 ? 3.8 : 2.6);
                var eSprite = temp > 0.68 ? emberSprites[2] : (temp > 0.35 ? emberSprites[1] : emberSprites[0]);
                ctx.globalAlpha = ea;
                ctx.drawImage(eSprite, p.x - glowR, p.y - glowR, glowR * 2, glowR * 2);
                ctx.fillStyle = emberColor;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 1;
            }
        } else if (resolvedMode === 'rain') {
            var rainCol = themeCtx.isLight ? '#3d5a73' : '#9ec2e6';
            var rainWind = -44 + Math.sin(elapsed * 0.32) * 16;
            var rainStyles = [
                { w: 0.7, col: hexToRgba(rainCol, 0.16) },
                { w: 0.95, col: hexToRgba(rainCol, 0.30) },
                { w: 1.25, col: hexToRgba(rainCol, 0.44) }
            ];
            for (var depthLayer = 0; depthLayer < 3; depthLayer++) {
                ctx.beginPath();
                for (i = 0; i < particles.length; i++) {
                    p = particles[i];
                    if (p.depth !== depthLayer) continue;
                    prevY = p.y;
                    var rvx = rainWind * (0.75 + p.depth * 0.2);
                    p.x += rvx * dt;
                    p.y += p.vy * dt;

                    var hitRain = false;
                    if (interactOn && p.canHit && boxList.length) {
                        for (var rbIdx = 0; rbIdx < boxList.length; rbIdx++) {
                            b = boxList[rbIdx];
                            if (p.x < b.left || p.x > b.right) continue;
                            var rSurf = getSurfaceTopY(b, p.x);
                            if (rSurf !== null && prevY <= rSurf && p.y >= rSurf && isBoxEdgeVisible(b, rSurf)) {
                                var fracHit = (rSurf - prevY) / Math.max(1, p.y - prevY);
                                var hitX = p.x - rvx * dt * (1 - fracHit);
                                spawnRainSplash(hitX, rSurf, rainCol, b, false);
                                p.y = rand(-45, -10);
                                p.x = rand(0, width + 140);
                                hitRain = true;
                                break;
                            }
                        }
                    }
                    if (hitRain) continue;

                    if (p.y > height + 30) {
                        p.y = rand(-35, -10);
                        p.x = rand(0, width + 120);
                    }
                    if (p.x < -20) p.x = width + 20;

                    var tailX = p.x - rvx * (p.len / p.vy);
                    var tailY = p.y - p.len;
                    ctx.moveTo(tailX, tailY);
                    ctx.lineTo(p.x, p.y);
                }
                ctx.lineWidth = rainStyles[depthLayer].w;
                ctx.strokeStyle = rainStyles[depthLayer].col;
                ctx.stroke();
            }
        } else if (resolvedMode === 'sakura-petals') {
            for (i = 0; i < particles.length; i++) {
                p = particles[i];
                prevY = p.y;
                p.x += (p.vx + globalWind * 0.65 + Math.sin(elapsed * 1.4 + p.phase) * 14) * dt;
                p.y += p.vy * dt;
                p.rot += p.vrot * dt;
                p.tilt += p.vtilt * dt;
                applyCursorWake(p, dt, 0.75);

                var hitPetal = false;
                if (interactOn && p.canHit && boxList.length) {
                    for (var pb = 0; pb < boxList.length; pb++) {
                        b = boxList[pb];
                        if (p.x < b.left || p.x > b.right) continue;
                        var pSurf = getSurfaceTopY(b, p.x);
                        if (pSurf !== null && prevY <= pSurf && p.y >= pSurf && isBoxEdgeVisible(b, pSurf)) {
                            spawnRestingBit(p.x, b, p.col, p.size, rand(-0.2, 0.2), 'petal');
                            p.y = -12;
                            p.x = rand(-60, width);
                            hitPetal = true;
                            break;
                        }
                    }
                }
                if (hitPetal) continue;

                if (p.y > height + 16) { p.y = -12; p.x = rand(-60, width); }
                if (p.x > width + 16) { p.x = -12; p.y = rand(0, height * 0.7); }
                if (p.x < -20) p.x = width + 12;
                drawPetal(p.x, p.y, p.size, p.rot, p.col, (themeCtx.isLight ? 0.55 : 0.68) * (0.65 + p.depth * 0.18), p.tilt);
            }
        } else if (resolvedMode === 'pride-sparkles') {
            for (i = 0; i < particles.length; i++) {
                p = particles[i];
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                applyCursorWake(p, dt, 0.45);
                if (p.y < -16) { p.y = height + 16; p.x = rand(0, width); }
                if (p.x < -16) p.x = width + 16;
                if (p.x > width + 16) p.x = -16;
                var tw = 0.2 + 0.65 * (0.5 + 0.5 * Math.sin(elapsed * p.speed + p.phase));
                drawFourPointStar(p.x, p.y, p.size * (0.65 + 0.35 * tw), p.col, tw * (themeCtx.isLight ? 0.75 : 0.9));
            }
        } else if (resolvedMode === 'pride-confetti') {
            for (i = 0; i < particles.length; i++) {
                p = particles[i];
                prevY = p.y;
                p.x += (p.vx + globalWind * 0.45) * dt;
                p.y += p.vy * dt;
                p.rot += p.vrot * dt;
                p.flip += p.vflip * dt;
                applyCursorWake(p, dt, 0.7);

                var hitConf = false;
                if (interactOn && p.canHit && boxList.length) {
                    for (var cb = 0; cb < boxList.length; cb++) {
                        b = boxList[cb];
                        if (p.x < b.left || p.x > b.right) continue;
                        var cSurf = getSurfaceTopY(b, p.x);
                        if (cSurf !== null && prevY <= cSurf && p.y >= cSurf && isBoxEdgeVisible(b, cSurf)) {
                            spawnRestingBit(p.x, b, p.col, p.w, rand(-0.25, 0.25), 'confetti');
                            p.y = -12;
                            p.x = rand(0, width);
                            hitConf = true;
                            break;
                        }
                    }
                }
                if (hitConf) continue;

                if (p.y > height + 16) { p.y = -12; p.x = rand(0, width); }
                if (p.x < -16) p.x = width + 16;
                if (p.x > width + 16) p.x = -16;
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot);
                ctx.scale(1, Math.cos(p.flip));
                ctx.fillStyle = hexToRgba(p.col, (themeCtx.isLight ? 0.68 : 0.75) * (0.7 + p.depth * 0.3));
                ctx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
                ctx.restore();
            }
        } else if (resolvedMode === 'snow' || resolvedMode === 'christmas') {
            var snowCol = themeCtx.isLight ? '#6b94b8' : '#ffffff';
            var sSprite = themeCtx.isLight ? snowSpriteLight : snowSpriteDark;
            for (i = 0; i < particles.length; i++) {
                p = particles[i];
                prevY = p.y;
                p.y += p.vy * dt;
                p.x += (globalWind * (0.45 + p.depth * 0.3) + Math.sin(elapsed * 1.1 + p.phase) * p.sway) * dt;
                applyCursorWake(p, dt, 0.7);

                var hitSnow = false;
                if (interactOn && p.canHit && boxList.length) {
                    for (var sb = 0; sb < boxList.length; sb++) {
                        b = boxList[sb];
                        if (p.x < b.left || p.x > b.right) continue;
                        var baseTop = getSurfaceTopY(b, p.x);
                        if (baseTop !== null) {
                            var surfY = baseTop - snowHeightAt(b, p.x);
                            if (prevY <= surfY + 1.5 && p.y >= surfY && isBoxEdgeVisible(b, baseTop)) {
                                accumulateSnowOnBox(p.x, b, p.r, snowCol);
                                p.y = -10;
                                p.x = rand(0, width);
                                hitSnow = true;
                                break;
                            }
                        }
                    }
                }
                if (hitSnow) continue;

                if (p.y > height + 12) { p.y = -10; p.x = rand(0, width); }
                if (p.x < -12) p.x = width + 12;
                if (p.x > width + 12) p.x = -12;

                var snowAlpha = p.alpha * (themeCtx.isLight ? 0.75 : 0.88);
                if (p.depth === 0) {
                    ctx.fillStyle = hexToRgba(snowCol, snowAlpha);
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    ctx.globalAlpha = snowAlpha;
                    ctx.drawImage(sSprite, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
                    ctx.globalAlpha = 1;
                }
            }
            if (resolvedMode === 'christmas') {
                drawChristmasLights(elapsed);
            }
        } else if (resolvedMode === 'halloween') {
            for (i = 0; i < particles.length; i++) {
                p = particles[i];
                p.y += p.vy * dt;
                p.x += (p.vx + Math.sin(elapsed * 0.7 + p.phase) * p.sway) * dt;
                if (p.y < -p.size * 1.5) {
                    p.y = height + p.size * 1.5;
                    p.x = rand(40, width - 40);
                }
                if (p.x < -p.size * 1.5) p.x = width + p.size * 1.5;
                if (p.x > width + p.size * 1.5) p.x = -p.size * 1.5;
                drawPumpkinFace(p, elapsed);
            }
        } else if (resolvedMode === 'easter') {
            for (i = 0; i < particles.length; i++) {
                p = particles[i];
                if (p.kind === 'petal') {
                    prevY = p.y;
                    p.x += (p.vx + globalWind * 0.55 + Math.sin(elapsed * 1.5 + p.phase) * 14) * dt;
                    p.y += p.vy * dt;
                    p.rot += p.vrot * dt;
                    p.tilt += p.vtilt * dt;
                    applyCursorWake(p, dt, 0.7);
                    var hitEP = false;
                    if (interactOn && p.canHit && boxList.length) {
                        for (var epb = 0; epb < boxList.length; epb++) {
                            b = boxList[epb];
                            if (p.x < b.left || p.x > b.right) continue;
                            var eSurf = getSurfaceTopY(b, p.x);
                            if (eSurf !== null && prevY <= eSurf && p.y >= eSurf && isBoxEdgeVisible(b, eSurf)) {
                                spawnRestingBit(p.x, b, p.col, p.size, rand(-0.2, 0.2), 'petal');
                                p.y = -12;
                                p.x = rand(-40, width);
                                hitEP = true;
                                break;
                            }
                        }
                    }
                    if (hitEP) continue;
                    if (p.y > height + 16) { p.y = -12; p.x = rand(-40, width); }
                    if (p.x > width + 16) { p.x = -12; p.y = rand(0, height * 0.7); }
                    drawPetal(p.x, p.y, p.size, p.rot, p.col, (themeCtx.isLight ? 0.62 : 0.68) * (0.7 + p.depth * 0.3), p.tilt);
                } else {
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    if (p.y < -14) { p.y = height + 14; p.x = rand(0, width); }
                    var ea2 = 0.22 + 0.55 * (0.5 + 0.5 * Math.sin(elapsed * p.speed + p.phase));
                    drawFourPointStar(p.x, p.y, p.size * (0.7 + 0.3 * ea2), p.col, ea2);
                }
            }
        } else if (resolvedMode === 'newyears') {
            for (i = 0; i < particles.length; i++) {
                p = particles[i];
                p.y += p.vy * dt;
                p.x += Math.sin(elapsed * 1.3 + p.phase) * p.sway * dt;
                applyCursorWake(p, dt, 0.5);
                if (p.y < -18) { p.y = height + 18; p.x = rand(0, width); }
                var nyAlpha = 0.22 + 0.58 * (0.5 + 0.5 * Math.sin(elapsed * p.speed + p.phase));
                if (p.kind === 'star') {
                    drawFourPointStar(p.x, p.y, p.size * (0.65 + 0.35 * nyAlpha), p.col, nyAlpha);
                } else {
                    ctx.strokeStyle = hexToRgba(p.col, nyAlpha * 0.85);
                    ctx.fillStyle = hexToRgba(p.col, nyAlpha * 0.30);
                    ctx.lineWidth = 0.9;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                    ctx.fillStyle = hexToRgba('#ffffff', nyAlpha * 0.65);
                    ctx.beginPath();
                    ctx.arc(p.x - p.size * 0.28, p.y - p.size * 0.28, Math.max(0.5, p.size * 0.24), 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }

        stepSecondaryParticles(dt, elapsed);
        schedule();
    }

    function schedule() {
        if (running && resolvedMode !== 'none' && !rafId) {
            rafId = requestAnimationFrame(step);
        }
    }

    function applyCurrentEffect(forceReseed) {
        themeCtx = getThemeContext();
        var nextResolved = resolveActiveEffect(activeSetting);
        var changed = nextResolved !== resolvedMode;
        resolvedMode = nextResolved;
        resize();

        if (window.DevicalsSound && window.DevicalsSound.syncAmbient) {
            window.DevicalsSound.syncAmbient(resolvedMode);
        }

        if (resolvedMode === 'none') {
            if (rafId) {
                cancelAnimationFrame(rafId);
                rafId = 0;
            }
            clearInteractions();
            boxList = [];
            particles = [];
            meteors = [];
            canvas.width = 1;
            canvas.height = 1;
            canvas.style.display = 'none';
            return;
        }

        canvas.style.display = 'block';
        if (changed || forceReseed || !particles.length) {
            lastTs = 0;
            lastDrawTs = 0;
            seedParticles();
            boxesDirty = true;
            if (isInteractEnabled() && modeUsesBoxes(resolvedMode)) {
                scanInteractiveBoxes(performance.now());
                boxesDirty = false;
            } else {
                boxList = [];
            }
        }
        schedule();
    }

    function syncInteractToggleUI() {
        var el = document.getElementById('effect-interact-toggle');
        if (el) el.checked = isInteractEnabled();
    }

    window.setEffectInteract = function (val) {
        var on = !!val;
        localStorage.setItem(INTERACT_KEY, on ? 'true' : 'false');
        syncInteractToggleUI();
        if (!on) {
            clearInteractions();
            boxList = [];
        } else {
            boxesDirty = true;
            if (modeUsesBoxes(resolvedMode)) {
                scanInteractiveBoxes(performance.now());
                boxesDirty = false;
            }
        }
        if (typeof window.syncSettingsToServer === 'function') {
            window.syncSettingsToServer();
        }
    };

    var interactEl = document.getElementById('effect-interact-toggle');
    if (interactEl) {
        interactEl.checked = isInteractEnabled();
        interactEl.addEventListener('change', function (e) {
            window.setEffectInteract(e.target.checked);
        });
    }

    window.setSiteEffect = function (val) {
        savedSetting = normalizeSetting(val);
        activeSetting = savedSetting;
        localStorage.setItem('site-effect', savedSetting);
        applyCurrentEffect(true);
    };

    window.previewSiteEffect = function (val) {
        activeSetting = normalizeSetting(val);
        applyCurrentEffect(true);
    };

    window.cancelEffectPreview = function () {
        if (activeSetting === savedSetting) return;
        activeSetting = savedSetting;
        applyCurrentEffect(true);
    };

    window.refreshSiteEffect = function () {
        applyCurrentEffect(false);
    };

    window.addEventListener('resize', function () {
        resize();
        boxesDirty = true;
        if (resolvedMode !== 'none') {
            seedParticles();
            if (isInteractEnabled() && modeUsesBoxes(resolvedMode)) {
                scanInteractiveBoxes(performance.now());
                boxesDirty = false;
            }
        }
    }, { passive: true });

    window.addEventListener('hashchange', function () {
        clearInteractions();
        boxesDirty = true;
        lastBoxScanAt = 0;
    });

    window.addEventListener('storage', function (e) {
        if (e.key === 'site-effect') {
            savedSetting = normalizeSetting(e.newValue);
            activeSetting = savedSetting;
            applyCurrentEffect(true);
        } else if (e.key === INTERACT_KEY) {
            syncInteractToggleUI();
            if (!isInteractEnabled()) { clearInteractions(); boxList = []; }
            else boxesDirty = true;
        } else if (e.key === 'theme' || e.key === 'dark-mode' || e.key === 'seasonal-holiday-themes' || e.key === 'seasonal-pride-themes') {
            applyCurrentEffect(true);
        }
    });

    document.addEventListener('visibilitychange', function () {
        running = !document.hidden;
        if (running) {
            lastTs = 0;
            lastDrawTs = 0;
            schedule();
        } else if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
        }
    });

    resize();
    applyCurrentEffect(true);
})();