#!/usr/bin/env python3
"""
Applies all bug fixes and removes ranking/downloads residue & dead code
using exact text/regex matching (no line numbers).
"""

from __future__ import annotations

import argparse
import re
from pathlib import Path


class Patcher:
    def __init__(self, root: Path, dry_run: bool = False) -> None:
        self.root = root
        self.dry_run = dry_run
        self.applied = 0
        self.failed = 0
        self.files_changed = 0

    def edit(self, rel_path: str, replacements: list[tuple[str, str, str]]) -> None:
        path = self.root / rel_path
        if not path.exists():
            print(f"[MISSING] {rel_path}")
            self.failed += len(replacements)
            return

        raw_bytes = path.read_bytes()
        newline = "\r\n" if b"\r\n" in raw_bytes else "\n"
        text = raw_bytes.decode("utf-8").replace("\r\n", "\n")
        original = text

        print(f"\n=== {rel_path} ===")
        for label, old, new in replacements:
            count = text.count(old)
            if count == 0:
                print(f"  [MISS]  {label}")
                self.failed += 1
            elif count > 1:
                print(f"  [AMBIG] {label} (matched {count} times, skipped)")
                self.failed += 1
            else:
                text = text.replace(old, new, 1)
                print(f"  [OK]    {label}")
                self.applied += 1

        if text != original:
            self.files_changed += 1
            if not self.dry_run:
                path.write_bytes(text.replace("\n", newline).encode("utf-8"))

    def edit_regex(
        self,
        rel_path: str,
        replacements: list[tuple[str, str, str, int]],
    ) -> None:
        """Regex replacement; expected=0 means '1 or more'."""
        path = self.root / rel_path
        if not path.exists():
            print(f"[MISSING] {rel_path}")
            self.failed += len(replacements)
            return

        raw_bytes = path.read_bytes()
        newline = "\r\n" if b"\r\n" in raw_bytes else "\n"
        text = raw_bytes.decode("utf-8").replace("\r\n", "\n")
        original = text

        print(f"\n=== {rel_path} (regex) ===")
        for label, pattern, repl, expected in replacements:
            new_text, count = re.subn(pattern, repl, text, flags=re.MULTILINE)
            if count == 0 or (expected > 0 and count != expected):
                print(f"  [MISS]  {label} (matched {count}x)")
                self.failed += 1
            else:
                text = new_text
                print(f"  [OK]    {label} ({count}x)")
                self.applied += 1

        if text != original:
            self.files_changed += 1
            if not self.dry_run:
                path.write_bytes(text.replace("\n", newline).encode("utf-8"))


def run(root: Path, dry_run: bool, delete_guidelines: bool) -> int:
    p = Patcher(root, dry_run=dry_run)

    # ------------------------------------------------------------------
    # 1. css/themes.css
    # ------------------------------------------------------------------
    p.edit(
        "css/themes.css",
        [
            (
                'Add [data-theme="primary"] selector so merged theme can sample primary',
                ":root {\n    --bg-main: #09080c;",
                ':root,\n[data-theme="primary"] {\n    --bg-main: #09080c;',
            ),
        ],
    )

    # ------------------------------------------------------------------
    # 2. css/styles.css
    # ------------------------------------------------------------------
    p.edit(
        "css/styles.css",
        [
            (
                "Remove .dl-card from bevel box list",
                "html:root .ev-window,\nhtml:root .dl-card,\nhtml:root .fx-search-win,",
                "html:root .ev-window,\nhtml:root .fx-search-win,",
            ),
            (
                "Remove .dl-card from contain list",
                "html:root .proj-card,\nhtml:root .dl-card {\n    contain: layout style;\n}",
                "html:root .proj-card {\n    contain: layout style;\n}",
            ),
            (
                "Remove .dl-card from merged-theme card background list",
                'html:root[data-merged-theme="1"] .ev-window,\nhtml:root[data-merged-theme="1"] .dl-card,\nhtml:root[data-merged-theme="1"] .flat-list-item,',
                'html:root[data-merged-theme="1"] .ev-window,\nhtml:root[data-merged-theme="1"] .flat-list-item,',
            ),
        ],
    )

    # ------------------------------------------------------------------
    # 3. css/style.css
    # ------------------------------------------------------------------
    p.edit(
        "css/style.css",
        [
            (
                "Remove unused .nav-indicator rule",
                """.nav-indicator {
    position: absolute;
    left: 8px;
    width: 2px;
    height: 0;
    background: var(--accent);
    box-shadow: 0 0 10px var(--accent);
    opacity: 0;
    transform: translateX(-8px);
    pointer-events: none;
    z-index: 5;
    transition:
        top 0.22s cubic-bezier(0.22, 1, 0.36, 1),
        height 0.20s ease,
        opacity 0.16s ease,
        transform 0.20s cubic-bezier(0.22, 1, 0.36, 1);
}

""",
                "",
            ),
            (
                "Remove unused .announcement-title rule",
                """.announcement-title {
    font-family: var(--font-ui);
    font-size: 11px;
    color: var(--accent);
    letter-spacing: 1px;
    font-weight: bold;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

""",
                "",
            ),
            (
                "Remove unused .settings-modal-head / .settings-head-right",
                """.settings-modal-head {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 9px 14px;
    background: var(--bg-hover);
    border-bottom: 1px solid var(--border-bright);
}

.settings-modal-title {
    font-size: 12px;
    font-weight: bold;
    color: var(--accent);
    letter-spacing: 0.8px;
}

.settings-head-right {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
}

""",
                "",
            ),
            (
                "Remove unused .settings-tab-bar",
                """.settings-tab-bar {
    flex-shrink: 0;
    display: flex;
    gap: 6px;
    padding: 10px 16px;
    background: var(--bg-panel);
    border-bottom: 1px solid var(--border);
}

""",
                "",
            ),
            (
                "Remove unused .preset-toggle-top",
                """.preset-toggle-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 12px;
}

""",
                "",
            ),
            (
                "Remove tier list (.tl-*) CSS rules",
                """.tl-sidebar-block {
    border-top: 1px dashed var(--border-bright);
    padding-top: 14px;
}

.tl-sidebar-block-title {
    font-size: 12px;
    color: var(--accent);
    font-weight: bold;
    letter-spacing: 1px;
    margin-bottom: 10px;
}

.tl-saved-item {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 8px;
    margin-bottom: 6px;
    background: var(--bg-sunken);
    border: 1px solid var(--border);
    font-family: var(--font-ui);
    font-size: 11px;
}

.tl-saved-item-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.tl-mini-btn {
    width: auto !important;
    margin: 0 !important;
    min-height: 24px !important;
    height: 24px !important;
    padding: 2px 8px !important;
    font-size: 10px !important;
}

""",
                "",
            ),
            (
                "Remove mobile body:has(.tl-layout)",
                """    body:has(.tl-layout) {
        padding: 0 !important;
    }

""",
                "",
            ),
            (
                "Remove mobile tier list rules (.tl-*, .tier-label, .tilt-wrapper)",
                """    .tl-layout {
        flex-direction: column !important;
        height: auto !important;
        min-height: 100vh !important;
        overflow-y: auto !important;
    }

    .tl-main {
        height: auto !important;
        overflow: visible !important;
        padding: 14px 10px 24px 10px !important;
        flex: none !important;
    }

    .tl-sidebar {
        width: 100% !important;
        min-width: 100% !important;
        height: auto !important;
        overflow: visible !important;
        border-left: none !important;
        border-top: 1px solid var(--border) !important;
        padding: 16px 12px 60px 12px !important;
        box-sizing: border-box !important;
    }

    .tier-label {
        width: 52px !important;
        min-width: 52px !important;
        font-size: 13px !important;
    }

    .tilt-wrapper {
        min-width: 65px !important;
        max-width: 120px !important;
    }

    .tl-item {
        min-height: 36px !important;
        padding: 6px 8px !important;
    }

""",
                "",
            ),
            (
                "Remove stale mobile .section-header rules",
                """    .section-header {
        flex-direction: column !important;
        align-items: flex-start !important;
        gap: 8px !important;
    }

    .section-header > div:last-child {
        width: 100% !important;
        display: flex !important;
        justify-content: flex-start !important;
        flex-wrap: wrap !important;
        gap: 6px !important;
    }

""",
                "",
            ),
            (
                "Remove stale mobile download-/project- flat-list-item rules",
                """    .flat-list-item[id^="download-"],
    .flat-list-item[id^="project-"] {
        flex-direction: column !important;
        align-items: flex-start !important;
        gap: 12px !important;
    }

    .flat-list-item[id^="download-"] > div:last-child,
    .flat-list-item[id^="project-"] > div:last-child {
        width: 100% !important;
        display: flex !important;
        justify-content: flex-start !important;
        flex-wrap: wrap !important;
    }

""",
                "",
            ),
        ],
    )

    # ------------------------------------------------------------------
    # 4. js/main.js
    # ------------------------------------------------------------------
    p.edit(
        "js/main.js",
        [
            (
                "Remove downloads manifest entry",
                """        downloads: {
            libs: [],
            body: ['bg-canvas.js', 'effects.js', 'sounds.js']
        },
""",
                "",
            ),
            (
                "Remove ranking manifest entry",
                """        fxtwitter: {
            libs: [],
            body: ['bg-canvas.js', 'effects.js', 'sounds.js']
        },
        ranking: {
            libs: [],
            body: ['bg-canvas.js', 'effects.js', 'sounds.js', 'custom-select.js']
        }""",
                """        fxtwitter: {
            libs: [],
            body: ['bg-canvas.js', 'effects.js', 'sounds.js']
        }""",
            ),
            (
                "Remove tierlists from syncSettings fallback",
                """        var merged = Object.assign({}, prev, {
            tierlists: safeParseArray('local_tierlists'),
            worldclocks: safeParseArray('user_world_clocks'),""",
                """        var merged = Object.assign({}, prev, {
            worldclocks: safeParseArray('user_world_clocks'),""",
            ),
            (
                "Restrict resolveRepoPage to HTML files instead of arbitrary repo blobs",
                """        var hasHtmlExt = /\\.html?$/i.test(lastSegment);
        var hasAnyExt = /\\.[a-z0-9]+$/i.test(lastSegment);
        var baseName = lastSegment.replace(/\\.html?$/i, '');""",
                """        var hasHtmlExt = /\\.html?$/i.test(lastSegment);
        var baseName = lastSegment.replace(/\\.html?$/i, '');""",
            ),
            (
                "Only push reqRel when hasHtmlExt is true",
                """                var targets = [];
                if (hasHtmlExt || hasAnyExt) targets.push(reqRel);""",
                """                var targets = [];
                if (hasHtmlExt) targets.push(reqRel);""",
            ),
            (
                "Stop forwarding subpage keydown to parent while a subpage modal/lightbox is open",
                """        window.__devicalsKeyBridge = true;
        window.addEventListener('keydown', function (e) {
            if (e.defaultPrevented) return;
            try {
                if (window.parent && typeof window.parent.handleGlobalKeydown === 'function') {
                    window.parent.handleGlobalKeydown(e);
                }
            } catch (err) {}
        });""",
                """        window.__devicalsKeyBridge = true;
        window.addEventListener('keydown', function (e) {
            if (e.defaultPrevented) return;
            var openModals = document.querySelectorAll('.modal, .lightbox-modal');
            for (var i = 0; i < openModals.length; i++) {
                if (openModals[i].style.display === 'flex') return;
            }
            try {
                if (window.parent && typeof window.parent.handleGlobalKeydown === 'function') {
                    window.parent.handleGlobalKeydown(e);
                }
            } catch (err) {}
        });""",
            ),
        ],
    )
    p.edit_regex(
        "js/main.js",
        [
            (
                "Fix inline image upload/paste disappearing in empty markdown editor",
                r"([ \t]*)if \(!rawText\) \{\s*\n([ \t]*)editor\.innerHTML = '';\s*\n\2return;\s*\n\1\}",
                r"\1if (!rawText) {\n\2if (!editor.querySelector('.md-inline-img-loading, .md-inline-img-chip')) {\n\2    editor.innerHTML = '';\n\2}\n\2return;\n\1}",
                1,
            ),
        ],
    )

    # ------------------------------------------------------------------
    # 5. js/app.js
    # ------------------------------------------------------------------
    p.edit(
        "js/app.js",
        [
            (
                "Sync bg-canvas workspace rect when sidebar position changes",
                """function applyActiveNavPos() {
    const pos = localStorage.getItem('sidebar-pos') === 'right' ? 'right' : 'left';
    if (window.DevicalsTheme && window.DevicalsTheme.applyNavPos) {
        window.DevicalsTheme.applyNavPos(pos);
    } else {
        document.documentElement.setAttribute('data-nav-pos', pos);
    }
    syncIframeTheme();
}""",
                """function applyActiveNavPos() {
    const pos = localStorage.getItem('sidebar-pos') === 'right' ? 'right' : 'left';
    if (window.DevicalsTheme && window.DevicalsTheme.applyNavPos) {
        window.DevicalsTheme.applyNavPos(pos);
    } else {
        document.documentElement.setAttribute('data-nav-pos', pos);
    }
    syncIframeTheme();
    if (window.syncBgRect) requestAnimationFrame(window.syncBgRect);
}""",
            ),
            (
                "Add safeDecodeHash helper and use in goBackFromNotFound",
                """window.goBackFromNotFound = function () {
    const currentRaw = decodeURIComponent(window.location.hash.substring(1));""",
                """function safeDecodeHash(str) {
    try { return decodeURIComponent(str || ''); } catch (e) { return str || ''; }
}

window.goBackFromNotFound = function () {
    const currentRaw = safeDecodeHash(window.location.hash.substring(1));""",
            ),
            (
                "Remove unused window.escapeAttr and window.getDeviceId aliases",
                """window.isOwner = false;
window.escapeAttr = window.Devicals.escapeHTML;
window.getDeviceId = window.Devicals.getDeviceId;""",
                """window.isOwner = false;""",
            ),
            (
                "Remove tierlists from getLocalSettingsSnapshot",
                """        inbox_last_checked: Number(localStorage.getItem('inbox_last_checked_ts') || 0),
        tierlists: safeParseJsonArray('local_tierlists'),
        worldclocks: safeParseJsonArray('user_world_clocks'),""",
                """        inbox_last_checked: Number(localStorage.getItem('inbox_last_checked_ts') || 0),
        worldclocks: safeParseJsonArray('user_world_clocks'),""",
            ),
            (
                "Remove tierlists from mergeSettingsWithLocal",
                """        inbox_last_checked: inboxLastChecked,
        tierlists: mergeArrayByNameOrId(s.tierlists, local.tierlists),
        worldclocks: mergeStringArray(s.worldclocks, local.worldclocks),""",
                """        inbox_last_checked: inboxLastChecked,
        worldclocks: mergeStringArray(s.worldclocks, local.worldclocks),""",
            ),
            (
                "Remove tierlists from applySettingsToLocalStorage",
                """        if (settings.tierlists) localStorage.setItem('local_tierlists', JSON.stringify(settings.tierlists));
        if (settings.worldclocks) localStorage.setItem('user_world_clocks', JSON.stringify(settings.worldclocks));""",
                """        if (settings.worldclocks) localStorage.setItem('user_world_clocks', JSON.stringify(settings.worldclocks));""",
            ),
            (
                "Remove unused window.authorTagHTML alias",
                """window.authorTagHTML = window.Devicals.authorTag;

""",
                "",
            ),
            (
                "Remove tierlists from syncSettingsToServer",
                """            tierlists: safeParseJsonArray('local_tierlists'),
            worldclocks: safeParseJsonArray('user_world_clocks'),""",
                """            worldclocks: safeParseJsonArray('user_world_clocks'),""",
            ),
            (
                "Use safeDecodeHash in renderCommandPaletteList",
                """    const currentHash = decodeURIComponent(window.location.hash.substring(1)).split('?')[0].replace(/\\s+/g, '_');""",
                """    const currentHash = safeDecodeHash(window.location.hash.substring(1)).split('?')[0].replace(/\\s+/g, '_');""",
            ),
            (
                "Use safeDecodeHash in findNodeByHash and highlightNav",
                """function findNodeByHash(hash) {
    const cleanHash = decodeURIComponent(hash).replace(/\\s+/g, '_');
    return flatNodes.find(n => (n.path || '').replace(/\\s+/g, '_') === cleanHash);
}

function highlightNav() {
    const hash = decodeURIComponent(window.location.hash.substring(1)).split('?')[0].replace(/\\s+/g, '_');""",
                """function findNodeByHash(hash) {
    const cleanHash = safeDecodeHash(hash).replace(/\\s+/g, '_');
    return flatNodes.find(n => (n.path || '').replace(/\\s+/g, '_') === cleanHash);
}

function highlightNav() {
    const hash = safeDecodeHash(window.location.hash.substring(1)).split('?')[0].replace(/\\s+/g, '_');""",
            ),
            (
                "Use safeDecodeHash in handleRoute",
                """    let rawHash = decodeURIComponent(window.location.hash.substring(1));""",
                """    let rawHash = safeDecodeHash(window.location.hash.substring(1));""",
            ),
            (
                "Guard fallback iframe keydown bridge against open subpage modals",
                """                if (iwin && !iwin.__devicalsKeyBridge) {
                    iwin.__devicalsKeyBridge = true;
                    iwin.addEventListener('keydown', function (ev) {
                        if (ev.defaultPrevented) return;
                        window.handleGlobalKeydown(ev);
                    });
                }""",
                """                if (iwin && !iwin.__devicalsKeyBridge) {
                    iwin.__devicalsKeyBridge = true;
                    iwin.addEventListener('keydown', function (ev) {
                        if (ev.defaultPrevented) return;
                        if (idoc) {
                            const openModals = idoc.querySelectorAll('.modal, .lightbox-modal');
                            for (let i = 0; i < openModals.length; i++) {
                                if (openModals[i].style.display === 'flex') return;
                            }
                        }
                        window.handleGlobalKeydown(ev);
                    });
                }""",
            ),
        ],
    )

    # ------------------------------------------------------------------
    # 6. js/admin.js
    # ------------------------------------------------------------------
    p.edit(
        "js/admin.js",
        [
            (
                "Remove share codes tab from getAdminTabs",
                """function getAdminTabs() {
    return [
        { key: 'users', label: 'users' },
        { key: 'anns', label: 'announcements' },
        { key: 'codes', label: 'share codes' },
        { key: 'chat', label: 'admin chat', align: 'right' }
    ];
}""",
                """function getAdminTabs() {
    return [
        { key: 'users', label: 'users' },
        { key: 'anns', label: 'announcements' },
        { key: 'chat', label: 'admin chat', align: 'right' }
    ];
}""",
            ),
            (
                "Remove codes section branch from renderAdminSection",
                """    if (section === 'codes') {
        view.innerHTML = `
            <div class="admin-section-title">manage tier list share codes</div>
            <div id="admin-codes-list" class="flat-list-container">loading...</div>
        `;
        loadAdminShareCodes();
    } else if (section === 'chat') {""",
                """    if (section === 'chat') {""",
            ),
            (
                "Remove loadAdminShareCodes and adminDeleteShareCode functions",
                """async function loadAdminShareCodes() {
    if (!checkAdminAccess()) return;
    const listEl = document.getElementById('admin-codes-list');
    if (!listEl) return;
    try {
        const res = await Devicals.api('/admin/shares');
        const data = res?.shares || [];
        if (!data.length) {
            listEl.innerHTML = '<span style="color:var(--fg-muted);">no share codes found.</span>';
            return;
        }
        listEl.innerHTML = data.map(item => {
            const creator = item.creator_name || 'unknown / anon';
            const title = item.name || 'untitled list';
            const dateStr = item.created_at ? new Date(item.created_at).toLocaleString() : 'unknown date';
            const expStr = item.expires_at ? new Date(item.expires_at).toLocaleDateString() : 'never';
            const usesStr = item.max_uses ? `${item.uses || 0}/${item.max_uses}` : 'unlimited';

            return `
                <div class="admin-card admin-card-row">
                    <div>
                        <div style="font-weight:bold; color:var(--accent); font-size:16px;">CODE: ${Devicals.escapeHTML(item.code)}</div>
                        <div style="color:var(--fg-main); font-size:13px; margin-top:4px;">Title: ${Devicals.escapeHTML(title)}</div>
                        <div style="color:var(--fg-muted); font-size:11px; margin-top:2px;">Creator: ${Devicals.escapeHTML(creator)} &middot; Expires: ${Devicals.escapeHTML(expStr)} &middot; Uses: ${Devicals.escapeHTML(usesStr)} &middot; ${Devicals.escapeHTML(dateStr)}</div>
                    </div>
                    <button type="button" class="ui-btn ui-btn-sm ui-icon-btn ui-icon-del" style="width:auto; margin:0;" title="delete" aria-label="delete" data-del-share="${Devicals.escapeHTML(item.code)}">${Devicals.icons.del(13)}</button>
                </div>
            `;
        }).join('');
        listEl.querySelectorAll('[data-del-share]').forEach(btn => {
            btn.addEventListener('click', () => adminDeleteShareCode(btn.dataset.delShare));
        });
    } catch (e) {
        listEl.innerHTML = `<span style="color:var(--destructive);">failed to load share codes: ${Devicals.escapeHTML(e.message)}</span>`;
    }
}

window.adminDeleteShareCode = async function (code) {
    if (!checkAdminAccess()) return;
    if (!await window.guiConfirm('delete this share code?', 'confirm deletion')) return;
    try {
        await Devicals.api(`/admin/shares/${encodeURIComponent(code)}`, { method: 'DELETE' });
        loadAdminShareCodes();
    } catch (e) {
        guiAlert(Devicals.escapeHTML(e.message || 'delete failed.'), 'error');
    }
};

""",
                "",
            ),
            (
                "Render announcement content as markdown in admin list (prevents raw base64 dump)",
                """                    <span style="font-size:14px; line-height:1.6;">${Devicals.escapeHTML(a.content)}</span>""",
                """                    <div class="markdown-body" style="font-size:14px; line-height:1.6; min-width:0; flex:1;">${Devicals.renderMarkdown(a.content || '')}</div>""",
            ),
        ],
    )

    # ------------------------------------------------------------------
    # 7. js/inbox.js
    # ------------------------------------------------------------------
    p.edit(
        "js/inbox.js",
        [
            (
                "Remove separate inboxLoadedCount state variable",
                """let inboxTotalCount = 0;
let inboxLoadedCount = 0;
let inboxScrollBound = false;""",
                """let inboxTotalCount = 0;
let inboxScrollBound = false;""",
            ),
            (
                "Use renderedInboxIds.size for pagination offset in loadMoreInboxMessages",
                """        const res = await Devicals.api(`/inbox?limit=${INBOX_PAGE_SIZE}&offset=${inboxLoadedCount}`);""",
                """        const res = await Devicals.api(`/inbox?limit=${INBOX_PAGE_SIZE}&offset=${renderedInboxIds.size}`);""",
            ),
        ],
    )
    p.edit_regex(
        "js/inbox.js",
        [
            (
                "Remove all inboxLoadedCount assignments cleanly",
                r"^[ \t]*inboxLoadedCount\s*=\s*(?:renderedInboxIds\.size|0);[ \t]*\n",
                "",
                0,
            ),
            (
                "Coerce id to String in CSS.escape",
                r"CSS\.escape\(id\)",
                "CSS.escape(String(id))",
                2,
            ),
        ],
    )

    # ------------------------------------------------------------------
    # 8. js/bg-canvas.js
    # ------------------------------------------------------------------
    p.edit(
        "js/bg-canvas.js",
        [
            (
                "Remove .tilt-wrapper from cursor hover selector",
                ".latest-blog-window, .tilt-wrapper, .cselect-trigger,",
                ".latest-blog-window, .cselect-trigger,",
            ),
            (
                "Initialize first mouse position in workspace-local coordinates",
                "if (!hasPointer) { mouseX = x; mouseY = y; hasPointer = true; }",
                "if (!hasPointer) { mouseX = x - wsLeft; mouseY = y - wsTop; hasPointer = true; }",
            ),
            (
                "Add syncRect helper and expose window.syncBgRect for sidebar flips",
                """    function resize() {
        var nw, nh;
        if (wsMount) {
            var r = wsMount.getBoundingClientRect();
            wsLeft = r.left;
            wsTop = r.top;
            nw = Math.max(1, Math.round(r.width || wsMount.clientWidth || window.innerWidth));
            nh = Math.max(1, Math.round(r.height || wsMount.clientHeight || window.innerHeight));
        } else {
            wsLeft = 0;
            wsTop = 0;
            nw = Math.max(1, window.innerWidth);
            nh = Math.max(1, window.innerHeight);
        }""",
                """    function syncRect() {
        if (wsMount) {
            var r = wsMount.getBoundingClientRect();
            wsLeft = r.left;
            wsTop = r.top;
        } else {
            wsLeft = 0;
            wsTop = 0;
        }
    }

    function resize() {
        var nw, nh;
        if (wsMount) {
            var r = wsMount.getBoundingClientRect();
            wsLeft = r.left;
            wsTop = r.top;
            nw = Math.max(1, Math.round(r.width || wsMount.clientWidth || window.innerWidth));
            nh = Math.max(1, Math.round(r.height || wsMount.clientHeight || window.innerHeight));
        } else {
            wsLeft = 0;
            wsTop = 0;
            nw = Math.max(1, window.innerWidth);
            nh = Math.max(1, window.innerHeight);
        }""",
            ),
            (
                "Expose window.syncBgRect and sync rect on sidebar-pos/tilted-windows storage events",
                """        if (e.key === 'theme' || e.key === 'dark-mode' || e.key === 'seasonal-holiday-themes' || e.key === 'seasonal-pride-themes' || e.key === 'merged-theme-state') applyTint();
    });

    window.setBgEffect = function (val) {""",
                """        if (e.key === 'theme' || e.key === 'dark-mode' || e.key === 'seasonal-holiday-themes' || e.key === 'seasonal-pride-themes' || e.key === 'merged-theme-state') applyTint();
        if (e.key === 'sidebar-pos' || e.key === 'tilted-windows') requestAnimationFrame(syncRect);
    });

    window.syncBgRect = syncRect;

    window.setBgEffect = function (val) {""",
            ),
        ],
    )

    # ------------------------------------------------------------------
    # 9. js/effects.js
    # ------------------------------------------------------------------
    p.edit(
        "js/effects.js",
        [
            (
                "Remove .dl-card, .tier-row, .pool-area from IFRAME_BOX_SELECTOR",
                "    var IFRAME_BOX_SELECTOR = '.about-column, .anon-msg-window, .latest-blog-window, .proj-card, .code-app-win, .ev-window, .dl-card, .fx-search-win, .flat-list-item, .bday-card, .tz-card, .tweet-card, .quote-block, .tier-row, .pool-area, .cloud-sync-note, .notif-bar, .pronoun-badge, .ui-btn, .markdown-body pre, .markdown-body blockquote';",
                "    var IFRAME_BOX_SELECTOR = '.about-column, .anon-msg-window, .latest-blog-window, .proj-card, .code-app-win, .ev-window, .fx-search-win, .flat-list-item, .bday-card, .tz-card, .tweet-card, .quote-block, .cloud-sync-note, .notif-bar, .pronoun-badge, .ui-btn, .markdown-body pre, .markdown-body blockquote';",
            ),
            (
                "Remove .panel-section-title and .tl-title from IFRAME_TEXT_CONTAINERS",
                "    var IFRAME_TEXT_CONTAINERS = 'h1, h2, h3, .flat-title, .panel-section-title, .tl-title, #about-bio-container p, #about-pronouns-note p';",
                "    var IFRAME_TEXT_CONTAINERS = 'h1, h2, h3, .flat-title, #about-bio-container p, #about-pronouns-note p';",
            ),
            (
                "Listen for merged-theme-state in storage listener",
                "} else if (e.key === 'theme' || e.key === 'dark-mode' || e.key === 'seasonal-holiday-themes' || e.key === 'seasonal-pride-themes') {",
                "} else if (e.key === 'theme' || e.key === 'dark-mode' || e.key === 'seasonal-holiday-themes' || e.key === 'seasonal-pride-themes' || e.key === 'merged-theme-state') {",
            ),
        ],
    )

    # ------------------------------------------------------------------
    # 10. js/sounds.js
    # ------------------------------------------------------------------
    p.edit(
        "js/sounds.js",
        [
            (
                "Remove .tl-item-remove from delete sound selector",
                "if (t.closest('.ui-icon-del, .btn-del, .tl-item-remove, .anon-image-remove, .md-inline-img-del')) {",
                "if (t.closest('.ui-icon-del, .btn-del, .anon-image-remove, .md-inline-img-del')) {",
            ),
            (
                "Remove [data-copy-dl] and [data-copy-code] from copy sound selector",
                "if (t.closest('[data-copy-blog], [data-copy-dl], [data-copy-proj], [data-copy-code], .post-id-btn, [onclick*=\"copy\"]')) {",
                "if (t.closest('[data-copy-blog], [data-copy-proj], .post-id-btn, [onclick*=\"copy\"]')) {",
            ),
            (
                "Reuse cached noise buffer in noiseTick instead of allocating a buffer every tick",
                """function noiseTick(c, dur, hpFreq, peak, dest) {
        var now = c.currentTime;
        var len = Math.max(1, Math.floor(c.sampleRate * dur));
        var buf = c.createBuffer(1, len, c.sampleRate);
        var ch = buf.getChannelData(0);
        for (var i = 0; i < len; i++) {
            ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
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
    }""",
                """    function noiseTick(c, dur, hpFreq, peak, dest) {
        var now = c.currentTime;
        var src = c.createBufferSource();
        src.buffer = getShortNoiseBuffer(c);
        var hp = c.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(hpFreq, now);
        var gain = c.createGain();
        gain.gain.setValueAtTime(peak, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        src.connect(hp);
        hp.connect(gain);
        gain.connect(dest || c.destination);
        var maxOff = Math.max(0, src.buffer.duration - dur - 0.01);
        src.start(now, Math.random() * maxOff, dur + 0.005);
    }""",
            ),
        ],
    )

    # ------------------------------------------------------------------
    # 11. pages/home.html
    # ------------------------------------------------------------------
    p.edit(
        "pages/home.html",
        [
            (
                "Prevent canvas horizontal distortion on narrow/mobile screens",
                "const targetW = Math.max(480, Math.round(rect.width || 760));",
                "const targetW = Math.max(200, Math.round(rect.width || 760));",
            ),
            (
                "Do not submit drawing when drawing panel is hidden",
                "const drawingData = anonCanvasInitialized ? cropAnonCanvas(anonCanvas) : null;",
                "const drawingData = (anonDrawingActive && anonCanvasInitialized) ? cropAnonCanvas(anonCanvas) : null;",
            ),
        ],
    )

    # ------------------------------------------------------------------
    # 12. pages/events.html
    # ------------------------------------------------------------------
    p.edit(
        "pages/events.html",
        [
            (
                "Use exact fractional daysUntil for birthdays < 5 hours away",
                """                    if (totalHours <= 1) {
                        const mins = Math.max(1, Math.ceil(totalMins));
                        label = mins === 1 ? 'in 1 minute' : `in ${mins} minutes`;
                        daysUntil = 0.05;
                    } else if (totalHours <= 5) {
                        const hrs = Math.ceil(totalHours);
                        label = hrs === 1 ? 'in 1 hour' : `in ${hrs} hours`;
                        daysUntil = 0.1;
                    } else {""",
                """                    if (totalHours <= 1) {
                        const mins = Math.max(1, Math.ceil(totalMins));
                        label = mins === 1 ? 'in 1 minute' : `in ${mins} minutes`;
                        daysUntil = Math.max(0.0001, diffMs / (1000 * 60 * 60 * 24));
                    } else if (totalHours <= 5) {
                        const hrs = Math.ceil(totalHours);
                        label = hrs === 1 ? 'in 1 hour' : `in ${hrs} hours`;
                        daysUntil = Math.max(0.0001, diffMs / (1000 * 60 * 60 * 24));
                    } else {""",
            ),
            (
                "Clamp Feb 29 to Feb 28 in non-leap years inside getEventTiming",
                """            function getEventTiming(startDay, startMonth, endDay, endMonth) {
                const now = new Date();
                const curYear = now.getFullYear();
                const today = new Date(curYear, now.getMonth(), now.getDate());

                let startDate = new Date(curYear, startMonth - 1, startDay);
                let endDate = (endDay && endMonth) ? new Date(curYear, endMonth - 1, endDay) : new Date(curYear, startMonth - 1, startDay);

                if (endDate < startDate) {
                    endDate = new Date(curYear + 1, endMonth - 1, endDay);
                }

                if (endDay && endMonth && endMonth < startMonth) {
                    const prevStart = new Date(curYear - 1, startMonth - 1, startDay);
                    const prevEnd = new Date(curYear, endMonth - 1, endDay);
                    if (today >= prevStart && today <= prevEnd) {
                        return { daysUntil: 0, isOngoing: true };
                    }
                }

                if (today >= startDate && today <= endDate) {
                    return { daysUntil: 0, isOngoing: true };
                }

                if (startDate < today && endDate < today) {
                    startDate = new Date(curYear + 1, startMonth - 1, startDay);
                    endDate = (endDay && endMonth) ? new Date(curYear + 1, endMonth - 1, endDay) : new Date(curYear + 1, startMonth - 1, startDay);
                    if (endDate < startDate) {
                        endDate = new Date(curYear + 2, endMonth - 1, endDay);
                    }
                }

                const diff = Math.round((startDate - today) / (1000 * 60 * 60 * 24));
                return { daysUntil: diff, isOngoing: false };
            }""",
                """            function makeClampedDate(year, month, day) {
                return new Date(year, month - 1, Math.min(day, daysInMonth(month, year)));
            }

            function getEventTiming(startDay, startMonth, endDay, endMonth) {
                const now = new Date();
                const curYear = now.getFullYear();
                const today = new Date(curYear, now.getMonth(), now.getDate());

                let startDate = makeClampedDate(curYear, startMonth, startDay);
                let endDate = (endDay && endMonth) ? makeClampedDate(curYear, endMonth, endDay) : makeClampedDate(curYear, startMonth, startDay);

                if (endDate < startDate) {
                    endDate = makeClampedDate(curYear + 1, endMonth, endDay);
                }

                if (endDay && endMonth && endMonth < startMonth) {
                    const prevStart = makeClampedDate(curYear - 1, startMonth, startDay);
                    const prevEnd = makeClampedDate(curYear, endMonth, endDay);
                    if (today >= prevStart && today <= prevEnd) {
                        return { daysUntil: 0, isOngoing: true };
                    }
                }

                if (today >= startDate && today <= endDate) {
                    return { daysUntil: 0, isOngoing: true };
                }

                if (startDate < today && endDate < today) {
                    startDate = makeClampedDate(curYear + 1, startMonth, startDay);
                    endDate = (endDay && endMonth) ? makeClampedDate(curYear + 1, endMonth, endDay) : makeClampedDate(curYear + 1, startMonth, startDay);
                    if (endDate < startDate) {
                        endDate = makeClampedDate(curYear + 2, endMonth, endDay);
                    }
                }

                const diff = Math.round((startDate - today) / (1000 * 60 * 60 * 24));
                return { daysUntil: diff, isOngoing: false };
            }""",
            ),
            (
                "Validate invalid lines in handleBulkEditEventsSave instead of silently dropping them",
                """            async function handleBulkEditEventsSave() {
                const raw = document.getElementById('bulk-edit-event-input').value;
                const lines = raw.split('\\n');
                const newEvents = [];
                const remainingOld = [...events];

                lines.forEach(line => {
                    const parsed = parseEventLine(line);
                    if (!parsed) return;
                    const existingIndex = remainingOld.findIndex(e => e.name.trim().toLowerCase() === parsed.name.toLowerCase());
                    if (existingIndex !== -1) {
                        const matched = remainingOld.splice(existingIndex, 1)[0];
                        newEvents.push({ id: matched.id, name: parsed.name, startDay: parsed.startDay, startMonth: parsed.startMonth, endDay: parsed.endDay, endMonth: parsed.endMonth });
                    } else {
                        newEvents.push(parsed);
                    }
                });

                events = newEvents;
                await syncAllToServer();
                renderEvents();
                toggleEditEventBox();
            }""",
                """            async function handleBulkEditEventsSave() {
                const raw = document.getElementById('bulk-edit-event-input').value;
                const lines = raw.split('\\n');
                const newEvents = [];
                const invalidLines = [];
                const remainingOld = [...events];

                lines.forEach((line, idx) => {
                    if (!line.trim()) return;
                    const parsed = parseEventLine(line);
                    if (!parsed) {
                        invalidLines.push(idx + 1);
                        return;
                    }
                    const existingIndex = remainingOld.findIndex(e => e.name.trim().toLowerCase() === parsed.name.toLowerCase());
                    if (existingIndex !== -1) {
                        const matched = remainingOld.splice(existingIndex, 1)[0];
                        newEvents.push({ id: matched.id, name: parsed.name, startDay: parsed.startDay, startMonth: parsed.startMonth, endDay: parsed.endDay, endMonth: parsed.endMonth });
                    } else {
                        newEvents.push(parsed);
                    }
                });

                if (invalidLines.length) {
                    Devicals.alertAction(`invalid event format on line(s): ${invalidLines.join(', ')}. fix or remove them before saving.`, 'invalid format');
                    return;
                }

                events = newEvents;
                await syncAllToServer();
                renderEvents();
                toggleEditEventBox();
            }""",
            ),
            (
                "Validate invalid lines in handleBulkEditSave instead of silently dropping them",
                """            async function handleBulkEditSave() {
                const raw = document.getElementById('bulk-edit-input').value;
                const lines = raw.split('\\n');
                const newBirthdays = [];
                const remainingOld = [...birthdays];

                lines.forEach(line => {
                    const parsed = parseBirthdayLine(line);
                    if (!parsed) return;
                    const existingIndex = remainingOld.findIndex(b => b.name.trim().toLowerCase() === parsed.name.toLowerCase());
                    if (existingIndex !== -1) {
                        const matched = remainingOld.splice(existingIndex, 1)[0];
                        newBirthdays.push({ id: matched.id, name: parsed.name, day: parsed.day, month: parsed.month, year: parsed.year });
                    } else {
                        newBirthdays.push(parsed);
                    }
                });

                birthdays = newBirthdays;
                await syncAllToServer();
                renderBirthdays();
                toggleEditBox();
            }""",
                """            async function handleBulkEditSave() {
                const raw = document.getElementById('bulk-edit-input').value;
                const lines = raw.split('\\n');
                const newBirthdays = [];
                const invalidLines = [];
                const remainingOld = [...birthdays];

                lines.forEach((line, idx) => {
                    if (!line.trim()) return;
                    const parsed = parseBirthdayLine(line);
                    if (!parsed) {
                        invalidLines.push(idx + 1);
                        return;
                    }
                    const existingIndex = remainingOld.findIndex(b => b.name.trim().toLowerCase() === parsed.name.toLowerCase());
                    if (existingIndex !== -1) {
                        const matched = remainingOld.splice(existingIndex, 1)[0];
                        newBirthdays.push({ id: matched.id, name: parsed.name, day: parsed.day, month: parsed.month, year: parsed.year });
                    } else {
                        newBirthdays.push(parsed);
                    }
                });

                if (invalidLines.length) {
                    Devicals.alertAction(`invalid birthday format on line(s): ${invalidLines.join(', ')}. fix or remove them before saving.`, 'invalid format');
                    return;
                }

                birthdays = newBirthdays;
                await syncAllToServer();
                renderBirthdays();
                toggleEditBox();
            }""",
            ),
            (
                "Validate invalid lines in handleBulkEditPeopleSave instead of silently dropping them",
                """            async function handleBulkEditPeopleSave() {
                const raw = document.getElementById('bulk-edit-people-input').value;
                const lines = raw.split('\\n');
                const newPeople = [];
                lines.forEach(l => {
                    const parsed = parsePersonLine(l);
                    if (parsed) newPeople.push(parsed);
                });
                trackedPeople = normalizePeople(newPeople);
                toggleEditPeopleBox();
                renderTrackedPeople();
                renderBirthdays();
                await syncAllToServer();
            }""",
                """            async function handleBulkEditPeopleSave() {
                const raw = document.getElementById('bulk-edit-people-input').value;
                const lines = raw.split('\\n');
                const newPeople = [];
                const invalidLines = [];
                lines.forEach((l, idx) => {
                    if (!l.trim()) return;
                    const parsed = parsePersonLine(l);
                    if (parsed) newPeople.push(parsed);
                    else invalidLines.push(idx + 1);
                });
                if (invalidLines.length) {
                    Devicals.alertAction(`invalid person format on line(s): ${invalidLines.join(', ')}. fix or remove them before saving.`, 'invalid format');
                    return;
                }
                trackedPeople = normalizePeople(newPeople);
                toggleEditPeopleBox();
                renderTrackedPeople();
                renderBirthdays();
                await syncAllToServer();
            }""",
            ),
            (
                "Call e.preventDefault() when Escape closes an open modal in events.html",
                """            document.addEventListener('keydown', e => {
                if (e.key === 'Escape') {
                    closeEventModal();
                    closeEditBirthdayModal();
                    closeClockModal();
                    closePersonModal();
                } else if""",
                """            document.addEventListener('keydown', e => {
                if (e.key === 'Escape') {
                    const anyOpen = ['event-modal', 'edit-birthday-modal', 'clock-modal', 'person-modal']
                        .some(id => document.getElementById(id)?.style.display === 'flex');
                    if (anyOpen) {
                        e.preventDefault();
                        closeEventModal();
                        closeEditBirthdayModal();
                        closeClockModal();
                        closePersonModal();
                    }
                } else if""",
            ),
        ],
    )

    # ------------------------------------------------------------------
    # 13. pages/fxtwitter.html
    # ------------------------------------------------------------------
    p.edit(
        "pages/fxtwitter.html",
        [
            (
                "Strip trailing escaped HTML entities (&quot;, &#39;, &gt;, &lt;) from matched URLs",
                """                s = s.replace(/(https?:\\/\\/[^\\s<]+)/g, (match) => {
                    let clean = match;
                    let trailing = '';
                    while (/[.,)!?;:]$/.test(clean)) {
                        trailing = clean.slice(-1) + trailing;
                        clean = clean.slice(0, -1);
                    }
                    return `<a href="${clean}" target="_blank" rel="noopener noreferrer">${clean}</a>${trailing}`;
                });""",
                """                s = s.replace(/(https?:\\/\\/[^\\s<]+)/g, (match) => {
                    let clean = match;
                    let trailing = '';
                    while (true) {
                        const entMatch = clean.match(/(&quot;|&#39;|&gt;|&lt;)$/);
                        if (entMatch) {
                            trailing = entMatch[1] + trailing;
                            clean = clean.slice(0, -entMatch[1].length);
                        } else if (/[.,)!?;:]$/.test(clean)) {
                            trailing = clean.slice(-1) + trailing;
                            clean = clean.slice(0, -1);
                        } else {
                            break;
                        }
                    }
                    return `<a href="${clean}" target="_blank" rel="noopener noreferrer">${clean}</a>${trailing}`;
                });""",
            ),
        ],
    )

    # ------------------------------------------------------------------
    # 14. pages/projects.html
    # ------------------------------------------------------------------
    p.edit(
        "pages/projects.html",
        [
            (
                "Preserve ?id=... deep link on initial load instead of overwriting with ?tab=...",
                """                        renderTabs();

                        if (targetId) {""",
                """                        renderTabs(Boolean(targetId));

                        if (targetId) {""",
            ),
            (
                "Accept preserveId flag in renderTabs",
                """            function renderTabs() {
                const tabsEl = document.getElementById('project-tabs');
                tabsEl.innerHTML = '';
                const keys = Object.keys(projectsData.tabs || {});
                if (!keys.length) return;
                if (!currentTabKey || !projectsData.tabs[currentTabKey]) currentTabKey = keys[0];
                updateTabUrl();""",
                """            function renderTabs(preserveId = false) {
                const tabsEl = document.getElementById('project-tabs');
                tabsEl.innerHTML = '';
                const keys = Object.keys(projectsData.tabs || {});
                if (!keys.length) return;
                if (!currentTabKey || !projectsData.tabs[currentTabKey]) currentTabKey = keys[0];
                if (!preserveId) updateTabUrl();""",
            ),
        ],
    )

    # ------------------------------------------------------------------
    # 15. pages/codes.html
    # ------------------------------------------------------------------
    p.edit(
        "pages/codes.html",
        [
            (
                "Validate tokens in Pointa decode instead of silently outputting A",
                """                                    if (l === '><') out += String.fromCharCode(65 + ptr);
                                    else {
                                        const right = (l.match(/>/g) || []).length;
                                        const left = (l.match(/</g) || []).length;
                                        if (right > 0 && left === 0) ptr = (ptr + right) % 26;
                                        else if (left > 0 && right === 0) ptr = ((ptr - left) % 26 + 26) % 26;
                                        out += String.fromCharCode(65 + ptr);
                                    }""",
                """                                    if (l === '><') out += String.fromCharCode(65 + ptr);
                                    else if (/^>+$/.test(l)) {
                                        ptr = (ptr + l.length) % 26;
                                        out += String.fromCharCode(65 + ptr);
                                    } else if (/^<+$/.test(l)) {
                                        ptr = ((ptr - l.length) % 26 + 26) % 26;
                                        out += String.fromCharCode(65 + ptr);
                                    } else {
                                        throw new Error(`Invalid pointer token "${l}".`);
                                    }""",
            ),
            (
                "Support optional leading minus sign in base converter",
                """                    if (fromB <= 36) val = val.toUpperCase();
                    let num = 0n;
                    const bFrom = BigInt(fromB);
                    const bTo = BigInt(toB);
                    for (let i = 0; i < val.length; i++) {
                        const idx = BASE_CHARSET.indexOf(val[i]);
                        if (idx === -1 || idx >= fromB) {
                            throw new Error(`Invalid character "${val[i]}" for base ${fromB}.`);
                        }
                        num = num * bFrom + BigInt(idx);
                    }
                    if (num === 0n) { document.getElementById('base-out').value = BASE_CHARSET[0]; return; }
                    let res = '';
                    while (num > 0n) { res = BASE_CHARSET[Number(num % bTo)] + res; num /= bTo; }
                    document.getElementById('base-out').value = res;""",
                """                    const isNeg = val.startsWith('-');
                    if (isNeg) val = val.slice(1);
                    if (!val) throw new Error('Enter a number to convert.');
                    if (fromB <= 36) val = val.toUpperCase();
                    let num = 0n;
                    const bFrom = BigInt(fromB);
                    const bTo = BigInt(toB);
                    for (let i = 0; i < val.length; i++) {
                        const idx = BASE_CHARSET.indexOf(val[i]);
                        if (idx === -1 || idx >= fromB) {
                            throw new Error(`Invalid character "${val[i]}" for base ${fromB}.`);
                        }
                        num = num * bFrom + BigInt(idx);
                    }
                    if (num === 0n) { document.getElementById('base-out').value = BASE_CHARSET[0]; return; }
                    let res = '';
                    while (num > 0n) { res = BASE_CHARSET[Number(num % bTo)] + res; num /= bTo; }
                    document.getElementById('base-out').value = (isNeg ? '-' : '') + res;""",
            ),
        ],
    )

    # ------------------------------------------------------------------
    # Optional: Delete unused data/guidelines.md
    # ------------------------------------------------------------------
    guidelines_path = root / "data/guidelines.md"
    if delete_guidelines:
        print("\n=== data/guidelines.md ===")
        if guidelines_path.exists():
            if not dry_run:
                guidelines_path.unlink()
            print("  [OK]    Deleted unused data/guidelines.md")
            p.applied += 1
            p.files_changed += 1
        else:
            print("  [SKIP]  Already absent")

    print("\n" + "=" * 48)
    mode = "DRY RUN (no files written)" if dry_run else "DONE"
    print(f"{mode}: {p.applied} patches applied across {p.files_changed} files, {p.failed} failed.")
    return 1 if p.failed else 0


def main() -> None:
    parser = argparse.ArgumentParser(description="Clean up devicals site & fix bugs.")
    parser.add_argument("--dry-run", action="store_true", help="Preview matches without writing files.")
    parser.add_argument("--delete-guidelines", action="store_true", help="Also delete unused data/guidelines.md.")
    parser.add_argument("--root", type=Path, default=Path("."), help="Path to repo root (default: current directory).")
    args = parser.parse_args()
    raise SystemExit(run(args.root, dry_run=args.dry_run, delete_guidelines=args.delete_guidelines))


if __name__ == "__main__":
    main()