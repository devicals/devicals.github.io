(function () {
    var activeState = null;

    function getDescriptor() {
        return Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
    }

    function clearFocused(st) {
        var focused = st.menu.querySelectorAll('.is-focused');
        for (var i = 0; i < focused.length; i++) {
            focused[i].classList.remove('is-focused');
        }
        st.focusedIndex = -1;
    }

    function resetPreviewIfNeeded(st) {
        if (st && st.isThemePreview && window.cancelThemePreview) {
            window.cancelThemePreview();
        }
    }

    function closeActive(shouldCancelPreview) {
        if (!activeState) return;
        var st = activeState;
        activeState = null;

        st.trigger.classList.remove('is-open');
        st.trigger.setAttribute('aria-expanded', 'false');
        st.menu.classList.remove('is-open');
        clearFocused(st);

        if (shouldCancelPreview) {
            resetPreviewIfNeeded(st);
        }
    }

    function positionMenu(st) {
        var rect = st.trigger.getBoundingClientRect();
        var vh = window.innerHeight || document.documentElement.clientHeight;
        var vw = window.innerWidth || document.documentElement.clientWidth;
        var spaceBelow = vh - rect.bottom - 12;
        var spaceAbove = rect.top - 12;
        var openUp = spaceBelow < 190 && spaceAbove > spaceBelow;

        var maxAvail = Math.max(120, Math.min(360, openUp ? spaceAbove : spaceBelow));
        st.optionsWrap.style.maxHeight = Math.max(80, maxAvail - 8) + 'px';

        var menuWidth = Math.max(rect.width, st.isThemePreview ? 240 : 140);
        menuWidth = Math.min(menuWidth, vw - 16);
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
    }

    function enhanceSelect(selectEl) {
        if (!selectEl || selectEl.dataset.cselectBound === '1') return;
        selectEl.dataset.cselectBound = '1';

        var isThemePreview = selectEl.getAttribute('data-cselect-preview') === 'theme' || selectEl.id === 'theme-selector';
        var desc = getDescriptor();

        var wrapper = document.createElement('div');
        wrapper.className = 'cselect';
        var isInline = !selectEl.classList.contains('ui-input') && !selectEl.style.flex && !selectEl.style.width;
        if (isInline) {
            wrapper.classList.add('cselect--inline');
        }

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

        var triggerLabel = document.createElement('span');
        triggerLabel.className = 'cselect-label';

        var triggerArrow = document.createElement('span');
        triggerArrow.className = 'cselect-arrow';
        triggerArrow.innerHTML = '<svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="2,4 6,8 10,4"></polyline></svg>';

        trigger.appendChild(triggerLabel);
        trigger.appendChild(triggerArrow);
        wrapper.appendChild(trigger);

        var menu = document.createElement('div');
        menu.className = 'cselect-menu';
        menu.setAttribute('role', 'listbox');

        var optionsWrap = document.createElement('div');
        optionsWrap.className = 'cselect-options';
        menu.appendChild(optionsWrap);

        selectEl.classList.add('cselect-native');
        selectEl.setAttribute('tabindex', '-1');
        selectEl.setAttribute('aria-hidden', 'true');
        selectEl.parentNode.insertBefore(wrapper, selectEl.nextSibling);
        document.body.appendChild(menu);

        var state = {
            selectEl: selectEl,
            wrapper: wrapper,
            trigger: trigger,
            triggerLabel: triggerLabel,
            menu: menu,
            optionsWrap: optionsWrap,
            optionButtons: [],
            isThemePreview: isThemePreview,
            focusedIndex: -1
        };

        function triggerPreviewFor(opt) {
            if (!isThemePreview || !opt) return;
            if (window.previewThemeOption) {
                window.previewThemeOption(opt.value);
            }
        }

        function setFocusedOption(idx, doPreview) {
            var btns = state.optionButtons;
            if (!btns.length) return;
            var clamped = Math.max(0, Math.min(btns.length - 1, idx));
            for (var i = 0; i < btns.length; i++) {
                btns[i].classList.toggle('is-focused', i === clamped);
            }
            state.focusedIndex = clamped;
            if (doPreview) {
                triggerPreviewFor(btns[clamped]._optionEl);
            }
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

            triggerLabel.textContent = selectedOpt ? selectedOpt.textContent : '';

            for (var j = 0; j < state.optionButtons.length; j++) {
                var btn = state.optionButtons[j];
                var isSel = btn.dataset.value === currentVal;
                btn.classList.toggle('is-selected', isSel);
                btn.setAttribute('aria-selected', isSel ? 'true' : 'false');
            }
        }

        function addOptionButton(opt) {
            var index = state.optionButtons.length;
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'cselect-option';
            btn.setAttribute('role', 'option');
            btn.dataset.value = opt.value;
            btn.disabled = !!opt.disabled;
            btn._optionEl = opt;

            var lbl = document.createElement('span');
            lbl.className = 'cselect-label';
            lbl.textContent = opt.textContent;
            btn.appendChild(lbl);

            var pip = document.createElement('span');
            pip.className = 'cselect-option-pip';
            btn.appendChild(pip);

            btn.addEventListener('mouseenter', function () {
                setFocusedOption(index, true);
            });

            btn.addEventListener('mouseleave', function (e) {
                btn.classList.remove('is-focused');
                if (activeState !== state) return;
                var nextOpt = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('.cselect-option') : null;
                if (!nextOpt || !optionsWrap.contains(nextOpt)) {
                    state.focusedIndex = -1;
                    resetPreviewIfNeeded(state);
                }
            });

            btn.addEventListener('click', function (e) {
                e.stopPropagation();
                if (opt.disabled) return;
                desc.set.call(selectEl, opt.value);
                syncSelectionUI();
                closeActive(false);
                selectEl.dispatchEvent(new Event('change', { bubbles: true }));
                trigger.focus();
            });

            optionsWrap.appendChild(btn);
            state.optionButtons.push(btn);
        }

        function rebuildOptions() {
            optionsWrap.innerHTML = '';
            state.optionButtons = [];

            Array.prototype.forEach.call(selectEl.children, function (child) {
                if (child.tagName === 'OPTGROUP') {
                    var grpLabel = document.createElement('div');
                    grpLabel.className = 'cselect-group-label';
                    grpLabel.textContent = child.getAttribute('label') || '';
                    optionsWrap.appendChild(grpLabel);
                    Array.prototype.forEach.call(child.children, function (opt) {
                        if (opt.tagName === 'OPTION') {
                            addOptionButton(opt);
                        }
                    });
                } else if (child.tagName === 'OPTION') {
                    addOptionButton(child);
                }
            });

            syncSelectionUI();
        }

        if (isThemePreview) {
            menu.addEventListener('mouseleave', function () {
                if (activeState === state) {
                    clearFocused(state);
                    resetPreviewIfNeeded(state);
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
                    setFocusedOption(state.focusedIndex + 1, true);
                    if (state.optionButtons[state.focusedIndex]) {
                        state.optionButtons[state.focusedIndex].scrollIntoView({ block: 'nearest' });
                    }
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setFocusedOption(state.focusedIndex - 1, true);
                    if (state.optionButtons[state.focusedIndex]) {
                        state.optionButtons[state.focusedIndex].scrollIntoView({ block: 'nearest' });
                    }
                } else if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    var btn = state.optionButtons[state.focusedIndex];
                    if (btn) btn.click();
                }
            }
        });

        Object.defineProperty(selectEl, 'value', {
            get: function () {
                return desc.get.call(this);
            },
            set: function (val) {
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