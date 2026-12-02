const INBOX_LAST_CHECKED_KEY = 'inbox_last_checked_ts';
const INBOX_POLL_MS = 15000;
const INBOX_TOP_THRESHOLD = 40;

let inboxPollTimer = null;
let inboxRealtimeChannel = null;
let inboxPollInFlight = false;
let inboxQueuedPoll = false;
let inboxQueuedForce = false;
let renderedInboxKeys = new Set();
let pendingNewRows = [];
let inboxScrollBound = false;

function isOwnerSilent() {
    let ident = null;
    if (window.getUserIdentity) {
        ident = window.getUserIdentity();
    } else if (window.parent && window.parent.getUserIdentity) {
        ident = window.parent.getUserIdentity();
    }
    return ident ? !!ident.isOwner : (window.isOwner === true);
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

function parseRowData(row) {
    let d = row && row.data;
    if (typeof d === 'string') {
        try { d = JSON.parse(d); } catch (e) { d = {}; }
    }
    return d && typeof d === 'object' ? d : {};
}

function extractKeyTimestamp(key) {
    const m = String(key || '').match(/^anon_msg_(\d{10,})_/);
    return m ? Number(m[1]) : 0;
}

function getRowTimestamp(row) {
    const msg = parseRowData(row);
    const dataTs = new Date(msg.created_at || 0).getTime();
    if (Number.isFinite(dataTs) && dataTs > 0) return dataTs;
    return extractKeyTimestamp(row?.key);
}

function getInboxLastChecked() {
    const localTs = Number(localStorage.getItem(INBOX_LAST_CHECKED_KEY) || 0);
    const profileTs = Number((typeof currentProfile !== 'undefined' && currentProfile?.settings?.inbox_last_checked) || 0);
    return Math.max(Number.isFinite(localTs) ? localTs : 0, Number.isFinite(profileTs) ? profileTs : 0);
}

function markInboxChecked(ts) {
    const prev = getInboxLastChecked();
    const safeTs = Math.min(Number(ts) || Date.now(), Date.now() + 60000);
    if (safeTs <= prev) return;
    localStorage.setItem(INBOX_LAST_CHECKED_KEY, String(safeTs));
    if (typeof currentProfile !== 'undefined' && currentProfile) {
        currentProfile.settings = { ...(currentProfile.settings || {}), inbox_last_checked: safeTs };
        if (typeof currentUser !== 'undefined' && currentUser) {
            currentUser.settings = currentProfile.settings;
        }
        if (typeof window.syncSettingsToServer === 'function') {
            window.syncSettingsToServer();
        }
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

function removeInboxPlaceholders(listEl) {
    if (!listEl) return;
    listEl.querySelectorAll('[data-inbox-empty], [data-inbox-loading]').forEach(el => el.remove());
}

function buildInboxCardHTML(row) {
    const msg = parseRowData(row);
    const hasName = !!(msg.author_name && String(msg.author_name).trim());
    const senderDisplay = hasName ? window.escapeAttr(String(msg.author_name).trim()) : 'anonymous';
    const senderBadge = hasName
        ? (msg.is_logged_in ? '<span class="user-tag admin">account</span>' : '<span class="user-tag">guest</span>')
        : '<span class="user-tag">anon</span>';
    const dateStr = msg.created_at ? new Date(msg.created_at).toLocaleString() : 'unknown date';
    const textHtml = msg.message
        ? `<div class="inbox-preserve-case" style="font-size:14px; line-height:1.7; color:var(--fg-main); white-space:pre-wrap; word-break:break-word; margin-top:10px;">${window.escapeAttr(msg.message)}</div>`
        : '';

    const imgRegex = /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i;
    const isValidDrawing = typeof msg.drawing === 'string' && imgRegex.test(msg.drawing);
    const drawingHtml = isValidDrawing
        ? `<div style="margin-top:12px;"><img src="${msg.drawing}" alt="drawing" style="max-width:100%; max-height:360px; border:1px solid var(--border); background:#1c1b18; display:block;"></div>`
        : '';

    const validImages = Array.isArray(msg.images)
        ? msg.images.filter(src => typeof src === 'string' && imgRegex.test(src))
        : [];
    const imagesHtml = validImages.length
        ? `<div style="margin-top:12px; display:flex; flex-direction:column; gap:10px;">${validImages.map(src => `<img src="${src}" alt="image" style="max-width:100%; max-height:420px; border:1px solid var(--border); background:var(--bg-sunken); display:block;">`).join('')}</div>`
        : '';

    return `
        <div class="admin-card" id="inbox-item-${window.escapeAttr(row.key)}" data-inbox-key="${window.escapeAttr(row.key)}">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px;">
                <div>
                    <strong class="inbox-preserve-case" style="color:${hasName ? 'var(--accent)' : 'var(--fg-muted)'}; font-family:var(--font-ui); font-size:13px;">${senderDisplay}</strong>
                    ${senderBadge}
                    <div style="font-family:var(--font-ui); font-size:11px; color:var(--fg-muted); margin-top:4px;">${window.escapeAttr(dateStr)}</div>
                </div>
                <button class="ui-btn ui-btn-sm ui-icon-btn ui-icon-del" style="width:auto; margin:0;" title="delete" aria-label="delete" onclick="deleteInboxMessage('${window.escapeAttr(row.key)}')">
                    <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2.5 4h11M6 4V2.5h4V4M4.5 4l.7 9.5h5.6l.7-9.5"/></svg>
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
        renderedInboxKeys.add(r.key);
        return buildInboxCardHTML(r);
    }).join('');
    listEl.insertAdjacentHTML('afterbegin', fragmentHtml);
}

function flushPendingInboxMessages() {
    if (!pendingNewRows.length || !isOnInboxRoute()) return;
    const toInsert = pendingNewRows.filter(r => !renderedInboxKeys.has(r.key));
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

async function fetchInboxKeysOnly() {
    const { data, error } = await supabaseClient
        .from('site_content')
        .select('key')
        .like('key', 'anon_msg_%');
    if (error) throw error;
    return (data || []).map(r => r.key);
}

async function fetchInboxRowsByKeys(keys) {
    if (!keys || !keys.length) return [];
    const results = [];
    for (let i = 0; i < keys.length; i += 50) {
        const chunk = keys.slice(i, i + 50);
        const { data, error } = await supabaseClient
            .from('site_content')
            .select('*')
            .in('key', chunk);
        if (error) throw error;
        if (Array.isArray(data)) results.push(...data);
    }
    return results.sort((a, b) => getRowTimestamp(b) - getRowTimestamp(a));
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
                const { data, error } = await supabaseClient
                    .from('site_content')
                    .select('*')
                    .like('key', 'anon_msg_%');
                if (error) throw error;
                const sorted = (data || []).sort((a, b) => getRowTimestamp(b) - getRowTimestamp(a));

                renderedInboxKeys = new Set();
                pendingNewRows = [];
                if (!sorted.length) {
                    listEl.innerHTML = '<span data-inbox-empty="1" style="color:var(--fg-muted); font-family:var(--font-ui); font-size:12px;">no messages yet.</span>';
                } else {
                    sorted.forEach(r => renderedInboxKeys.add(r.key));
                    listEl.innerHTML = sorted.map(buildInboxCardHTML).join('');
                }
                const lastChecked = getInboxLastChecked();
                if (sorted.some(r => getRowTimestamp(r) > lastChecked)) {
                    const newestTs = Math.max(getRowTimestamp(sorted[0]), Date.now());
                    markInboxChecked(newestTs);
                }
                updateInboxPendingBanner();
                updateInboxBadge(0);
                return;
            }

            const allKeys = await fetchInboxKeysOnly();
            const dbKeys = new Set(allKeys);
            const pageEl = document.getElementById('page-content');
            const isAtTop = !pageEl || pageEl.scrollTop <= INBOX_TOP_THRESHOLD;

            Array.from(renderedInboxKeys).forEach(k => {
                if (!dbKeys.has(k)) {
                    renderedInboxKeys.delete(k);
                    const card = listEl.querySelector(`[data-inbox-key="${CSS.escape(k)}"]`);
                    if (card) card.remove();
                }
            });

            pendingNewRows = pendingNewRows.filter(r => dbKeys.has(r.key) && !renderedInboxKeys.has(r.key));
            const pendingKeys = new Set(pendingNewRows.map(r => r.key));
            const incomingKeys = allKeys.filter(k => !renderedInboxKeys.has(k) && !pendingKeys.has(k));

            if (incomingKeys.length) {
                const incoming = await fetchInboxRowsByKeys(incomingKeys);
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
            } else if (!renderedInboxKeys.size && !pendingNewRows.length) {
                listEl.innerHTML = '<span data-inbox-empty="1" style="color:var(--fg-muted); font-family:var(--font-ui); font-size:12px;">no messages yet.</span>';
                updateInboxPendingBanner();
                updateInboxBadge(0);
            } else {
                removeInboxPlaceholders(listEl);
                updateInboxPendingBanner();
                updateInboxBadge(pendingNewRows.length);
            }
        } else {
            const allKeys = await fetchInboxKeysOnly();
            const lastChecked = getInboxLastChecked();
            let unreadCount = 0;
            const legacyKeys = [];

            allKeys.forEach(k => {
                const ts = extractKeyTimestamp(k);
                if (ts > 0) {
                    if (ts > lastChecked) unreadCount++;
                } else {
                    legacyKeys.push(k);
                }
            });

            if (legacyKeys.length) {
                const legacyRows = await fetchInboxRowsByKeys(legacyKeys);
                legacyRows.forEach(r => {
                    if (getRowTimestamp(r) > lastChecked) unreadCount++;
                });
            }

            updateInboxBadge(unreadCount);
        }
    } catch (e) {
        if (forceRender) {
            const listEl = document.getElementById('inbox-list');
            if (listEl) {
                listEl.innerHTML = `<span style="color:var(--destructive); font-family:var(--font-ui); font-size:12px;">failed to load messages: ${window.escapeAttr(e.message)}</span>`;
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
    if (!inboxRealtimeChannel && typeof supabaseClient !== 'undefined') {
        inboxRealtimeChannel = supabaseClient.channel('inbox-anon-realtime')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'site_content' }, (payload) => {
                const k = payload?.new?.key || payload?.old?.key || '';
                if (k.startsWith('anon_msg_') && isOwnerSilent()) {
                    pollInbox(false);
                }
            })
            .subscribe();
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
    if (inboxRealtimeChannel && typeof supabaseClient !== 'undefined') {
        supabaseClient.removeChannel(inboxRealtimeChannel);
        inboxRealtimeChannel = null;
    }
    inboxQueuedPoll = false;
    inboxQueuedForce = false;
    renderedInboxKeys = new Set();
    pendingNewRows = [];
    updateInboxBadge(0);
};

window.renderInboxPage = async function () {
    if (!checkOwnerAccess()) return;
    bindInboxScrollWatcher();
    renderedInboxKeys = new Set();
    pendingNewRows = [];
    const container = document.getElementById('page-content');
    container.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; margin-bottom:20px; padding-bottom:12px; border-bottom:1px dashed var(--border-bright);">
            <div>
                <div class="admin-section-title" style="margin:0; border:none; padding:0;">inbox</div>
            </div>
            <div style="display:flex; gap:8px;">
                <button class="ui-btn ui-btn-sm" style="width:auto; margin:0;" onclick="loadInboxMessages()">refresh</button>
                <button class="ui-btn ui-btn-sm ui-icon-del" style="width:auto; margin:0;" onclick="clearAllInboxMessages()">clear all</button>
            </div>
        </div>
        <div id="inbox-new-banner" class="inbox-new-banner" onclick="scrollToTopAndLoadInbox()"></div>
        <div id="inbox-list" class="flat-list-container">
            <span data-inbox-loading="1" style="color:var(--fg-muted); font-family:var(--font-ui); font-size:12px;">loading messages...</span>
        </div>
    `;
    await pollInbox(true);
    window.startInboxMonitor();
};

window.loadInboxMessages = async function () {
    if (!checkOwnerAccess()) return;
    await pollInbox(true);
};

window.deleteInboxMessage = async function (key) {
    if (!checkOwnerAccess()) return;
    if (!await window.guiConfirm('delete this message?', 'confirm deletion')) return;
    const { error } = await supabaseClient.from('site_content').delete().eq('key', key);
    if (error) {
        if (window.guiAlert) window.guiAlert('failed to delete message: ' + window.escapeAttr(error.message), 'error');
        return;
    }
    renderedInboxKeys.delete(key);
    pendingNewRows = pendingNewRows.filter(r => r.key !== key);
    const card = document.querySelector(`[data-inbox-key="${CSS.escape(key)}"]`);
    if (card) card.remove();
    const listEl = document.getElementById('inbox-list');
    if (listEl && !renderedInboxKeys.size && !pendingNewRows.length) {
        listEl.innerHTML = '<span data-inbox-empty="1" style="color:var(--fg-muted); font-family:var(--font-ui); font-size:12px;">no messages yet.</span>';
    }
    updateInboxPendingBanner();
    updateInboxBadge(pendingNewRows.length);
};

window.clearAllInboxMessages = async function () {
    if (!checkOwnerAccess()) return;
    if (!await window.guiConfirm('permanently delete ALL inbox messages?', 'clear inbox')) return;
    const { error } = await supabaseClient.from('site_content').delete().like('key', 'anon_msg_%');
    if (error) {
        if (window.guiAlert) window.guiAlert('failed to clear inbox: ' + window.escapeAttr(error.message), 'error');
        return;
    }
    renderedInboxKeys = new Set();
    pendingNewRows = [];
    const listEl = document.getElementById('inbox-list');
    if (listEl) {
        listEl.innerHTML = '<span data-inbox-empty="1" style="color:var(--fg-muted); font-family:var(--font-ui); font-size:12px;">no messages yet.</span>';
    }
    updateInboxPendingBanner();
    updateInboxBadge(0);
};

document.addEventListener('visibilitychange', () => {
    if (!document.hidden && isOwnerSilent()) {
        pollInbox(false);
    }
});

if (isOwnerSilent()) {
    window.startInboxMonitor();
}