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

    var VALID_EFFECTS = (window.DevicalsTheme && window.DevicalsTheme.VALID_EFFECTS) || [
        'none', 'auto',
        'stardust', 'shooting-stars', 'embers', 'rain', 'sakura-petals',
        'pride-sparkles', 'pride-confetti',
        'snow', 'christmas', 'halloween', 'easter', 'newyears'
    ];

    function normalizeSetting(val) {
        return VALID_EFFECTS.indexOf(val) !== -1 ? val : 'none';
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

    var canvas = document.createElement('canvas');
    canvas.id = 'fx-effect-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    var mount = document.getElementById('fx-stage') || document.body;
    mount.appendChild(canvas);

    var ctx = canvas.getContext('2d');
    var width = 0;
    var height = 0;
    var dpr = 1;
    var rafId = 0;
    var running = !document.hidden;
    var lastTs = 0;

    var savedSetting = normalizeSetting(localStorage.getItem('site-effect'));
    var activeSetting = savedSetting;
    var resolvedMode = resolveActiveEffect(activeSetting);
    var themeCtx = getThemeContext();

    var particles = [];
    var meteors = [];
    var nextSpawnAt = 0;

    function rand(min, max) {
        return min + Math.random() * (max - min);
    }

    function pick(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    }

    function resize() {
        width = Math.max(1, window.innerWidth);
        height = Math.max(1, window.innerHeight);
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function seedParticles() {
        particles = [];
        meteors = [];
        nextSpawnAt = 0;

        if (resolvedMode === 'none') {
            ctx.clearRect(0, 0, width, height);
            return;
        }

        var cols = [themeCtx.pal.amber, themeCtx.pal.oxyBright, themeCtx.pal.starWarm, themeCtx.pal.starCool, themeCtx.pal.hot];
        var i;

        if (resolvedMode === 'stardust') {
            for (i = 0; i < 54; i++) {
                particles.push({
                    x: rand(0, width),
                    y: rand(0, height),
                    vx: rand(-10, 10),
                    vy: rand(-14, -3),
                    r: rand(0.9, 2.3),
                    phase: rand(0, Math.PI * 2),
                    speed: rand(1.0, 2.6),
                    col: pick(cols)
                });
            }
        } else if (resolvedMode === 'shooting-stars') {
            for (i = 0; i < 24; i++) {
                particles.push({
                    x: rand(0, width),
                    y: rand(0, height),
                    r: rand(0.8, 1.8),
                    phase: rand(0, Math.PI * 2),
                    speed: rand(1.4, 3.2),
                    col: pick(cols)
                });
            }
            spawnMeteor();
        } else if (resolvedMode === 'embers') {
            var emberCols = ['#ff6a24', '#ff9d3b', '#ffd166', themeCtx.pal.amber];
            for (i = 0; i < 48; i++) {
                particles.push({
                    x: rand(0, width),
                    y: rand(0, height),
                    vy: rand(-34, -12),
                    vx: rand(-8, 8),
                    r: rand(1.0, 2.6),
                    phase: rand(0, Math.PI * 2),
                    sway: rand(10, 28),
                    col: pick(emberCols)
                });
            }
        } else if (resolvedMode === 'rain') {
            for (i = 0; i < 68; i++) {
                particles.push({
                    x: rand(0, width),
                    y: rand(0, height),
                    len: rand(12, 24),
                    vy: rand(340, 560),
                    vx: rand(-65, -35),
                    alpha: rand(0.16, 0.38)
                });
            }
        } else if (resolvedMode === 'sakura-petals') {
            var sakuraCols = ['#f7b2d4', '#ffc7e2', '#e882b0', '#ffe3f0'];
            for (i = 0; i < 36; i++) {
                particles.push({
                    x: rand(0, width),
                    y: rand(0, height),
                    vx: rand(16, 44),
                    vy: rand(22, 48),
                    size: rand(3.5, 6.8),
                    rot: rand(0, Math.PI * 2),
                    vrot: rand(-2.0, 2.0),
                    phase: rand(0, Math.PI * 2),
                    col: pick(sakuraCols)
                });
            }
        } else if (resolvedMode === 'pride-sparkles') {
            for (i = 0; i < 44; i++) {
                particles.push({
                    x: rand(0, width),
                    y: rand(0, height),
                    vx: rand(-10, 10),
                    vy: rand(-16, -4),
                    size: rand(3.5, 8.0),
                    phase: rand(0, Math.PI * 2),
                    speed: rand(1.6, 3.4),
                    col: pick(themeCtx.prideColors)
                });
            }
        } else if (resolvedMode === 'pride-confetti') {
            for (i = 0; i < 56; i++) {
                particles.push({
                    x: rand(0, width),
                    y: rand(0, height),
                    vx: rand(-20, 20),
                    vy: rand(34, 72),
                    w: rand(4, 7.5),
                    h: rand(2.2, 4.2),
                    rot: rand(0, Math.PI * 2),
                    vrot: rand(-3.5, 3.5),
                    flip: rand(0, Math.PI * 2),
                    vflip: rand(2.5, 6.0),
                    col: pick(themeCtx.prideColors)
                });
            }
        } else if (resolvedMode === 'snow' || resolvedMode === 'christmas') {
            var count = resolvedMode === 'christmas' ? 64 : 78;
            for (i = 0; i < count; i++) {
                particles.push({
                    x: rand(0, width),
                    y: rand(0, height),
                    vy: rand(22, 62),
                    r: rand(1.1, 3.2),
                    phase: rand(0, Math.PI * 2),
                    sway: rand(12, 34),
                    alpha: rand(0.35, 0.85)
                });
            }
        } else if (resolvedMode === 'halloween') {
            var pCount = Math.max(9, Math.min(15, Math.floor((width * height) / 110000)));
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
            for (i = 0; i < 40; i++) {
                particles.push({
                    kind: 'petal',
                    x: rand(0, width),
                    y: rand(0, height),
                    vx: rand(10, 32),
                    vy: rand(18, 42),
                    size: rand(3.5, 6.5),
                    rot: rand(0, Math.PI * 2),
                    vrot: rand(-2.2, 2.2),
                    phase: rand(0, Math.PI * 2),
                    col: pick(easterCols)
                });
            }
            for (i = 0; i < 20; i++) {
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
                    vy: rand(-42, -14),
                    size: i % 3 === 0 ? rand(4, 8.5) : rand(1.2, 2.8),
                    phase: rand(0, Math.PI * 2),
                    speed: rand(2.0, 4.2),
                    sway: rand(8, 22),
                    col: pick(nyCols)
                });
            }
        }
    }

    function spawnMeteor() {
        var fromTop = Math.random() > 0.35;
        var sx = fromTop ? rand(width * 0.15, width * 0.95) : width + 20;
        var sy = fromTop ? -10 : rand(20, height * 0.45);
        var angle = rand(2.35, 2.68);
        var speed = rand(520, 820);
        meteors.push({
            x: sx,
            y: sy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            len: rand(75, 145),
            life: 0,
            maxLife: rand(0.75, 1.35),
            col: pick([themeCtx.pal.hot, themeCtx.pal.starCool, themeCtx.pal.starWarm])
        });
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

    function drawPetal(p, alpha) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = hexToRgba(p.col, alpha);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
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

            var grad = ctx.createRadialGradient(bx, by, 0, bx, by, 13);
            grad.addColorStop(0, hexToRgba(col, 0.52 * tw));
            grad.addColorStop(1, hexToRgba(col, 0));
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(bx, by, 13, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = hexToRgba(col, 0.72 + 0.25 * tw);
            ctx.beginPath();
            ctx.arc(bx, by, 2.7, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    function step(ts) {
        rafId = 0;
        if (!running || resolvedMode === 'none') return;

        var dt = lastTs ? Math.min(0.05, (ts - lastTs) * 0.001) : 0.016;
        lastTs = ts;
        var elapsed = ts * 0.001;

        ctx.clearRect(0, 0, width, height);
        var i, p;

        if (resolvedMode === 'stardust') {
            for (i = 0; i < particles.length; i++) {
                p = particles[i];
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                if (p.y < -10) { p.y = height + 10; p.x = rand(0, width); }
                if (p.x < -10) p.x = width + 10;
                if (p.x > width + 10) p.x = -10;
                var a = (0.16 + 0.34 * (0.5 + 0.5 * Math.sin(elapsed * p.speed + p.phase))) * (themeCtx.isLight ? 0.8 : 1);
                ctx.fillStyle = hexToRgba(p.col, a);
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (resolvedMode === 'shooting-stars') {
            for (i = 0; i < particles.length; i++) {
                p = particles[i];
                var sa = 0.14 + 0.34 * (0.5 + 0.5 * Math.sin(elapsed * p.speed + p.phase));
                ctx.fillStyle = hexToRgba(p.col, sa);
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
            }
            if (ts > nextSpawnAt && meteors.length < 3) {
                spawnMeteor();
                nextSpawnAt = ts + rand(1400, 3400);
            }
            for (i = meteors.length - 1; i >= 0; i--) {
                var m = meteors[i];
                m.life += dt;
                m.x += m.vx * dt;
                m.y += m.vy * dt;
                var prog = m.life / m.maxLife;
                if (prog >= 1 || m.x < -200 || m.y > height + 200) {
                    meteors.splice(i, 1);
                    continue;
                }
                var fade = Math.sin(prog * Math.PI);
                var mag = Math.hypot(m.vx, m.vy) || 1;
                var tx = m.x - (m.vx / mag) * m.len;
                var ty = m.y - (m.vy / mag) * m.len;
                var grad = ctx.createLinearGradient(m.x, m.y, tx, ty);
                grad.addColorStop(0, hexToRgba(m.col, 0.85 * fade));
                grad.addColorStop(1, hexToRgba(m.col, 0));
                ctx.strokeStyle = grad;
                ctx.lineWidth = 1.7;
                ctx.beginPath();
                ctx.moveTo(m.x, m.y);
                ctx.lineTo(tx, ty);
                ctx.stroke();

                ctx.fillStyle = hexToRgba('#ffffff', 0.9 * fade);
                ctx.beginPath();
                ctx.arc(m.x, m.y, 1.8, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (resolvedMode === 'embers') {
            for (i = 0; i < particles.length; i++) {
                p = particles[i];
                p.y += p.vy * dt;
                p.x += (p.vx + Math.sin(elapsed * 1.8 + p.phase) * p.sway) * dt;
                if (p.y < -12) { p.y = height + 12; p.x = rand(0, width); }
                if (p.x < -12) p.x = width + 12;
                if (p.x > width + 12) p.x = -12;
                var hRatio = Math.max(0, Math.min(1, p.y / height));
                var ea = (0.2 + 0.55 * (0.5 + 0.5 * Math.sin(elapsed * 5 + p.phase))) * (0.25 + 0.75 * hRatio);
                ctx.fillStyle = hexToRgba(p.col, ea);
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (resolvedMode === 'rain') {
            var rainCol = themeCtx.isLight ? '#3d5a73' : '#9ec2e6';
            ctx.lineWidth = 1;
            for (i = 0; i < particles.length; i++) {
                p = particles[i];
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                if (p.y > height + 24) {
                    p.y = rand(-30, -10);
                    p.x = rand(0, width + 120);
                }
                if (p.x < -20) p.x = width + 20;
                ctx.strokeStyle = hexToRgba(rainCol, p.alpha);
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
                ctx.lineTo(p.x + p.vx * 0.032, p.y + p.len);
                ctx.stroke();
            }
        } else if (resolvedMode === 'sakura-petals') {
            for (i = 0; i < particles.length; i++) {
                p = particles[i];
                p.x += (p.vx + Math.sin(elapsed * 1.4 + p.phase) * 14) * dt;
                p.y += p.vy * dt;
                p.rot += p.vrot * dt;
                if (p.y > height + 16) { p.y = -12; p.x = rand(-60, width); }
                if (p.x > width + 16) { p.x = -12; p.y = rand(0, height * 0.7); }
                drawPetal(p, themeCtx.isLight ? 0.55 : 0.65);
            }
        } else if (resolvedMode === 'pride-sparkles') {
            for (i = 0; i < particles.length; i++) {
                p = particles[i];
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                if (p.y < -16) { p.y = height + 16; p.x = rand(0, width); }
                if (p.x < -16) p.x = width + 16;
                if (p.x > width + 16) p.x = -16;
                var tw = 0.2 + 0.65 * (0.5 + 0.5 * Math.sin(elapsed * p.speed + p.phase));
                drawFourPointStar(p.x, p.y, p.size * (0.65 + 0.35 * tw), p.col, tw * (themeCtx.isLight ? 0.75 : 0.9));
            }
        } else if (resolvedMode === 'pride-confetti') {
            for (i = 0; i < particles.length; i++) {
                p = particles[i];
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.rot += p.vrot * dt;
                p.flip += p.vflip * dt;
                if (p.y > height + 16) { p.y = -12; p.x = rand(0, width); }
                if (p.x < -16) p.x = width + 16;
                if (p.x > width + 16) p.x = -16;
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot);
                ctx.scale(1, Math.cos(p.flip));
                ctx.fillStyle = hexToRgba(p.col, themeCtx.isLight ? 0.68 : 0.75);
                ctx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
                ctx.restore();
            }
        } else if (resolvedMode === 'snow' || resolvedMode === 'christmas') {
            var snowCol = themeCtx.isLight ? '#6b94b8' : '#ffffff';
            for (i = 0; i < particles.length; i++) {
                p = particles[i];
                p.y += p.vy * dt;
                p.x += Math.sin(elapsed * 1.1 + p.phase) * p.sway * dt;
                if (p.y > height + 10) { p.y = -10; p.x = rand(0, width); }
                if (p.x < -10) p.x = width + 10;
                if (p.x > width + 10) p.x = -10;
                ctx.fillStyle = hexToRgba(snowCol, p.alpha * (themeCtx.isLight ? 0.72 : 0.82));
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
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
                    p.x += (p.vx + Math.sin(elapsed * 1.5 + p.phase) * 14) * dt;
                    p.y += p.vy * dt;
                    p.rot += p.vrot * dt;
                    if (p.y > height + 16) { p.y = -12; p.x = rand(-40, width); }
                    if (p.x > width + 16) { p.x = -12; p.y = rand(0, height * 0.7); }
                    drawPetal(p, themeCtx.isLight ? 0.62 : 0.68);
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
                if (p.y < -18) { p.y = height + 18; p.x = rand(0, width); }
                var nyAlpha = 0.22 + 0.58 * (0.5 + 0.5 * Math.sin(elapsed * p.speed + p.phase));
                if (p.kind === 'star') {
                    drawFourPointStar(p.x, p.y, p.size * (0.65 + 0.35 * nyAlpha), p.col, nyAlpha);
                } else {
                    ctx.fillStyle = hexToRgba(p.col, nyAlpha * 0.75);
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }

        schedule();
    }

    function schedule() {
        if (running && resolvedMode !== 'none' && !rafId) {
            rafId = requestAnimationFrame(step);
        }
    }

    function applyCurrentEffect(forceReseed) {
        resize();
        themeCtx = getThemeContext();
        var nextResolved = resolveActiveEffect(activeSetting);
        var changed = nextResolved !== resolvedMode;
        resolvedMode = nextResolved;

        if (resolvedMode === 'none') {
            if (rafId) {
                cancelAnimationFrame(rafId);
                rafId = 0;
            }
            ctx.clearRect(0, 0, width, height);
            canvas.style.display = 'none';
            return;
        }

        canvas.style.display = 'block';
        if (changed || forceReseed || !particles.length) {
            lastTs = 0;
            seedParticles();
        }
        schedule();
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
        if (resolvedMode !== 'none') seedParticles();
    }, { passive: true });

    window.addEventListener('storage', function (e) {
        if (e.key === 'site-effect') {
            savedSetting = normalizeSetting(e.newValue);
            activeSetting = savedSetting;
            applyCurrentEffect(true);
        } else if (e.key === 'theme' || e.key === 'dark-mode' || e.key === 'seasonal-holiday-themes' || e.key === 'seasonal-pride-themes') {
            applyCurrentEffect(true);
        }
    });

    document.addEventListener('visibilitychange', function () {
        running = !document.hidden;
        if (running) {
            lastTs = 0;
            schedule();
        } else if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
        }
    });

    resize();
    applyCurrentEffect(true);
})();