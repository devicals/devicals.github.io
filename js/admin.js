let adminChatTimer = null;
let adminChatList = [];

function checkAdminAccess() {
    const ident = window.getUserIdentity ? window.getUserIdentity() : null;
    const isAdmin = ident ? ident.isAdmin : false;
    if (!isAdmin) {
        stopAdminChatPolling();
        const rawHash = (window.location.hash || '').substring(1).split('?')[0].replace(/\s+/g, '_');
        if (rawHash === 'admin') {
            window.location.hash = 'Index/Home';
        }
        const container = document.getElementById('page-content');
        if (container) container.innerHTML = '';
        const view = document.getElementById('admin-section-content');
        if (view) view.innerHTML = '';
        return false;
    }
    return true;
}

function stopAdminChatPolling() {
    if (adminChatTimer) {
        clearInterval(adminChatTimer);
        adminChatTimer = null;
    }
}
window.stopAdminChatPolling = stopAdminChatPolling;

function getAdminTabs() {
    return [
        { key: 'users', label: 'users' },
        { key: 'anns', label: 'announcements' },
        { key: 'codes', label: 'share codes' },
        { key: 'chat', label: 'admin chat', align: 'right' }
    ];
}

window.renderAdminPage = async function () {
    if (!checkAdminAccess()) return;
    stopAdminChatPolling();
    const container = document.getElementById('page-content');
    container.innerHTML = `
        <div class="admin-section-title" style="margin-bottom:8px; border-bottom:none; padding-bottom:0;">admin dashboard</div>
        <div class="admin-tab-bar" id="admin-tab-bar"></div>
        <div id="admin-section-content"></div>
    `;
    renderAdminTabBar('users');
    renderAdminSection('users');
};

function renderAdminTabBar(active) {
    if (!checkAdminAccess()) return;
    const bar = document.getElementById('admin-tab-bar');
    if (!bar) return;
    bar.innerHTML = getAdminTabs().map(t => `
        <button type="button" class="admin-tab-btn ${t.key === active ? 'active' : ''}" style="${t.align === 'right' ? 'margin-left:auto;' : ''}" data-admin-tab="${t.key}">${t.label}</button>
    `).join('');
    bar.querySelectorAll('[data-admin-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
            const key = btn.dataset.adminTab;
            renderAdminTabBar(key);
            renderAdminSection(key);
        });
    });
}

window.renderAdminSection = async function (section) {
    if (!checkAdminAccess()) return;
    stopAdminChatPolling();
    const view = document.getElementById('admin-section-content');
    if (!view) return;
    view.innerHTML = '<span style="color:var(--fg-muted);">loading...</span>';

    if (section === 'codes') {
        view.innerHTML = `
            <div class="admin-section-title">manage tier list share codes</div>
            <div id="admin-codes-list" class="flat-list-container">loading...</div>
        `;
        loadAdminShareCodes();
    } else if (section === 'chat') {
        view.innerHTML = `
            <div class="admin-section-title">admin chat</div>
            <div class="admin-card" style="display:flex; flex-direction:column; height: 500px; padding:0; overflow:hidden;">
                <div id="admin-chat-messages" style="flex:1; overflow-y:auto; padding:20px; display:flex; flex-direction:column; gap:12px; border-bottom:1px solid var(--border);">
                    <span style="color:var(--fg-muted);">loading chat...</span>
                </div>
                <div style="padding:15px; background:var(--bg-main); display:flex; gap:10px;">
                    <input type="text" id="admin-chat-input" class="ui-input" style="margin:0; flex:1;" placeholder="message admins...">
                    <button type="button" id="admin-chat-send-btn" class="ui-btn" style="width:auto; margin:0;">send</button>
                </div>
            </div>
        `;
        const chatInput = document.getElementById('admin-chat-input');
        const chatBtn = document.getElementById('admin-chat-send-btn');
        if (chatInput) chatInput.addEventListener('keydown', e => { if (e.key === 'Enter') sendAdminChat(); });
        if (chatBtn) chatBtn.addEventListener('click', sendAdminChat);

        await loadAdminChat();
        adminChatTimer = setInterval(() => {
            if (!document.hidden && document.getElementById('admin-chat-messages') && checkAdminAccess()) {
                loadAdminChat(true);
            }
        }, 5000);
    } else if (section === 'users') {
        try {
            const res = await Devicals.api('/admin/users');
            const users = res?.users || [];
            const active = users.filter(u => !u.is_banned);
            const banned = users.filter(u => u.is_banned);

            const renderRow = (u) => {
                const isTargetOwner = u.is_owner === true || u.username?.toLowerCase() === 'error dev';
                const canWarnThisUser = window.isOwner || (!isTargetOwner && !u.is_admin);
                return `
                    <div class="admin-user-card">
                        <div class="admin-user-card-header">
                            <div>
                                <strong style="color:var(--accent); font-size:16px;">${Devicals.escapeHTML(u.username || 'unnamed')}</strong>
                                <span style="color:var(--fg-muted); margin-left:8px;">(ID: ${Devicals.escapeHTML(u.id)})</span>
                                ${isTargetOwner ? '<span class="user-tag admin" style="border-color:var(--accent); color:var(--accent);">error dev</span>' : (u.is_admin ? '<span class="user-tag admin">admin</span>' : '')}
                                ${u.is_banned ? '<span class="user-tag banned">banned</span>' : ''}
                                ${u.warning_count ? `<span class="user-tag" style="border-color:var(--destructive); color:var(--destructive);">${u.warning_count} warning${u.warning_count > 1 ? 's' : ''}</span>` : ''}
                            </div>
                        </div>
                        <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:16px;">
                            ${canWarnThisUser ? `<button type="button" class="ui-btn warn-user-btn" style="width:auto; margin:0;" data-userid="${Devicals.escapeHTML(u.id)}" data-username="${Devicals.escapeHTML(u.username || 'unnamed')}">warn</button>` : ''}
                            ${u.warning_count ? `<button type="button" class="ui-btn view-warnings-btn" style="width:auto; margin:0;" data-userid="${Devicals.escapeHTML(u.id)}">view record</button>` : ''}
                            ${window.isOwner && !isTargetOwner ? `
                                <button type="button" class="ui-btn user-action-btn" style="width:auto; margin:0;" data-userid="${Devicals.escapeHTML(u.id)}" data-action="${u.is_admin ? 'demote' : 'promote'}">${u.is_admin ? 'demote' : 'make admin'}</button>
                                ${u.is_banned
                                    ? `<button type="button" class="ui-btn user-action-btn" style="width:auto; margin:0;" data-userid="${Devicals.escapeHTML(u.id)}" data-action="unban">unban</button>`
                                    : `<button type="button" class="ui-btn user-action-btn" style="width:auto; margin:0; border-color:var(--destructive); color:var(--destructive);" data-userid="${Devicals.escapeHTML(u.id)}" data-action="ban">ban</button>`
                                }
                            ` : ''}
                        </div>
                    </div>
                `;
            };

            view.innerHTML = `
                ${!window.isOwner ? '<div class="admin-only-note">promoting, demoting, banning users, and warning other admins/owners is restricted to error dev.</div>' : ''}
                <div class="admin-section-title">active users (${active.length})</div>
                ${active.map(renderRow).join('') || '<p style="color:var(--fg-muted); font-size:13px;">no active users.</p>'}
                <div class="admin-section-title" style="margin-top:40px;">banned users (${banned.length})</div>
                ${banned.map(renderRow).join('') || '<p style="color:var(--fg-muted); font-size:13px;">no banned users.</p>'}
            `;

            view.querySelectorAll('.warn-user-btn').forEach(btn => {
                btn.addEventListener('click', () => adminWarnUser(btn.dataset.userid, btn.dataset.username));
            });
            view.querySelectorAll('.view-warnings-btn').forEach(btn => {
                btn.addEventListener('click', () => adminViewWarnings(btn.dataset.userid));
            });
            view.querySelectorAll('.user-action-btn').forEach(btn => {
                btn.addEventListener('click', () => adminUserAction(btn.dataset.userid, btn.dataset.action));
            });
        } catch (e) {
            view.innerHTML = `<p style="color:var(--destructive)">error fetching users: ${Devicals.escapeHTML(e.message)}</p>`;
        }
    } else if (section === 'anns') {
        view.innerHTML = `
            <div class="admin-section-title">announcements</div>
            <div class="admin-card" style="margin-bottom:40px;">
                <textarea id="admin-ann-text" class="ui-input" rows="4" placeholder="new announcement text..." style="margin-bottom:12px;"></textarea>
                <button type="button" id="admin-ann-post-btn" class="ui-btn" style="width:auto;">post announcement</button>
            </div>
            <div id="admin-ann-list" class="flat-list-container">loading...</div>
        `;
        const annTextarea = document.getElementById('admin-ann-text');
        if (annTextarea && window.Devicals && window.Devicals.enhanceMarkdownEditor) {
            window.Devicals.enhanceMarkdownEditor(annTextarea);
        }
        const postBtn = document.getElementById('admin-ann-post-btn');
        if (postBtn) postBtn.addEventListener('click', postAdminAnnouncement);
        loadAdminAnnouncements();
    }
};

async function loadAdminShareCodes() {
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

window.loadAdminChat = async function (silent = false) {
    if (!checkAdminAccess()) return;
    try {
        const res = await Devicals.api('/admin/chat');
        const nextList = res?.messages || [];
        if (silent && nextList.length === adminChatList.length &&
            (!nextList.length || nextList[nextList.length - 1].id === adminChatList[adminChatList.length - 1]?.id)) {
            return;
        }
        renderAdminChatMessages(nextList);
    } catch (e) {
        if (!silent) {
            const el = document.getElementById('admin-chat-messages');
            if (el) el.innerHTML = `<span style="color:var(--destructive);">failed to load chat: ${Devicals.escapeHTML(e.message)}</span>`;
        }
    }
};

window.renderAdminChatMessages = function (messages) {
    if (!checkAdminAccess()) return;
    adminChatList = messages;
    const container = document.getElementById('admin-chat-messages');
    if (!container) return;
    if (!messages || messages.length === 0) {
        container.innerHTML = '<span style="color:var(--fg-muted); font-style:italic;">no messages yet.</span>';
        return;
    }
    const ident = window.getUserIdentity();
    const myId = ident?.user?.id;
    container.innerHTML = messages.map(m => {
        const isMe = m.author_id && String(m.author_id) === String(myId);
        const authorColor = m.is_owner ? 'var(--accent)' : 'var(--fg-muted)';
        const ts = m.created_at || m.timestamp;
        return `
            <div style="display:flex; flex-direction:column; align-items:${isMe ? 'flex-end' : 'flex-start'};">
                <div style="font-size:10px; color:${authorColor}; margin-bottom:4px; letter-spacing:0.5px;">${Devicals.escapeHTML(m.author_name)} ${m.is_owner ? '(error dev)' : ''} &middot; ${ts ? new Date(ts).toLocaleTimeString() : ''}</div>
                <div style="background:${isMe ? 'var(--accent)' : 'var(--bg-hover)'}; color:${isMe ? 'var(--bg-main)' : 'var(--fg-main)'}; padding:8px 12px; border:1px solid ${isMe ? 'var(--accent)' : 'var(--border)'}; max-width:80%; font-size:13px; line-height:1.4;">
                    ${Devicals.escapeHTML(m.message)}
                </div>
            </div>
        `;
    }).join('');
    container.scrollTop = container.scrollHeight;
};

window.sendAdminChat = async function () {
    if (!checkAdminAccess()) return;
    const input = document.getElementById('admin-chat-input');
    const text = input.value.trim();
    if (!text) return;
    input.value = '';

    try {
        await Devicals.api('/admin/chat', {
            method: 'POST',
            body: { message: text }
        });
        await loadAdminChat();
    } catch (e) {
        guiAlert(Devicals.escapeHTML(e.message || 'failed to send message.'), 'error');
    }
};

window.adminUserAction = async (id, action) => {
    if (!window.isOwner) return;
    try {
        await Devicals.api(`/admin/users/${encodeURIComponent(id)}/action`, {
            method: 'POST',
            body: { action }
        });
        renderAdminSection('users');
    } catch (e) {
        guiAlert(Devicals.escapeHTML(e.message || 'action failed.'), 'error');
    }
};

window.adminWarnUser = async function (userId, username) {
    if (!checkAdminAccess()) return;
    const result = await window.guiForm([
        { key: 'message', label: `warning message for ${username || 'this user'}`, type: 'textarea', rows: 4, placeholder: 'explain why this user is being warned...' }
    ], 'issue warning');
    if (!result || !result.message || !result.message.trim()) return;

    try {
        await Devicals.api(`/admin/users/${encodeURIComponent(userId)}/warn`, {
            method: 'POST',
            body: { message: result.message.trim() }
        });
        guiAlert('warning issued.', 'done');
        renderAdminSection('users');
    } catch (e) {
        guiAlert(Devicals.escapeHTML(e.message || 'failed to issue warning.'), 'error');
    }
};

window.adminViewWarnings = async function (userId) {
    if (!checkAdminAccess()) return;
    try {
        const res = await Devicals.api(`/admin/users/${encodeURIComponent(userId)}/warnings`);
        const data = res?.warnings || [];
        if (!data.length) {
            guiAlert('no warnings on record.', 'warning record');
            return;
        }

        let html = '<div style="max-height:300px; overflow-y:auto; display:flex; flex-direction:column; gap:10px;">';
        data.forEach(w => {
            html += `
                <div style="background:var(--bg-main); border:1px solid var(--border); padding:10px; font-size:12px; display:flex; justify-content:space-between; align-items:flex-start;">
                    <div>
                        <div style="color:var(--fg-muted); margin-bottom:4px;">${new Date(w.created_at).toLocaleString()} - by ${Devicals.escapeHTML(w.issued_by_name || 'admin')}</div>
                        <div>${Devicals.escapeHTML(w.message)}</div>
                    </div>
                    ${window.isOwner ? `<button type="button" class="ui-btn ui-btn-xs ui-icon-btn ui-icon-del" style="width:auto; margin:0;" title="delete" aria-label="delete" data-del-warn="${Devicals.escapeHTML(String(w.id))}">${Devicals.icons.del(11)}</button>` : ''}
                </div>
            `;
        });
        html += '</div>';
        if (window.isOwner) {
            html += `<button type="button" class="ui-btn" id="clear-all-warns-btn" style="margin-top:15px; border-color:var(--destructive); color:var(--destructive);">clear all warnings</button>`;
        }

        const modal = document.getElementById('gui-modal');
        document.getElementById('gui-title').textContent = 'warning record';
        const msgBox = document.getElementById('gui-msg');
        if (msgBox) {
            msgBox.innerHTML = html;
            msgBox.style.whiteSpace = 'normal';
            msgBox.querySelectorAll('[data-del-warn]').forEach(btn => {
                btn.addEventListener('click', () => adminDeleteWarning(btn.dataset.delWarn, userId));
            });
            const clearBtn = msgBox.querySelector('#clear-all-warns-btn');
            if (clearBtn) clearBtn.addEventListener('click', () => adminClearAllWarnings(userId));
        }
        modal.style.display = 'flex';
    } catch (e) {
        guiAlert(Devicals.escapeHTML(e.message || 'failed to load warnings.'), 'error');
    }
};

window.adminDeleteWarning = async function (warningId, userId) {
    if (!window.isOwner) return;
    try {
        await Devicals.api(`/admin/warnings/${encodeURIComponent(warningId)}`, { method: 'DELETE' });
        adminViewWarnings(userId);
        renderAdminSection('users');
    } catch (e) {}
};

window.adminClearAllWarnings = async function (userId) {
    if (!window.isOwner) return;
    try {
        await Devicals.api(`/admin/users/${encodeURIComponent(userId)}/warnings`, { method: 'DELETE' });
        window.closeGuiModal();
        renderAdminSection('users');
    } catch (e) {}
};

async function loadAdminAnnouncements() {
    if (!checkAdminAccess()) return;
    const list = document.getElementById('admin-ann-list');
    if (!list) return;
    try {
        const res = await Devicals.api('/announcements', { token: null });
        const anns = res?.announcements || [];
        if (anns.length > 0) {
            list.innerHTML = anns.map(a => `
                <div class="admin-card admin-card-row">
                    <span style="font-size:14px; line-height:1.6;">${Devicals.escapeHTML(a.content)}</span>
                    <button type="button" class="ui-btn ui-btn-sm ui-icon-btn ui-icon-del" style="width:auto; margin:0;" title="delete" aria-label="delete" data-del-ann="${Devicals.escapeHTML(String(a.id))}">${Devicals.icons.del(13)}</button>
                </div>
            `).join('');
            list.querySelectorAll('[data-del-ann]').forEach(btn => {
                btn.addEventListener('click', () => deleteAdminAnn(btn.dataset.delAnn));
            });
        } else {
            list.innerHTML = '<span style="color:var(--fg-muted);">no active announcements.</span>';
        }
    } catch (e) {
        list.innerHTML = '<span style="color:var(--destructive);">failed to load announcements.</span>';
    }
}

window.postAdminAnnouncement = async () => {
    if (!checkAdminAccess()) return;
    const input = document.getElementById('admin-ann-text');
    const text = input.value.trim();
    if (!text) return;
    try {
        await Devicals.api('/announcements', {
            method: 'POST',
            body: { content: text }
        });
        input.value = '';
        loadAdminAnnouncements();
    } catch (e) {
        guiAlert(Devicals.escapeHTML(e.message || 'failed to post announcement.'), 'error');
    }
};

window.deleteAdminAnn = async (id) => {
    if (!checkAdminAccess()) return;
    try {
        await Devicals.api(`/announcements/${encodeURIComponent(id)}`, { method: 'DELETE' });
        loadAdminAnnouncements();
    } catch (e) {}
};