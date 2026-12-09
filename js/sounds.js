(function () {
    var ENABLED_KEY = 'ui-sounds';
    var VOLUME_KEY = 'ui-sounds-volume';

    function isEnabled() {
        return localStorage.getItem(ENABLED_KEY) !== 'false';
    }

    function getVolumePct() {
        var raw = Number(localStorage.getItem(VOLUME_KEY));
        if (!Number.isFinite(raw)) return 75;
        return Math.max(0, Math.min(100, Math.round(raw)));
    }

    function getVolumeGain() {
        return getVolumePct() / 100;
    }

    function bindDocumentEvents(playFn, unlockFn, isTop) {
        var triggerUnlock = function () {
            if (unlockFn) unlockFn();
        };
        document.addEventListener('pointerdown', triggerUnlock, true);
        document.addEventListener('keydown', triggerUnlock, true);

        document.addEventListener('click', function (e) {
            var t = e.target;
            if (!t || !t.closest) return;
            if (t.closest('label[for="ui-sounds-toggle"]') || t.id === 'ui-sounds-toggle' || t.id === 'ui-sounds-volume') return;

            var checkbox = t.closest('input[type="checkbox"]');
            if (checkbox) return;
            var labelWithCheck = t.closest('label');
            if (labelWithCheck && labelWithCheck.querySelector('input[type="checkbox"]')) return;

            if (t.closest('.ui-icon-del, .btn-del, .tl-item-remove, .anon-image-remove, .md-inline-img-del, .style-tab-close')) {
                playFn('del');
                return;
            }

            if (t.closest('#anon-submit-btn, #admin-chat-send-btn, #admin-ann-post-btn')) {
                playFn('send');
                return;
            }

            if (t.closest('[data-copy-blog], [data-copy-dl], [data-copy-proj], [data-copy-code], .post-id-btn, [onclick*="copy"]')) {
                playFn('copy');
                return;
            }

            if (t.closest('.settings-close-x, .modal-close')) {
                playFn('close');
                return;
            }

            if (t.closest('#settings-trigger, #cmd-trigger, .style-start-btn')) {
                playFn('open');
                return;
            }

            if (t.closest('#mode-dark-btn')) {
                playFn('toggleOff');
                return;
            }
            if (t.closest('#mode-light-btn')) {
                playFn('toggleOn');
                return;
            }

            var presetActionBtn = t.closest('.preset-card-actions button');
            if (presetActionBtn && (presetActionBtn.textContent || '').trim().toLowerCase() === 'apply') {
                playFn('preset');
                return;
            }

            var cTrigger = t.closest('.cselect-trigger');
            if (cTrigger) {
                playFn(cTrigger.classList.contains('is-open') ? 'close' : 'open');
                return;
            }
            if (t.closest('.cselect-option')) {
                playFn('click');
                return;
            }

            var navItem = t.closest('.nav-item');
            if (navItem) {
                if (t.closest('.nav-folder-open')) {
                    playFn('nav');
                } else if (navItem.hasAttribute('data-folder-path')) {
                    playFn('folder');
                } else {
                    playFn('nav');
                }
                return;
            }

            if (t.closest('.folder-toc-row, .doc-nav-btn, .cmd-palette-item, .latest-blog-window, .style-tab')) {
                playFn('nav');
                return;
            }

            if (t.closest('button, a.ui-btn, .action-btn, .quick-chip, .anon-color-swatch, .tz-person-pill, .settings-inline-link, .settings-user-chip, .inbox-new-banner, .action-unit, .icon-btn, a[href]')) {
                playFn('click');
            }
        }, true);

        document.addEventListener('change', function (e) {
            var t = e.target;
            if (!t || t.id === 'ui-sounds-toggle' || t.id === 'ui-sounds-volume') return;
            if (t.type === 'checkbox') {
                playFn(t.checked ? 'toggleOn' : 'toggleOff');
            }
        }, true);

        if (isTop) {
            window.addEventListener('keydown', function (e) {
                if (!e || e.repeat) return;
                if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key || '').toLowerCase() === 'k') {
                    var cm = document.getElementById('cmd-palette-modal');
                    playFn(cm && cm.style.display === 'flex' ? 'close' : 'open');
                    return;
                }
                if (e.key === 'Escape') {
                    var openModal = document.querySelector('.modal[style*="flex"]');
                    if (openModal) playFn('close');
                    return;
                }
                if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
                    var tag = (e.target && e.target.tagName || '').toUpperCase();
                    if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && !(e.target && e.target.isContentEditable)) {
                        playFn('open');
                    }
                    return;
                }
                try {
                    var cfg = JSON.parse(localStorage.getItem('preset-toggle-config') || 'null');
                    if (cfg && cfg.enabled && cfg.keybind) {
                        var parts = [];
                        if (e.ctrlKey) parts.push('ctrl');
                        if (e.altKey) parts.push('alt');
                        if (e.shiftKey) parts.push('shift');
                        if (e.metaKey) parts.push('meta');
                        var kp = e.key === ' ' ? 'space' : (e.code && /^Key[A-Z]$/.test(e.code) ? e.code.slice(3).toLowerCase() : (e.key || '').toLowerCase());
                        parts.push(kp);
                        if (parts.join('+') === cfg.keybind) {
                            var tag2 = (e.target && e.target.tagName || '').toUpperCase();
                            var hasMod = e.ctrlKey || e.altKey || e.metaKey;
                            if (hasMod || (tag2 !== 'INPUT' && tag2 !== 'TEXTAREA' && tag2 !== 'SELECT' && !(e.target && e.target.isContentEditable))) {
                                playFn('preset');
                            }
                        }
                    }
                } catch (err) {}
            }, true);
        }
    }

    if (window.self !== window.top) {
        try {
            if (window.parent && window.parent.DevicalsSound) {
                var bridgePlay = function (name) {
                    try { window.parent.DevicalsSound.play(name); } catch (e) {}
                };
                var bridgeUnlock = function () {
                    try { window.parent.DevicalsSound.unlock(); } catch (e) {}
                };
                window.DevicalsSound = {
                    play: bridgePlay,
                    unlock: bridgeUnlock,
                    syncAmbient: function (m) { try { window.parent.DevicalsSound.syncAmbient(m); } catch (e) {} },
                    isEnabled: function () { return window.parent.DevicalsSound.isEnabled(); },
                    setEnabled: function (val) { window.parent.DevicalsSound.setEnabled(val); },
                    getVolume: function () { return window.parent.DevicalsSound.getVolume(); },
                    setVolume: function (val) { window.parent.DevicalsSound.setVolume(val); }
                };
                bindDocumentEvents(bridgePlay, bridgeUnlock, false);
                return;
            }
        } catch (e) {}
    }

    var ctx = null;
    var lastPlayedAt = 0;
    var noiseBuffers = {};
    var currentAmbientMode = 'none';
    var activeAmbient = null;
    var blurTimer = null;

    function isPageActive() {
        if (document.hidden) return false;
        if (typeof document.hasFocus === 'function' && !document.hasFocus()) return false;
        return true;
    }

    function getCtx(createIfMissing) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        if (!ctx && createIfMissing) ctx = new AC();
        if (ctx && ctx.state === 'suspended') {
            ctx.resume().catch(function () {});
        }
        return ctx;
    }

    function getNoiseBuffer(c, kind) {
        if (noiseBuffers[kind]) return noiseBuffers[kind];
        var len = Math.floor(c.sampleRate * 4);
        var buf = c.createBuffer(1, len, c.sampleRate);
        var ch = buf.getChannelData(0);
        if (kind === 'pink') {
            var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
            for (var i = 0; i < len; i++) {
                var w = Math.random() * 2 - 1;
                b0 = 0.99886 * b0 + w * 0.0555179;
                b1 = 0.99332 * b1 + w * 0.0750759;
                b2 = 0.96900 * b2 + w * 0.1538520;
                b3 = 0.86650 * b3 + w * 0.3104856;
                b4 = 0.55000 * b4 + w * 0.5329522;
                b5 = -0.7616 * b5 - w * 0.0168980;
                ch[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
                b6 = w * 0.115926;
            }
        } else if (kind === 'brown') {
            var last = 0;
            for (var j = 0; j < len; j++) {
                var w2 = Math.random() * 2 - 1;
                last = (last + 0.02 * w2) / 1.02;
                ch[j] = last * 3.2;
            }
        } else {
            for (var k = 0; k < len; k++) {
                ch[k] = Math.random() * 2 - 1;
            }
        }
        noiseBuffers[kind] = buf;
        return buf;
    }

    function tone(c, type, f0, f1, startOffset, dur, peak, dest) {
        var now = c.currentTime + startOffset;
        var osc = c.createOscillator();
        var gain = c.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f0, now);
        if (f1 !== f0) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
        }
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.006, dur * 0.25));
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(gain);
        gain.connect(dest || c.destination);
        osc.start(now);
        osc.stop(now + dur + 0.01);
    }

    function noiseTick(c, dur, hpFreq, peak, dest) {
        var now = c.currentTime;
        var len = Math.max(1, Math.floor(c.sampleRate * dur));
        var buf = c.createBuffer(1, len, c.sampleRate);
        var ch = buf.getChannelData(0);
        for (var i = 0; i < len; i++) {
            ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
        }
        var src = c.createBufferSource();
        src.buffer = buf;
        var hp = c.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(hpFreq, now);
        var gain = c.createGain();
        gain.gain.setValueAtTime(peak, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        src.connect(hp);
        hp.connect(gain);
        gain.connect(dest || c.destination);
        src.start(now);
    }

    function noisePatter(c, dur, bpFreq, q, peak, dest) {
        var now = c.currentTime;
        var len = Math.max(1, Math.floor(c.sampleRate * dur));
        var buf = c.createBuffer(1, len, c.sampleRate);
        var ch = buf.getChannelData(0);
        for (var i = 0; i < len; i++) {
            ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
        }
        var src = c.createBufferSource();
        src.buffer = buf;
        var bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(bpFreq, now);
        bp.Q.setValueAtTime(q, now);
        var gain = c.createGain();
        gain.gain.setValueAtTime(peak, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        src.connect(bp);
        bp.connect(gain);
        gain.connect(dest || c.destination);
        src.start(now);
    }

    function play(name, force) {
        if (!force && !isEnabled()) return;
        var vol = getVolumeGain();
        if (vol <= 0) return;

        var nowMs = performance.now();
        if (!force && nowMs - lastPlayedAt < 18) return;
        lastPlayedAt = nowMs;

        var c = getCtx(true);
        if (!c) return;
        var scale = vol * 1.9;
        try {
            if (name === 'click') {
                tone(c, 'triangle', 960, 340, 0, 0.028, 0.085 * scale);
                noiseTick(c, 0.015, 1600, 0.04 * scale);
            } else if (name === 'nav') {
                tone(c, 'sine', 490, 720, 0, 0.052, 0.085 * scale);
                noiseTick(c, 0.012, 2000, 0.025 * scale);
            } else if (name === 'folder') {
                tone(c, 'triangle', 680, 400, 0, 0.026, 0.075 * scale);
            } else if (name === 'toggleOn') {
                tone(c, 'sine', 480, 480, 0, 0.035, 0.08 * scale);
                tone(c, 'sine', 740, 780, 0.030, 0.055, 0.085 * scale);
            } else if (name === 'toggleOff') {
                tone(c, 'sine', 640, 640, 0, 0.035, 0.08 * scale);
                tone(c, 'sine', 420, 380, 0.030, 0.055, 0.085 * scale);
            } else if (name === 'open') {
                tone(c, 'sine', 280, 560, 0, 0.075, 0.08 * scale);
            } else if (name === 'close') {
                tone(c, 'sine', 480, 230, 0, 0.068, 0.075 * scale);
            } else if (name === 'preset') {
                tone(c, 'triangle', 380, 460, 0, 0.04, 0.095 * scale);
                tone(c, 'triangle', 620, 720, 0.042, 0.06, 0.095 * scale);
                noiseTick(c, 0.02, 1400, 0.045 * scale);
            } else if (name === 'copy') {
                tone(c, 'sine', 880, 880, 0, 0.032, 0.075 * scale);
                tone(c, 'sine', 1320, 1320, 0.034, 0.055, 0.075 * scale);
            } else if (name === 'send') {
                tone(c, 'sine', 523, 523, 0, 0.045, 0.08 * scale);
                tone(c, 'sine', 659, 659, 0.045, 0.045, 0.08 * scale);
                tone(c, 'sine', 784, 880, 0.090, 0.095, 0.085 * scale);
            } else if (name === 'del') {
                tone(c, 'triangle', 270, 125, 0, 0.06, 0.095 * scale);
            } else if (name === 'error') {
                tone(c, 'sawtooth', 180, 125, 0, 0.12, 0.055 * scale);
            }
        } catch (e) {}
    }

    function stopAmbient(fadeSec) {
        if (!activeAmbient) return;
        var prev = activeAmbient;
        activeAmbient = null;
        prev.timers.forEach(function (t) { clearInterval(t); });
        if (ctx && prev.master) {
            try {
                var now = ctx.currentTime;
                var dur = typeof fadeSec === 'number' ? fadeSec : 0.65;
                var tau = Math.max(0.04, dur * 0.25);
                prev.master.gain.cancelScheduledValues(now);
                prev.master.gain.setTargetAtTime(0.0001, now, tau);
                setTimeout(function () {
                    prev.nodes.forEach(function (n) {
                        try { if (n.stop) n.stop(); } catch (e) {}
                        try { if (n.disconnect) n.disconnect(); } catch (e) {}
                    });
                    try { prev.master.disconnect(); } catch (e) {}
                }, Math.round(dur * 1000) + 120);
            } catch (e) {}
        }
    }

    function addNoiseLoop(c, kind, filterType, freq, q, gainVal, dest, nodes) {
        var src = c.createBufferSource();
        src.buffer = getNoiseBuffer(c, kind);
        src.loop = true;
        var flt = c.createBiquadFilter();
        flt.type = filterType;
        flt.frequency.setValueAtTime(freq, c.currentTime);
        if (q) flt.Q.setValueAtTime(q, c.currentTime);
        var g = c.createGain();
        g.gain.setValueAtTime(gainVal, c.currentTime);
        src.connect(flt);
        flt.connect(g);
        g.connect(dest);
        src.start();
        nodes.push(src, flt, g);
        return { src: src, filter: flt, gain: g };
    }

    function addLfo(c, rateHz, depth, targetParam, nodes) {
        var osc = c.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(rateHz, c.currentTime);
        var g = c.createGain();
        g.gain.setValueAtTime(depth, c.currentTime);
        osc.connect(g);
        g.connect(targetParam);
        osc.start();
        nodes.push(osc, g);
    }

    function normalizeAmbientKey(mode) {
        if (mode === 'christmas') return 'snow';
        if (mode === 'easter') return 'sakura-petals';
        return mode;
    }

    function getAmbientBaseGain(key) {
        if (key === 'rain') return 0.26;
        if (key === 'embers') return 0.24;
        if (key === 'snow') return 0.19;
        if (key === 'halloween') return 0.20;
        if (key === 'sakura-petals') return 0.15;
        if (key === 'newyears') return 0.17;
        return 0;
    }

    function updateAmbientVolume() {
        if (!activeAmbient || !ctx || !activeAmbient.master) return;
        var base = getAmbientBaseGain(activeAmbient.key);
        var target = (isEnabled() && isPageActive() && base > 0) ? Math.max(0.0001, base * getVolumeGain()) : 0.0001;
        try {
            var now = ctx.currentTime;
            activeAmbient.master.gain.cancelScheduledValues(now);
            activeAmbient.master.gain.setTargetAtTime(target, now, 0.10);
        } catch (e) {}
    }

    function startAmbient(mode) {
        var key = normalizeAmbientKey(mode);
        var base = getAmbientBaseGain(key);
        if (!key || base <= 0 || !isEnabled() || getVolumeGain() <= 0 || !isPageActive()) {
            stopAmbient(0.65);
            return;
        }
        if (activeAmbient && activeAmbient.key === key) {
            updateAmbientVolume();
            return;
        }
        var c = getCtx(false);
        if (!c || c.state !== 'running') {
            return;
        }

        stopAmbient(0.45);

        var master = c.createGain();
        master.gain.setValueAtTime(0.0001, c.currentTime);
        master.connect(c.destination);
        var targetGain = Math.max(0.0001, base * getVolumeGain());
        master.gain.setTargetAtTime(targetGain, c.currentTime, 0.22);

        var nodes = [];
        var timers = [];

        if (key === 'rain') {
            var rainWash = addNoiseLoop(c, 'pink', 'bandpass', 1100, 0.50, 0.68, master, nodes);
            addLfo(c, 0.11, 210, rainWash.filter.frequency, nodes);
            addLfo(c, 0.08, 0.14, rainWash.gain.gain, nodes);
            addNoiseLoop(c, 'brown', 'lowpass', 340, 0.7, 0.48, master, nodes);
            addNoiseLoop(c, 'white', 'highpass', 3600, 0.7, 0.055, master, nodes);
            timers.push(setInterval(function () {
                if (!activeAmbient || activeAmbient.key !== 'rain' || !isPageActive()) return;
                var n = Math.random() < 0.45 ? 2 : 1;
                for (var p = 0; p < n; p++) {
                    noisePatter(c, 0.014 + Math.random() * 0.022, 1300 + Math.random() * 2400, 3.2, 0.055 + Math.random() * 0.085, master);
                }
            }, 95));
        } else if (key === 'embers') {
            var rumble = addNoiseLoop(c, 'brown', 'lowpass', 230, 0.85, 0.76, master, nodes);
            addLfo(c, 0.26, 70, rumble.filter.frequency, nodes);
            addNoiseLoop(c, 'pink', 'bandpass', 520, 1.1, 0.20, master, nodes);
            timers.push(setInterval(function () {
                if (!activeAmbient || activeAmbient.key !== 'embers' || !isPageActive()) return;
                if (Math.random() > 0.56) return;
                noisePatter(c, 0.008 + Math.random() * 0.016, 2200 + Math.random() * 3400, 2.0, 0.12 + Math.random() * 0.22, master);
                if (Math.random() < 0.35) {
                    setTimeout(function () {
                        if (!activeAmbient || activeAmbient.key !== 'embers' || !isPageActive()) return;
                        noisePatter(c, 0.007 + Math.random() * 0.012, 2800 + Math.random() * 3000, 2.2, 0.09 + Math.random() * 0.14, master);
                    }, 22 + Math.random() * 45);
                }
            }, 135));
        } else if (key === 'snow') {
            var wind1 = addNoiseLoop(c, 'pink', 'bandpass', 500, 2.4, 0.46, master, nodes);
            addLfo(c, 0.11, 200, wind1.filter.frequency, nodes);
            addLfo(c, 0.07, 0.16, wind1.gain.gain, nodes);
            var wind2 = addNoiseLoop(c, 'pink', 'bandpass', 260, 1.6, 0.28, master, nodes);
            addLfo(c, 0.17, 90, wind2.filter.frequency, nodes);
            addNoiseLoop(c, 'brown', 'lowpass', 210, 0.7, 0.24, master, nodes);
        } else if (key === 'halloween') {
            var eerie = addNoiseLoop(c, 'pink', 'bandpass', 320, 3.6, 0.54, master, nodes);
            addLfo(c, 0.09, 175, eerie.filter.frequency, nodes);
            addLfo(c, 0.06, 0.20, eerie.gain.gain, nodes);
            addNoiseLoop(c, 'brown', 'lowpass', 175, 0.7, 0.42, master, nodes);
        } else if (key === 'sakura-petals') {
            var breeze = addNoiseLoop(c, 'pink', 'bandpass', 780, 1.3, 0.34, master, nodes);
            addLfo(c, 0.14, 240, breeze.filter.frequency, nodes);
            addLfo(c, 0.08, 0.13, breeze.gain.gain, nodes);
        } else if (key === 'newyears') {
            var fizzBody = addNoiseLoop(c, 'pink', 'bandpass', 4600, 1.4, 0.20, master, nodes);
            addLfo(c, 0.23, 1400, fizzBody.filter.frequency, nodes);
            addLfo(c, 0.17, 0.13, fizzBody.gain.gain, nodes);
            var fizzHigh = addNoiseLoop(c, 'white', 'highpass', 6000, 0.8, 0.075, master, nodes);
            addLfo(c, 0.34, 0.055, fizzHigh.gain.gain, nodes);
            timers.push(setInterval(function () {
                if (!activeAmbient || activeAmbient.key !== 'newyears' || !isPageActive()) return;
                var burstCount = Math.random() < 0.35 ? 2 : (Math.random() < 0.7 ? 1 : 0);
                for (var b = 0; b < burstCount; b++) {
                    noiseTick(c, 0.012 + Math.random() * 0.022, 4600 + Math.random() * 4200, 0.05 + Math.random() * 0.14, master);
                }
            }, 130));
        }

        activeAmbient = { key: key, mode: mode, master: master, nodes: nodes, timers: timers };
    }

    function resolveCurrentEffectMode(explicitMode) {
        if (explicitMode) return explicitMode;
        var raw = localStorage.getItem('site-effect') || 'none';
        if (window.DevicalsTheme && window.DevicalsTheme.resolveEffectiveEffect) {
            return window.DevicalsTheme.resolveEffectiveEffect(raw);
        }
        return raw === 'auto' ? 'stardust' : raw;
    }

    function syncAmbient(explicitMode) {
        currentAmbientMode = resolveCurrentEffectMode(explicitMode);
        startAmbient(currentAmbientMode);
    }

    function unlockAudio() {
        var c = getCtx(true);
        if (!c) return;
        if (c.state === 'suspended') {
            c.resume().then(function () {
                if (currentAmbientMode && currentAmbientMode !== 'none' && isPageActive()) {
                    startAmbient(currentAmbientMode);
                }
            }).catch(function () {});
        } else if (currentAmbientMode && currentAmbientMode !== 'none' && !activeAmbient && isPageActive()) {
            startAmbient(currentAmbientMode);
        }
    }

    function syncControlsUI() {
        var toggleEl = document.getElementById('ui-sounds-toggle');
        var volEl = document.getElementById('ui-sounds-volume');
        var valEl = document.getElementById('ui-sounds-vol-val');
        var wrapEl = document.getElementById('ui-volume-wrap');
        var on = isEnabled();
        var pct = getVolumePct();
        if (toggleEl) toggleEl.checked = on;
        if (volEl) {
            volEl.value = String(pct);
            volEl.style.setProperty('--range-pct', pct + '%');
            volEl.disabled = !on;
        }
        if (valEl) valEl.textContent = pct + '%';
        if (wrapEl) wrapEl.classList.toggle('is-disabled', !on);
    }

    var soundSyncTimer = null;

    function queueSoundSettingsSync() {
        if (soundSyncTimer) clearTimeout(soundSyncTimer);
        soundSyncTimer = setTimeout(function () {
            soundSyncTimer = null;
            if (typeof window.syncSettingsToServer === 'function') {
                window.syncSettingsToServer();
            }
        }, 350);
    }

    function setEnabled(val) {
        var on = !!val;
        localStorage.setItem(ENABLED_KEY, on ? 'true' : 'false');
        syncControlsUI();
        if (on) {
            unlockAudio();
            play('toggleOn', true);
            syncAmbient(currentAmbientMode);
        } else {
            stopAmbient(0.45);
        }
        queueSoundSettingsSync();
    }

    function setVolume(pct) {
        var clamped = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
        localStorage.setItem(VOLUME_KEY, String(clamped));
        syncControlsUI();
        if (clamped <= 0) {
            stopAmbient(0.35);
        } else if (isEnabled()) {
            if (activeAmbient) updateAmbientVolume();
            else syncAmbient(currentAmbientMode);
        }
        queueSoundSettingsSync();
    }

    window.DevicalsSound = {
        play: play,
        unlock: unlockAudio,
        syncAmbient: syncAmbient,
        syncControls: syncControlsUI,
        isEnabled: isEnabled,
        setEnabled: setEnabled,
        getVolume: getVolumePct,
        setVolume: setVolume
    };

    window.setUiSounds = setEnabled;

    var toggleEl = document.getElementById('ui-sounds-toggle');
    if (toggleEl) {
        toggleEl.addEventListener('change', function (e) {
            setEnabled(e.target.checked);
        });
    }

    var volEl = document.getElementById('ui-sounds-volume');
    if (volEl) {
        volEl.addEventListener('input', function (e) {
            setVolume(e.target.value);
        });
        volEl.addEventListener('change', function () {
            if (isEnabled() && getVolumePct() > 0) play('click', true);
        });
    }

    syncControlsUI();
    currentAmbientMode = resolveCurrentEffectMode();

    window.addEventListener('storage', function (e) {
        if (e.key === ENABLED_KEY || e.key === VOLUME_KEY) {
            syncControlsUI();
            syncAmbient(currentAmbientMode);
        }
    });

    document.addEventListener('visibilitychange', function () {
        if (blurTimer) { clearTimeout(blurTimer); blurTimer = null; }
        if (document.hidden) {
            stopAmbient(0.65);
        } else if (isEnabled() && isPageActive()) {
            syncAmbient(currentAmbientMode);
        }
    });

    window.addEventListener('blur', function () {
        if (blurTimer) clearTimeout(blurTimer);
        blurTimer = setTimeout(function () {
            blurTimer = null;
            if (!isPageActive()) {
                stopAmbient(0.65);
            }
        }, 80);
    });

    window.addEventListener('focus', function () {
        if (blurTimer) { clearTimeout(blurTimer); blurTimer = null; }
        if (isEnabled() && !document.hidden) {
            syncAmbient(currentAmbientMode);
        }
    });

    bindDocumentEvents(play, unlockAudio, true);
})();