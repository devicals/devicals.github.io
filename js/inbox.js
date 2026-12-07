const INBOX_LAST_CHECKED_KEY = 'inbox_last_checked_ts';
const INBOX_POLL_MS = 15000;
const INBOX_TOP_THRESHOLD = 40;
const INBOX_PAGE_SIZE = 15;

let inboxPollTimer = null;
let inboxPollInFlight = false;
let inboxQueuedPoll = false;
let inboxQueuedForce = false;
let renderedInboxIds = new Set();
let knownInboxIds = new Set();
let pendingNewRows = [];
let inboxTotalCount = 0;
let inboxLoadedCount = 0;
let inboxScrollBound = false;

function isOwnerSilent() {
    const ident = window.getUserIdentity ? window.getUserIdentity() : null;
    return ident ? !!ident.isOwner : false;
}

function isOnInboxRoute() {
    const rawHash = (window.location.hash || '').substring(1).split('?')[0].replace(/^\/+/, '').replace(/\s+/g, '_').toLowerCase();
    return rawHash === 'inbox';
}

function checkOwnerAccess() {
    if (!isOwnerSilent()) {
        if (isOnInboxRoute()) {
            window.location.hash = 'Index/Home';
        }
        const container = document.getElementById('page-content');
        if (container && isOnInboxRoute()) container.innerHTML = '';
        return false;
    }
    return true;
}

function getRowTimestamp(row) {
    const ts = new Date(row?.created_at || 0).getTime();
    return Number.isFinite(ts) && ts > 0 ? ts : 0;
}

function getInboxLastChecked() {
    const localTs = Number(localStorage.getItem(INBOX_LAST_CHECKED_KEY) || 0);
    const ident = window.getUserIdentity ? window.getUserIdentity() : null;
    const profileTs = Number(ident?.profile?.settings?.inbox_last_checked || 0);
    return Math.max(Number.isFinite(localTs) ? localTs : 0, Number.isFinite(profileTs) ? profileTs : 0);
}

function markInboxChecked(ts) {
    const prev = getInboxLastChecked();
    const safeTs = Math.min(Number(ts) || Date.now(), Date.now() + 60000);
    if (safeTs <= prev) return;
    localStorage.setItem(INBOX_LAST_CHECKED_KEY, String(safeTs));
    if (typeof window.syncSettingsToServer === 'function') {
        window.syncSettingsToServer();
    }
}

function updateInboxBadge(count) {
    const badge = document.getElementById('inbox-badge');
    const trigger = document.getElementById('inbox-trigger');
    if (!badge || !trigger) return;
    const n = Math.max(0, Number(count) || 0);
    if (n > 0) {
        badge.textContent = n > 99 ? '99+' : String(n);
        badge.classList.add('is-visible');
        trigger.title = `inbox (${n} new)`;
    } else {
        badge.textContent = '';
        badge.classList.remove('is-visible');
        trigger.title = 'inbox';
    }
}

function updateInboxPendingBanner() {
    const banner = document.getElementById('inbox-new-banner');
    if (!banner) return;
    if (pendingNewRows.length > 0) {
        const count = pendingNewRows.length;
        banner.textContent = `${count} new ${count === 1 ? 'message' : 'messages'} — scroll up or click to load ↑`;
        banner.classList.add('is-visible');
    } else {
        banner.textContent = '';
        banner.classList.remove('is-visible');
    }
}

function updateLoadMoreInboxBtn() {
    const btn = document.getElementById('inbox-load-more-btn');
    if (!btn) return;
    const remaining = inboxTotalCount - renderedInboxIds.size;
    if (remaining > 0) {
        btn.style.display = 'inline-flex';
        btn.disabled = false;
        btn.textContent = `load more (${remaining} remaining)`;
    } else {
        btn.style.display = 'none';
    }
}

function removeInboxPlaceholders(listEl) {
    if (!listEl) return;
    listEl.querySelectorAll('[data-inbox-empty], [data-inbox-loading]').forEach(el => el.remove());
}

function buildInboxCardHTML(row) {
    const hasName = !!(row.author_name && String(row.author_name).trim());
    const senderDisplay = hasName ? Devicals.escapeHTML(String(row.author_name).trim()) : 'anonymous';
    const senderBadge = hasName
        ? (row.is_logged_in ? '<span class="user-tag admin">account</span>' : '<span class="user-tag">guest</span>')
        : '<span class="user-tag">anon</span>';
    const dateStr = row.created_at ? new Date(row.created_at).toLocaleString() : 'unknown date';
    const textHtml = row.message
        ? `<div class="inbox-preserve-case" style="font-size:14px; line-height:1.7; color:var(--fg-main); white-space:pre-wrap; word-break:break-word; margin-top:10px;">${Devicals.escapeHTML(row.message)}</div>`
        : '';

    const imgRegex = /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i;
    const isValidDrawing = typeof row.drawing === 'string' && imgRegex.test(row.drawing);
    const drawingHtml = isValidDrawing
        ? `<div style="margin-top:12px;"><img src="${row.drawing}" alt="drawing" style="max-width:100%; max-height:360px; border:1px solid var(--border); background:#1c1b18; display:block;"></div>`
        : '';

    const validImages = Array.isArray(row.images)
        ? row.images.filter(src => typeof src === 'string' && imgRegex.test(src))
        : [];
    const imagesHtml = validImages.length
        ? `<div style="margin-top:12px; display:flex; flex-direction:column; gap:10px;">${validImages.map(src => `<img src="${src}" alt="image" style="max-width:100%; max-height:420px; border:1px solid var(--border); background:var(--bg-sunken); display:block;">`).join('')}</div>`
        : '';

    return `
        <div class="admin-card" data-inbox-id="${Devicals.escapeHTML(row.id)}">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px;">
                <div>
                    <strong class="inbox-preserve-case" style="color:${hasName ? 'var(--accent)' : 'var(--fg-muted)'}; font-family:var(--font-ui); font-size:13px;">${senderDisplay}</strong>
                    ${senderBadge}
                    <div style="font-family:var(--font-ui); font-size:11px; color:var(--fg-muted); margin-top:4px;">${Devicals.escapeHTML(dateStr)}</div>
                </div>
                <button type="button" class="ui-btn ui-btn-sm ui-icon-btn ui-icon-del" style="width:auto; margin:0;" title="delete" aria-label="delete" data-del-inbox="${Devicals.escapeHTML(row.id)}">
                    ${Devicals.icons.del(13)}
                </button>
            </div>
            ${textHtml}
            ${imagesHtml}
            ${drawingHtml}
        </div>
    `;
}

function prependRowsToInboxDOM(rows) {
    const listEl = document.getElementById('inbox-list');
    if (!listEl || !rows.length) return;
    removeInboxPlaceholders(listEl);

    const ordered = [...rows].sort((a, b) => getRowTimestamp(b) - getRowTimestamp(a));
    const fragmentHtml = ordered.map(r => {
        renderedInboxIds.add(r.id);
        knownInboxIds.add(r.id);
        return buildInboxCardHTML(r);
    }).join('');
    listEl.insertAdjacentHTML('afterbegin', fragmentHtml);
    inboxLoadedCount = renderedInboxIds.size;
    updateLoadMoreInboxBtn();
}

function flushPendingInboxMessages() {
    if (!pendingNewRows.length || !isOnInboxRoute()) return;
    const toInsert = pendingNewRows.filter(r => !renderedInboxIds.has(r.id));
    pendingNewRows = [];
    if (toInsert.length) {
        prependRowsToInboxDOM(toInsert);
        const newestTs = Math.max(...toInsert.map(getRowTimestamp), Date.now());
        markInboxChecked(newestTs);
    }
    updateInboxPendingBanner();
    updateInboxBadge(0);
}

window.scrollToTopAndLoadInbox = function () {
    const pageEl = document.getElementById('page-content');
    if (pageEl) {
        pageEl.scrollTo({ top: 0, behavior: 'smooth' });
    }
    flushPendingInboxMessages();
};

function bindInboxScrollWatcher() {
    if (inboxScrollBound) return;
    const pageEl = document.getElementById('page-content');
    if (!pageEl) return;
    inboxScrollBound = true;
    pageEl.addEventListener('scroll', () => {
        if (!isOnInboxRoute()) return;
        if (pendingNewRows.length > 0 && pageEl.scrollTop <= INBOX_TOP_THRESHOLD) {
            flushPendingInboxMessages();
        }
    }, { passive: true });
}

async function pollInbox(forceRender) {
    if (!isOwnerSilent()) return;
    if (inboxPollInFlight) {
        inboxQueuedPoll = true;
        if (forceRender) inboxQueuedForce = true;
        return;
    }
    inboxPollInFlight = true;
    try {
        const onInbox = isOnInboxRoute();
        const listEl = document.getElementById('inbox-list');

        if (onInbox && listEl) {
            if (forceRender) {
                const [pageRes, keysRes] = await Promise.all([
                    Devicals.api(`/inbox?limit=${INBOX_PAGE_SIZE}&offset=0`),
                    Devicals.api('/inbox/keys')
                ]);
                const rows = pageRes?.messages || [];
                const allItems = keysRes?.items || [];
                inboxTotalCount = typeof pageRes?.total === 'number' ? pageRes.total : allItems.length;

                renderedInboxIds = new Set();
                knownInboxIds = new Set(allItems.map(i => i.id));
                pendingNewRows = [];

                if (!rows.length) {
                    listEl.innerHTML = '<span data-inbox-empty="1" style="color:var(--fg-muted); font-family:var(--font-ui); font-size:12px;">no messages yet.</span>';
                } else {
                    rows.forEach(r => renderedInboxIds.add(r.id));
                    listEl.innerHTML = rows.map(buildInboxCardHTML).join('');
                }
                inboxLoadedCount = renderedInboxIds.size;

                const lastChecked = getInboxLastChecked();
                if (rows.length && getRowTimestamp(rows[0]) > lastChecked) {
                    markInboxChecked(Math.max(getRowTimestamp(rows[0]), Date.now()));
                }
                updateInboxPendingBanner();
                updateInboxBadge(0);
                updateLoadMoreInboxBtn();
                return;
            }

            const keysRes = await Devicals.api('/inbox/keys');
            const allItems = keysRes?.items || [];
            const dbIds = new Set(allItems.map(i => i.id));
            inboxTotalCount = allItems.length;

            Array.from(renderedInboxIds).forEach(id => {
                if (!dbIds.has(id)) {
                    renderedInboxIds.delete(id);
                    const card = listEl.querySelector(`[data-inbox-id="${CSS.escape(id)}"]`);
                    if (card) card.remove();
                }
            });

            pendingNewRows = pendingNewRows.filter(r => dbIds.has(r.id) && !renderedInboxIds.has(r.id));
            const pendingIds = new Set(pendingNewRows.map(r => r.id));
            const incomingIds = allItems
                .map(i => i.id)
                .filter(id => !knownInboxIds.has(id) && !renderedInboxIds.has(id) && !pendingIds.has(id));

            knownInboxIds = dbIds;

            const pageEl = document.getElementById('page-content');
            const isAtTop = !pageEl || pageEl.scrollTop <= INBOX_TOP_THRESHOLD;

            if (incomingIds.length) {
                const batchRes = await Devicals.api('/inbox/batch', {
                    method: 'POST',
                    body: { ids: incomingIds }
                });
                const incoming = batchRes?.messages || [];
                if (isAtTop) {
                    prependRowsToInboxDOM(incoming);
                    const newestTs = Math.max(...incoming.map(getRowTimestamp), Date.now());
                    markInboxChecked(newestTs);
                    updateInboxPendingBanner();
                    updateInboxBadge(0);
                } else {
                    removeInboxPlaceholders(listEl);
                    pendingNewRows = [...incoming, ...pendingNewRows].sort((a, b) => getRowTimestamp(b) - getRowTimestamp(a));
                    updateInboxPendingBanner();
                    updateInboxBadge(pendingNewRows.length);
                }
            } else if (!renderedInboxIds.size && !pendingNewRows.length) {
                listEl.innerHTML = '<span data-inbox-empty="1" style="color:var(--fg-muted); font-family:var(--font-ui); font-size:12px;">no messages yet.</span>';
                updateInboxPendingBanner();
                updateInboxBadge(0);
            } else {
                removeInboxPlaceholders(listEl);
                updateInboxPendingBanner();
                updateInboxBadge(pendingNewRows.length);
            }
            updateLoadMoreInboxBtn();
        } else {
            const keysRes = await Devicals.api('/inbox/keys');
            const allItems = keysRes?.items || [];
            const lastChecked = getInboxLastChecked();
            let unreadCount = 0;
            allItems.forEach(item => {
                if (getRowTimestamp(item) > lastChecked) unreadCount++;
            });
            updateInboxBadge(unreadCount);
        }
    } catch (e) {
        if (forceRender) {
            const listEl = document.getElementById('inbox-list');
            if (listEl) {
                listEl.innerHTML = `<span style="color:var(--destructive); font-family:var(--font-ui); font-size:12px;">failed to load messages: ${Devicals.escapeHTML(e.message)}</span>`;
            }
        }
    } finally {
        inboxPollInFlight = false;
        if (inboxQueuedPoll) {
            const nextForce = inboxQueuedForce;
            inboxQueuedPoll = false;
            inboxQueuedForce = false;
            pollInbox(nextForce);
        }
    }
}

window.loadMoreInboxMessages = async function () {
    if (!checkOwnerAccess()) return;
    const btn = document.getElementById('inbox-load-more-btn');
    const listEl = document.getElementById('inbox-list');
    if (!listEl) return;
    if (btn) {
        btn.disabled = true;
        btn.textContent = 'loading...';
    }
    try {
        const res = await Devicals.api(`/inbox?limit=${INBOX_PAGE_SIZE}&offset=${inboxLoadedCount}`);
        const rows = (res?.messages || []).filter(r => !renderedInboxIds.has(r.id));
        if (typeof res?.total === 'number') inboxTotalCount = res.total;
        if (rows.length) {
            const html = rows.map(r => {
                renderedInboxIds.add(r.id);
                knownInboxIds.add(r.id);
                return buildInboxCardHTML(r);
            }).join('');
            listEl.insertAdjacentHTML('beforeend', html);
            inboxLoadedCount = renderedInboxIds.size;
        }
    } catch (e) {}
    updateLoadMoreInboxBtn();
};

window.startInboxMonitor = function () {
    if (!isOwnerSilent()) return;
    bindInboxScrollWatcher();
    if (!inboxPollTimer) {
        inboxPollTimer = setInterval(() => {
            if (!document.hidden && isOwnerSilent()) {
                pollInbox(false);
            }
        }, INBOX_POLL_MS);
    }
    if (!isOnInboxRoute()) {
        pollInbox(false);
    }
};

window.stopInboxMonitor = function () {
    if (inboxPollTimer) {
        clearInterval(inboxPollTimer);
        inboxPollTimer = null;
    }
    inboxQueuedPoll = false;
    inboxQueuedForce = false;
    renderedInboxIds = new Set();
    knownInboxIds = new Set();
    pendingNewRows = [];
    inboxTotalCount = 0;
    inboxLoadedCount = 0;
    updateInboxBadge(0);
};

window.renderInboxPage = async function () {
    if (!checkOwnerAccess()) return;
    bindInboxScrollWatcher();
    renderedInboxIds = new Set();
    knownInboxIds = new Set();
    pendingNewRows = [];
    inboxTotalCount = 0;
    inboxLoadedCount = 0;
    const container = document.getElementById('page-content');
    container.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; margin-bottom:20px; padding-bottom:12px; border-bottom:1px dashed var(--border-bright);">
            <div>
                <div class="admin-section-title" style="margin:0; border:none; padding:0;">inbox</div>
            </div>
            <div style="display:flex; gap:8px;">
                <button type="button" class="ui-btn ui-btn-sm" style="width:auto; margin:0;" onclick="loadInboxMessages()">refresh</button>
                <button type="button" class="ui-btn ui-btn-sm ui-icon-del" style="width:auto; margin:0;" onclick="clearAllInboxMessages()">clear all</button>
            </div>
        </div>
        <div id="inbox-new-banner" class="inbox-new-banner" onclick="scrollToTopAndLoadInbox()"></div>
        <div id="inbox-list" class="flat-list-container">
            <span data-inbox-loading="1" style="color:var(--fg-muted); font-family:var(--font-ui); font-size:12px;">loading messages...</span>
        </div>
        <button type="button" id="inbox-load-more-btn" class="ui-btn" style="display:none; margin-top:16px;" onclick="loadMoreInboxMessages()">load more</button>
    `;
    const listEl = document.getElementById('inbox-list');
    if (listEl) {
        listEl.addEventListener('click', (e) => {
            const delBtn = e.target.closest('[data-del-inbox]');
            if (delBtn) deleteInboxMessage(delBtn.dataset.delInbox);
        });
    }
    await pollInbox(true);
    window.startInboxMonitor();
};

window.loadInboxMessages = async function () {
    if (!checkOwnerAccess()) return;
    await pollInbox(true);
};

window.deleteInboxMessage = async function (id) {
    if (!checkOwnerAccess()) return;
    if (!await window.guiConfirm('delete this message?', 'confirm deletion')) return;
    try {
        await Devicals.api(`/inbox/${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch (e) {
        if (window.guiAlert) window.guiAlert('failed to delete message: ' + Devicals.escapeHTML(e.message), 'error');
        return;
    }
    renderedInboxIds.delete(id);
    knownInboxIds.delete(id);
    inboxTotalCount = Math.max(0, inboxTotalCount - 1);
    inboxLoadedCount = renderedInboxIds.size;
    pendingNewRows = pendingNewRows.filter(r => r.id !== id);
    const card = document.querySelector(`[data-inbox-id="${CSS.escape(id)}"]`);
    if (card) card.remove();
    const listEl = document.getElementById('inbox-list');
    if (listEl && !renderedInboxIds.size && !pendingNewRows.length) {
        listEl.innerHTML = '<span data-inbox-empty="1" style="color:var(--fg-muted); font-family:var(--font-ui); font-size:12px;">no messages yet.</span>';
    }
    updateInboxPendingBanner();
    updateInboxBadge(pendingNewRows.length);
    updateLoadMoreInboxBtn();
};

window.clearAllInboxMessages = async function () {
    if (!checkOwnerAccess()) return;
    if (!await window.guiConfirm('permanently delete ALL inbox messages?', 'clear inbox')) return;
    try {
        await Devicals.api('/inbox', { method: 'DELETE' });
    } catch (e) {
        if (window.guiAlert) window.guiAlert('failed to clear inbox: ' + Devicals.escapeHTML(e.message), 'error');
        return;
    }
    renderedInboxIds = new Set();
    knownInboxIds = new Set();
    pendingNewRows = [];
    inboxTotalCount = 0;
    inboxLoadedCount = 0;
    const listEl = document.getElementById('inbox-list');
    if (listEl) {
        listEl.innerHTML = '<span data-inbox-empty="1" style="color:var(--fg-muted); font-family:var(--font-ui); font-size:12px;">no messages yet.</span>';
    }
    updateInboxPendingBanner();
    updateInboxBadge(0);
    updateLoadMoreInboxBtn();
};

document.addEventListener('visibilitychange', () => {
    if (!document.hidden && isOwnerSilent()) {
        pollInbox(false);
    }
});