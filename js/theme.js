(function () {
    var PRIDE_THEMES = [
        'pride', 'trans', 'nonbinary', 'aroace', 'aro', 'ace',
        'bi', 'pan', 'lesbian', 'vincian', 'genderfluid',
        'genderqueer', 'agender', 'intersex', 'omni', 'devicals'
    ];

    var BG_PALETTES = {
        'primary': {
            bg: '#06080d', oxy: '#25566b', oxyBright: '#6fc2db', rust: '#7d3426',
            amber: '#c48335', hot: '#ffebc2', dark: '#040305',
            starWarm: '#ffd296', starCool: '#a8dcff', starWhite: '#f4eee2',
            isLight: 0.0, spectrumMode: 0.0
        },
        'light': {
            bg: '#dcd6c7', oxy: '#4a7487', oxyBright: '#2f5e73', rust: '#9c523b',
            amber: '#b87235', hot: '#5e2c18', dark: '#b8af9c',
            starWarm: '#7a4522', starCool: '#2f586b', starWhite: '#363026',
            isLight: 1.0, spectrumMode: 0.0
        },
        'obsidian': {
            bg: '#05060b', oxy: '#2b5e7a', oxyBright: '#6bc2de', rust: '#7a2f56',
            amber: '#7b62d9', hot: '#e5ddff', dark: '#030307',
            starWarm: '#e0a9d4', starCool: '#9fd8ff', starWhite: '#eceaff',
            isLight: 0.0, spectrumMode: 0.0
        },
        'phosphor': {
            bg: '#040907', oxy: '#225e59', oxyBright: '#61cfa8', rust: '#6e5f2b',
            amber: '#54b872', hot: '#dcffe6', dark: '#020503',
            starWarm: '#d6e39d', starCool: '#9ef2e2', starWhite: '#dff5e6',
            isLight: 0.0, spectrumMode: 0.0
        },
        'redshift': {
            bg: '#080507', oxy: '#294c5e', oxyBright: '#6ca4bd', rust: '#802730',
            amber: '#c76840', hot: '#ffe1cf', dark: '#040203',
            starWarm: '#ffb399', starCool: '#9bc9e0', starWhite: '#f5e4e4',
            isLight: 0.0, spectrumMode: 0.0
        },
        'pride': {
            bg: '#08070d', oxy: '#3b82f6', oxyBright: '#52d681', rust: '#ff595e',
            amber: '#ffca3a', hot: '#f8f4ff', dark: '#040308',
            starWarm: '#ff924c', starCool: '#4ea8de', starWhite: '#ffca3a',
            isLight: 0.0, spectrumMode: 1.0
        },
        'pride-light': {
            bg: '#f0ecf5', oxy: '#3b82b6', oxyBright: '#197a49', rust: '#c92a2a',
            amber: '#d98200', hot: '#7928a1', dark: '#cfc7de',
            starWarm: '#c92a2a', starCool: '#1a5fb4', starWhite: '#4c1d95',
            isLight: 1.0, spectrumMode: 1.0
        },
        'trans': {
            bg: '#060a10', oxy: '#2c82b0', oxyBright: '#5bcefa', rust: '#9e526b',
            amber: '#f5a9b8', hot: '#ffffff', dark: '#030508',
            starWarm: '#f5a9b8', starCool: '#5bcefa', starWhite: '#ffffff',
            isLight: 0.0, spectrumMode: 2.0
        },
        'trans-light': {
            bg: '#e6f1fa', oxy: '#3a9fd1', oxyBright: '#1989bf', rust: '#c96787',
            amber: '#e089a3', hot: '#ffffff', dark: '#bdd3e8',
            starWarm: '#c95679', starCool: '#1989bf', starWhite: '#4f6780',
            isLight: 1.0, spectrumMode: 2.0
        },
        'nonbinary': {
            bg: '#09080c', oxy: '#5c2d91', oxyBright: '#c492f5', rust: '#6e6412',
            amber: '#fcf434', hot: '#ffffff', dark: '#050408',
            starWarm: '#fcf434', starCool: '#c492f5', starWhite: '#ffffff',
            isLight: 0.0, spectrumMode: 0.0
        },
        'nonbinary-light': {
            bg: '#f4f1f8', oxy: '#7d36b5', oxyBright: '#9c59d1', rust: '#9e8200',
            amber: '#c4aa12', hot: '#2c2c2c', dark: '#cfc7de',
            starWarm: '#9e8200', starCool: '#7d36b5', starWhite: '#363240',
            isLight: 1.0, spectrumMode: 0.0
        },
        'aroace': {
            bg: '#070a10', oxy: '#203856', oxyBright: '#62aedc', rust: '#b86e00',
            amber: '#eccd00', hot: '#ffffff', dark: '#03050a',
            starWarm: '#eccd00', starCool: '#62aedc', starWhite: '#ffffff',
            isLight: 0.0, spectrumMode: 0.0
        },
        'aroace-light': {
            bg: '#eef4fa', oxy: '#2d5885', oxyBright: '#1d6fa3', rust: '#c46f00',
            amber: '#d1a800', hot: '#182436', dark: '#bfd0e3',
            starWarm: '#c46f00', starCool: '#1d6fa3', starWhite: '#203856',
            isLight: 1.0, spectrumMode: 0.0
        },
        'aro': {
            bg: '#060a07', oxy: '#225e26', oxyBright: '#a7d379', rust: '#4a524b',
            amber: '#3da542', hot: '#ffffff', dark: '#030604',
            starWarm: '#a7d379', starCool: '#3da542', starWhite: '#ffffff',
            isLight: 0.0, spectrumMode: 0.0
        },
        'aro-light': {
            bg: '#edf5ee', oxy: '#2b822f', oxyBright: '#568c24', rust: '#636b64',
            amber: '#3da542', hot: '#172419', dark: '#c0d6c3',
            starWarm: '#568c24', starCool: '#2b822f', starWhite: '#3c453d',
            isLight: 1.0, spectrumMode: 0.0
        },
        'ace': {
            bg: '#070609', oxy: '#4e2070', oxyBright: '#b86ef0', rust: '#45404d',
            amber: '#9c4dcc', hot: '#ffffff', dark: '#040305',
            starWarm: '#b86ef0', starCool: '#d1cbd9', starWhite: '#ffffff',
            isLight: 0.0, spectrumMode: 0.0
        },
        'ace-light': {
            bg: '#f2eff5', oxy: '#6a1b9a', oxyBright: '#8e24aa', rust: '#66606e',
            amber: '#7a1fa2', hot: '#1e1a24', dark: '#cbc1d6',
            starWarm: '#7a1fa2', starCool: '#5c5466', starWhite: '#2c2633',
            isLight: 1.0, spectrumMode: 0.0
        },
        'bi': {
            bg: '#09060d', oxy: '#243d8f', oxyBright: '#6ca0ff', rust: '#9e0b58',
            amber: '#9b4f96', hot: '#ffd6eb', dark: '#050308',
            starWarm: '#ff4da6', starCool: '#6ca0ff', starWhite: '#e2b8f5',
            isLight: 0.0, spectrumMode: 0.0
        },
        'bi-light': {
            bg: '#f5eef7', oxy: '#0038a8', oxyBright: '#3366cc', rust: '#b80060',
            amber: '#8a3d85', hot: '#24162e', dark: '#d6c4e0',
            starWarm: '#b80060', starCool: '#0038a8', starWhite: '#6e3273',
            isLight: 1.0, spectrumMode: 0.0
        },
        'pan': {
            bg: '#08070d', oxy: '#127cb8', oxyBright: '#21b1ff', rust: '#b51463',
            amber: '#ffd800', hot: '#fff7cc', dark: '#040308',
            starWarm: '#ffd800', starCool: '#21b1ff', starWhite: '#ff80be',
            isLight: 0.0, spectrumMode: 0.0
        },
        'pan-light': {
            bg: '#f4f1f8', oxy: '#0c82c4', oxyBright: '#1998e0', rust: '#cf0e6c',
            amber: '#cfa800', hot: '#211b2b', dark: '#cfc4de',
            starWarm: '#cf0e6c', starCool: '#0c82c4', starWhite: '#9e7d00',
            isLight: 1.0, spectrumMode: 0.0
        },
        'lesbian': {
            bg: '#0d0609', oxy: '#8f2964', oxyBright: '#d162a4', rust: '#a32402',
            amber: '#ef7627', hot: '#ffffff', dark: '#070305',
            starWarm: '#ff9a56', starCool: '#e67ec0', starWhite: '#ffffff',
            isLight: 0.0, spectrumMode: 0.0
        },
        'lesbian-light': {
            bg: '#faf0f3', oxy: '#a30262', oxyBright: '#b55690', rust: '#c43600',
            amber: '#d96a1c', hot: '#2b1720', dark: '#dec1cb',
            starWarm: '#c44700', starCool: '#a30262', starWhite: '#753352',
            isLight: 1.0, spectrumMode: 0.0
        },
        'vincian': {
            bg: '#050a0c', oxy: '#078d70', oxyBright: '#26ceaa', rust: '#39329e',
            amber: '#7bade2', hot: '#ffffff', dark: '#020506',
            starWarm: '#98e8c1', starCool: '#7bade2', starWhite: '#ffffff',
            isLight: 0.0, spectrumMode: 0.0
        },
        'vincian-light': {
            bg: '#ebf5f5', oxy: '#078d70', oxyBright: '#1ca889', rust: '#3b4cc0',
            amber: '#4c7fb8', hot: '#142626', dark: '#bdd6d6',
            starWarm: '#078d70', starCool: '#3b4cc0', starWhite: '#265c5c',
            isLight: 1.0, spectrumMode: 0.0
        },
        'genderfluid': {
            bg: '#09060d', oxy: '#333ebd', oxyBright: '#7b87ff', rust: '#8f13a1',
            amber: '#ff75a2', hot: '#ffffff', dark: '#040307',
            starWarm: '#ff75a2', starCool: '#7b87ff', starWhite: '#ffffff',
            isLight: 0.0, spectrumMode: 0.0
        },
        'genderfluid-light': {
            bg: '#f4effa', oxy: '#333ebd', oxyBright: '#525ee0', rust: '#a315b8',
            amber: '#c9386b', hot: '#22182e', dark: '#cbbde0',
            starWarm: '#c9386b', starCool: '#333ebd', starWhite: '#7d158f',
            isLight: 1.0, spectrumMode: 0.0
        },
        'genderqueer': {
            bg: '#080908', oxy: '#3e6e1d', oxyBright: '#7dc949', rust: '#754699',
            amber: '#b57edc', hot: '#ffffff', dark: '#040504',
            starWarm: '#b57edc', starCool: '#7dc949', starWhite: '#ffffff',
            isLight: 0.0, spectrumMode: 0.0
        },
        'genderqueer-light': {
            bg: '#f1f0f4', oxy: '#3c6e18', oxyBright: '#4a8123', rust: '#7e42a8',
            amber: '#975cc4', hot: '#1e1d24', dark: '#c9c4d4',
            starWarm: '#7e42a8', starCool: '#3c6e18', starWhite: '#4a4554',
            isLight: 1.0, spectrumMode: 0.0
        },
        'agender': {
            bg: '#070808', oxy: '#4a544d', oxyBright: '#b7f684', rust: '#5e6661',
            amber: '#92d95b', hot: '#ffffff', dark: '#030403',
            starWarm: '#b7f684', starCool: '#bcc4c7', starWhite: '#ffffff',
            isLight: 0.0, spectrumMode: 0.0
        },
        'agender-light': {
            bg: '#eef2ef', oxy: '#3e8514', oxyBright: '#58a828', rust: '#5f6962',
            amber: '#4b8f22', hot: '#191f1a', dark: '#c2cfc5',
            starWarm: '#3e8514', starCool: '#535e55', starWhite: '#262e28',
            isLight: 1.0, spectrumMode: 0.0
        },
        'intersex': {
            bg: '#09070b', oxy: '#632294', oxyBright: '#c46bff', rust: '#9e8500',
            amber: '#ffd800', hot: '#fff6b3', dark: '#050406',
            starWarm: '#ffd800', starCool: '#c46bff', starWhite: '#fff4a8',
            isLight: 0.0, spectrumMode: 0.0
        },
        'intersex-light': {
            bg: '#faf6e8', oxy: '#7902aa', oxyBright: '#992bcc', rust: '#b58c00',
            amber: '#cfa300', hot: '#241b2b', dark: '#dfd4b4',
            starWarm: '#b58c00', starCool: '#7902aa', starWhite: '#593473',
            isLight: 1.0, spectrumMode: 0.0
        },
        'omni': {
            bg: '#07050c', oxy: '#4c46c9', oxyBright: '#8ea6ff', rust: '#b8257f',
            amber: '#fe9ace', hot: '#ffe3f2', dark: '#030206',
            starWarm: '#fe9ace', starCool: '#8ea6ff', starWhite: '#ff8cd2',
            isLight: 0.0, spectrumMode: 0.0
        },
        'omni-light': {
            bg: '#f4effa', oxy: '#433be0', oxyBright: '#6760fe', rust: '#c9288e',
            amber: '#d948a4', hot: '#201433', dark: '#cfc0e6',
            starWarm: '#c9288e', starCool: '#433be0', starWhite: '#4c2673',
            isLight: 1.0, spectrumMode: 0.0
        },
        'devicals': {
            bg: '#06050b', oxy: '#294a7a', oxyBright: '#62aedc', rust: '#6d2899',
            amber: '#b86ef0', hot: '#f7ebff', dark: '#030206',
            starWarm: '#fcf434', starCool: '#62aedc', starWhite: '#f4eeff',
            isLight: 0.0, spectrumMode: 0.0
        },
        'devicals-light': {
            bg: '#f1edf7', oxy: '#4b6fa8', oxyBright: '#2e6b9e', rust: '#7e22ce',
            amber: '#9c4dcc', hot: '#3b155e', dark: '#cbc2db',
            starWarm: '#a68300', starCool: '#1d6fa3', starWhite: '#5b21b6',
            isLight: 1.0, spectrumMode: 0.0
        }
    };

    function getActiveSeasonalTheme(now) {
        var dObj = now || new Date();
        var month = dObj.getMonth() + 1;
        var day = dObj.getDate();
        if (month === 6) return 'pride';
        if (month === 11 && day >= 13 && day <= 19) return 'trans';
        return null;
    }

    function isSeasonalThemesEnabled() {
        return localStorage.getItem('seasonal-pride-themes') !== 'false';
    }

    function getEffectiveThemeName() {
        var baseTheme = localStorage.getItem('theme') || 'primary';
        var seasonal = isSeasonalThemesEnabled() ? getActiveSeasonalTheme() : null;
        return seasonal || baseTheme;
    }

    function resolveDataTheme(themeName, isDark) {
        var darkFlag = isDark === undefined ? (localStorage.getItem('dark-mode') !== 'false') : !!isDark;
        if (!darkFlag) {
            if (PRIDE_THEMES.indexOf(themeName) !== -1) return themeName + '-light';
            return 'light';
        }
        return themeName;
    }

    function getEffectiveDataTheme() {
        return resolveDataTheme(getEffectiveThemeName(), localStorage.getItem('dark-mode') !== 'false');
    }

    function sync() {
        if (window.self !== window.top) {
            try {
                var parentTheme = window.parent && window.parent.document.documentElement.getAttribute('data-theme');
                if (parentTheme) {
                    document.documentElement.setAttribute('data-theme', parentTheme);
                    return parentTheme;
                }
            } catch (e) {}
        }
        var effective = getEffectiveDataTheme();
        document.documentElement.setAttribute('data-theme', effective);
        return effective;
    }

    function preview(themeName) {
        if (!themeName) return;
        var dataTheme = resolveDataTheme(themeName, localStorage.getItem('dark-mode') !== 'false');
        document.documentElement.setAttribute('data-theme', dataTheme);
        return dataTheme;
    }

    function getBgPalette(theme) {
        return BG_PALETTES[theme] || BG_PALETTES['primary'];
    }

    window.DevicalsTheme = {
        PRIDE_THEMES: PRIDE_THEMES,
        BG_PALETTES: BG_PALETTES,
        getActiveSeasonalTheme: getActiveSeasonalTheme,
        isSeasonalThemesEnabled: isSeasonalThemesEnabled,
        getEffectiveThemeName: getEffectiveThemeName,
        resolveDataTheme: resolveDataTheme,
        getEffectiveDataTheme: getEffectiveDataTheme,
        sync: sync,
        apply: sync,
        preview: preview,
        getBgPalette: getBgPalette
    };

    sync();

    window.addEventListener('storage', function (e) {
        if (e.key === 'theme' || e.key === 'dark-mode' || e.key === 'seasonal-pride-themes') {
            sync();
            if (window.refreshBgTheme) window.refreshBgTheme();
        }
    });
})();