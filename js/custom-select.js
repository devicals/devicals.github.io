(function () {
    var activeState = null;

    function getDescriptor() {
        return Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
    }

    function getSwatchForMode(previewMode, val) {
        if (!window.DevicalsTheme) return '';
        if (previewMode === 'theme' && window.DevicalsTheme.getSwatch) return window.DevicalsTheme.getSwatch(val);
        if (previewMode === 'style' && window.DevicalsTheme.getStyleSwatch) return window.DevicalsTheme.getStyleSwatch(val);
        if (previewMode === 'bg' && window.DevicalsTheme.getBgSwatch) return window.DevicalsTheme.getBgSwatch(val);
        if (previewMode === 'effect' && window.DevicalsTheme.getEffectSwatch) return window.DevicalsTheme.getEffectSwatch(val);
        if (previewMode === 'filter' && window.DevicalsTheme.getFilterSwatch) return window.DevicalsTheme.getFilterSwatch(val);
        return '';
    }

    function triggerPreview(previewMode, val) {
        if (!previewMode || !val) return;
        if (previewMode === 'theme' && window.previewThemeOption) window.previewThemeOption(val);
        else if (previewMode === 'style' && window.previewStyleOption) window.previewStyleOption(val);
        else if (previewMode === 'bg' && window.previewBgOption) window.previewBgOption(val);
        else if (previewMode === 'effect' && window.previewEffectOption) window.previewEffectOption(val);
        else if (previewMode === 'filter' && window.previewFilterOption) window.previewFilterOption(val);
        else if (previewMode === 'font' && window.previewFontOption) window.previewFontOption(val);
    }

    function cancelPreview(previewMode) {
        if (!previewMode) return;
        if (previewMode === 'theme' && window.cancelThemePreview) window.cancelThemePreview();
        else if (previewMode === 'style' && window.cancelStylePreview) window.cancelStylePreview();
        else if (previewMode === 'bg' && window.cancelBgPreview) window.cancelBgPreview();
        else if (previewMode === 'effect' && window.cancelEffectPreview) window.cancelEffectPreview();
        else if (previewMode === 'filter' && window.cancelFilterPreview) window.cancelFilterPreview();
        else if (previewMode === 'font' && window.cancelFontPreview) window.cancelFontPreview();
    }

    function clearFocused(st) {
        var focused = st.menu.querySelectorAll('.is-focused');
        for (var i = 0; i < focused.length; i++) {
            focused[i].classList.remove('is-focused');
        }
        st.focusedIndex = -1;
    }

    function closeActive(shouldCancelPreview) {
        if (!activeState) return;
        var st = activeState;
        activeState = null;

        st.trigger.classList.remove('is-open');
        st.trigger.setAttribute('aria-expanded', 'false');
        st.menu.classList.remove('is-open');
        clearFocused(st);

        if (st.searchInput) {
            st.searchInput.value = '';
            st.applyFilter('');
        }

        if (shouldCancelPreview && !st.noLive) {
            cancelPreview(st.previewMode);
        }
    }

    function positionMenu(st) {
        var rect = st.trigger.getBoundingClientRect();
        var vh = window.innerHeight || document.documentElement.clientHeight;
        var vw = window.innerWidth || document.documentElement.clientWidth;
        var spaceBelow = vh - rect.bottom - 12;
        var spaceAbove = rect.top - 12;
        var openUp = spaceBelow < 220 && spaceAbove > spaceBelow;

        var maxTarget = st.isRichGrid ? 420 : 340;
        var maxAvail = Math.max(150, Math.min(maxTarget, openUp ? spaceAbove : spaceBelow));
        var headerReserve = st.searchInput ? 44 : 8;
        st.optionsWrap.style.maxHeight = Math.max(90, maxAvail - headerReserve) + 'px';

        var minWidth = st.isRichGrid ? Math.max(rect.width, 400) : Math.max(rect.width, 140);
        var menuWidth = Math.min(minWidth, vw - 16);
        var left = Math.min(rect.left, vw - menuWidth - 8);
        left = Math.max(8, left);

        st.menu.style.width = menuWidth + 'px';
        st.menu.style.left = left + 'px';

        if (openUp) {
            st.menu.classList.add('cselect-menu--up');
            st.menu.style.top = 'auto';
            st.menu.style.bottom = (vh - rect.top + 4) + 'px';
        } else {
            st.menu.classList.remove('cselect-menu--up');
            st.menu.style.bottom = 'auto';
            st.menu.style.top = (rect.bottom + 4) + 'px';
        }
    }

    function openMenu(st) {
        if (activeState === st) {
            closeActive(true);
            return;
        }
        closeActive(true);
        activeState = st;
        st.trigger.classList.add('is-open');
        st.trigger.setAttribute('aria-expanded', 'true');
        st.menu.classList.add('is-open');
        positionMenu(st);

        var selectedBtn = st.optionsWrap.querySelector('.cselect-option.is-selected');
        if (selectedBtn) {
            selectedBtn.scrollIntoView({ block: 'nearest' });
            st.focusedIndex = st.optionButtons.indexOf(selectedBtn);
        } else {
            st.focusedIndex = 0;
        }

        if (st.searchInput) {
            setTimeout(function () {
                if (activeState === st) st.searchInput.focus();
            }, 20);
        }
    }

    function enhanceSelect(selectEl) {
        if (!selectEl || selectEl.dataset.cselectBound === '1') return;
        selectEl.dataset.cselectBound = '1';

        var previewMode = selectEl.getAttribute('data-cselect-preview') || (selectEl.id === 'theme-selector' ? 'theme' : '');
        var noLive = selectEl.getAttribute('data-cselect-no-live') === '1';
        var isRichGrid = previewMode === 'theme' || previewMode === 'style' || previewMode === 'bg' || previewMode === 'effect' || previewMode === 'filter' || previewMode === 'font';
        var hasSwatch = previewMode === 'theme' || previewMode === 'style' || previewMode === 'bg' || previewMode === 'effect' || previewMode === 'filter';
        var isFontPicker = previewMode === 'font';
        var desc = getDescriptor();

        var wrapper = document.createElement('div');
        wrapper.className = 'cselect';
        if (previewMode) wrapper.dataset.cselectMode = previewMode;
        var isInline = !selectEl.classList.contains('ui-input') && !selectEl.style.flex && !selectEl.style.width;
        if (isInline) wrapper.classList.add('cselect--inline');

        if (selectEl.style.width) wrapper.style.width = selectEl.style.width;
        if (selectEl.style.minWidth) wrapper.style.minWidth = selectEl.style.minWidth;
        if (selectEl.style.flex) wrapper.style.flex = selectEl.style.flex;
        if (selectEl.style.margin) wrapper.style.margin = selectEl.style.margin;
        if (selectEl.style.marginTop) wrapper.style.marginTop = selectEl.style.marginTop;
        if (selectEl.style.marginBottom) wrapper.style.marginBottom = selectEl.style.marginBottom;
        if (selectEl.style.marginLeft) wrapper.style.marginLeft = selectEl.style.marginLeft;
        if (selectEl.style.marginRight) wrapper.style.marginRight = selectEl.style.marginRight;

        var trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'cselect-trigger';
        trigger.setAttribute('aria-haspopup', 'listbox');
        trigger.setAttribute('aria-expanded', 'false');

        var triggerSwatch = null;
        if (hasSwatch) {
            triggerSwatch = document.createElement('span');
            triggerSwatch.className = 'cselect-swatch';
            trigger.appendChild(triggerSwatch);
        }

        var triggerLabel = document.createElement('span');
        triggerLabel.className = 'cselect-label';

        var triggerArrow = document.createElement('span');
        triggerArrow.className = 'cselect-arrow';
        triggerArrow.innerHTML = '<svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="2,4 6,8 10,4"></polyline></svg>';

        trigger.appendChild(triggerLabel);
        trigger.appendChild(triggerArrow);
        wrapper.appendChild(trigger);

        var menu = document.createElement('div');
        menu.className = isRichGrid ? 'cselect-menu cselect-menu--grid' : 'cselect-menu';
        menu.setAttribute('role', 'listbox');
        if (previewMode) menu.dataset.cselectMode = previewMode;

        var searchInput = null;
        if (isRichGrid) {
            var searchWrap = document.createElement('div');
            searchWrap.className = 'cselect-search-wrap';
            searchInput = document.createElement('input');
            searchInput.type = 'text';
            searchInput.className = 'cselect-search';
            searchInput.placeholder = isFontPicker
                ? 'search or type any system font...'
                : (previewMode === 'style' ? 'search styles...' : (previewMode === 'bg' ? 'search backgrounds...' : (previewMode === 'effect' ? 'search effects...' : (previewMode === 'filter' ? 'search filters...' : 'search themes...'))));
            searchInput.autocomplete = 'off';
            searchInput.spellcheck = false;
            searchWrap.appendChild(searchInput);
            menu.appendChild(searchWrap);
        }

        var optionsWrap = document.createElement('div');
        optionsWrap.className = 'cselect-options';
        menu.appendChild(optionsWrap);

        selectEl.classList.add('cselect-native');
        selectEl.setAttribute('tabindex', '-1');
        selectEl.setAttribute('aria-hidden', 'true');
        selectEl.parentNode.insertBefore(wrapper, selectEl.nextSibling);

        var menuMount = document.getElementById('fx-stage') || document.body;
        menuMount.appendChild(menu);

        var state = {
            selectEl: selectEl,
            wrapper: wrapper,
            trigger: trigger,
            triggerSwatch: triggerSwatch,
            triggerLabel: triggerLabel,
            menu: menu,
            searchInput: searchInput,
            optionsWrap: optionsWrap,
            optionButtons: [],
            groupEntries: [],
            customFontBtn: null,
            emptyEl: null,
            previewMode: previewMode,
            noLive: noLive,
            isRichGrid: isRichGrid,
            isFontPicker: isFontPicker,
            focusedIndex: -1,
            applyFilter: function () {}
        };

        function getVisibleButtons() {
            var list = [];
            if (state.customFontBtn && state.customFontBtn.style.display !== 'none' && !state.customFontBtn.disabled) {
                list.push(state.customFontBtn);
            }
            for (var i = 0; i < state.optionButtons.length; i++) {
                var b = state.optionButtons[i];
                if (b.style.display !== 'none' && !b.disabled) list.push(b);
            }
            return list;
        }

        function setFocusedButton(btn, doPreview) {
            var all = state.customFontBtn ? [state.customFontBtn].concat(state.optionButtons) : state.optionButtons;
            for (var i = 0; i < all.length; i++) {
                all[i].classList.toggle('is-focused', all[i] === btn);
            }
            state.focusedIndex = state.optionButtons.indexOf(btn);
            if (doPreview && !state.noLive && btn && !btn.disabled) {
                triggerPreview(previewMode, btn.dataset.value);
            }
        }

        function moveFocus(delta) {
            var vis = getVisibleButtons();
            if (!vis.length) return;
            var focused = state.menu.querySelector('.cselect-option.is-focused');
            var curPos = vis.indexOf(focused);
            var nextPos = curPos === -1 ? (delta > 0 ? 0 : vis.length - 1) : Math.max(0, Math.min(vis.length - 1, curPos + delta));
            var target = vis[nextPos];
            setFocusedButton(target, true);
            target.scrollIntoView({ block: 'nearest' });
        }

        function ensureCustomOptionExists(val) {
            if (!isFontPicker || !val) return;
            for (var i = 0; i < selectEl.options.length; i++) {
                if (selectEl.options[i].value.toLowerCase() === val.toLowerCase()) {
                    desc.set.call(selectEl, selectEl.options[i].value);
                    return;
                }
            }
            var customGroup = selectEl.querySelector('optgroup[data-custom-fonts="1"]');
            if (!customGroup) {
                customGroup = document.createElement('optgroup');
                customGroup.label = 'custom';
                customGroup.setAttribute('data-custom-fonts', '1');
                selectEl.appendChild(customGroup);
            }
            var opt = document.createElement('option');
            opt.value = val;
            opt.textContent = val.toLowerCase();
            customGroup.appendChild(opt);
            desc.set.call(selectEl, val);
        }

        function syncSelectionUI() {
            var currentVal = desc.get.call(selectEl);
            var selectedOpt = null;
            for (var i = 0; i < selectEl.options.length; i++) {
                if (selectEl.options[i].value === currentVal) {
                    selectedOpt = selectEl.options[i];
                    break;
                }
            }
            if (!selectedOpt && selectEl.options.length > 0) {
                selectedOpt = selectEl.options[0];
            }

            triggerLabel.textContent = selectedOpt ? selectedOpt.textContent : currentVal;
            if (triggerSwatch && selectedOpt) {
                triggerSwatch.style.background = getSwatchForMode(previewMode, selectedOpt.value);
            }
            if (isFontPicker && selectedOpt) {
                if (selectedOpt.value === 'default') {
                    triggerLabel.style.fontFamily = '';
                } else {
                    triggerLabel.style.fontFamily = '"' + selectedOpt.value.replace(/"/g, '\\"') + '", monospace';
                }
            }

            for (var j = 0; j < state.optionButtons.length; j++) {
                var btn = state.optionButtons[j];
                var isSel = btn.dataset.value === currentVal;
                btn.classList.toggle('is-selected', isSel);
                btn.setAttribute('aria-selected', isSel ? 'true' : 'false');
            }
        }

        function updateCustomFontProbe(rawQuery) {
            if (!isFontPicker || !state.customFontBtn) return false;
            var typed = (rawQuery || '').trim();
            if (!typed) {
                state.customFontBtn.style.display = 'none';
                return false;
            }
            var lower = typed.toLowerCase();
            for (var i = 0; i < state.optionButtons.length; i++) {
                if (state.optionButtons[i].dataset.value.toLowerCase() === lower) {
                    state.customFontBtn.style.display = 'none';
                    return false;
                }
            }
            var available = window.DevicalsTheme && window.DevicalsTheme.isFontAvailable
                ? window.DevicalsTheme.isFontAvailable(typed)
                : false;

            state.customFontBtn.style.display = '';
            state.customFontBtn.dataset.value = typed;
            state.customFontBtn.disabled = !available;

            var lbl = state.customFontBtn.querySelector('.cselect-label');
            var tag = state.customFontBtn.querySelector('.cselect-status-tag');
            if (lbl) {
                lbl.textContent = available ? ('use "' + typed + '"') : ('"' + typed + '"');
                lbl.style.fontFamily = available ? ('"' + typed.replace(/"/g, '\\"') + '", monospace') : '';
            }
            if (tag) {
                tag.textContent = available ? 'found' : 'not found';
                tag.className = available ? 'cselect-status-tag' : 'cselect-status-tag cselect-status-tag--miss';
            }
            return true;
        }

        function applyFilter(rawQuery) {
            var q = (rawQuery || '').trim().toLowerCase();
            var visibleTotal = 0;

            for (var i = 0; i < state.optionButtons.length; i++) {
                var btn = state.optionButtons[i];
                var match = !q || btn._searchText.indexOf(q) !== -1;
                btn.style.display = match ? '' : 'none';
                if (match) visibleTotal++;
            }

            for (var g = 0; g < state.groupEntries.length; g++) {
                var grp = state.groupEntries[g];
                var anyVis = grp.buttons.some(function (b) { return b.style.display !== 'none'; });
                grp.labelEl.style.display = anyVis ? '' : 'none';
            }

            var hasCustomRow = updateCustomFontProbe(rawQuery);
            if (state.emptyEl) {
                state.emptyEl.style.display = (visibleTotal === 0 && !hasCustomRow) ? 'block' : 'none';
            }
        }

        state.applyFilter = applyFilter;

        function commitValue(val) {
            ensureCustomOptionExists(val);
            desc.set.call(selectEl, val);
            syncSelectionUI();
            closeActive(false);
            selectEl.dispatchEvent(new Event('change', { bubbles: true }));
            trigger.focus();
        }

        function addOptionButton(opt, groupLabelText) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'cselect-option';
            btn.setAttribute('role', 'option');
            btn.dataset.value = opt.value;
            btn.disabled = !!opt.disabled;
            btn._optionEl = opt;
            btn._searchText = (opt.textContent + ' ' + opt.value + ' ' + (groupLabelText || '')).toLowerCase();

            if (isFontPicker && opt.value !== 'default' && window.DevicalsTheme && window.DevicalsTheme.isFontAvailable) {
                if (!window.DevicalsTheme.isFontAvailable(opt.value)) {
                    btn.disabled = true;
                }
            }

            if (hasSwatch) {
                var swatch = document.createElement('span');
                swatch.className = 'cselect-swatch';
                swatch.style.background = getSwatchForMode(previewMode, opt.value);
                btn.appendChild(swatch);
            }

            var lbl = document.createElement('span');
            lbl.className = 'cselect-label';
            lbl.textContent = opt.textContent;
            if (isFontPicker && opt.value !== 'default' && !btn.disabled) {
                lbl.style.fontFamily = '"' + opt.value.replace(/"/g, '\\"') + '", monospace';
            }
            btn.appendChild(lbl);

            if (isFontPicker && btn.disabled) {
                var missTag = document.createElement('span');
                missTag.className = 'cselect-status-tag cselect-status-tag--miss';
                missTag.textContent = 'n/a';
                btn.appendChild(missTag);
            } else {
                var pip = document.createElement('span');
                pip.className = 'cselect-option-pip';
                btn.appendChild(pip);
            }

            btn.addEventListener('mouseenter', function () {
                if (!btn.disabled) setFocusedButton(btn, true);
            });

            btn.addEventListener('mouseleave', function (e) {
                btn.classList.remove('is-focused');
                if (activeState !== state) return;
                var nextOpt = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('.cselect-option') : null;
                if (!nextOpt || !optionsWrap.contains(nextOpt)) {
                    state.focusedIndex = -1;
                    if (!state.noLive) cancelPreview(previewMode);
                }
            });

            btn.addEventListener('click', function (e) {
                e.stopPropagation();
                if (btn.disabled) return;
                commitValue(opt.value);
            });

            optionsWrap.appendChild(btn);
            state.optionButtons.push(btn);
            return btn;
        }

        function rebuildOptions() {
            optionsWrap.innerHTML = '';
            state.optionButtons = [];
            state.groupEntries = [];
            state.customFontBtn = null;

            if (isFontPicker) {
                var cBtn = document.createElement('button');
                cBtn.type = 'button';
                cBtn.className = 'cselect-option cselect-custom-font';
                cBtn.style.display = 'none';
                var cLbl = document.createElement('span');
                cLbl.className = 'cselect-label';
                var cTag = document.createElement('span');
                cTag.className = 'cselect-status-tag';
                cBtn.appendChild(cLbl);
                cBtn.appendChild(cTag);

                cBtn.addEventListener('mouseenter', function () {
                    if (!cBtn.disabled) setFocusedButton(cBtn, true);
                });
                cBtn.addEventListener('mouseleave', function (e) {
                    cBtn.classList.remove('is-focused');
                    if (activeState !== state) return;
                    var nextOpt = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('.cselect-option') : null;
                    if (!nextOpt || !optionsWrap.contains(nextOpt)) {
                        if (!state.noLive) cancelPreview(previewMode);
                    }
                });
                cBtn.addEventListener('click', function (e) {
                    e.stopPropagation();
                    if (cBtn.disabled || !cBtn.dataset.value) return;
                    commitValue(cBtn.dataset.value);
                });

                optionsWrap.appendChild(cBtn);
                state.customFontBtn = cBtn;
            }

            Array.prototype.forEach.call(selectEl.children, function (child) {
                if (child.tagName === 'OPTGROUP') {
                    var labelText = child.getAttribute('label') || '';
                    var grpLabel = document.createElement('div');
                    grpLabel.className = 'cselect-group-label';
                    grpLabel.textContent = labelText;
                    optionsWrap.appendChild(grpLabel);
                    var grpBtns = [];
                    Array.prototype.forEach.call(child.children, function (opt) {
                        if (opt.tagName === 'OPTION') {
                            grpBtns.push(addOptionButton(opt, labelText));
                        }
                    });
                    state.groupEntries.push({ labelEl: grpLabel, buttons: grpBtns });
                } else if (child.tagName === 'OPTION') {
                    addOptionButton(child, '');
                }
            });

            if (isRichGrid) {
                var emptyEl = document.createElement('div');
                emptyEl.className = 'cselect-empty';
                emptyEl.textContent = 'no matches';
                emptyEl.style.display = 'none';
                optionsWrap.appendChild(emptyEl);
                state.emptyEl = emptyEl;
            }

            syncSelectionUI();
        }

        if (isRichGrid) {
            optionsWrap.addEventListener('mouseleave', function () {
                if (activeState === state) {
                    clearFocused(state);
                    if (!state.noLive) cancelPreview(previewMode);
                }
            });
            searchInput.addEventListener('click', function (e) {
                e.stopPropagation();
            });
            searchInput.addEventListener('input', function () {
                applyFilter(searchInput.value);
            });
            searchInput.addEventListener('keydown', function (e) {
                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    moveFocus(1);
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    moveFocus(-1);
                } else if (e.key === 'Enter') {
                    e.preventDefault();
                    var cur = state.menu.querySelector('.cselect-option.is-focused');
                    if (!cur || cur.style.display === 'none' || cur.disabled) {
                        var vis = getVisibleButtons();
                        cur = vis[0];
                    }
                    if (cur) cur.click();
                }
            });
        }

        trigger.addEventListener('click', function (e) {
            e.stopPropagation();
            if (selectEl.disabled) return;
            openMenu(state);
        });

        trigger.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === ' ' || e.key === 'Enter') {
                if (activeState !== state) {
                    e.preventDefault();
                    openMenu(state);
                    return;
                }
            }
            if (activeState === state) {
                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    moveFocus(1);
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    moveFocus(-1);
                } else if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    var focused = state.menu.querySelector('.cselect-option.is-focused');
                    if (focused && !focused.disabled) focused.click();
                }
            }
        });

        Object.defineProperty(selectEl, 'value', {
            get: function () { return desc.get.call(this); },
            set: function (val) {
                ensureCustomOptionExists(val);
                desc.set.call(this, val);
                syncSelectionUI();
            },
            configurable: true
        });

        selectEl.addEventListener('change', syncSelectionUI);

        var obs = new MutationObserver(function () {
            rebuildOptions();
        });
        obs.observe(selectEl, { childList: true, subtree: true, attributes: true });

        rebuildOptions();
    }

    function initAll() {
        var selects = document.querySelectorAll('select');
        for (var i = 0; i < selects.length; i++) {
            enhanceSelect(selects[i]);
        }
    }

    window.initCustomSelects = initAll;

    document.addEventListener('click', function (e) {
        if (!activeState) return;
        if (activeState.trigger.contains(e.target) || activeState.menu.contains(e.target)) return;
        closeActive(true);
    });

    window.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && activeState) {
            e.preventDefault();
            e.stopPropagation();
            var trg = activeState.trigger;
            closeActive(true);
            trg.focus();
        }
    }, true);

    window.addEventListener('resize', function () {
        if (activeState) positionMenu(activeState);
    }, { passive: true });

    window.addEventListener('scroll', function (e) {
        if (!activeState) return;
        if (e.target && e.target.closest && e.target.closest('.cselect-menu')) return;
        positionMenu(activeState);
    }, true);

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initAll);
    } else {
        initAll();
    }
})();