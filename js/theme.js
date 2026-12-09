(function () {
    var PRIDE_THEMES = [
        'pride', 'progress', 'devicals',
        'aro', 'ace', 'aroace', 'demisexual', 'demiromantic',
        'bi', 'pan', 'omni', 'polysexual', 'abrosexual', 'lesbian', 'vincian', 'polyam',
        'trans', 'nonbinary', 'genderfluid', 'genderqueer', 'agender', 'intersex',
        'librafem', 'libramasc', 'libranonbinary', 'librafluid',
        'demiboy', 'demigirl', 'deminonbinary', 'bigender', 'pangender', 'xenogender', 'unlabeled'
    ];

    var HOLIDAY_THEMES = ['easter', 'halloween', 'christmas', 'newyears'];

    var BASE_LIGHT_THEMES = [
        'obsidian', 'phosphor', 'redshift', 'cobalt', 'copper', 'sakura', 'monochrome', 'abyss', 'solar'
    ].concat(HOLIDAY_THEMES);

    var VALID_BG_MODES = ['particles', 'static', 'starfield', 'matrix', 'constellation', 'aurora', 'none'];
    var VALID_FILTERS = ['none', 'scanlines', 'phosphor-bloom', 'vhs', 'noir', 'sepia', 'invert'];
    var VALID_EFFECTS = [
        'none', 'auto',
        'stardust', 'shooting-stars', 'embers', 'rain', 'sakura-petals',
        'pride-sparkles', 'pride-confetti',
        'snow', 'christmas', 'halloween', 'easter', 'newyears'
    ];

    var THEME_SWATCHES = {
        'primary': 'linear-gradient(90deg, #16151c 0% 35%, #e2a94b 35% 75%, #cf6f5e 75% 100%)',
        'obsidian': 'linear-gradient(90deg, #13131d 0% 35%, #9277f5 35% 75%, #e07a9a 75% 100%)',
        'phosphor': 'linear-gradient(90deg, #0f1913 0% 35%, #6ed48c 35% 75%, #c9a85c 75% 100%)',
        'redshift': 'linear-gradient(90deg, #1a0f12 0% 35%, #de6262 35% 75%, #e09658 75% 100%)',
        'cobalt': 'linear-gradient(90deg, #0f1829 0% 35%, #4da6ff 35% 75%, #8cc9ff 75% 100%)',
        'copper': 'linear-gradient(90deg, #141c1c 0% 35%, #4ec4b2 35% 70%, #d98e59 70% 100%)',
        'sakura': 'linear-gradient(90deg, #1f131c 0% 35%, #f29bc0 35% 75%, #e06c88 75% 100%)',
        'monochrome': 'linear-gradient(90deg, #161616 0% 35%, #8c8c8c 35% 70%, #ffffff 70% 100%)',
        'abyss': 'linear-gradient(90deg, #0d1a21 0% 35%, #38d6c4 35% 75%, #85f2e6 75% 100%)',
        'solar': 'linear-gradient(90deg, #1f140f 0% 35%, #ed8142 35% 75%, #ffb580 75% 100%)',
        'easter': 'linear-gradient(90deg, #e8a7d4 0% 25%, #a6f0d0 25% 50%, #f5df86 50% 75%, #a8d8ff 75% 100%)',
        'halloween': 'linear-gradient(90deg, #1a1124 0% 30%, #ff7b24 30% 65%, #9be84f 65% 100%)',
        'christmas': 'linear-gradient(90deg, #186b3a 0% 35%, #db4b4b 35% 70%, #f0c259 70% 100%)',
        'newyears': 'linear-gradient(90deg, #11182c 0% 35%, #f5d76e 35% 72%, #fff4c2 72% 100%)',
        'devicals': 'linear-gradient(90deg, #1d1729 0% 10%, #9c4dcc 10% 34%, #c078ff 34% 52%, #f288b0 52% 68%, #fcf434 68% 82%, #62aedc 82% 100%)',
        'pride': 'linear-gradient(90deg, #ff595e 0% 16.6%, #ff924c 16.6% 33.3%, #ffca3a 33.3% 50%, #52d681 50% 66.6%, #4ea8de 66.6% 83.3%, #b565f7 83.3% 100%)',
        'progress': 'linear-gradient(90deg, #1a1a1a 0% 12%, #784f17 12% 24%, #5bcefa 24% 36%, #f5a9b8 36% 48%, #ff595e 48% 61%, #ffca3a 61% 74%, #52d681 74% 87%, #b565f7 87% 100%)',
        'aro': 'linear-gradient(90deg, #3da542 0% 20%, #a7d379 20% 40%, #ffffff 40% 60%, #a9a9a9 60% 80%, #1c1c1c 80% 100%)',
        'ace': 'linear-gradient(90deg, #1a1a1a 0% 25%, #a3a3a3 25% 50%, #ffffff 50% 75%, #9c4dcc 75% 100%)',
        'aroace': 'linear-gradient(90deg, #e28c00 0% 20%, #eccd00 20% 40%, #ffffff 40% 60%, #62aedc 60% 80%, #203856 80% 100%)',
        'demisexual': 'linear-gradient(90deg, #1a1a1a 0% 25%, #ffffff 25% 50%, #6e0070 50% 74%, #d2d2d2 74% 100%)',
        'demiromantic': 'linear-gradient(90deg, #1a1a1a 0% 25%, #ffffff 25% 50%, #338a37 50% 74%, #d2d2d2 74% 100%)',
        'bi': 'linear-gradient(90deg, #d60270 0% 40%, #9b4f96 40% 60%, #4b7bec 60% 100%)',
        'pan': 'linear-gradient(90deg, #ff218c 0% 33.3%, #ffd800 33.3% 66.6%, #21b1ff 66.6% 100%)',
        'omni': 'linear-gradient(90deg, #fe9ace 0% 20%, #ff53bf 20% 40%, #200044 40% 60%, #6760fe 60% 80%, #8ea6ff 80% 100%)',
        'polysexual': 'linear-gradient(90deg, #f714ba 0% 33.3%, #01d66a 33.3% 66.6%, #1594f6 66.6% 100%)',
        'abrosexual': 'linear-gradient(90deg, #76cb93 0% 20%, #b4e4cb 20% 40%, #ffffff 40% 60%, #e896b4 60% 80%, #db426c 80% 100%)',
        'lesbian': 'linear-gradient(90deg, #d52d00 0% 20%, #ff9a56 20% 40%, #ffffff 40% 60%, #d162a4 60% 80%, #a30262 80% 100%)',
        'vincian': 'linear-gradient(90deg, #078d70 0% 20%, #98e8c1 20% 40%, #ffffff 40% 60%, #7bade2 60% 80%, #5049cc 80% 100%)',
        'polyam': 'linear-gradient(90deg, #009fe3 0% 28%, #fcbf49 28% 45%, #e50051 45% 74%, #4d2d73 74% 100%)',
        'trans': 'linear-gradient(90deg, #5bcefa 0% 20%, #f5a9b8 20% 40%, #ffffff 40% 60%, #f5a9b8 60% 80%, #5bcefa 80% 100%)',
        'nonbinary': 'linear-gradient(90deg, #fcf434 0% 25%, #ffffff 25% 50%, #9c59d1 50% 75%, #2c2c2c 75% 100%)',
        'genderfluid': 'linear-gradient(90deg, #ff75a2 0% 20%, #ffffff 20% 40%, #be18d6 40% 60%, #1a1a1a 60% 80%, #333ebd 80% 100%)',
        'genderqueer': 'linear-gradient(90deg, #b57edc 0% 33.3%, #ffffff 33.3% 66.6%, #4a8123 66.6% 100%)',
        'agender': 'linear-gradient(90deg, #1a1a1a 0% 18%, #bcc4c7 18% 36%, #b7f684 36% 64%, #bcc4c7 64% 82%, #1a1a1a 82% 100%)',
        'intersex': 'linear-gradient(90deg, #ffd800 0% 34%, #9c3de0 34% 66%, #ffd800 66% 100%)',
        'librafem': 'linear-gradient(90deg, #1a1a1a 0% 18%, #a3a3a3 18% 36%, #f288b0 36% 64%, #a3a3a3 64% 82%, #1a1a1a 82% 100%)',
        'libramasc': 'linear-gradient(90deg, #1a1a1a 0% 18%, #a3a3a3 18% 36%, #62c5f2 36% 64%, #a3a3a3 64% 82%, #1a1a1a 82% 100%)',
        'libranonbinary': 'linear-gradient(90deg, #1a1a1a 0% 18%, #a3a3a3 18% 36%, #f7e24b 36% 64%, #a3a3a3 64% 82%, #1a1a1a 82% 100%)',
        'librafluid': 'linear-gradient(90deg, #1a1a1a 0% 16%, #a3a3a3 16% 30%, #ff75a2 30% 44%, #be18d6 44% 58%, #5bcefa 58% 72%, #a3a3a3 72% 86%, #1a1a1a 86% 100%)',
        'demiboy': 'linear-gradient(90deg, #7f7f7f 0% 22%, #9ad9eb 22% 44%, #ffffff 44% 56%, #9ad9eb 56% 78%, #7f7f7f 78% 100%)',
        'demigirl': 'linear-gradient(90deg, #7f7f7f 0% 22%, #ffaec9 22% 44%, #ffffff 44% 56%, #ffaec9 56% 78%, #7f7f7f 78% 100%)',
        'deminonbinary': 'linear-gradient(90deg, #7f7f7f 0% 22%, #fff580 22% 44%, #ffffff 44% 56%, #fff580 56% 78%, #7f7f7f 78% 100%)',
        'bigender': 'linear-gradient(90deg, #c479a2 0% 20%, #eda5cd 20% 40%, #ffffff 40% 60%, #9ac7e8 60% 80%, #6d82d1 80% 100%)',
        'pangender': 'linear-gradient(90deg, #fff798 0% 22%, #ffddcd 22% 44%, #ffffff 44% 56%, #ffebfb 56% 78%, #fff798 78% 100%)',
        'xenogender': 'linear-gradient(90deg, #ff6692 0% 20%, #ffb883 20% 40%, #fbffa8 40% 60%, #85bcff 60% 80%, #a518ff 80% 100%)',
        'unlabeled': 'linear-gradient(90deg, #b8e3b5 0% 25%, #ffffff 25% 50%, #9fd4ed 50% 75%, #f5bc86 75% 100%)'
    };

    var PRIDE_FLAG_COLORS = {
        'pride': ['#ff595e', '#ff924c', '#ffca3a', '#52d681', '#4ea8de', '#b565f7'],
        'progress': ['#5bcefa', '#f5a9b8', '#ffffff', '#ff595e', '#ffca3a', '#52d681', '#b565f7'],
        'devicals': ['#9c4dcc', '#c078ff', '#f288b0', '#fcf434', '#ffffff', '#62aedc'],
        'trans': ['#5bcefa', '#f5a9b8', '#ffffff'],
        'nonbinary': ['#fcf434', '#ffffff', '#9c59d1'],
        'aroace': ['#e28c00', '#eccd00', '#ffffff', '#62aedc', '#3c6ca8'],
        'aro': ['#3da542', '#a7d379', '#ffffff', '#a9a9a9'],
        'ace': ['#b86ef0', '#ffffff', '#a3a3a3', '#8a3cc4'],
        'demisexual': ['#c26ec2', '#ffffff', '#9c2ca0', '#d2d2d2'],
        'demiromantic': ['#4ec252', '#ffffff', '#338a37', '#d2d2d2'],
        'bi': ['#ff4da6', '#c678dd', '#6ca0ff'],
        'pan': ['#ff218c', '#ffd800', '#21b1ff'],
        'omni': ['#fe9ace', '#ff53bf', '#6760fe', '#8ea6ff'],
        'polysexual': ['#f714ba', '#01d66a', '#1594f6'],
        'abrosexual': ['#76cb93', '#b4e4cb', '#ffffff', '#e896b4', '#db426c'],
        'lesbian': ['#ef7627', '#ff9a56', '#ffffff', '#d162a4', '#b83280'],
        'vincian': ['#26ceaa', '#98e8c1', '#ffffff', '#7bade2', '#5049cc'],
        'polyam': ['#009fe3', '#fcbf49', '#e50051', '#a87be0'],
        'genderfluid': ['#ff75a2', '#ffffff', '#be18d6', '#6e7bff'],
        'genderqueer': ['#b57edc', '#ffffff', '#7dc949'],
        'agender': ['#b7f684', '#ffffff', '#bcc4c7'],
        'intersex': ['#ffd800', '#c46bff', '#ffe866'],
        'librafem': ['#f288b0', '#ffffff', '#a3a3a3'],
        'libramasc': ['#62c5f2', '#ffffff', '#a3a3a3'],
        'libranonbinary': ['#f7e24b', '#ffffff', '#a3a3a3'],
        'librafluid': ['#ff75a2', '#be18d6', '#5bcefa', '#ffffff'],
        'demiboy': ['#9ad9eb', '#ffffff', '#c4c4c4'],
        'demigirl': ['#ffaec9', '#ffffff', '#c4c4c4'],
        'deminonbinary': ['#fff580', '#ffffff', '#c4c4c4'],
        'bigender': ['#eda5cd', '#d6c7e8', '#ffffff', '#9ac7e8', '#6d82d1'],
        'pangender': ['#fff798', '#ffddcd', '#ffebfb', '#ffffff'],
        'xenogender': ['#ff6692', '#ffb883', '#fbffa8', '#85bcff', '#a518ff'],
        'unlabeled': ['#b8e3b5', '#ffffff', '#9fd4ed', '#f5bc86']
    };

    var BG_PALETTES = {
        'primary': { bg: '#06080d', oxy: '#25566b', oxyBright: '#6fc2db', rust: '#7d3426', amber: '#c48335', hot: '#ffebc2', dark: '#040305', starWarm: '#ffd296', starCool: '#a8dcff', starWhite: '#f4eee2', isLight: 0.0, spectrumMode: 0.0 },
        'light': { bg: '#dcd6c7', oxy: '#4a7487', oxyBright: '#2f5e73', rust: '#9c523b', amber: '#b87235', hot: '#5e2c18', dark: '#b8af9c', starWarm: '#7a4522', starCool: '#2f586b', starWhite: '#363026', isLight: 1.0, spectrumMode: 0.0 },
        'obsidian': { bg: '#05060b', oxy: '#2b5e7a', oxyBright: '#6bc2de', rust: '#7a2f56', amber: '#7b62d9', hot: '#e5ddff', dark: '#030307', starWarm: '#e0a9d4', starCool: '#9fd8ff', starWhite: '#eceaff', isLight: 0.0, spectrumMode: 0.0 },
        'obsidian-light': { bg: '#efedf7', oxy: '#4e6fa8', oxyBright: '#6346d6', rust: '#9e4770', amber: '#7b62d9', hot: '#2c1e59', dark: '#cbc5e0', starWarm: '#8c3b68', starCool: '#4936a8', starWhite: '#2b2640', isLight: 1.0, spectrumMode: 0.0 },
        'phosphor': { bg: '#040907', oxy: '#225e59', oxyBright: '#61cfa8', rust: '#6e5f2b', amber: '#54b872', hot: '#dcffe6', dark: '#020503', starWarm: '#d6e39d', starCool: '#9ef2e2', starWhite: '#dff5e6', isLight: 0.0, spectrumMode: 0.0 },
        'phosphor-light': { bg: '#eaf2ec', oxy: '#2f7a68', oxyBright: '#1d7a3c', rust: '#8c7a38', amber: '#3d9959', hot: '#144022', dark: '#bfd4c4', starWarm: '#6e5e1f', starCool: '#1d7a3c', starWhite: '#1d3323', isLight: 1.0, spectrumMode: 0.0 },
        'redshift': { bg: '#080507', oxy: '#294c5e', oxyBright: '#6ca4bd', rust: '#802730', amber: '#c76840', hot: '#ffe1cf', dark: '#040203', starWarm: '#ffb399', starCool: '#9bc9e0', starWhite: '#f5e4e4', isLight: 0.0, spectrumMode: 0.0 },
        'redshift-light': { bg: '#f5ecec', oxy: '#4d6f82', oxyBright: '#b52d36', rust: '#9c363e', amber: '#b5662d', hot: '#4d1419', dark: '#d9c3c6', starWarm: '#9c2d36', starCool: '#426070', starWhite: '#382022', isLight: 1.0, spectrumMode: 0.0 },
        'cobalt': { bg: '#05080f', oxy: '#1d4b82', oxyBright: '#4da6ff', rust: '#2d3f75', amber: '#68b5ff', hot: '#e0f2ff', dark: '#020408', starWarm: '#a8d1ff', starCool: '#66b8ff', starWhite: '#eef6ff', isLight: 0.0, spectrumMode: 0.0 },
        'cobalt-light': { bg: '#ebf1f8', oxy: '#3d6ea8', oxyBright: '#1a63b8', rust: '#4a6799', amber: '#2a75cc', hot: '#102b4d', dark: '#bfd0e6', starWarm: '#1a63b8', starCool: '#335a8a', starWhite: '#1b2b42', isLight: 1.0, spectrumMode: 0.0 },
        'copper': { bg: '#080a0a', oxy: '#1e5c55', oxyBright: '#4ec4b2', rust: '#854e2c', amber: '#d98e59', hot: '#ffe8d6', dark: '#030505', starWarm: '#f0b284', starCool: '#7ee0d2', starWhite: '#f2ece4', isLight: 0.0, spectrumMode: 0.0 },
        'copper-light': { bg: '#edeae4', oxy: '#2a756b', oxyBright: '#1d7a6c', rust: '#9e592d', amber: '#b87240', hot: '#2b241d', dark: '#ccc5b8', starWarm: '#9c5222', starCool: '#1d7a6c', starWhite: '#2c3331', isLight: 1.0, spectrumMode: 0.0 },
        'sakura': { bg: '#0c070b', oxy: '#633352', oxyBright: '#f29bc0', rust: '#8c3556', amber: '#e079a4', hot: '#ffe6f1', dark: '#060305', starWarm: '#ffc2dc', starCool: '#e6a8d4', starWhite: '#faeff5', isLight: 0.0, spectrumMode: 0.0 },
        'sakura-light': { bg: '#f7eef3', oxy: '#8a4c70', oxyBright: '#b83b72', rust: '#a84768', amber: '#cc608e', hot: '#42162b', dark: '#dec4d2', starWarm: '#b83b72', starCool: '#7a4566', starWhite: '#3b2431', isLight: 1.0, spectrumMode: 0.0 },
        'monochrome': { bg: '#070707', oxy: '#404040', oxyBright: '#b0b0b0', rust: '#333333', amber: '#8c8c8c', hot: '#ffffff', dark: '#030303', starWarm: '#d4d4d4', starCool: '#b8b8b8', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 0.0 },
        'monochrome-light': { bg: '#efefef', oxy: '#6e6e6e', oxyBright: '#424242', rust: '#808080', amber: '#5c5c5c', hot: '#141414', dark: '#cccccc', starWarm: '#474747', starCool: '#5e5e5e', starWhite: '#1c1c1c', isLight: 1.0, spectrumMode: 0.0 },
        'abyss': { bg: '#04090c', oxy: '#145263', oxyBright: '#38d6c4', rust: '#1b4754', amber: '#52b8c4', hot: '#d6fffb', dark: '#020507', starWarm: '#99ede4', starCool: '#70d6eb', starWhite: '#e6f7f9', isLight: 0.0, spectrumMode: 0.0 },
        'abyss-light': { bg: '#e8f2f4', oxy: '#266d80', oxyBright: '#0e7c74', rust: '#366575', amber: '#1e8c96', hot: '#0d333b', dark: '#bcd4da', starWarm: '#0e7c74', starCool: '#266075', starWhite: '#162f36', isLight: 1.0, spectrumMode: 0.0 },
        'solar': { bg: '#0c0806', oxy: '#633822', oxyBright: '#ed8142', rust: '#8c341d', amber: '#d66f33', hot: '#ffe4cf', dark: '#060302', starWarm: '#ffc08f', starCool: '#e6a57e', starWhite: '#faefe6', isLight: 0.0, spectrumMode: 0.0 },
        'solar-light': { bg: '#f5ede6', oxy: '#8c5332', oxyBright: '#bd4c13', rust: '#a84222', amber: '#c9682e', hot: '#421d0c', dark: '#dec9b8', starWarm: '#bd4c13', starCool: '#804c32', starWhite: '#3b271c', isLight: 1.0, spectrumMode: 0.0 },
        'easter': { bg: '#0b0910', oxy: '#4a7a70', oxyBright: '#a6f0d0', rust: '#854e78', amber: '#e8a7d4', hot: '#fff6d6', dark: '#050408', starWarm: '#f5df86', starCool: '#a6f0d0', starWhite: '#f8e8f5', isLight: 0.0, spectrumMode: 0.0 },
        'easter-light': { bg: '#f7f3fa', oxy: '#3d997d', oxyBright: '#9c4696', rust: '#b56e9c', amber: '#d4b44a', hot: '#3a2247', dark: '#d6c8e3', starWarm: '#b58918', starCool: '#248a6b', starWhite: '#68597a', isLight: 1.0, spectrumMode: 0.0 },
        'halloween': { bg: '#09060c', oxy: '#4a1f6e', oxyBright: '#9be84f', rust: '#9e3b0e', amber: '#ff7b24', hot: '#ffd99e', dark: '#040206', starWarm: '#ff9a42', starCool: '#c259f5', starWhite: '#ffe8d4', isLight: 0.0, spectrumMode: 0.0 },
        'halloween-light': { bg: '#f5efe6', oxy: '#5e2494', oxyBright: '#c74a00', rust: '#9e3b0e', amber: '#cf6819', hot: '#26181f', dark: '#d6c4b0', starWarm: '#c74a00', starCool: '#5e2494', starWhite: '#4a3a42', isLight: 1.0, spectrumMode: 0.0 },
        'christmas': { bg: '#060d09', oxy: '#145934', oxyBright: '#5cd18c', rust: '#8f2228', amber: '#f0c259', hot: '#fff5d6', dark: '#030705', starWarm: '#f0c259', starCool: '#9ee6bc', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 0.0 },
        'christmas-light': { bg: '#eff5f1', oxy: '#186b3a', oxyBright: '#2f9458', rust: '#b8252c', amber: '#c49321', hot: '#18291e', dark: '#c2d9c9', starWarm: '#b8252c', starCool: '#186b3a', starWhite: '#506b58', isLight: 1.0, spectrumMode: 0.0 },
        'newyears': { bg: '#060810', oxy: '#22366e', oxyBright: '#9cc4ff', rust: '#7a5c1d', amber: '#f5d76e', hot: '#fff9de', dark: '#030408', starWarm: '#f5d76e', starCool: '#9cc4ff', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 0.0 },
        'newyears-light': { bg: '#f5f3ec', oxy: '#29488a', oxyBright: '#9c7212', rust: '#8c691c', amber: '#c49a2b', hot: '#1b2030', dark: '#d4ccb8', starWarm: '#9c7212', starCool: '#29488a', starWhite: '#424a61', isLight: 1.0, spectrumMode: 0.0 },
        'pride': { bg: '#08070d', oxy: '#3b82f6', oxyBright: '#52d681', rust: '#ff595e', amber: '#ffca3a', hot: '#f8f4ff', dark: '#040308', starWarm: '#ff924c', starCool: '#4ea8de', starWhite: '#ffca3a', isLight: 0.0, spectrumMode: 1.0 },
        'pride-light': { bg: '#f0ecf5', oxy: '#3b82b6', oxyBright: '#197a49', rust: '#c92a2a', amber: '#d98200', hot: '#7928a1', dark: '#cfc7de', starWarm: '#c92a2a', starCool: '#1a5fb4', starWhite: '#4c1d95', isLight: 1.0, spectrumMode: 1.0 },
        'progress': { bg: '#08070a', oxy: '#5bcefa', oxyBright: '#52d681', rust: '#f5a9b8', amber: '#ffca3a', hot: '#ffffff', dark: '#040305', starWarm: '#f5a9b8', starCool: '#5bcefa', starWhite: '#ffca3a', isLight: 0.0, spectrumMode: 1.0 },
        'progress-light': { bg: '#f2eff5', oxy: '#1982b8', oxyBright: '#197a49', rust: '#b8426b', amber: '#c46f00', hot: '#7928a1', dark: '#cfc7db', starWarm: '#b8426b', starCool: '#1982b8', starWhite: '#4c1d95', isLight: 1.0, spectrumMode: 1.0 },
        'trans': { bg: '#060a10', oxy: '#2c82b0', oxyBright: '#5bcefa', rust: '#9e526b', amber: '#f5a9b8', hot: '#ffffff', dark: '#030508', starWarm: '#f5a9b8', starCool: '#5bcefa', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 2.0 },
        'trans-light': { bg: '#e6f1fa', oxy: '#3a9fd1', oxyBright: '#1989bf', rust: '#c96787', amber: '#e089a3', hot: '#ffffff', dark: '#bdd3e8', starWarm: '#c95679', starCool: '#1989bf', starWhite: '#4f6780', isLight: 1.0, spectrumMode: 2.0 },
        'nonbinary': { bg: '#09080c', oxy: '#5c2d91', oxyBright: '#c492f5', rust: '#6e6412', amber: '#fcf434', hot: '#ffffff', dark: '#050408', starWarm: '#fcf434', starCool: '#c492f5', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 0.0 },
        'nonbinary-light': { bg: '#f4f1f8', oxy: '#7d36b5', oxyBright: '#9c59d1', rust: '#9e8200', amber: '#c4aa12', hot: '#2c2c2c', dark: '#cfc7de', starWarm: '#9e8200', starCool: '#7d36b5', starWhite: '#363240', isLight: 1.0, spectrumMode: 0.0 },
        'aroace': { bg: '#070a10', oxy: '#203856', oxyBright: '#62aedc', rust: '#b86e00', amber: '#eccd00', hot: '#ffffff', dark: '#03050a', starWarm: '#eccd00', starCool: '#62aedc', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 0.0 },
        'aroace-light': { bg: '#eef4fa', oxy: '#2d5885', oxyBright: '#1d6fa3', rust: '#c46f00', amber: '#d1a800', hot: '#182436', dark: '#bfd0e3', starWarm: '#c46f00', starCool: '#1d6fa3', starWhite: '#203856', isLight: 1.0, spectrumMode: 0.0 },
        'aro': { bg: '#060a07', oxy: '#225e26', oxyBright: '#a7d379', rust: '#4a524b', amber: '#3da542', hot: '#ffffff', dark: '#030604', starWarm: '#a7d379', starCool: '#3da542', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 0.0 },
        'aro-light': { bg: '#edf5ee', oxy: '#2b822f', oxyBright: '#568c24', rust: '#636b64', amber: '#3da542', hot: '#172419', dark: '#c0d6c3', starWarm: '#568c24', starCool: '#2b822f', starWhite: '#3c453d', isLight: 1.0, spectrumMode: 0.0 },
        'ace': { bg: '#070609', oxy: '#4e2070', oxyBright: '#b86ef0', rust: '#45404d', amber: '#9c4dcc', hot: '#ffffff', dark: '#040305', starWarm: '#b86ef0', starCool: '#d1cbd9', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 0.0 },
        'ace-light': { bg: '#f2eff5', oxy: '#6a1b9a', oxyBright: '#8e24aa', rust: '#66606e', amber: '#7a1fa2', hot: '#1e1a24', dark: '#cbc1d6', starWarm: '#7a1fa2', starCool: '#5c5466', starWhite: '#2c2633', isLight: 1.0, spectrumMode: 0.0 },
        'demisexual': { bg: '#08060a', oxy: '#4f1752', oxyBright: '#c26ec2', rust: '#45404a', amber: '#a64ca6', hot: '#ffffff', dark: '#040305', starWarm: '#c980cf', starCool: '#d2d2d2', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 0.0 },
        'demisexual-light': { bg: '#f3f0f5', oxy: '#6e0070', oxyBright: '#9c2ca0', rust: '#66606b', amber: '#7d1e80', hot: '#1f1a24', dark: '#ccc1d6', starWarm: '#6e0070', starCool: '#5c5466', starWhite: '#2c2633', isLight: 1.0, spectrumMode: 0.0 },
        'demiromantic': { bg: '#060907', oxy: '#1d5c20', oxyBright: '#5cd460', rust: '#424a44', amber: '#338a37', hot: '#ffffff', dark: '#030503', starWarm: '#5cd460', starCool: '#d2d2d2', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 0.0 },
        'demiromantic-light': { bg: '#eef5ef', oxy: '#26752a', oxyBright: '#3da542', rust: '#5e6660', amber: '#338a37', hot: '#18241a', dark: '#c2d6c5', starWarm: '#26752a', starCool: '#506153', starWhite: '#263329', isLight: 1.0, spectrumMode: 0.0 },
        'bi': { bg: '#09060d', oxy: '#243d8f', oxyBright: '#6ca0ff', rust: '#9e0b58', amber: '#9b4f96', hot: '#ffd6eb', dark: '#050308', starWarm: '#ff4da6', starCool: '#6ca0ff', starWhite: '#e2b8f5', isLight: 0.0, spectrumMode: 0.0 },
        'bi-light': { bg: '#f5eef7', oxy: '#0038a8', oxyBright: '#3366cc', rust: '#b80060', amber: '#8a3d85', hot: '#24162e', dark: '#d6c4e0', starWarm: '#b80060', starCool: '#0038a8', starWhite: '#6e3273', isLight: 1.0, spectrumMode: 0.0 },
        'pan': { bg: '#08070d', oxy: '#127cb8', oxyBright: '#21b1ff', rust: '#b51463', amber: '#ffd800', hot: '#fff7cc', dark: '#040308', starWarm: '#ffd800', starCool: '#21b1ff', starWhite: '#ff80be', isLight: 0.0, spectrumMode: 0.0 },
        'pan-light': { bg: '#f4f1f8', oxy: '#0c82c4', oxyBright: '#1998e0', rust: '#cf0e6c', amber: '#cfa800', hot: '#211b2b', dark: '#cfc4de', starWarm: '#cf0e6c', starCool: '#0c82c4', starWhite: '#9e7d00', isLight: 1.0, spectrumMode: 0.0 },
        'polysexual': { bg: '#07080d', oxy: '#1269ad', oxyBright: '#1594f6', rust: '#a80f80', amber: '#01d66a', hot: '#e6fff2', dark: '#030408', starWarm: '#ff57d1', starCool: '#4aaeff', starWhite: '#24e380', isLight: 0.0, spectrumMode: 0.0 },
        'polysexual-light': { bg: '#eef4f7', oxy: '#0f70bd', oxyBright: '#008a44', rust: '#bd0a8d', amber: '#00a852', hot: '#18212b', dark: '#bfd0db', starWarm: '#bd0a8d', starCool: '#0f70bd', starWhite: '#008a44', isLight: 1.0, spectrumMode: 0.0 },
        'abrosexual': { bg: '#080a09', oxy: '#387d52', oxyBright: '#76cb93', rust: '#9e2648', amber: '#e896b4', hot: '#ffffff', dark: '#040504', starWarm: '#e896b4', starCool: '#76cb93', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 0.0 },
        'abrosexual-light': { bg: '#f0f5f2', oxy: '#2f8a52', oxyBright: '#52b575', rust: '#bd2b56', amber: '#d66b90', hot: '#1b2420', dark: '#c2d6cc', starWarm: '#bd2b56', starCool: '#2f8a52', starWhite: '#4a5952', isLight: 1.0, spectrumMode: 0.0 },
        'lesbian': { bg: '#0d0609', oxy: '#8f2964', oxyBright: '#d162a4', rust: '#a32402', amber: '#ef7627', hot: '#ffffff', dark: '#070305', starWarm: '#ff9a56', starCool: '#e67ec0', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 0.0 },
        'lesbian-light': { bg: '#faf0f3', oxy: '#a30262', oxyBright: '#b55690', rust: '#c43600', amber: '#d96a1c', hot: '#2b1720', dark: '#dec1cb', starWarm: '#c44700', starCool: '#a30262', starWhite: '#753352', isLight: 1.0, spectrumMode: 0.0 },
        'vincian': { bg: '#050a0c', oxy: '#078d70', oxyBright: '#26ceaa', rust: '#39329e', amber: '#7bade2', hot: '#ffffff', dark: '#020506', starWarm: '#98e8c1', starCool: '#7bade2', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 0.0 },
        'vincian-light': { bg: '#ebf5f5', oxy: '#078d70', oxyBright: '#1ca889', rust: '#3b4cc0', amber: '#4c7fb8', hot: '#142626', dark: '#bdd6d6', starWarm: '#078d70', starCool: '#3b4cc0', starWhite: '#265c5c', isLight: 1.0, spectrumMode: 0.0 },
        'polyam': { bg: '#07060d', oxy: '#006fa1', oxyBright: '#009fe3', rust: '#9e0038', amber: '#fcbf49', hot: '#fff4d6', dark: '#040308', starWarm: '#fcbf49', starCool: '#33b8f2', starWhite: '#ff6e9f', isLight: 0.0, spectrumMode: 0.0 },
        'polyam-light': { bg: '#f2f0f7', oxy: '#0077ad', oxyBright: '#009fe3', rust: '#bd0042', amber: '#c78a14', hot: '#1d182b', dark: '#ccc2de', starWarm: '#bd0042', starCool: '#0077ad', starWhite: '#4d2d73', isLight: 1.0, spectrumMode: 0.0 },
        'genderfluid': { bg: '#09060d', oxy: '#333ebd', oxyBright: '#7b87ff', rust: '#8f13a1', amber: '#ff75a2', hot: '#ffffff', dark: '#040307', starWarm: '#ff75a2', starCool: '#7b87ff', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 0.0 },
        'genderfluid-light': { bg: '#f4effa', oxy: '#333ebd', oxyBright: '#525ee0', rust: '#a315b8', amber: '#c9386b', hot: '#22182e', dark: '#cbbde0', starWarm: '#c9386b', starCool: '#333ebd', starWhite: '#7d158f', isLight: 1.0, spectrumMode: 0.0 },
        'genderqueer': { bg: '#080908', oxy: '#3e6e1d', oxyBright: '#7dc949', rust: '#754699', amber: '#b57edc', hot: '#ffffff', dark: '#040504', starWarm: '#b57edc', starCool: '#7dc949', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 0.0 },
        'genderqueer-light': { bg: '#f1f0f4', oxy: '#3c6e18', oxyBright: '#4a8123', rust: '#7e42a8', amber: '#975cc4', hot: '#1e1d24', dark: '#c9c4d4', starWarm: '#7e42a8', starCool: '#3c6e18', starWhite: '#4a4554', isLight: 1.0, spectrumMode: 0.0 },
        'agender': { bg: '#070808', oxy: '#4a544d', oxyBright: '#b7f684', rust: '#5e6661', amber: '#92d95b', hot: '#ffffff', dark: '#030403', starWarm: '#b7f684', starCool: '#bcc4c7', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 0.0 },
        'agender-light': { bg: '#eef2ef', oxy: '#3e8514', oxyBright: '#58a828', rust: '#5f6962', amber: '#4b8f22', hot: '#191f1a', dark: '#c2cfc5', starWarm: '#3e8514', starCool: '#535e55', starWhite: '#262e28', isLight: 1.0, spectrumMode: 0.0 },
        'librafem': { bg: '#090708', oxy: '#4f484c', oxyBright: '#f288b0', rust: '#7d3a54', amber: '#d66b93', hot: '#ffffff', dark: '#040304', starWarm: '#f288b0', starCool: '#c7bfc3', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 0.0 },
        'librafem-light': { bg: '#f5eff2', oxy: '#6e6368', oxyBright: '#bd3c6e', rust: '#a34066', amber: '#d66b93', hot: '#24191f', dark: '#d4c3cc', starWarm: '#bd3c6e', starCool: '#5e5358', starWhite: '#362a30', isLight: 1.0, spectrumMode: 0.0 },
        'libramasc': { bg: '#06080a', oxy: '#2b5466', oxyBright: '#62c5f2', rust: '#4a5257', amber: '#49a8d6', hot: '#ffffff', dark: '#030405', starWarm: '#62c5f2', starCool: '#bcc6cc', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 0.0 },
        'libramasc-light': { bg: '#edf3f7', oxy: '#187aa8', oxyBright: '#359fd1', rust: '#5d686e', amber: '#2a8cbd', hot: '#182126', dark: '#c0cfd9', starWarm: '#187aa8', starCool: '#505e66', starWhite: '#28333a', isLight: 1.0, spectrumMode: 0.0 },
        'libranonbinary': { bg: '#090906', oxy: '#595530', oxyBright: '#f7e24b', rust: '#525144', amber: '#d9c436', hot: '#ffffff', dark: '#050503', starWarm: '#f7e24b', starCool: '#c7c4b6', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 0.0 },
        'libranonbinary-light': { bg: '#f5f4ec', oxy: '#998000', oxyBright: '#bfa217', rust: '#696759', amber: '#ad9415', hot: '#242318', dark: '#d6d3be', starWarm: '#8f7700', starCool: '#5e5c4e', starWhite: '#333124', isLight: 1.0, spectrumMode: 0.0 },
        'librafluid': { bg: '#08070a', oxy: '#3b4f75', oxyBright: '#5bcefa', rust: '#803263', amber: '#cc77f2', hot: '#ffffff', dark: '#040305', starWarm: '#ff75a2', starCool: '#5bcefa', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 0.0 },
        'librafluid-light': { bg: '#f2f0f5', oxy: '#187aa8', oxyBright: '#9424b8', rust: '#b53a6c', amber: '#a63bc7', hot: '#1f1b26', dark: '#ccc4d9', starWarm: '#c9386b', starCool: '#187aa8', starWhite: '#4d4757', isLight: 1.0, spectrumMode: 0.0 },
        'demiboy': { bg: '#07090b', oxy: '#3d6675', oxyBright: '#9ad9eb', rust: '#596066', amber: '#74bdd1', hot: '#ffffff', dark: '#030506', starWarm: '#9ad9eb', starCool: '#c4c4c4', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 0.0 },
        'demiboy-light': { bg: '#edf4f7', oxy: '#247e99', oxyBright: '#4fa8c2', rust: '#6e767a', amber: '#3d95b0', hot: '#1b2429', dark: '#c2d3db', starWarm: '#247e99', starCool: '#5e666b', starWhite: '#2b3438', isLight: 1.0, spectrumMode: 0.0 },
        'demigirl': { bg: '#0a0709', oxy: '#6b4757', oxyBright: '#ffaec9', rust: '#66575e', amber: '#e683a6', hot: '#ffffff', dark: '#050304', starWarm: '#ffaec9', starCool: '#c4c4c4', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 0.0 },
        'demigirl-light': { bg: '#f7eef2', oxy: '#bd4071', oxyBright: '#d66b93', rust: '#75636b', amber: '#cc5884', hot: '#291b22', dark: '#dbc3cf', starWarm: '#bd4071', starCool: '#66575e', starWhite: '#3b2b33', isLight: 1.0, spectrumMode: 0.0 },
        'deminonbinary': { bg: '#090907', oxy: '#636138', oxyBright: '#fff580', rust: '#5e5e54', amber: '#e6d85c', hot: '#ffffff', dark: '#050503', starWarm: '#fff580', starCool: '#c4c4c4', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 0.0 },
        'deminonbinary-light': { bg: '#f6f5ed', oxy: '#968300', oxyBright: '#bda81c', rust: '#6e6d5f', amber: '#ab9815', hot: '#262519', dark: '#d6d4be', starWarm: '#968300', starCool: '#5e5d52', starWhite: '#333224', isLight: 1.0, spectrumMode: 0.0 },
        'bigender': { bg: '#09070d', oxy: '#4a5a9e', oxyBright: '#9ac7e8', rust: '#8c4b70', amber: '#eda5cd', hot: '#ffffff', dark: '#040308', starWarm: '#eda5cd', starCool: '#9ac7e8', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 0.0 },
        'bigender-light': { bg: '#f4eff7', oxy: '#4259b5', oxyBright: '#6885d6', rust: '#a6467e', amber: '#c46c9e', hot: '#22192b', dark: '#cfc2de', starWarm: '#a6467e', starCool: '#4259b5', starWhite: '#594b6b', isLight: 1.0, spectrumMode: 0.0 },
        'pangender': { bg: '#0c090a', oxy: '#856578', oxyBright: '#ffebfb', rust: '#8c6954', amber: '#fff798', hot: '#ffffff', dark: '#060405', starWarm: '#fff798', starCool: '#ffddcd', starWhite: '#ffffff', isLight: 0.0, spectrumMode: 0.0 },
        'pangender-light': { bg: '#faf5f2', oxy: '#a64b86', oxyBright: '#c978ad', rust: '#b86c39', amber: '#c4a829', hot: '#291e22', dark: '#e0cfc7', starWarm: '#b86c39', starCool: '#a64b86', starWhite: '#705862', isLight: 1.0, spectrumMode: 0.0 },
        'xenogender': { bg: '#09060e', oxy: '#4e5eb8', oxyBright: '#85bcff', rust: '#ad3463', amber: '#ffb883', hot: '#fbffa8', dark: '#040308', starWarm: '#ff6692', starCool: '#85bcff', starWhite: '#fbffa8', isLight: 0.0, spectrumMode: 0.0 },
        'xenogender-light': { bg: '#f5f0fa', oxy: '#2a71cc', oxyBright: '#8c19d6', rust: '#cc295c', amber: '#c47233', hot: '#231830', dark: '#d4c3e3', starWarm: '#cc295c', starCool: '#2a71cc', starWhite: '#8c19d6', isLight: 1.0, spectrumMode: 0.0 },
        'unlabeled': { bg: '#070a09', oxy: '#4c7a8c', oxyBright: '#9fd4ed', rust: '#8c6542', amber: '#b8e3b5', hot: '#ffffff', dark: '#030504', starWarm: '#f5bc86', starCool: '#9fd4ed', starWhite: '#b8e3b5', isLight: 0.0, spectrumMode: 0.0 },
        'unlabeled-light': { bg: '#eff5f2', oxy: '#24789e', oxyBright: '#3c8239', rust: '#bf7432', amber: '#63ab5f', hot: '#1b2623', dark: '#c2d6ce', starWarm: '#bf7432', starCool: '#24789e', starWhite: '#3c8239', isLight: 1.0, spectrumMode: 0.0 },
        'intersex': { bg: '#09070b', oxy: '#632294', oxyBright: '#c46bff', rust: '#9e8500', amber: '#ffd800', hot: '#fff6b3', dark: '#050406', starWarm: '#ffd800', starCool: '#c46bff', starWhite: '#fff4a8', isLight: 0.0, spectrumMode: 0.0 },
        'intersex-light': { bg: '#faf6e8', oxy: '#7902aa', oxyBright: '#992bcc', rust: '#b58c00', amber: '#cfa300', hot: '#241b2b', dark: '#dfd4b4', starWarm: '#b58c00', starCool: '#7902aa', starWhite: '#593473', isLight: 1.0, spectrumMode: 0.0 },
        'omni': { bg: '#07050c', oxy: '#4c46c9', oxyBright: '#8ea6ff', rust: '#b8257f', amber: '#fe9ace', hot: '#ffe3f2', dark: '#030206', starWarm: '#fe9ace', starCool: '#8ea6ff', starWhite: '#ff8cd2', isLight: 0.0, spectrumMode: 0.0 },
        'omni-light': { bg: '#f4effa', oxy: '#433be0', oxyBright: '#6760fe', rust: '#c9288e', amber: '#d948a4', hot: '#201433', dark: '#cfc0e6', starWarm: '#c9288e', starCool: '#433be0', starWhite: '#4c2673', isLight: 1.0, spectrumMode: 0.0 },
        'devicals': { bg: '#07050c', oxy: '#344c80', oxyBright: '#62aedc', rust: '#8c3582', amber: '#c078ff', hot: '#ffe8f5', dark: '#030207', starWarm: '#f288b0', starCool: '#62aedc', starWhite: '#fcf434', isLight: 0.0, spectrumMode: 0.0 },
        'devicals-light': { bg: '#f2edf8', oxy: '#4b6fa8', oxyBright: '#7e22ce', rust: '#b53f74', amber: '#a855f7', hot: '#3b155e', dark: '#cec1e0', starWarm: '#c43b74', starCool: '#1d6fa3', starWhite: '#7e22ce', isLight: 1.0, spectrumMode: 0.0 }
    };

    var EFFECT_SWATCHES = {
        'none': 'linear-gradient(135deg, #1a1a20 0% 50%, #353540 50% 100%)',
        'auto': 'linear-gradient(135deg, #25566b 0%, #e2a94b 50%, #c078ff 100%)',
        'stardust': 'radial-gradient(circle at 35% 35%, #ffebc2 0% 18%, #25566b 35%, #09080c 100%)',
        'shooting-stars': 'linear-gradient(135deg, #060812 0% 38%, #a8dcff 50%, #ffffff 55%, #060812 72%)',
        'embers': 'linear-gradient(0deg, #ff5e1a 0%, #f5b342 52%, #140806 100%)',
        'rain': 'repeating-linear-gradient(108deg, #101620 0px 3px, #7ba6cc 3px 4px)',
        'sakura-petals': 'linear-gradient(135deg, #24131f 0%, #f29bc0 50%, #ffd9ea 100%)',
        'pride-sparkles': 'linear-gradient(90deg, #ff595e, #ffca3a, #52d681, #4ea8de, #b565f7)',
        'pride-confetti': 'linear-gradient(135deg, #ff595e 0% 20%, #ffca3a 20% 40%, #52d681 40% 60%, #4ea8de 60% 80%, #b565f7 80% 100%)',
        'snow': 'radial-gradient(circle at 30% 35%, #ffffff 0% 22%, #7ea9cc 55%, #0c1724 100%)',
        'christmas': 'linear-gradient(90deg, #db4b4b 0% 28%, #186b3a 28% 58%, #f0c259 58% 82%, #ffffff 82% 100%)',
        'halloween': 'radial-gradient(circle at 50% 50%, #ffd266 0% 22%, #ff7b24 45%, #1a1124 85%)',
        'easter': 'linear-gradient(90deg, #e8a7d4 0% 25%, #a6f0d0 25% 50%, #f5df86 50% 75%, #a8d8ff 75% 100%)',
        'newyears': 'linear-gradient(135deg, #0b1021 0%, #f5d76e 48%, #fff4c2 72%, #9cc4ff 100%)'
    };

    var BG_SWATCHES = {
        'particles': 'linear-gradient(135deg, #06080d 0%, #25566b 42%, #c48335 78%, #ffebc2 100%)',
        'static': 'linear-gradient(135deg, #0b0d14 0%, #3d5a73 50%, #9c7442 100%)',
        'starfield': 'radial-gradient(circle at 30% 40%, #ffffff 0% 12%, #070a14 14% 65%, #1c2d4a 100%)',
        'matrix': 'linear-gradient(180deg, #050d08 0%, #248a46 60%, #7dff9e 100%)',
        'constellation': 'linear-gradient(135deg, #070b14 0%, #2d5e8a 50%, #9fd8ff 100%)',
        'aurora': 'linear-gradient(135deg, #071214 0%, #26ceaa 42%, #9c4dcc 78%, #f288b0 100%)',
        'none': 'linear-gradient(135deg, #16151c 0% 50%, #2b2936 50% 100%)'
    };

    var FILTER_SWATCHES = {
        'none': 'linear-gradient(135deg, #1a1a20 0% 50%, #353540 50% 100%)',
        'scanlines': 'repeating-linear-gradient(to bottom, #3a3845 0px 2px, #121117 2px 4px)',
        'phosphor-bloom': 'radial-gradient(circle at center, #ffe8a3 0%, #b87a2e 45%, #120d08 100%)',
        'vhs': 'linear-gradient(90deg, #ff3b6b 0% 18%, #2a2433 18% 82%, #33d6ff 82% 100%)',
        'noir': 'linear-gradient(90deg, #0c0c0c 0% 33%, #787878 33% 66%, #f0f0f0 66% 100%)',
        'sepia': 'linear-gradient(90deg, #2e1d0e 0% 35%, #9c7246 35% 70%, #e8d3b5 70% 100%)',
        'invert': 'linear-gradient(135deg, #ffffff 0% 50%, #0d0d0d 50% 100%)'
    };

    var SEASONAL_MONTH_SHORT = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

    function hexToRgba(hex, alpha) {
        var c = (hex || '#ffffff').replace('#', '');
        if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
        var r = parseInt(c.substring(0, 2), 16);
        var g = parseInt(c.substring(2, 4), 16);
        var b = parseInt(c.substring(4, 6), 16);
        return 'rgba(' + (isNaN(r) ? 255 : r) + ',' + (isNaN(g) ? 255 : g) + ',' + (isNaN(b) ? 255 : b) + ',' + alpha + ')';
    }

    function isFlagTheme(themeName) {
        var clean = (themeName || '').replace(/-light$/, '');
        return PRIDE_THEMES.indexOf(clean) !== -1;
    }

    function applyDomAttributes(dataTheme) {
        document.documentElement.setAttribute('data-theme', dataTheme);
        if (isFlagTheme(dataTheme)) {
            document.documentElement.setAttribute('data-flag-theme', '1');
        } else {
            document.documentElement.removeAttribute('data-flag-theme');
        }
    }

    function formatSeasonalRange(sm, sd, em, ed) {
        if (sm === em && sd === ed) return SEASONAL_MONTH_SHORT[sm - 1] + ' ' + sd;
        if (sm === em) return SEASONAL_MONTH_SHORT[sm - 1] + ' ' + sd + '–' + ed;
        return SEASONAL_MONTH_SHORT[sm - 1] + ' ' + sd + ' – ' + SEASONAL_MONTH_SHORT[em - 1] + ' ' + ed;
    }

    function getEasterDate(y) {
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

    function getHolidayEventsForYear(y) {
        var easter = getEasterDate(y);
        var easterStart = new Date(y, easter.getMonth(), easter.getDate() - 6);
        var esm = easterStart.getMonth() + 1;
        var esd = easterStart.getDate();
        var eem = easter.getMonth() + 1;
        var eed = easter.getDate();

        return [
            {
                key: 'new-years-day',
                id: y + ':new-years',
                category: 'holiday',
                name: "new year's",
                theme: 'newyears',
                sm: 1, sd: 1, em: 1, ed: 1, dur: 2,
                dateLabel: 'dec 31 – jan 1',
                startDate: new Date(y, 0, 1),
                endDate: new Date(y, 0, 1)
            },
            {
                key: 'easter-week',
                id: y + ':easter-week',
                category: 'holiday',
                name: 'easter week',
                theme: 'easter',
                sm: esm, sd: esd, em: eem, ed: eed, dur: 7,
                dateLabel: formatSeasonalRange(esm, esd, eem, eed),
                startDate: easterStart,
                endDate: easter
            },
            {
                key: 'halloween',
                id: y + ':halloween',
                category: 'holiday',
                name: 'halloween',
                theme: 'halloween',
                sm: 10, sd: 31, em: 10, ed: 31, dur: 1,
                dateLabel: 'oct 31',
                startDate: new Date(y, 9, 31),
                endDate: new Date(y, 9, 31)
            },
            {
                key: 'christmas',
                id: y + ':christmas',
                category: 'holiday',
                name: 'christmas',
                theme: 'christmas',
                sm: 12, sd: 24, em: 12, ed: 26, dur: 3,
                dateLabel: 'dec 24–26',
                startDate: new Date(y, 11, 24),
                endDate: new Date(y, 11, 26)
            },
            {
                key: 'new-years-eve',
                id: (y + 1) + ':new-years',
                category: 'holiday',
                name: "new year's",
                theme: 'newyears',
                sm: 12, sd: 31, em: 12, ed: 31, dur: 2,
                dateLabel: 'dec 31 – jan 1',
                startDate: new Date(y, 11, 31),
                endDate: new Date(y, 11, 31)
            }
        ];
    }

    function getPrideEventsForYear(y) {
        var feb15 = new Date(y, 1, 15);
        var aroStart = 15 + ((7 - feb15.getDay()) % 7);
        var oct31Dow = new Date(y, 9, 31).getDay();
        var aceEnd = 31 - ((oct31Dow + 1) % 7);
        var aceStart = aceEnd - 6;

        var raw = [
            { key: 'aro-week', name: 'aromantic spectrum awareness week', theme: 'aro', sm: 2, sd: aroStart, em: 2, ed: aroStart + 6, dur: 7 },
            { key: 'trans-visibility', name: 'trans day of visibility', theme: 'trans', sm: 3, sd: 31, em: 3, ed: 31, dur: 1 },
            { key: 'ace-day', name: 'international asexuality day', theme: 'ace', sm: 4, sd: 6, em: 4, ed: 6, dur: 1 },
            { key: 'lesbian-visibility', name: 'lesbian visibility day', theme: 'lesbian', sm: 4, sd: 26, em: 4, ed: 26, dur: 1 },
            { key: 'agender-day', name: 'agender pride day', theme: 'agender', sm: 5, sd: 19, em: 5, ed: 19, dur: 1 },
            { key: 'pan-visibility', name: 'pansexual visibility day', theme: 'pan', sm: 5, sd: 24, em: 5, ed: 24, dur: 1 },
            { key: 'pride-month', name: 'pride month', theme: 'pride', sm: 6, sd: 1, em: 6, ed: 30, dur: 30 },
            { key: 'omni-visibility', name: 'omnisexual visibility day', theme: 'omni', sm: 7, sd: 6, em: 7, ed: 6, dur: 1 },
            { key: 'nonbinary-day', name: 'international non-binary day', theme: 'nonbinary', sm: 7, sd: 14, em: 7, ed: 14, dur: 1 },
            { key: 'bi-visibility', name: 'bisexual visibility day', theme: 'bi', sm: 9, sd: 23, em: 9, ed: 23, dur: 1 },
            { key: 'ace-week', name: 'ace week', theme: 'ace', sm: 10, sd: aceStart, em: 10, ed: aceEnd, dur: 7 },
            { key: 'intersex-awareness', name: 'intersex awareness day', theme: 'intersex', sm: 10, sd: 26, em: 10, ed: 26, dur: 1 },
            { key: 'intersex-remembrance', name: 'intersex day of remembrance', theme: 'intersex', sm: 11, sd: 8, em: 11, ed: 8, dur: 1 },
            { key: 'trans-week', name: 'trans awareness week', theme: 'trans', sm: 11, sd: 13, em: 11, ed: 19, dur: 7 },
            { key: 'trans-remembrance', name: 'trans day of remembrance', theme: 'trans', sm: 11, sd: 20, em: 11, ed: 20, dur: 1 },
            { key: 'pan-pride', name: 'pansexual pride day', theme: 'pan', sm: 12, sd: 8, em: 12, ed: 8, dur: 1 }
        ];

        return raw.map(function (ev) {
            return {
                key: ev.key,
                id: y + ':' + ev.key,
                category: 'pride',
                name: ev.name,
                theme: ev.theme,
                sm: ev.sm,
                sd: ev.sd,
                em: ev.em,
                ed: ev.ed,
                dur: ev.dur,
                dateLabel: formatSeasonalRange(ev.sm, ev.sd, ev.em, ev.ed),
                startDate: new Date(y, ev.sm - 1, ev.sd),
                endDate: new Date(y, ev.em - 1, ev.ed)
            };
        });
    }

    function getActiveHolidayEvent(now) {
        var dObj = now || new Date();
        var y = dObj.getFullYear();
        var today = new Date(y, dObj.getMonth(), dObj.getDate());
        var list = getHolidayEventsForYear(y);
        var best = null;
        for (var i = 0; i < list.length; i++) {
            var ev = list[i];
            if (today >= ev.startDate && today <= ev.endDate) {
                if (!best || ev.dur < best.dur) best = ev;
            }
        }
        return best;
    }

    function getActivePrideEvent(now) {
        var dObj = now || new Date();
        var y = dObj.getFullYear();
        var today = new Date(y, dObj.getMonth(), dObj.getDate());
        var list = getPrideEventsForYear(y);
        var best = null;
        for (var i = 0; i < list.length; i++) {
            var ev = list[i];
            if (today >= ev.startDate && today <= ev.endDate) {
                if (!best || ev.dur < best.dur) best = ev;
            }
        }
        return best;
    }

    function getNextEventFromGetter(getter, now) {
        var dObj = now || new Date();
        var y = dObj.getFullYear();
        var today = new Date(y, dObj.getMonth(), dObj.getDate());
        var candidates = getter(y).concat(getter(y + 1));
        var best = null;
        for (var i = 0; i < candidates.length; i++) {
            var ev = candidates[i];
            if (ev.startDate > today) {
                if (!best || ev.startDate < best.startDate) best = ev;
            }
        }
        if (!best) return null;
        return {
            key: best.key,
            id: best.id,
            category: best.category,
            name: best.name,
            theme: best.theme,
            dateLabel: best.dateLabel,
            daysUntil: Math.round((best.startDate - today) / 86400000)
        };
    }

    function getNextHolidayEvent(now) {
        return getNextEventFromGetter(getHolidayEventsForYear, now);
    }

    function getNextPrideEvent(now) {
        return getNextEventFromGetter(getPrideEventsForYear, now);
    }

    function isHolidayThemesEnabled() {
        return localStorage.getItem('seasonal-holiday-themes') !== 'false';
    }

    function isPrideThemesEnabled() {
        return localStorage.getItem('seasonal-pride-themes') !== 'false';
    }

    function isEventOverridden(ev) {
        if (!ev) return false;
        if (ev.category === 'holiday') {
            return localStorage.getItem('seasonal-override-holiday') === ev.id;
        }
        return localStorage.getItem('seasonal-override-pride') === ev.id ||
            localStorage.getItem('seasonal-override-event') === ev.id;
    }

    function setSeasonalOverride(ev) {
        if (!ev) return;
        if (ev.category === 'holiday') {
            localStorage.setItem('seasonal-override-holiday', ev.id);
        } else {
            localStorage.setItem('seasonal-override-pride', ev.id);
            localStorage.setItem('seasonal-override-event', ev.id);
        }
    }

    function clearSeasonalOverride(category) {
        if (!category || category === 'holiday') {
            localStorage.removeItem('seasonal-override-holiday');
        }
        if (!category || category === 'pride') {
            localStorage.removeItem('seasonal-override-pride');
            localStorage.removeItem('seasonal-override-event');
        }
    }

    function getActiveSeasonalEvent(now) {
        var hEv = getActiveHolidayEvent(now);
        var pEv = getActivePrideEvent(now);
        var list = [];
        if (hEv && isHolidayThemesEnabled()) list.push({ ev: hEv, prio: 0 });
        if (pEv && isPrideThemesEnabled()) list.push({ ev: pEv, prio: 1 });
        if (list.length) {
            list.sort(function (a, b) {
                return (a.ev.dur - b.ev.dur) || (a.prio - b.prio);
            });
            return list[0].ev;
        }
        return hEv || pEv || null;
    }

    function getEffectiveAutoEvent(now) {
        var list = [];
        if (isHolidayThemesEnabled()) {
            var hEv = getActiveHolidayEvent(now);
            if (hEv && !isEventOverridden(hEv)) list.push({ ev: hEv, prio: 0 });
        }
        if (isPrideThemesEnabled()) {
            var pEv = getActivePrideEvent(now);
            if (pEv && !isEventOverridden(pEv)) list.push({ ev: pEv, prio: 1 });
        }
        if (!list.length) return null;
        list.sort(function (a, b) {
            return (a.ev.dur - b.ev.dur) || (a.prio - b.prio);
        });
        return list[0].ev;
    }

    function getEffectiveThemeName() {
        var baseTheme = localStorage.getItem('theme') || 'primary';
        var autoEv = getEffectiveAutoEvent();
        if (autoEv) return autoEv.theme;
        return baseTheme;
    }

    function resolveDataTheme(themeName, isDark) {
        var darkFlag = isDark === undefined ? (localStorage.getItem('dark-mode') !== 'false') : !!isDark;
        if (!darkFlag) {
            if (PRIDE_THEMES.indexOf(themeName) !== -1 || BASE_LIGHT_THEMES.indexOf(themeName) !== -1) {
                return themeName + '-light';
            }
            return 'light';
        }
        return themeName;
    }

    function getEffectiveDataTheme() {
        return resolveDataTheme(getEffectiveThemeName(), localStorage.getItem('dark-mode') !== 'false');
    }

    function getDefaultEffectForTheme(themeName) {
        var clean = (themeName || getEffectiveThemeName() || 'primary').replace(/-light$/, '');
        if (clean === 'christmas') return 'christmas';
        if (clean === 'halloween') return 'halloween';
        if (clean === 'easter') return 'easter';
        if (clean === 'newyears') return 'newyears';
        if (PRIDE_THEMES.indexOf(clean) !== -1) return 'pride-sparkles';
        if (clean === 'sakura') return 'sakura-petals';
        if (clean === 'solar' || clean === 'redshift') return 'embers';
        if (clean === 'obsidian' || clean === 'cobalt') return 'shooting-stars';
        if (clean === 'monochrome') return 'rain';
        return 'stardust';
    }

    function resolveEffectiveEffect(effectSetting, themeOverride) {
        var raw = effectSetting || localStorage.getItem('site-effect') || 'none';
        if (VALID_EFFECTS.indexOf(raw) === -1) raw = 'none';
        if (raw === 'auto') {
            var activeTheme = themeOverride || document.documentElement.getAttribute('data-theme') || getEffectiveDataTheme();
            return getDefaultEffectForTheme(activeTheme);
        }
        return raw;
    }

    function getPrideColors(themeName) {
        var clean = (themeName || document.documentElement.getAttribute('data-theme') || '').replace(/-light$/, '');
        return PRIDE_FLAG_COLORS[clean] || PRIDE_FLAG_COLORS['pride'];
    }

    function cacheEffectiveTheme(effective) {
        try {
            var d = new Date();
            localStorage.setItem('devicals-cached-theme', JSON.stringify({
                date: d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(),
                theme: effective,
                isFlag: isFlagTheme(effective)
            }));
        } catch (e) {}
    }

    function getEffectiveNavPos() {
        return localStorage.getItem('sidebar-pos') === 'right' ? 'right' : 'left';
    }

    var MERGED_THEME_KEY = 'merged-theme-state';
    var MERGED_CORE_VARS = [
        '--bg-main', '--bg-sidebar', '--bg-workspace', '--bg-panel',
        '--bg-elevated', '--bg-hover', '--bg-sunken',
        '--fg-main', '--fg-muted', '--accent', '--accent-hover',
        '--accent-dim', '--accent-red', '--border', '--border-bright',
        '--edge-hi', '--edge-lo', '--destructive'
    ];
    var MERGED_FLAG_VARS = [
        '--flag-v', '--flag-h', '--flag-h-bars', '--flag-v-bars', '--flag-d',
        '--flag-nav-bg', '--flag-glow', '--flag-pip-glow', '--flag-active-fg',
        '--flag-h1', '--flag-h2', '--flag-h3', '--flag-h4',
        '--flag-link', '--flag-link-hover', '--flag-link-bg',
        '--flag-code', '--flag-code-border', '--flag-toast-fg',
        '--flag-ring-1', '--flag-ring-2', '--flag-ring-3', '--flag-ring-4'
    ];
    var MERGED_HOLIDAY_VARS = [
        '--holiday-ring-1', '--holiday-ring-2', '--holiday-ring-3', '--holiday-ring-4'
    ];
    var MERGED_ELEMENT_VARS = [
        '--m-sidebar-bar', '--m-sidebar-bar-end', '--m-sidebar-bar-fg',
        '--m-main-bar', '--m-main-bar-end', '--m-main-bar-fg',
        '--m-card-bar', '--m-card-bar-1', '--m-card-bar-2', '--m-card-bar-3',
        '--m-card-bar-end', '--m-card-bar-fg',
        '--m-sidebar-bg', '--m-nav-bg', '--m-main-bg',
        '--m-nav-active-bg', '--m-nav-active-fg',
        '--m-card-bg', '--m-input-bg', '--m-btn-bg', '--m-btn-fg',
        '--m-h1', '--m-h2', '--m-h3',
        '--m-link', '--m-link-hover',
        '--m-header-line', '--m-header-grad',
        '--m-badge-fg', '--m-badge-bg',
        '--m-cursor', '--m-progress'
    ];
    var ALL_MERGED_VARS = MERGED_CORE_VARS.concat(MERGED_FLAG_VARS, MERGED_HOLIDAY_VARS, MERGED_ELEMENT_VARS);

    function clearMergedThemeInline(docEl) {
        var el = docEl || document.documentElement;
        for (var i = 0; i < ALL_MERGED_VARS.length; i++) {
            el.style.removeProperty(ALL_MERGED_VARS[i]);
        }
        el.removeAttribute('data-merged-theme');
    }

    function getMergedTheme() {
        try {
            var raw = localStorage.getItem(MERGED_THEME_KEY);
            if (!raw) return null;
            var parsed = JSON.parse(raw);
            if (parsed && parsed.vars && typeof parsed.vars === 'object') return parsed;
        } catch (e) {}
        return null;
    }

    function applyMergedThemeToDoc(merged, docEl) {
        var el = docEl || document.documentElement;
        clearMergedThemeInline(el);
        if (!merged || !merged.vars || typeof merged.vars !== 'object') return false;
        var keys = Object.keys(merged.vars);
        for (var i = 0; i < keys.length; i++) {
            el.style.setProperty(keys[i], merged.vars[keys[i]]);
        }
        el.setAttribute('data-merged-theme', '1');
        if (merged.isFlag) el.setAttribute('data-flag-theme', '1');
        else el.removeAttribute('data-flag-theme');
        return true;
    }

    function applyMergedTheme(merged) {
        if (!merged || !merged.vars) return clearMergedTheme();
        try { localStorage.setItem(MERGED_THEME_KEY, JSON.stringify(merged)); } catch (e) {}
        applyMergedThemeToDoc(merged, document.documentElement);
        return merged;
    }

    function clearMergedTheme() {
        try { localStorage.removeItem(MERGED_THEME_KEY); } catch (e) {}
        clearMergedThemeInline(document.documentElement);
    }

    function sampleThemeVars(dataTheme) {
        var out = {};
        var probe = document.createElement('div');
        probe.style.display = 'none';
        probe.setAttribute('data-theme', dataTheme);
        if (isFlagTheme(dataTheme)) probe.setAttribute('data-flag-theme', '1');
        (document.body || document.documentElement).appendChild(probe);
        var cs = window.getComputedStyle(probe);
        var baseList = MERGED_CORE_VARS.concat(MERGED_FLAG_VARS, MERGED_HOLIDAY_VARS);
        for (var i = 0; i < baseList.length; i++) {
            var key = baseList[i];
            var val = (cs.getPropertyValue(key) || '').trim();
            if (val) out[key] = val;
        }
        probe.remove();
        return out;
    }

    function makeBalancedPicks(count) {
        var arr = [];
        var half = Math.floor(count / 2);
        var i;
        for (i = 0; i < count; i++) {
            arr.push(i < half ? 0 : (i < half * 2 ? 1 : (Math.random() < 0.5 ? 0 : 1)));
        }
        for (i = arr.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = arr[i];
            arr[i] = arr[j];
            arr[j] = tmp;
        }
        return arr;
    }

    function createMergedTheme(themeA, themeB) {
        var isDark = localStorage.getItem('dark-mode') !== 'false';
        var resolvedA = resolveDataTheme(themeA || 'primary', isDark);
        var resolvedB = resolveDataTheme(themeB || 'primary', isDark);
        if (resolvedA === resolvedB) {
            var altBase = (themeA || 'primary') === 'primary' ? 'devicals' : 'primary';
            resolvedB = resolveDataTheme(altBase, isDark);
        }

        clearMergedThemeInline(document.documentElement);
        var varsA = sampleThemeVars(resolvedA);
        var varsB = sampleThemeVars(resolvedB);
        var flagA = isFlagTheme(resolvedA);
        var flagB = isFlagTheme(resolvedB);
        var mergedVars = {};
        var i, k;

        var corePicks = makeBalancedPicks(MERGED_CORE_VARS.length);
        for (i = 0; i < MERGED_CORE_VARS.length; i++) {
            k = MERGED_CORE_VARS[i];
            var chosen = corePicks[i] === 0 ? (varsA[k] || varsB[k]) : (varsB[k] || varsA[k]);
            if (chosen) mergedVars[k] = chosen;
        }

        var accentsA = [varsA['--accent'], varsA['--accent-hover'], varsA['--accent-red'], varsA['--flag-h1'], varsA['--flag-h2'], varsA['--flag-h3'], varsA['--flag-h4']].filter(Boolean);
        var accentsB = [varsB['--accent'], varsB['--accent-hover'], varsB['--accent-red'], varsB['--flag-h1'], varsB['--flag-h2'], varsB['--flag-h3'], varsB['--flag-h4']].filter(Boolean);
        var pickFrom = function (side, listA, listB) {
            var src = side === 0 ? listA : listB;
            if (!src.length) src = side === 0 ? listB : listA;
            return src[Math.floor(Math.random() * src.length)] || '#e2a94b';
        };

        var elSlots = [
            '--m-sidebar-bar', '--m-main-bar', '--m-card-bar',
            '--m-card-bar-1', '--m-card-bar-2', '--m-card-bar-3',
            '--m-nav-active-bg', '--m-h1', '--m-h2', '--m-h3',
            '--m-link', '--m-link-hover', '--m-badge-fg', '--m-cursor', '--m-progress'
        ];
        var elPicks = makeBalancedPicks(elSlots.length);
        for (i = 0; i < elSlots.length; i++) {
            var slot = elSlots[i];
            var side = elPicks[i];
            if (slot === '--m-sidebar-bar' || slot === '--m-main-bar' || slot === '--m-card-bar' || slot === '--m-card-bar-1' || slot === '--m-card-bar-2' || slot === '--m-card-bar-3' || slot === '--m-nav-active-bg') {
                mergedVars[slot] = side === 0 ? (varsA['--accent'] || pickFrom(0, accentsA, accentsB)) : (varsB['--accent'] || pickFrom(1, accentsA, accentsB));
            } else if (slot === '--m-h1') {
                mergedVars[slot] = side === 0 ? (varsA['--flag-h1'] || varsA['--accent'] || varsA['--fg-main']) : (varsB['--flag-h1'] || varsB['--accent'] || varsB['--fg-main']);
            } else if (slot === '--m-h2') {
                mergedVars[slot] = side === 0 ? (varsA['--flag-h2'] || varsA['--accent-red'] || varsA['--fg-main']) : (varsB['--flag-h2'] || varsB['--accent-red'] || varsB['--fg-main']);
            } else if (slot === '--m-h3') {
                mergedVars[slot] = side === 0 ? (varsA['--flag-h3'] || varsA['--accent-hover'] || varsA['--fg-main']) : (varsB['--flag-h3'] || varsB['--accent-hover'] || varsB['--fg-main']);
            } else if (slot === '--m-link') {
                mergedVars[slot] = side === 0 ? (varsA['--flag-link'] || varsA['--accent']) : (varsB['--flag-link'] || varsB['--accent']);
            } else if (slot === '--m-link-hover') {
                mergedVars[slot] = side === 0 ? (varsA['--flag-link-hover'] || varsA['--accent-hover']) : (varsB['--flag-link-hover'] || varsB['--accent-hover']);
            } else {
                mergedVars[slot] = pickFrom(side, accentsA, accentsB);
            }
        }

        if (mergedVars['--m-sidebar-bar'] === mergedVars['--m-main-bar']) {
            mergedVars['--m-main-bar'] = mergedVars['--m-sidebar-bar'] === varsA['--accent'] ? varsB['--accent'] : varsA['--accent'];
        }
        if (mergedVars['--m-card-bar-1'] === mergedVars['--m-card-bar-2']) {
            mergedVars['--m-card-bar-2'] = mergedVars['--m-card-bar-1'] === varsA['--accent'] ? varsB['--accent'] : varsA['--accent'];
        }

        var surfPicks = makeBalancedPicks(10);
        mergedVars['--m-sidebar-bar-end'] = surfPicks[0] === 0 ? varsA['--bg-sunken'] : varsB['--bg-sunken'];
        mergedVars['--m-main-bar-end'] = surfPicks[1] === 0 ? varsA['--bg-sunken'] : varsB['--bg-sunken'];
        mergedVars['--m-card-bar-end'] = surfPicks[2] === 0 ? varsA['--bg-sunken'] : varsB['--bg-sunken'];
        mergedVars['--m-sidebar-bar-fg'] = varsA['--bg-main'];
        mergedVars['--m-main-bar-fg'] = varsB['--bg-main'];
        mergedVars['--m-card-bar-fg'] = surfPicks[3] === 0 ? varsA['--bg-main'] : varsB['--bg-main'];
        mergedVars['--m-nav-active-fg'] = surfPicks[4] === 0 ? varsA['--bg-main'] : varsB['--bg-main'];
        mergedVars['--m-sidebar-bg'] = surfPicks[5] === 0 ? varsA['--bg-elevated'] : varsB['--bg-elevated'];
        mergedVars['--m-nav-bg'] = surfPicks[6] === 0 ? varsA['--bg-sunken'] : varsB['--bg-sunken'];
        mergedVars['--m-main-bg'] = surfPicks[7] === 0 ? varsA['--bg-elevated'] : varsB['--bg-elevated'];
        mergedVars['--m-card-bg'] = surfPicks[8] === 0 ? varsA['--bg-elevated'] : varsB['--bg-elevated'];
        mergedVars['--m-input-bg'] = surfPicks[9] === 0 ? varsA['--bg-sunken'] : varsB['--bg-sunken'];
        mergedVars['--m-btn-bg'] = Math.random() < 0.5 ? varsA['--bg-elevated'] : varsB['--bg-elevated'];
        mergedVars['--m-btn-fg'] = Math.random() < 0.5 ? varsA['--fg-main'] : varsB['--fg-main'];
        mergedVars['--m-badge-bg'] = Math.random() < 0.5 ? varsA['--bg-elevated'] : varsB['--bg-elevated'];
        mergedVars['--m-header-line'] = Math.random() < 0.5 ? varsA['--border-bright'] : varsB['--border-bright'];

        var headerGradA = varsA['--flag-h'] || ('linear-gradient(90deg, ' + varsA['--accent'] + ', ' + varsA['--border-bright'] + ')');
        var headerGradB = varsB['--flag-h'] || ('linear-gradient(90deg, ' + varsB['--accent'] + ', ' + varsB['--border-bright'] + ')');
        mergedVars['--m-header-grad'] = Math.random() < 0.5 ? headerGradA : headerGradB;

        var mergedIsFlag = !!(flagA || flagB);
        if (mergedIsFlag) {
            var flagPicks = makeBalancedPicks(MERGED_FLAG_VARS.length);
            for (i = 0; i < MERGED_FLAG_VARS.length; i++) {
                k = MERGED_FLAG_VARS[i];
                var fa = varsA[k];
                var fb = varsB[k];
                if (fa && fb) {
                    mergedVars[k] = flagPicks[i] === 0 ? fa : fb;
                } else {
                    var onlyVal = fa || fb;
                    var nonFlagSide = flagA ? varsB : varsA;
                    if (k === '--flag-v' || k === '--flag-h' || k === '--flag-h-bars' || k === '--flag-v-bars' || k === '--flag-d') {
                        var nfCol = nonFlagSide['--accent'] || mergedVars['--accent'];
                        mergedVars[k] = flagPicks[i] === 0 ? onlyVal : ('linear-gradient(90deg, ' + nfCol + ', ' + (nonFlagSide['--accent-hover'] || nfCol) + ')');
                    } else if (k === '--flag-nav-bg' || k === '--flag-link-bg') {
                        mergedVars[k] = flagPicks[i] === 0 ? onlyVal : (nonFlagSide['--accent-dim'] || mergedVars['--accent-dim']);
                    } else if (k === '--flag-glow' || k === '--flag-pip-glow') {
                        mergedVars[k] = flagPicks[i] === 0 ? onlyVal : (nonFlagSide['--accent'] || mergedVars['--accent']);
                    } else if (k === '--flag-ring-1' || k === '--flag-ring-2' || k === '--flag-ring-3' || k === '--flag-ring-4') {
                        mergedVars[k] = flagPicks[i] === 0 ? onlyVal : pickFrom(flagA ? 1 : 0, accentsA, accentsB);
                    } else if (onlyVal) {
                        mergedVars[k] = onlyVal;
                    }
                }
            }
        }

        for (i = 0; i < MERGED_HOLIDAY_VARS.length; i++) {
            k = MERGED_HOLIDAY_VARS[i];
            var ha = varsA[k];
            var hb = varsB[k];
            if (ha && hb) mergedVars[k] = Math.random() < 0.5 ? ha : hb;
            else if (ha || hb) mergedVars[k] = ha || hb;
        }

        var palA = BG_PALETTES[resolvedA] || BG_PALETTES['primary'];
        var palB = BG_PALETTES[resolvedB] || BG_PALETTES['primary'];
        var bgKeys = ['bg', 'oxy', 'oxyBright', 'rust', 'amber', 'hot', 'dark', 'starWarm', 'starCool', 'starWhite', 'isLight', 'spectrumMode'];
        var bgPicks = makeBalancedPicks(bgKeys.length);
        var mergedBg = {};
        for (i = 0; i < bgKeys.length; i++) {
            var bk = bgKeys[i];
            mergedBg[bk] = bgPicks[i] === 0 ? palA[bk] : palB[bk];
        }

        return {
            v: 2,
            from: [resolvedA, resolvedB],
            isFlag: mergedIsFlag,
            vars: mergedVars,
            bgPalette: mergedBg
        };
    }

    function isTiltedWindowsEnabled() {
        return localStorage.getItem('tilted-windows') !== 'false';
    }

    function applyTilt(explicitTilt) {
        var on = explicitTilt === undefined ? isTiltedWindowsEnabled() : (explicitTilt !== false && explicitTilt !== 'off' && explicitTilt !== 'false');
        if (on) document.documentElement.removeAttribute('data-tilt');
        else document.documentElement.setAttribute('data-tilt', 'off');
        return on;
    }

    function applyNavPos(explicitPos) {
        var pos = explicitPos === 'right' ? 'right' : (explicitPos === 'left' ? 'left' : getEffectiveNavPos());
        document.documentElement.setAttribute('data-nav-pos', pos);
        return pos;
    }

    function sync() {
        var effective = null;
        var fontVal = null;
        var navPosVal = null;
        var tiltVal = null;
        if (window.self !== window.top) {
            try {
                var pDoc = window.parent && window.parent.document.documentElement;
                if (pDoc) {
                    effective = pDoc.getAttribute('data-theme');
                    fontVal = pDoc.getAttribute('data-font');
                    navPosVal = pDoc.getAttribute('data-nav-pos');
                    tiltVal = pDoc.getAttribute('data-tilt') === 'off' ? false : true;
                }
            } catch (e) {}
        }
        if (!effective) {
            effective = getEffectiveDataTheme();
            cacheEffectiveTheme(effective);
        }
        applyDomAttributes(effective);
        var merged = getMergedTheme();
        if (merged) applyMergedThemeToDoc(merged, document.documentElement);
        else clearMergedThemeInline(document.documentElement);
        applyFont(fontVal || localStorage.getItem('site-font') || 'default');
        applyNavPos(navPosVal);
        applyTilt(tiltVal === null ? undefined : tiltVal);
        document.documentElement.removeAttribute('data-style');
        document.documentElement.removeAttribute('data-start-btn');
        document.documentElement.removeAttribute('data-topbar');
        document.documentElement.removeAttribute('data-taskbar');
        if (window.self === window.top) {
            applyFilter(localStorage.getItem('screen-filter') || 'none');
        }
        return effective;
    }

    function preview(themeName) {
        if (!themeName) return;
        clearMergedThemeInline(document.documentElement);
        var dataTheme = resolveDataTheme(themeName, localStorage.getItem('dark-mode') !== 'false');
        applyDomAttributes(dataTheme);
        return dataTheme;
    }

    function getBgPalette(theme) {
        if (document.documentElement.getAttribute('data-merged-theme') === '1') {
            var merged = getMergedTheme();
            if (merged && merged.bgPalette) return merged.bgPalette;
        }
        return BG_PALETTES[theme] || BG_PALETTES['primary'];
    }

    var SITE_FONTS = ['Noto Serif SC', 'Brass Mono', 'Brass Mono Code', 'OCR A Becker RUS-LAT'];
    var fontCache = {};
    var fontMeasureCtx = null;

    function isFontAvailable(fontName) {
        var clean = (fontName || '').trim();
        if (!clean) return false;
        var lower = clean.toLowerCase();
        if (lower === 'default' || lower === 'system-ui' || lower === 'monospace' || lower === 'serif' || lower === 'sans-serif') {
            return true;
        }
        for (var i = 0; i < SITE_FONTS.length; i++) {
            if (SITE_FONTS[i].toLowerCase() === lower) return true;
        }
        if (Object.prototype.hasOwnProperty.call(fontCache, lower)) {
            return fontCache[lower];
        }
        var found = false;
        try {
            if (document.fonts && document.fonts.check) {
                var loaded = document.fonts.check('16px "' + clean.replace(/"/g, '\\"') + '"');
                if (loaded) {
                    var entries = Array.from(document.fonts);
                    for (var f = 0; f < entries.length; f++) {
                        if ((entries[f].family || '').replace(/^["']|["']$/g, '').toLowerCase() === lower && entries[f].status === 'loaded') {
                            found = true;
                            break;
                        }
                    }
                }
            }
        } catch (e) {}

        if (!found) {
            try {
                if (!fontMeasureCtx) {
                    var c = document.createElement('canvas');
                    fontMeasureCtx = c.getContext('2d');
                }
                if (fontMeasureCtx) {
                    var sample = 'mmmmmmmmmmlli10OQWw@#%&';
                    var bases = ['monospace', 'sans-serif', 'serif'];
                    var quoted = '"' + clean.replace(/"/g, '\\"') + '"';
                    for (var b = 0; b < bases.length; b++) {
                        fontMeasureCtx.font = '72px ' + bases[b];
                        var baseW = fontMeasureCtx.measureText(sample).width;
                        fontMeasureCtx.font = '72px ' + quoted + ', ' + bases[b];
                        var testW = fontMeasureCtx.measureText(sample).width;
                        if (Math.abs(testW - baseW) > 0.25) {
                            found = true;
                            break;
                        }
                    }
                }
            } catch (e) {}
        }

        fontCache[lower] = found;
        return found;
    }

    function applyFont(fontName) {
        var clean = (fontName || 'default').trim() || 'default';
        if (clean === 'default') {
            document.documentElement.removeAttribute('data-font');
            document.documentElement.style.removeProperty('--font-text');
            document.documentElement.style.removeProperty('--font-ui');
            return 'default';
        }
        var isGeneric = /^(system-ui|monospace|serif|sans-serif)$/i.test(clean);
        var val = isGeneric ? clean : '"' + clean.replace(/"/g, '\\"') + '"';
        document.documentElement.setAttribute('data-font', clean);
        document.documentElement.style.setProperty('--font-text', isGeneric ? val : val + ', serif');
        document.documentElement.style.setProperty('--font-ui', isGeneric ? val : val + ', monospace');
        return clean;
    }

    function applyFilter(filterName) {
        var clean = (filterName || 'none').trim() || 'none';
        if (!Object.prototype.hasOwnProperty.call(FILTER_SWATCHES, clean)) {
            clean = 'none';
        }
        if (window.self !== window.top) return clean;
        if (clean === 'none') {
            document.documentElement.removeAttribute('data-filter');
        } else {
            document.documentElement.setAttribute('data-filter', clean);
        }
        return clean;
    }

    function getSwatch(themeName) {
        var clean = (themeName || 'primary').replace(/-light$/, '');
        return THEME_SWATCHES[clean] || THEME_SWATCHES['primary'];
    }

    function getBgSwatch(bgName) {
        return BG_SWATCHES[bgName] || BG_SWATCHES['particles'];
    }

    function getFilterSwatch(filterName) {
        return FILTER_SWATCHES[filterName] || FILTER_SWATCHES['none'];
    }

    function getEffectSwatch(effectName) {
        return EFFECT_SWATCHES[effectName] || EFFECT_SWATCHES['auto'];
    }

    window.DevicalsTheme = {
        PRIDE_THEMES: PRIDE_THEMES,
        HOLIDAY_THEMES: HOLIDAY_THEMES,
        BASE_LIGHT_THEMES: BASE_LIGHT_THEMES,
        VALID_BG_MODES: VALID_BG_MODES,
        VALID_FILTERS: VALID_FILTERS,
        VALID_EFFECTS: VALID_EFFECTS,
        BG_PALETTES: BG_PALETTES,
        THEME_SWATCHES: THEME_SWATCHES,
        BG_SWATCHES: BG_SWATCHES,
        FILTER_SWATCHES: FILTER_SWATCHES,
        EFFECT_SWATCHES: EFFECT_SWATCHES,
        SITE_FONTS: SITE_FONTS,
        ALL_MERGED_VARS: ALL_MERGED_VARS,
        hexToRgba: hexToRgba,
        isFlagTheme: isFlagTheme,
        getHolidayEventsForYear: getHolidayEventsForYear,
        getPrideEventsForYear: getPrideEventsForYear,
        getSeasonalEventsForYear: getPrideEventsForYear,
        getActiveHolidayEvent: getActiveHolidayEvent,
        getActivePrideEvent: getActivePrideEvent,
        getActiveSeasonalEvent: getActiveSeasonalEvent,
        getEffectiveAutoEvent: getEffectiveAutoEvent,
        getNextHolidayEvent: getNextHolidayEvent,
        getNextPrideEvent: getNextPrideEvent,
        getNextSeasonalEvent: getNextPrideEvent,
        isHolidayThemesEnabled: isHolidayThemesEnabled,
        isPrideThemesEnabled: isPrideThemesEnabled,
        isSeasonalThemesEnabled: isPrideThemesEnabled,
        isSeasonalOverridden: isEventOverridden,
        setSeasonalOverride: setSeasonalOverride,
        clearSeasonalOverride: clearSeasonalOverride,
        getEffectiveThemeName: getEffectiveThemeName,
        resolveDataTheme: resolveDataTheme,
        getEffectiveDataTheme: getEffectiveDataTheme,
        getDefaultEffectForTheme: getDefaultEffectForTheme,
        resolveEffectiveEffect: resolveEffectiveEffect,
        getPrideColors: getPrideColors,
        getEffectiveNavPos: getEffectiveNavPos,
        applyNavPos: applyNavPos,
        isTiltedWindowsEnabled: isTiltedWindowsEnabled,
        applyTilt: applyTilt,
        getMergedTheme: getMergedTheme,
        applyMergedTheme: applyMergedTheme,
        applyMergedThemeToDoc: applyMergedThemeToDoc,
        clearMergedTheme: clearMergedTheme,
        clearMergedThemeInline: clearMergedThemeInline,
        createMergedTheme: createMergedTheme,
        sync: sync,
        apply: sync,
        preview: preview,
        getBgPalette: getBgPalette,
        getSwatch: getSwatch,
        getBgSwatch: getBgSwatch,
        getFilterSwatch: getFilterSwatch,
        getEffectSwatch: getEffectSwatch,
        isFontAvailable: isFontAvailable,
        applyFont: applyFont,
        applyFilter: applyFilter
    };

    sync();

    window.addEventListener('storage', function (e) {
        if (e.key === 'theme' || e.key === 'dark-mode' || e.key === 'seasonal-holiday-themes' || e.key === 'seasonal-pride-themes' || e.key === 'seasonal-override-holiday' || e.key === 'seasonal-override-pride' || e.key === 'seasonal-override-event' || e.key === 'site-font' || e.key === 'screen-filter' || e.key === 'sidebar-pos' || e.key === 'tilted-windows' || e.key === MERGED_THEME_KEY) {
            sync();
            if (window.refreshBgTheme) window.refreshBgTheme();
            if (window.refreshSiteEffect) window.refreshSiteEffect();
        }
    });
})();