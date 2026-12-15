/* Jeroid Angels — clickable demo. Vanilla JS, hash routing, state in localStorage. */
(function () {
  'use strict';
  const { seed, initials, DAY, HOUR } = window.JA_DATA;
  const KEY = 'ja-demo-state-v5';
  const SKEY = 'ja-demo-session';

  // ---------------------------------------------------------------- state
  let db = load();
  let session = JSON.parse(localStorage.getItem(SKEY) || 'null');
  const ui = {
    aTasksTab: 'all', aTasksType: 'all', annTab: 'all', lbTab: 'all', supTab: 'open', supSel: null, supType: 'question',
    ovRange: '12w', revTab: 'pending', revType: 'all', revSel: null, revPage: 0,
    ambTab: 'all', ambQ: '', ambCampus: 'all', ambPage: 0, tkTab: 'open', tkType: 'all', tkSel: null,
    anRange: 12, tasksTab: 'published', composeSchedule: false, compose: null, taskForm: null, supForm: null,
    bellOpen: false, navOpen: false, searchQ: '',
  };

  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.version === 3) return s; } catch (e) { /* fall through */ }
    const s = seed(); persist(s); return s;
  }
  function persist(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); }
    catch (e) { setTimeout(() => toast('Browser storage is full. Remove some uploads or reset the demo.', 'err'), 0); }
  }
  function save() { persist(db); }
  function setSession(s) { session = s; if (s) localStorage.setItem(SKEY, JSON.stringify(s)); else localStorage.removeItem(SKEY); }

  // ---------------------------------------------------------------- utils
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ic = (n, extra = '') => `<i class="ph ph-${n}${extra ? ' ' + extra : ''}" aria-hidden="true"></i>`;
  const nf = new Intl.NumberFormat('en-GB');
  const n = x => nf.format(Math.round(x));
  const signupsCount = () => db.referrals.filter(r => r.status !== 'rejected').length;
  const pct = x => Math.round(x * 100) + '%';
  const uid = p => p + '_' + Math.random().toString(36).slice(2, 9);
  const nowIso = () => new Date().toISOString();
  const T = iso => Date.parse(iso);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  const fD = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const fDL = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const fDY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const fT = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true });
  const fDM = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
  function dayDiff(t) { const a = new Date(); a.setHours(0, 0, 0, 0); const b = new Date(t); b.setHours(0, 0, 0, 0); return Math.round((b - a) / DAY); }
  function when(iso) {
    if (!iso) return '';
    const t = T(iso), d = dayDiff(t);
    if (d === 0) return 'Today, ' + fT.format(t);
    if (d === -1) return 'Yesterday';
    if (d > -7 && d < 0) return fD.format(t);
    return fD.format(t);
  }
  function ago(iso) {
    const s = (Date.now() - T(iso)) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    const d = Math.floor(s / 86400); return d === 1 ? '1 day ago' : d + ' days ago';
  }
  function age(iso) {
    const s = (Date.now() - T(iso)) / 1000;
    if (s < 3600) return Math.max(1, Math.floor(s / 60)) + ' min';
    if (s < 86400) { const h = Math.floor(s / 3600); return h + (h === 1 ? ' hour' : ' hours'); }
    const d = Math.floor(s / 86400); return d + (d === 1 ? ' day' : ' days');
  }
  function lastActive(iso) {
    if (!iso) return 'Never';
    const d = -dayDiff(T(iso));
    if (d <= 0) return 'Today';
    if (d === 1) return 'Yesterday';
    return d + ' days ago';
  }
  function greeting() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }
  function plural(k, one, many) { return k === 1 ? one : (many || one + 's'); }

  // ---------------------------------------------------------------- selectors
  const P = id => db.profiles.find(p => p.id === id);
  const TK = id => db.tasks.find(t => t.id === id);
  const C = id => db.campuses.find(c => c.id === id);
  const me = () => P(session && session.userId);
  const ambassadorsAll = () => db.profiles.filter(p => p.role === 'ambassador');
  const ambassadorsActive = () => db.profiles.filter(p => p.role === 'ambassador' && p.status === 'active');
  const admins = () => db.profiles.filter(p => p.role === 'admin');
  const pointsOf = pid => db.ledger.reduce((s, l) => l.ambassador_id === pid ? s + l.delta : s, 0);
  function tierOf(pts) { const t = db.config.tiers; let cur = t[0]; t.forEach(x => { if (pts >= x.min) cur = x; }); const next = t[t.indexOf(cur) + 1] || null; return { cur, next }; }
  function isOverdue(a) { const t = TK(a.task_id); return (a.status === 'assigned' || a.status === 'redo_requested') && t.status === 'published' && T(t.due_at) < Date.now(); }
  function completion(pid) {
    const mine = db.assignments.filter(a => a.ambassador_id === pid);
    let done = 0, decided = 0;
    mine.forEach(a => {
      const t = TK(a.task_id);
      if (a.status === 'approved') { done++; decided++; }
      else if (a.status === 'rejected') decided++;
      else if ((a.status === 'assigned' || a.status === 'redo_requested') && T(t.due_at) < Date.now()) decided++;
    });
    return decided ? done / decided : 0;
  }
  function activityState(p) {
    if (p.status === 'pending') return 'pending';
    if (p.status === 'inactive') return 'deactivated';
    const idle = p.last_active_at ? (Date.now() - T(p.last_active_at)) / DAY : 999;
    if (idle >= db.config.inactiveDays) return 'inactive';
    if (idle >= db.config.slowingDays && completion(p.id) < db.config.slowingRate) return 'slowing';
    return 'active';
  }
  function idleDays(p) { return p.last_active_at ? Math.floor((Date.now() - T(p.last_active_at)) / DAY) : null; }
  function standings(campus) {
    const list = ambassadorsActive().map(p => ({ p, pts: pointsOf(p.id), comp: completion(p.id), refs: refCount(p.id) }));
    list.sort((a, b) => b.pts - a.pts || b.comp - a.comp);
    list.forEach((x, i) => { x.rank = i + 1; });
    return campus ? list.filter(x => x.p.campus_id === campus) : list;
  }
  const rankOf = pid => { const s = standings().find(x => x.p.id === pid); return s ? s.rank : null; };
  const refCount = pid => db.referrals.filter(r => r.ambassador_id === pid && r.status !== 'rejected').length;
  const refsOf = pid => db.referrals.filter(r => r.ambassador_id === pid);
  function referralProgress(a) {
    const t = TK(a.task_id);
    const k = db.referrals.filter(r => r.ambassador_id === a.ambassador_id && r.status === 'verified' && T(r.signed_up_at) > T(a.created_at)).length;
    return { done: Math.min(k, t.target_count || 0), target: t.target_count || 0 };
  }
  const subsOf = aid => db.submissions.filter(s => s.assignment_id === aid).sort((a, b) => a.version - b.version);
  const lastSub = aid => { const s = subsOf(aid); return s[s.length - 1]; };
  const reviewOf = sid => db.reviews.filter(r => r.submission_id === sid).sort((a, b) => T(b.created_at) - T(a.created_at))[0];
  function lastReview(aid) { const s = lastSub(aid); return s ? reviewOf(s.id) : null; }
  const myLive = pid => db.assignments.filter(a => a.ambassador_id === pid && TK(a.task_id).status === 'published');
  const visibleAnns = p => db.announcements.filter(a => a.published_at && (a.audience_type === 'all' || (a.campus_ids || []).includes(p.campus_id))).sort((a, b) => T(b.published_at) - T(a.published_at));
  const isRead = (aid, uidv) => db.announcement_reads.some(r => r.announcement_id === aid && r.user_id === uidv);
  const unreadAnns = p => visibleAnns(p).filter(a => !isRead(a.id, p.id));
  const myNotifs = () => db.notifications.filter(x => x.user_id === session.userId).sort((a, b) => T(b.created_at) - T(a.created_at));
  const pendingQueue = () => db.assignments.filter(a => a.status === 'submitted').sort((a, b) => T(a.submitted_at) - T(b.submitted_at));
  const openTickets = () => db.tickets.filter(t => t.status !== 'resolved');
  function audienceOf(task) {
    const act = ambassadorsActive();
    if (task.audience_type === 'all') return act;
    if (task.audience_type === 'campus') return act.filter(p => (task.campus_ids || []).includes(p.campus_id));
    return act.filter(p => (task.person_ids || []).includes(p.id));
  }
  function touch(pid) { const p = P(pid); if (p) p.last_active_at = nowIso(); }

  const TYPE = {
    social: { label: 'Social post', icon: 'link-simple' },
    referral: { label: 'Referral', icon: 'users' },
    event: { label: 'Event', icon: 'calendar-blank' },
    text: { label: 'Text response', icon: 'chat-text' },
  };
  const PROOF = {
    link: 'Link', screenshot: 'Screenshot', link_screenshot: 'Link + screenshot', text: 'Text response',
    photos_attendance: 'Photos + attendance', auto: 'Auto-tracked',
  };
  const STATUS = {
    assigned: ['Assigned', 'b-assigned'], submitted: ['Submitted', 'b-submitted'], redo_requested: ['Redo requested', 'b-redo'],
    approved: ['Approved', 'b-approved'], rejected: ['Rejected', 'b-rejected'],
  };
  function statusBadge(a) {
    if (isOverdue(a)) return `<span class="badge b-overdue">Overdue</span>`;
    const t = TK(a.task_id);
    if (t.type === 'referral' && a.status === 'assigned') { const pr = referralProgress(a); if (pr.done > 0) return `<span class="badge b-progress">In progress</span>`; }
    const [l, c] = STATUS[a.status]; return `<span class="badge ${c}">${l}</span>`;
  }
  function dueLabel(task, a) {
    const t = T(task.due_at), diff = t - Date.now();
    const done = a && !['assigned', 'redo_requested'].includes(a.status);
    if (diff < 0 && !done) return `<span class="due late">${ic('warning-circle')}Overdue · ${fD.format(t)}</span>`;
    if (diff >= 0 && diff < DAY && !done) { const lbl = dayDiff(t) === 0 ? 'Due today' : 'Due tomorrow'; return `<span class="due soon">${ic('clock')}${lbl}</span>`; }
    return `<span class="due">${ic('clock')}${fD.format(t)}</span>`;
  }
  const avatar = (p, cls = '') => `<span class="avatar ${cls} ${session && p && p.id === session.userId ? 'me-av' : ''}" aria-hidden="true">${e(initials(p ? p.full_name : '?'))}</span>`;
  const campusShort = id => (C(id) || {}).short_name || '';
  const stateBadge = st => ({ active: '<span class="badge b-active">Active</span>', slowing: '<span class="badge b-slowing">Slowing</span>', inactive: '<span class="badge b-inactive">Inactive</span>', pending: '<span class="badge b-pending">Pending</span>', deactivated: '<span class="badge b-neutral">Deactivated</span>' }[st]);
  function compBar(v) { const cls = v < 0.5 ? 'low' : v < 0.6 ? 'warn' : ''; return `<div class="comp"><div class="bar thin ${cls}"><i style="width:${Math.round(v * 100)}%"></i></div><span>${pct(v)}</span></div>`; }
  function trend(d) {
    if (!d) return `<span class="trend muted">${ic('minus')}<span class="sr-only">No change</span></span>`;
    return d > 0 ? `<span class="trend up">${ic('caret-up', 'ph-fill')}${d}<span class="sr-only"> places up</span></span>` : `<span class="trend down">${ic('caret-down', 'ph-fill')}${-d}<span class="sr-only"> places down</span></span>`;
  }

  // ---------------------------------------------------------------- notifications
  function sendNotification(userId, o, alertKey) {
    const s = db.notification_settings;
    if (alertKey && s[alertKey] === false) return null;
    const p = P(userId);
    const ntf = { id: uid('ntf'), user_id: userId, type: o.type, icon: o.icon || 'bell', title: o.title, body: o.body, link: o.link || '', read_at: null, created_at: nowIso() };
    db.notifications.push(ntf);
    const log = (channel, status, error) => db.notification_deliveries.push({ notification_id: ntf.id, user_id: userId, channel, status, error: error || null, title: o.title, sent_at: nowIso() });
    if (p && p.role === 'ambassador') {
      if (s.email && p.email_opt_in) log('email', 'sent', 'Demo: email not actually sent (Resend not connected)');
      if (s.whatsapp && p.whatsapp_opt_in) log('whatsapp', 'skipped', 'provider not configured');
      if (s.telegram && p.telegram_chat_id) log('telegram', 'skipped', 'provider not configured');
    }
    return ntf;
  }

  // ---------------------------------------------------------------- toasts
  function toast(msg, kind = 'ok') {
    const host = $('#toasts');
    const el = document.createElement('div');
    el.className = 'toast' + (kind === 'err' ? ' err' : '');
    el.innerHTML = `${ic(kind === 'err' ? 'warning-circle' : 'check-circle')}<span>${e(msg)}</span>`;
    host.appendChild(el);
    setTimeout(() => { el.style.transition = 'opacity 200ms'; el.style.opacity = '0'; setTimeout(() => el.remove(), 220); }, 3200);
  }

  // ---------------------------------------------------------------- csv
  function downloadCSV(name, rows) {
    const csv = rows.map(r => r.map(v => { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Downloaded ' + name);
  }

  // ---------------------------------------------------------------- charts
  function smoothPath(pts) {
    if (pts.length < 2) return '';
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0]},${p2[1].toFixed(1)}`;
    }
    return d;
  }
  function niceMax(v) { if (v <= 4) return 4; const p = Math.pow(10, Math.floor(Math.log10(v))); const m = [1, 1.2, 1.6, 2, 2.4, 3, 4, 5, 6, 8, 10].find(x => x * p >= v); return m * p; }
  function lineChart({ labels, values, min = 0, max, fmt = v => v, tip = (l, v) => `${l}: ${v}`, height = 280, label }) {
    const W = 720, H = height, L = 40, R = 12, Tp = 12, B = 28;
    const top = max != null ? max : niceMax(Math.max(...values, 1));
    const x = i => L + (labels.length === 1 ? 0 : i * (W - L - R) / (labels.length - 1));
    const y = v => Tp + (H - Tp - B) * (1 - (v - min) / (top - min || 1));
    const ticks = 4; let grid = '';
    for (let k = 0; k <= ticks; k++) { const v = min + (top - min) * k / ticks; grid += `<line class="grid-line" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${fmt(v)}</text>`; }
    const pts = values.map((v, i) => [x(i), y(v)]);
    const path = smoothPath(pts);
    const area = path + ` L${x(values.length - 1)},${y(min)} L${x(0)},${y(min)} Z`;
    const every = labels.length > 14 ? Math.ceil(labels.length / 10) : 1;
    const xl = labels.map((l, i) => (i % every === 0 || i === labels.length - 1) ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${e(l)}</text>` : '').join('');
    const dots = labels.length <= 16 ? pts.map(p => `<circle class="pt" cx="${p[0]}" cy="${p[1]}" r="4"/>`).join('') : '';
    const hits = pts.map((p, i) => `<circle class="pt-hit" cx="${p[0]}" cy="${p[1]}" r="14" data-tip="${e(tip(labels[i], values[i]))}"/>`).join('');
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${e(label || 'Line chart')}">${grid}<path class="area" d="${area}"/><path class="line" d="${path}"/>${dots}${xl}${hits}</svg>`;
  }
  function barChart({ labels, values, height = 300, tip = (l, v) => `${l}: ${v}`, label }) {
    const W = 380, H = height, L = 30, R = 4, Tp = 10, B = 26;
    const top = niceMax(Math.max(...values, 1));
    const bw = (W - L - R) / labels.length;
    const y = v => Tp + (H - Tp - B) * (1 - v / top);
    let grid = '';
    for (let k = 0; k <= 4; k++) { const v = top * k / 4; grid += `<line class="grid-line" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${Math.round(v)}</text>`; }
    const bars = values.map((v, i) => { const bx = L + i * bw + bw * 0.22, w = bw * 0.56, by = y(v); return `<rect class="bar-r" x="${bx}" y="${by}" width="${w}" height="${Math.max(0, y(0) - by)}" rx="5" data-tip="${e(tip(labels[i], v))}"/><text x="${bx + w / 2}" y="${H - 6}" text-anchor="middle">${e(labels[i])}</text>`; }).join('');
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${e(label || 'Bar chart')}">${grid}${bars}</svg>`;
  }
  function donut({ segs, center, sub, label }) {
    const total = segs.reduce((s, x) => s + x.value, 0) || 1;
    const R = 70, r0 = 52, cx = 84, cy = 84; let a = -Math.PI / 2; const gap = segs.length > 1 ? 0.025 : 0;
    const arcs = segs.filter(s => s.value > 0).map(s => {
      const da = (s.value / total) * Math.PI * 2; const a0 = a + gap / 2, a1 = a + da - gap / 2; a += da;
      const large = a1 - a0 > Math.PI ? 1 : 0;
      const p = (rr, ang) => `${(cx + rr * Math.cos(ang)).toFixed(2)},${(cy + rr * Math.sin(ang)).toFixed(2)}`;
      return `<path d="M${p(R, a0)} A${R},${R} 0 ${large} 1 ${p(R, a1)} L${p(r0, a1)} A${r0},${r0} 0 ${large} 0 ${p(r0, a0)} Z" fill="${s.color}" data-tip="${e(s.label + ': ' + n(s.value))}"/>`;
    }).join('');
    return `<svg class="donut" viewBox="0 0 168 168" role="img" aria-label="${e(label || 'Donut chart')}">${arcs}<text class="big" x="84" y="88" text-anchor="middle">${e(center)}</text><text class="lbl" x="84" y="108" text-anchor="middle">${e(sub)}</text></svg>`;
  }
  const legend = segs => { const tot = segs.reduce((s, x) => s + x.value, 0) || 1; return `<ul class="legend">${segs.map(s => `<li><i style="background:${s.color}"></i>${e(s.label)}<b>${s.asPct ? pct(s.value / tot) : n(s.value)}</b></li>`).join('')}</ul>`; };
  const SERIES = ['#194BC9', '#1BA7E8', '#0E1280', '#9AA8D6'];

  // ---------------------------------------------------------------- routing
  function parseHash() {
    const h = location.hash.replace(/^#/, '') || '/';
    const [path, qs] = h.split('?');
    const q = Object.fromEntries(new URLSearchParams(qs || ''));
    return { path, q, parts: path.split('/').filter(Boolean) };
  }
  function go(h) { if (location.hash === h) render(); else location.hash = h; }

  const AMB_NAV = [
    { key: 'dashboard', label: 'Dashboard', icon: 'house' },
    { key: 'tasks', label: 'My Tasks', icon: 'check-square', count: () => myLive(session.userId).filter(a => a.status === 'assigned' || a.status === 'redo_requested').length },
    { key: 'announcements', label: 'Announcements', icon: 'megaphone', count: () => unreadAnns(me()).length },
    { key: 'leaderboard', label: 'Leaderboard', icon: 'trophy' },
    { key: 'support', label: 'Support & Feedback', icon: 'chat-circle-text' },
    { key: 'profile', label: 'Profile & alerts', icon: 'user-circle', group: 'Account' },
  ];
  const ADM_NAV = [
    { key: 'overview', label: 'Overview', icon: 'house' },
    { key: 'tasks', label: 'Tasks', icon: 'check-square' },
    { key: 'review', label: 'Review Queue', icon: 'tray', count: () => pendingQueue().length },
    { key: 'ambassadors', label: 'Ambassadors', icon: 'users-three' },
    { key: 'analytics', label: 'Analytics', icon: 'chart-line-up' },
    { key: 'announcements', label: 'Announcements', icon: 'megaphone' },
    { key: 'tickets', label: 'Support Tickets', icon: 'lifebuoy', count: () => openTickets().length },
    { key: 'notifications', label: 'Notifications', icon: 'sliders-horizontal', group: 'System' },
  ];

  function render() {
    runScheduler();
    const r = parseHash();
    const root = $('#root');
    closeTip();
    if (!session || !me()) { setSession(null); root.innerHTML = viewLogin(); bindLogin(); document.title = 'Jeroid Angels · Demo'; return; }
    const role = me().role;
    const area = r.parts[0];
    if (area === 'admin' && role !== 'admin') { root.innerHTML = view403(); document.title = 'No access · Jeroid Angels'; return; }
    if (area !== 'admin' && area !== 'a') { go(role === 'admin' ? '#/admin/overview' : '#/a/dashboard'); return; }
    if (area === 'a' && role === 'admin') { go('#/admin/overview'); return; }
    const page = r.parts[1] || (role === 'admin' ? 'overview' : 'dashboard');
    const views = role === 'admin' ? ADMIN_VIEWS : AMB_VIEWS;
    const v = views[page] || views[role === 'admin' ? 'overview' : 'dashboard'];
    const scrollY = window.__keepScroll ? window.scrollY : 0;
    root.innerHTML = shell(page, v.render(r));
    document.title = (v.title || 'Jeroid Angels') + ' · Jeroid Angels';
    bindShell();
    v.bind && v.bind(r);
    window.scrollTo(0, scrollY); window.__keepScroll = false;
  }
  function rerender() { window.__keepScroll = true; render(); }

  // ---------------------------------------------------------------- shell
  function shell(page, inner) {
    const u = me(); const admin = u.role === 'admin';
    const nav = admin ? ADM_NAV : AMB_NAV;
    const base = admin ? '#/admin/' : '#/a/';
    let lastGroup = null;
    const links = nav.map(it => {
      const c = it.count ? it.count() : 0;
      const g = it.group && it.group !== lastGroup ? `<div class="nav-group">${e(it.group)}</div>` : '';
      lastGroup = it.group || lastGroup;
      return `${g}<a href="${base}${it.key}" ${it.key === page ? 'aria-current="page"' : ''}>${ic(it.icon)}<span>${it.label}</span>${c ? `<span class="count" aria-label="${c} items">${c}</span>` : ''}</a>`;
    }).join('');
    const tabItems = admin ? ['overview', 'review', 'ambassadors', 'tickets', 'tasks'] : ['dashboard', 'tasks', 'announcements', 'leaderboard', 'support'];
    const tabbar = tabItems.map(k => { const it = nav.find(x => x.key === k); const c = it.count ? it.count() : 0; const short = { 'Support & Feedback': 'Support', 'Support Tickets': 'Tickets', 'Review Queue': 'Review', 'My Tasks': 'Tasks', 'Announcements': 'News' }[it.label] || it.label; return `<a href="${base}${k}" ${k === page ? 'aria-current="page"' : ''}>${ic(it.icon)}<span>${short}</span>${c ? `<span class="count">${c}</span>` : ''}</a>`; }).join('');
    const unread = myNotifs().filter(x => !x.read_at).length;
    const meSub = admin ? e(u.title || 'Admin') : `${e(campusShort(u.campus_id))} · ${tierOf(pointsOf(u.id)).cur.name} tier`;
    return `
<div class="app ${ui.navOpen ? 'nav-open' : ''}" id="app">
  <aside class="sidebar" aria-label="Main">
    <div class="brand"><img src="assets/logo.png" alt="Jeroid Angels" width="168" height="74"><span class="role-label ${admin ? 'admin' : ''}">${admin ? 'Admin console' : 'Ambassador portal'}</span></div>
    <nav class="nav">${links}</nav>
    <div class="sidebar-foot">
      <a class="me" href="${admin ? '#/admin/overview' : '#/a/profile'}">${avatar(u)}<span class="truncate"><span class="me-name">${e(u.full_name)}</span><br><span class="me-sub">${meSub}</span></span></a>
      <div class="foot-actions">
        <button class="reset-link" data-act="signout">${ic('sign-out')}Back to role picker</button>
        <button class="reset-link" data-act="reset">${ic('arrow-counter-clockwise')}Reset demo data</button>
      </div>
    </div>
  </aside>
  <div class="scrim" data-act="close-nav"></div>
  <div class="main">
    <header class="topbar">
      <button class="icon-btn menu-btn" data-act="open-nav" aria-label="Open menu">${ic('list')}</button>
      <div class="search" role="search">
        ${ic('magnifying-glass')}
        <label class="sr-only" for="q">Search</label>
        <input id="q" type="search" autocomplete="off" placeholder="${admin ? 'Search ambassadors, tasks, tickets…' : 'Search tasks, announcements…'}" value="${e(ui.searchQ)}">
        <div class="search-results" id="search-results" hidden></div>
      </div>
      <div class="topbar-right">
        <button class="role-switch" data-act="switch-role" title="Demo only: switch between the two roles">${ic('arrows-left-right')}<span class="lbl">${admin ? 'Switch to ambassador' : 'Switch to admin'}</span></button>
        <div style="position:relative">
          <button class="icon-btn" data-act="bell" aria-haspopup="true" aria-expanded="${ui.bellOpen}" aria-label="Notifications${unread ? ', ' + unread + ' unread' : ''}">${ic('bell')}${unread ? `<span class="dot">${unread}</span>` : ''}</button>
          ${ui.bellOpen ? bellPopover() : ''}
        </div>
        <a class="icon-btn" href="${admin ? '#/admin/tickets' : '#/a/support'}" aria-label="${admin ? 'Support tickets' : 'Support messages'}">${ic('envelope-simple')}</a>
      </div>
    </header>
    <main class="content" id="main" tabindex="-1">${inner}</main>
  </div>
  <nav class="tabbar" aria-label="Quick navigation">${tabbar}</nav>
</div>`;
  }
  function bellPopover() {
    const list = myNotifs().slice(0, 8);
    return `<div class="popover" role="dialog" aria-label="Notifications">
      <div class="popover-head"><b>Notifications</b>${list.some(x => !x.read_at) ? '<button class="link-btn small" data-act="notif-all">Mark all as read</button>' : ''}</div>
      <div class="popover-body">${list.length ? list.map(notifRow).join('') : `<div class="empty">${ic('bell-simple-slash')}<b>No notifications</b><span>New tasks, reviews and replies show up here.</span></div>`}</div>
    </div>`;
  }
  const notifRow = x => `<button class="notif ${x.read_at ? '' : 'unread'}" data-act="notif" data-id="${x.id}">${ic(x.icon || 'bell')}<span><span class="notif-title">${e(x.title)}</span><br><span class="notif-sub">${e(x.body)} · ${ago(x.created_at)}</span></span></button>`;

  function bindShell() {
    const root = $('#root');
    root.onclick = ev => {
      const t = ev.target.closest('[data-act]');
      if (!t) {
        if (ui.bellOpen && !ev.target.closest('.popover')) { ui.bellOpen = false; rerender(); }
        return;
      }
      const act = t.dataset.act;
      const fn = ACTIONS[act];
      if (fn) { ev.preventDefault(); fn(t, ev); }
    };
    const q = $('#q');
    if (q) {
      q.oninput = () => { ui.searchQ = q.value; showSearch(q.value); };
      q.onfocus = () => q.value && showSearch(q.value);
      q.onkeydown = ev => { if (ev.key === 'Escape') { q.value = ''; ui.searchQ = ''; showSearch(''); } };
      document.addEventListener('click', ev => { if (!ev.target.closest('.search')) { const r = $('#search-results'); if (r) r.hidden = true; } }, { once: true });
    }
  }
  function showSearch(qv) {
    const box = $('#search-results'); if (!box) return;
    const q = qv.trim().toLowerCase();
    if (!q) { box.hidden = true; return; }
    const u = me(); const res = [];
    if (u.role === 'admin') {
      ambassadorsAll().filter(p => (p.full_name + ' ' + campusShort(p.campus_id)).toLowerCase().includes(q)).slice(0, 5).forEach(p => res.push({ href: '#/admin/ambassadors?open=' + p.id, t: p.full_name, s: 'Ambassador · ' + campusShort(p.campus_id) }));
      db.tasks.filter(t => t.title.toLowerCase().includes(q)).slice(0, 5).forEach(t => res.push({ href: '#/admin/tasks/edit/' + t.id, t: t.title, s: 'Task · ' + t.status }));
      db.tickets.filter(t => t.subject.toLowerCase().includes(q)).slice(0, 3).forEach(t => res.push({ href: '#/admin/tickets?open=' + t.id, t: t.subject, s: 'Ticket · ' + P(t.ambassador_id).full_name }));
    } else {
      myLive(u.id).filter(a => TK(a.task_id).title.toLowerCase().includes(q)).slice(0, 6).forEach(a => res.push({ href: '#/a/tasks?open=' + a.id, t: TK(a.task_id).title, s: 'Task · ' + STATUS[a.status][0] }));
      visibleAnns(u).filter(a => (a.title + ' ' + a.body).toLowerCase().includes(q)).slice(0, 4).forEach(a => res.push({ href: '#/a/announcements', t: a.title, s: 'Announcement' }));
    }
    box.innerHTML = res.length ? res.map(r => `<a href="${r.href}"><span>${e(r.t)}</span><small>${e(r.s)}</small></a>`).join('') : `<div class="empty-line">No results for “${e(qv)}”</div>`;
    box.hidden = false;
  }

  // ---------------------------------------------------------------- global actions
  const ACTIONS = {
    'open-nav': () => { ui.navOpen = true; $('#app').classList.add('nav-open'); },
    'close-nav': () => { ui.navOpen = false; $('#app').classList.remove('nav-open'); },
    bell: () => { ui.bellOpen = !ui.bellOpen; rerender(); },
    'notif-all': () => { myNotifs().forEach(x => { x.read_at = x.read_at || nowIso(); }); save(); rerender(); },
    notif: t => { const x = db.notifications.find(n => n.id === t.dataset.id); if (x) { x.read_at = x.read_at || nowIso(); save(); } ui.bellOpen = false; if (x && x.link) go(x.link); else rerender(); },
    signout: () => { setSession(null); ui.bellOpen = false; go('#/'); },
    'switch-role': () => {
      const admin = me().role === 'admin';
      setSession(admin ? { role: 'ambassador', userId: 'adaeze' } : { role: 'admin', userId: 'haleem' });
      ui.bellOpen = false;
      go(admin ? '#/a/dashboard' : '#/admin/overview');
      toast(admin ? 'Now viewing as Adaeze Okafor (ambassador)' : 'Now viewing as Haleem Taiwo (admin)');
    },
    reset: () => confirmDialog({ title: 'Reset the demo?', body: 'Every change you made (submissions, reviews, tasks, tickets) is cleared and the demo data is restored.', ok: 'Reset demo', danger: true, onOk: () => { db = seed(); save(); Object.assign(ui, { revSel: null, tkSel: null, supSel: null, compose: null, taskForm: null, supForm: null }); toast('Demo data restored'); render(); } }),
  };
  function addActions(o) { Object.assign(ACTIONS, o); }

  // ---------------------------------------------------------------- dialogs
  function openDialog(html, { cls = '', drawer = false, onClose } = {}) {
    const host = $('#dialogs');
    const d = document.createElement('dialog');
    if (drawer) d.className = 'drawer-d';
    d.innerHTML = html;
    host.appendChild(d);
    d.addEventListener('close', () => { d.remove(); onClose && onClose(); });
    d.addEventListener('click', ev => { if (ev.target === d) d.close(); const c = ev.target.closest('[data-close]'); if (c) d.close(); });
    d.showModal();
    const f = d.querySelector('[autofocus]') || d.querySelector('input:not([type=hidden]):not([type=file]), textarea, select');
    if (f && !drawer) setTimeout(() => f.focus(), 30);
    return d;
  }
  function confirmDialog({ title, body, ok = 'Confirm', danger = false, onOk }) {
    const d = openDialog(`<div class="modal" style="width:min(460px,calc(100vw - 32px))">
      <div class="modal-head"><div class="grow"><h2>${e(title)}</h2></div><button class="close-btn" data-close aria-label="Close">${ic('x')}</button></div>
      <div class="modal-body"><p class="muted">${e(body)}</p></div>
      <div class="modal-foot"><span class="grow"></span><button class="btn btn-secondary" data-close>Cancel</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-ok autofocus>${e(ok)}</button></div></div>`);
    d.querySelector('[data-ok]').onclick = () => { d.close(); onOk(); };
  }
  function lightbox(src, alt) {
    openDialog(`<div class="lightbox"><div class="spread" style="margin-bottom:8px"><span class="small muted">${e(alt || 'Proof image')}</span><button class="close-btn" data-close aria-label="Close">${ic('x')}</button></div><img src="${src}" alt="${e(alt || 'Proof image')}"></div>`);
  }

  // tooltip for charts
  let tipEl = null;
  function closeTip() { if (tipEl) { tipEl.remove(); tipEl = null; } }
  document.addEventListener('mousemove', ev => {
    const t = ev.target.closest && ev.target.closest('[data-tip]');
    if (!t) { closeTip(); return; }
    if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'chart-tip'; document.body.appendChild(tipEl); }
    tipEl.textContent = t.dataset.tip; tipEl.style.left = ev.clientX + 'px'; tipEl.style.top = ev.clientY + 'px';
  });

  // ---------------------------------------------------------------- scheduler (stands in for the hourly cron)
  function runScheduler() {
    if (!db) return;
    let changed = false;
    db.announcements.forEach(a => {
      if (!a.published_at && a.scheduled_at && T(a.scheduled_at) <= Date.now()) { publishAnnouncement(a, true); changed = true; }
    });
    if (changed) save();
  }
  function publishAnnouncement(a, silent) {
    a.published_at = nowIso();
    const aud = ambassadorsActive().filter(p => a.audience_type === 'all' || (a.campus_ids || []).includes(p.campus_id));
    aud.forEach(p => sendNotification(p.id, { type: 'announcement', icon: 'megaphone', title: 'New announcement', body: a.title, link: '#/a/announcements' }));
    if (!silent) toast(`Published to ${aud.length} ${plural(aud.length, 'ambassador')}`);
  }

  // ================================================================ LOGIN
  function viewLogin() {
    const act = ambassadorsActive().length, refs = signupsCount();
    return `<div class="login">
      <section class="login-art">
        <img src="assets/logo-white.png" alt="Jeroid Angels" width="240" height="106">
        <h1>Grow Jeroid on your campus. Get rewarded for it.</h1>
        <p>Pick up tasks, submit your proof, climb the leaderboard and track every point you earn, all in one place.</p>
        <div class="login-stats">
          <div><b>${act}</b><span>Active ambassadors</span></div>
          <div><b>${db.campuses.length}</b><span>Campuses</span></div>
          <div><b>${n(refs)}</b><span>Referral sign-ups</span></div>
        </div>
      </section>
      <section class="login-side">
        <div class="login-box">
          <h2>Open the demo</h2>
          <p>Choose a role. You can switch at any time from the top bar.</p>
          <div class="persona-list">
            <button class="persona" data-login="ambassador">${avatar(P('adaeze'), 'lg')}<span class="grow"><span class="persona-role">Ambassador</span><br><span class="persona-who">Adaeze Okafor · UNILAG · Gold tier</span></span>${ic('arrow-right')}</button>
            <button class="persona" data-login="admin">${avatar(P('haleem'), 'lg')}<span class="grow"><span class="persona-role">Admin</span><br><span class="persona-who">Haleem Taiwo · Campus Coordinator</span></span>${ic('arrow-right')}</button>
          </div>
          <div class="demo-note">${ic('info')}<span>Demo for internal review. All names, numbers and dates are sample data, stored only in this browser. Nothing is sent to anyone. The real app uses email and password sign-in.</span></div>
        </div>
      </section>
    </div>`;
  }
  function bindLogin() {
    $$('[data-login]').forEach(b => b.onclick = () => {
      const admin = b.dataset.login === 'admin';
      setSession(admin ? { role: 'admin', userId: 'haleem' } : { role: 'ambassador', userId: 'adaeze' });
      touch(session.userId); save();
      go(admin ? '#/admin/overview' : '#/a/dashboard');
    });
  }
  function view403() {
    return `<div class="center-page"><div class="panel state-card">${ic('lock-simple')}<h1>This page is for admins</h1><p class="muted">You are signed in as an ambassador. Ambassadors can only see their own tasks, points and requests, plus the leaderboard.</p><a class="btn btn-primary mt-8" href="#/a/dashboard">Go to my dashboard</a></div></div>`;
  }

  // ================================================================ AMBASSADOR VIEWS
  const AMB_VIEWS = {};

  // ---- Dashboard
  AMB_VIEWS.dashboard = {
    title: 'Dashboard',
    render() {
      const u = me(); const live = myLive(u.id);
      const pts = pointsOf(u.id); const { cur, next } = tierOf(pts);
      const rank = rankOf(u.id);
      const open = live.filter(a => a.status === 'assigned' || a.status === 'redo_requested');
      const soon = open.filter(a => { const d = T(TK(a.task_id).due_at) - Date.now(); return d >= 0 && d < DAY; }).length;
      const overdueN = open.filter(isOverdue).length;
      const approvedAll = db.assignments.filter(a => a.ambassador_id === u.id && a.status === 'approved');
      const monthAgo = Date.now() - 30 * DAY;
      const approvedMonth = approvedAll.filter(a => T(a.reviewed_at) > monthAgo).length;
      const ptsMonth = db.ledger.filter(l => l.ambassador_id === u.id && T(l.created_at) > monthAgo).reduce((s, l) => s + l.delta, 0);
      const pinned = visibleAnns(u).find(a => a.pinned);
      const rows = live.filter(a => a.status !== 'approved' && a.status !== 'rejected').sort((a, b) => T(TK(a.task_id).due_at) - T(TK(b.task_id).due_at));
      const refs = refsOf(u.id);
      const weeks = Array.from({ length: 8 }, (_, i) => { const end = Date.now() - (7 - i) * 7 * DAY; return refs.filter(r => T(r.signed_up_at) <= end && T(r.signed_up_at) > end - 7 * DAY).length; });
      const wMax = Math.max(...weeks, 1);
      const activity = recentActivity(u.id).slice(0, 4);
      const toNext = next ? next.min - pts : 0;
      const remaining = rows.filter(a => a.status !== 'submitted').map(a => TK(a.task_id)).sort((a, b) => b.points - a.points);
      const tipTask = remaining.find(t => t.points >= toNext) || remaining[0];
      return `
      <div class="page-head"><div><h1>${greeting()}, ${e(u.full_name.split(' ')[0])}</h1><p>Here is where you stand this week. ${fDL.format(new Date())}.</p></div></div>
      ${pinned ? `<div class="banner">${ic('megaphone')}<div class="banner-main"><div class="banner-title">${e(pinned.title)}</div><div class="banner-sub">${e(pinned.body.split('. ')[0])}.</div></div><a class="btn btn-sm" href="#/a/announcements" data-act="read-ann" data-id="${pinned.id}">Read now</a></div>` : ''}
      <div class="panel kpis">
        <a class="kpi kpi-link" href="#/a/tasks?tab=assigned"><div class="kpi-label">Open tasks</div><div class="kpi-value">${open.length}</div><div class="kpi-note ${soon || overdueN ? 'down' : ''}">${overdueN ? overdueN + ' overdue' : soon ? soon + ' due in the next 24 hours' : 'Nothing due in 24 hours'}</div></a>
        <a class="kpi kpi-link" href="#/a/tasks?tab=approved"><div class="kpi-label">Completed</div><div class="kpi-value">${approvedAll.length}</div><div class="kpi-note"><span class="up">+${approvedMonth}</span> in the last 30 days</div></a>
        <a class="kpi kpi-link" href="#/a/leaderboard"><div class="kpi-label">Season points</div><div class="kpi-value">${n(pts)}</div><div class="kpi-note"><span class="up">+${n(ptsMonth)}</span> in the last 30 days</div></a>
        <a class="kpi kpi-link" href="#/a/leaderboard"><div class="kpi-label">Leaderboard rank</div><div class="kpi-value">#${rank}</div><div class="kpi-note">${u.rank_delta > 0 ? `<span class="up">Up ${u.rank_delta}</span> since last week` : u.rank_delta < 0 ? `<span class="down">Down ${-u.rank_delta}</span> since last week` : 'Same as last week'}</div></a>
      </div>
      <div class="grid g-main-side" style="align-items:start">
        <section class="panel">
          <div class="panel-head"><h2>Open tasks</h2><a href="#/a/tasks">View all ${ic('arrow-right')}</a></div>
          <div class="panel-body" style="padding-top:4px">
            ${rows.length ? `<ul class="list">${rows.map(a => { const t = TK(a.task_id); return `<li><button class="task-row li-btn" style="padding:16px 0" data-act="open-task" data-id="${a.id}">${ic(TYPE[t.type].icon)}<span class="li-main"><span class="li-title">${e(t.title)}</span><br><span class="li-sub">${TYPE[t.type].label} · ${t.type === 'referral' ? (() => { const pr = referralProgress(a); return `${pr.done} of ${pr.target} verified`; })() : 'Proof: ' + PROOF[t.proof_type].toLowerCase()}</span></span>${dueLabel(t, a)}<span class="pts">${t.points} pts</span>${statusBadge(a)}</button></li>`; }).join('')}</ul>`
              : `<div class="empty">${ic('check-circle')}<b>You are all caught up</b><span>New tasks appear here when an admin publishes them.</span></div>`}
          </div>
        </section>
        <div class="stack">
          <section class="panel panel-pad">
            <h2>${next ? 'Progress to ' + next.name : 'Top tier reached'}</h2>
            <div class="row mt-12" style="align-items:baseline"><span class="kpi-value" style="margin:0">${n(pts)}</span><span class="muted">${next ? '/ ' + n(next.min) + ' pts' : 'pts · ' + cur.name}</span></div>
            <div class="bar mt-12"><i style="width:${next ? clamp((pts - cur.min) / (next.min - cur.min) * 100, 2, 100) : 100}%"></i></div>
            <p class="muted small mt-12">${next ? `${n(toNext)} pts to go.${tipTask ? ` Finishing “${e(tipTask.title)}” is worth ${tipTask.points}.` : ''}` : 'You are in the highest tier this season.'}</p>
          </section>
          <section class="panel panel-pad">
            <h2>Your referral code</h2>
            <div class="code-box mt-16"><code id="refcode">${e(u.referral_code)}</code><button class="btn btn-secondary btn-sm" data-act="copy-code">${ic('copy')}Copy</button></div>
            <div class="spread mt-16" style="align-items:flex-end">
              <div><div class="muted small">Sign-ups</div><div class="kpi-value" style="margin:2px 0 0">${refs.filter(r => r.status !== 'rejected').length}</div><div class="xs muted">${refs.filter(r => r.status === 'pending').length} waiting for verification</div></div>
              <div style="width:150px"><div class="spark" role="img" aria-label="Sign-ups per week, last 8 weeks: ${weeks.join(', ')}">${weeks.map((w, i) => `<i class="${i === 7 ? 'on' : ''}" style="height:${Math.max(6, w / wMax * 100)}%" data-tip="${w} sign-ups"></i>`).join('')}</div><div class="spread xs muted" style="margin-top:4px"><span>8 wks ago</span><span>This wk</span></div></div>
            </div>
          </section>
          <section class="panel panel-pad">
            <h2>Recent activity</h2>
            ${activity.length ? `<ul class="list mt-8">${activity.map(x => `<li class="li"><span class="feed-icon ${x.kind}">${ic(x.icon)}</span><span class="li-main feed-text">${e(x.text)}</span><span class="${x.delta > 0 ? 'pts' : 'muted strong'}">${x.delta > 0 ? '+' + x.delta : x.delta < 0 ? x.delta : '0'}</span></li>`).join('')}</ul>` : '<p class="muted mt-8">No activity yet.</p>'}
          </section>
        </div>
      </div>`;
    },
  };
  function recentActivity(pid) {
    const items = [];
    db.ledger.filter(l => l.ambassador_id === pid && l.source_type !== 'bonus').forEach(l => items.push({ at: l.created_at, text: l.reason, delta: l.delta, kind: l.delta >= 0 ? 'ok' : 'bad', icon: l.delta >= 0 ? 'check' : 'minus' }));
    db.ledger.filter(l => l.ambassador_id === pid && l.source_type === 'bonus').forEach(l => items.push({ at: l.created_at, text: l.reason, delta: l.delta, kind: 'neutral', icon: 'plus' }));
    db.assignments.filter(a => a.ambassador_id === pid && (a.status === 'rejected' || a.status === 'redo_requested')).forEach(a => items.push({ at: a.reviewed_at, text: (a.status === 'rejected' ? 'Rejected: ' : 'Redo requested: ') + TK(a.task_id).title, delta: 0, kind: 'bad', icon: a.status === 'rejected' ? 'x' : 'arrow-counter-clockwise' }));
    return items.filter(x => x.at).sort((a, b) => T(b.at) - T(a.at));
  }
  addActions({
    'copy-code': () => { const c = me().referral_code; (navigator.clipboard ? navigator.clipboard.writeText(c) : Promise.reject()).then(() => toast('Copied ' + c), () => toast('Copied ' + c)); },
    'read-ann': t => { markRead(t.dataset.id); go('#/a/announcements'); },
    'open-task': t => openSubmit(t.dataset.id),
  });

  // ---- My Tasks
  AMB_VIEWS.tasks = {
    title: 'My Tasks',
    render(r) {
      if (r.q.tab) ui.aTasksTab = r.q.tab;
      const u = me();
      const mine = db.assignments.filter(a => a.ambassador_id === u.id && TK(a.task_id).status !== 'draft');
      const liveOnly = mine.filter(a => TK(a.task_id).status === 'published');
      const tabs = [['all', 'All', liveOnly], ['assigned', 'Assigned', liveOnly.filter(a => a.status === 'assigned')], ['submitted', 'Submitted', liveOnly.filter(a => a.status === 'submitted')], ['redo', 'Redo', liveOnly.filter(a => a.status === 'redo_requested')], ['approved', 'Approved', mine.filter(a => a.status === 'approved')], ['rejected', 'Rejected', mine.filter(a => a.status === 'rejected')]];
      const cur = tabs.find(t => t[0] === ui.aTasksTab) || tabs[0];
      let list = cur[2].filter(a => ui.aTasksType === 'all' || TK(a.task_id).type === ui.aTasksType);
      const rankS = { redo_requested: 0, assigned: 1, submitted: 2, approved: 3, rejected: 4 };
      list = list.sort((a, b) => ['approved', 'rejected'].includes(cur[0]) ? T(b.reviewed_at || 0) - T(a.reviewed_at || 0) : (rankS[a.status] - rankS[b.status]) || T(TK(a.task_id).due_at) - T(TK(b.task_id).due_at));
      return `
      <div class="page-head"><div><h1>My Tasks</h1><p>Everything assigned to you, with status and deadlines.</p></div></div>
      <div class="toolbar">
        <div class="seg" role="tablist" aria-label="Filter by status">${tabs.map(([k, l, arr]) => `<button role="tab" aria-selected="${k === cur[0]}" data-act="atab" data-k="${k}">${l}<span class="n">· ${arr.length}</span></button>`).join('')}</div>
        <div class="toolbar-right"><label class="sr-only" for="ttype">Task type</label><select id="ttype" class="select select-sm" style="width:170px"><option value="all">All types</option>${Object.entries(TYPE).map(([k, v]) => `<option value="${k}" ${ui.aTasksType === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>
      </div>
      ${list.length ? `<div class="cards">${list.map(taskCard).join('')}</div>` : `<div class="panel"><div class="empty">${ic('tray')}<b>Nothing here</b><span>${cur[0] === 'all' ? 'You have no tasks right now.' : 'No tasks with this status' + (ui.aTasksType !== 'all' ? ' and type' : '') + '.'}</span></div></div>`}`;
    },
    bind(r) {
      $('#ttype').onchange = ev => { ui.aTasksType = ev.target.value; rerender(); };
      if (r.q.open) { const id = r.q.open; history.replaceState(null, '', '#/a/tasks'); openSubmit(id); }
    },
  };
  function taskCard(a) {
    const t = TK(a.task_id); const rev = lastReview(a.id);
    const pr = t.type === 'referral' ? referralProgress(a) : null;
    let action = '';
    if (t.status === 'published') {
      if (a.status === 'assigned' && t.proof_type !== 'auto') action = `<button class="btn btn-primary btn-sm" data-act="open-task" data-id="${a.id}">${db.drafts[a.id] ? 'Continue draft' : 'Submit proof'}</button>`;
      else if (a.status === 'redo_requested') action = `<button class="btn btn-primary btn-sm" data-act="open-task" data-id="${a.id}">Resubmit</button>`;
      else action = `<button class="btn btn-secondary btn-sm" data-act="open-task" data-id="${a.id}">${t.proof_type === 'auto' && a.status === 'assigned' ? 'See progress' : 'View'}</button>`;
    } else action = `<button class="btn btn-secondary btn-sm" data-act="open-task" data-id="${a.id}">View</button>`;
    return `<article class="panel tcard">
      <div class="spread"><span class="type-tag">${ic(TYPE[t.type].icon)}${TYPE[t.type].label}</span>${statusBadge(a)}</div>
      <h3>${e(t.title)}</h3>
      <p>${e(t.description)}</p>
      ${a.status === 'redo_requested' && rev ? `<div class="feedback"><b>Admin:</b> ${e(rev.feedback)}</div>` : ''}
      ${a.status === 'rejected' && rev && rev.feedback ? `<div class="feedback rej"><b>Admin:</b> ${e(rev.feedback)}</div>` : ''}
      ${pr ? `<div><div class="spread small"><span class="muted">Verified sign-ups</span><b>${pr.done} of ${pr.target}</b></div><div class="bar mt-8"><i style="width:${pr.target ? pr.done / pr.target * 100 : 0}%"></i></div></div>` : ''}
      <div class="tcard-foot">${a.status === 'approved' ? `<span class="due">${ic('seal-check')}Approved ${fDM.format(T(a.reviewed_at))}</span>` : dueLabel(t, a)}<div class="tcard-actions"><span class="pts">${a.status === 'approved' ? '+' + (a.points_awarded || 0) : t.points} pts</span>${action}</div></div>
    </article>`;
  }
  addActions({ atab: t => { ui.aTasksTab = t.dataset.k; history.replaceState(null, '', '#/a/tasks'); rerender(); } });

  // ---- Submit proof dialog
  function openSubmit(aid) {
    const a = db.assignments.find(x => x.id === aid); if (!a) return;
    const t = TK(a.task_id); const subs = subsOf(a.id); const rev = lastReview(a.id);
    const editable = t.status === 'published' && (a.status === 'assigned' || a.status === 'redo_requested') && t.proof_type !== 'auto';
    const draft = db.drafts[a.id] || {};
    const prev = a.status === 'redo_requested' ? subs[subs.length - 1] : null;
    const f = { link: draft.link != null ? draft.link : (prev ? prev.link_url : ''), files: draft.files || [], attendance: draft.attendance || '', text: draft.text != null ? draft.text : (prev ? prev.text : ''), note: draft.note || '' };
    const needLink = ['link', 'link_screenshot'].includes(t.proof_type);
    const needShot = ['screenshot', 'link_screenshot'].includes(t.proof_type);
    const needPhotos = t.proof_type === 'photos_attendance';
    const needText = t.proof_type === 'text';
    const pr = t.type === 'referral' ? referralProgress(a) : null;

    const history = subs.length ? `<div class="field"><span class="field-label">Your submissions</span><div class="versions">${subs.map(s => { const rv = reviewOf(s.id); return `<div class="version"><b>v${s.version}</b><span>Sent ${when(s.created_at)}${rv ? ` · <span class="${rv.decision === 'approved' ? 'up' : 'down'}">${{ approved: 'Approved', rejected: 'Rejected', redo_requested: 'Redo requested' }[rv.decision]}</span>${rv.feedback ? ': ' + e(rv.feedback) : ''}` : ' · Waiting for review'}</span></div>`; }).join('')}</div></div>` : '';
    const lastS = subs[subs.length - 1];
    const lockedSummary = lastS ? `${lastS.link_url ? `<div class="proof-link">${ic('link-simple')}<a href="${e(lastS.link_url)}" target="_blank" rel="noopener noreferrer">${e(lastS.link_url)}</a></div>` : ''}${lastS.text ? `<div class="note-box">${e(lastS.text)}</div>` : ''}${lastS.attendance_count ? `<div class="small"><b>Attendance:</b> ${lastS.attendance_count}</div>` : ''}${lastS.file_paths.length ? `<div class="shots">${lastS.file_paths.map((src, i) => `<button class="shot" data-shot="${i}"><img src="${src}" alt="Proof image ${i + 1}"></button>`).join('')}</div>` : ''}${lastS.note ? `<div class="note-box small"><b>Note:</b> ${e(lastS.note)}</div>` : ''}` : '';

    const body = editable ? `
      ${prev && rev ? `<div class="feedback" style="background:var(--warning-soft);color:var(--warning-ink);border-radius:12px;padding:12px 14px"><b>Redo requested:</b> ${e(rev.feedback)}<br><span class="small">Your resubmission is saved as version ${subs.length + 1}. Earlier versions stay visible to the admin.</span></div>` : ''}
      ${needLink ? `<div class="field"><label for="f-link">Post link</label><div class="input-icon">${ic('link-simple')}<input id="f-link" class="input" type="url" inputmode="url" placeholder="https://x.com/yourname/status/…" value="${e(f.link)}" aria-describedby="e-link"></div><div class="field-error" id="e-link" hidden></div></div>` : ''}
      ${needShot || needPhotos ? `<div class="field"><span class="field-label">${needPhotos ? 'Event photos' : 'Screenshot'} <span class="opt">(PNG, JPG or WebP, up to 5 MB each, max 5)</span></span>
        <label class="drop" id="drop">${ic('image')}<span><b>Choose ${needPhotos ? 'photos' : 'a screenshot'}</b><br><span class="small muted">or drag and drop here</span></span><input id="f-files" type="file" accept="image/png,image/jpeg,image/webp" multiple aria-describedby="e-files"></label>
        <div class="thumbs" id="thumbs"></div><div class="field-error" id="e-files" hidden></div></div>` : ''}
      ${needPhotos ? `<div class="field" style="max-width:220px"><label for="f-att">Attendance count</label><input id="f-att" class="input" type="number" min="1" max="2000" inputmode="numeric" value="${e(f.attendance)}" aria-describedby="e-att"><div class="field-error" id="e-att" hidden></div></div>` : ''}
      ${needText ? `<div class="field"><label for="f-text">Your response</label><textarea id="f-text" class="textarea" rows="5" placeholder="What are students on your campus saying?" aria-describedby="e-text">${e(f.text)}</textarea><div class="field-hint">At least 20 characters.</div><div class="field-error" id="e-text" hidden></div></div>` : ''}
      <div class="field"><label for="f-note">Note to admin <span class="opt">(optional)</span></label><textarea id="f-note" class="textarea" rows="3" placeholder="Add context, e.g. impressions after 24 hours">${e(f.note)}</textarea></div>
      ${history}`
      : `${pr ? `<div class="instructions"><b>${pr.done} of ${pr.target} verified sign-ups</b><div class="bar mt-8"><i style="width:${pr.target ? pr.done / pr.target * 100 : 0}%"></i></div><p class="mt-8">Share your code <b>${e(me().referral_code)}</b>. Sign-ups count once Jeroid verifies them. The task completes and awards ${t.points} points automatically at ${pr.target}.</p></div>` : ''}
         ${a.status === 'submitted' ? `<div class="locked">${ic('lock-simple')}<span><b>Submitted ${when(a.submitted_at)}.</b> Locked until an admin reviews it.</span></div>` : ''}
         ${lockedSummary}${history}`;

    const d = openDialog(`<div class="modal">
      <div class="modal-head"><div class="grow"><span class="badge b-blue">${ic(TYPE[t.type].icon)}${TYPE[t.type].label}</span><h2 class="mt-8">${e(t.title)}</h2><p class="muted mt-8">${dueLabel(t, a)} · <span class="pts">${t.points} pts</span> · ${statusBadge(a)}</p></div><button class="close-btn" data-close aria-label="Close">${ic('x')}</button></div>
      <div class="modal-body">
        <div class="instructions"><b>Instructions</b><p>${e(t.description)}</p><p class="small mt-8">Proof required: ${PROOF[t.proof_type]}</p></div>
        ${body}
      </div>
      <div class="modal-foot">${editable ? `<span class="grow">After you submit, the status changes to <b>Submitted</b> and an admin reviews it.</span><button class="btn btn-secondary" data-draft>Save draft</button><button class="btn btn-primary" data-submit>${ic('paper-plane-tilt')}Submit for review</button>` : `<span class="grow"></span><button class="btn btn-secondary" data-close>Close</button>`}</div>
    </div>`);

    d.querySelectorAll('[data-shot]').forEach(b => b.onclick = () => lightbox(lastS.file_paths[+b.dataset.shot], t.title));
    if (!editable) return;
    let files = f.files.slice();
    const thumbs = d.querySelector('#thumbs');
    const drawThumbs = () => { if (thumbs) thumbs.innerHTML = files.map((fi, i) => `<div class="thumb"><img src="${fi.src}" alt="${e(fi.name)}"><button type="button" data-rm="${i}" aria-label="Remove ${e(fi.name)}">${ic('x')}</button></div>`).join(''); };
    drawThumbs();
    if (thumbs) thumbs.onclick = ev => { const b = ev.target.closest('[data-rm]'); if (b) { files.splice(+b.dataset.rm, 1); drawThumbs(); } };
    const err = (id, msg) => { const el = d.querySelector('#e-' + id); if (!el) return; el.hidden = !msg; el.innerHTML = msg ? ic('warning-circle') + e(msg) : ''; const inp = d.querySelector('#f-' + id); if (inp) inp.setAttribute('aria-invalid', msg ? 'true' : 'false'); };
    const fileIn = d.querySelector('#f-files');
    async function addFiles(list) {
      err('files', '');
      for (const file of list) {
        if (files.length >= 5) { err('files', 'You can attach up to 5 images.'); break; }
        if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { err('files', `${file.name} is not a PNG, JPG or WebP image.`); continue; }
        if (file.size > 5 * 1024 * 1024) { err('files', `${file.name} is larger than 5 MB.`); continue; }
        files.push({ name: file.name, src: await shrink(file) });
      }
      drawThumbs();
    }
    if (fileIn) {
      fileIn.onchange = () => { addFiles(Array.from(fileIn.files)); fileIn.value = ''; };
      const drop = d.querySelector('#drop');
      drop.ondragover = ev => { ev.preventDefault(); drop.classList.add('drag'); };
      drop.ondragleave = () => drop.classList.remove('drag');
      drop.ondrop = ev => { ev.preventDefault(); drop.classList.remove('drag'); addFiles(Array.from(ev.dataTransfer.files)); };
    }
    const val = id => { const el = d.querySelector('#f-' + id); return el ? el.value.trim() : ''; };
    d.querySelector('[data-draft]').onclick = () => {
      db.drafts[a.id] = { link: val('link'), files, attendance: val('att'), text: val('text'), note: val('note') };
      save(); d.close(); toast('Draft saved'); rerender();
    };
    d.querySelector('[data-submit]').onclick = () => {
      let ok = true;
      if (needLink) { const v = val('link'); if (!v) { err('link', 'Paste the link to your post.'); ok = false; } else if (!/^https?:\/\/[^\s.]+\.[^\s]{2,}/i.test(v)) { err('link', 'That does not look like a link. It should start with https://'); ok = false; } else err('link', ''); }
      if ((needShot || needPhotos) && !files.length) { err('files', needPhotos ? 'Add at least one photo from the event.' : 'Add a screenshot of your post.'); ok = false; }
      if (needPhotos) { const v = +val('att'); if (!v || v < 1) { err('att', 'Enter how many people attended.'); ok = false; } else err('att', ''); }
      if (needText) { const v = val('text'); if (v.length < 20) { err('text', 'Write at least 20 characters.'); ok = false; } else err('text', ''); }
      if (!ok) { const first = d.querySelector('[aria-invalid="true"]'); if (first) first.focus(); return; }
      const s = { id: uid('sub'), assignment_id: a.id, version: subs.length + 1, link_url: val('link'), file_paths: files.map(x => x.src), attendance_count: needPhotos ? +val('att') : null, text: val('text'), note: val('note'), status: 'submitted', created_at: nowIso() };
      db.submissions.push(s);
      a.status = 'submitted'; a.submitted_at = s.created_at; a.reviewed_at = null;
      delete db.drafts[a.id];
      touch(a.ambassador_id);
      admins().forEach(ad => sendNotification(ad.id, { type: 'submission', icon: 'tray-arrow-down', title: s.version > 1 ? 'Resubmission (v' + s.version + ')' : 'New submission', body: P(a.ambassador_id).full_name + ' · ' + t.title, link: '#/admin/review' }));
      save(); d.close(); toast('Submitted for review'); rerender();
    };
  }
  function shrink(file) {
    return new Promise(res => {
      const rd = new FileReader();
      rd.onload = () => {
        const img = new Image();
        img.onload = () => {
          const max = 900; const s = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          res(c.toDataURL('image/jpeg', 0.78));
        };
        img.onerror = () => res(rd.result);
        img.src = rd.result;
      };
      rd.readAsDataURL(file);
    });
  }

  // ---- Announcements (ambassador)
  function markRead(aid) { const u = me(); if (!isRead(aid, u.id)) { db.announcement_reads.push({ announcement_id: aid, user_id: u.id, read_at: nowIso() }); touch(u.id); save(); } }
  const CAT = { campaign: ['Campaign', 'b-campaign'], event: ['Event', 'b-event'], update: ['Update', 'b-update'], rewards: ['Rewards', 'b-rewards'] };
  AMB_VIEWS.announcements = {
    title: 'Announcements',
    render() {
      const u = me(); const all = visibleAnns(u); const unread = all.filter(a => !isRead(a.id, u.id));
      const tabs = [['all', 'All', all], ['unread', 'Unread', unread], ['campaign', 'Campaigns', all.filter(a => a.category === 'campaign')], ['event', 'Events', all.filter(a => a.category === 'event')]];
      const cur = tabs.find(t => t[0] === ui.annTab) || tabs[0];
      const notifs = myNotifs().slice(0, 6);
      const ch = [['Email', u.email_opt_in && db.notification_settings.email], ['WhatsApp', u.whatsapp_opt_in && db.notification_settings.whatsapp], ['Telegram', !!u.telegram_chat_id && db.notification_settings.telegram]];
      return `
      <div class="page-head"><div><h1>Announcements</h1><p>Updates from the Jeroid Angels team. ${unread.length ? unread.length + ' unread.' : 'All caught up.'}</p></div></div>
      <div class="toolbar">
        <div class="seg" role="tablist" aria-label="Filter announcements">${tabs.map(([k, l, arr]) => `<button role="tab" aria-selected="${k === cur[0]}" data-act="anntab" data-k="${k}">${l}${k === 'unread' ? `<span class="n">· ${arr.length}</span>` : ''}</button>`).join('')}</div>
        <div class="toolbar-right"><button class="btn btn-secondary btn-sm" data-act="ann-all" ${unread.length ? '' : 'disabled'}>${ic('checks')}Mark all as read</button></div>
      </div>
      <div class="grid g-main-side" style="align-items:start">
        <div class="stack" style="gap:16px">
          ${cur[2].length ? cur[2].map(a => { const rd = isRead(a.id, u.id); return `<article class="panel ann ${rd ? '' : 'unread'}">
            <div class="ann-meta"><span class="badge ${CAT[a.category][1]}">${CAT[a.category][0]}</span><span>${when(a.published_at)} · ${e(P(a.created_by).full_name)}</span>${a.pinned ? `<span class="pin-mark small">${ic('push-pin')}Pinned</span>` : ''}${rd ? '' : '<span class="sr-only">Unread</span>'}</div>
            <h3>${e(a.title)}</h3><p>${e(a.body)}</p>
            ${rd ? '' : `<div class="ann-foot"><button class="link-btn small" data-act="ann-read" data-id="${a.id}">${ic('check')}Mark as read</button></div>`}
          </article>`; }).join('') : `<div class="panel"><div class="empty">${ic('megaphone-simple')}<b>${cur[0] === 'unread' ? 'No unread announcements' : 'Nothing in this category yet'}</b></div></div>`}
        </div>
        <div class="stack">
          <section class="panel">
            <div class="panel-head"><h2>Notifications</h2>${notifs.some(x => !x.read_at) ? '<button class="link-btn small" data-act="notif-all">Mark all as read</button>' : ''}</div>
            <div class="panel-body" style="padding:8px 8px 12px">${notifs.length ? notifs.map(notifRow).join('') : `<div class="empty"><b>No notifications</b></div>`}</div>
          </section>
          <section class="panel panel-pad">
            <h2>Alerts on your phone</h2>
            <p class="muted small mt-8">New tasks, deadlines and review decisions are also sent to the channels you turn on.</p>
            <div class="chips mt-12">${ch.map(([l, on]) => `<span class="badge ${on ? 'b-success' : 'b-neutral'}">${ic(on ? 'check' : 'minus')}${l} ${on ? 'on' : 'off'}</span>`).join('')}</div>
            <a class="btn btn-secondary btn-sm mt-16" href="#/a/profile">${ic('gear-six')}Change alert settings</a>
          </section>
        </div>
      </div>`;
    },
  };
  addActions({
    anntab: t => { ui.annTab = t.dataset.k; rerender(); },
    'ann-read': t => { markRead(t.dataset.id); rerender(); },
    'ann-all': () => { const u = me(); unreadAnns(u).forEach(a => db.announcement_reads.push({ announcement_id: a.id, user_id: u.id, read_at: nowIso() })); save(); toast('All announcements marked as read'); rerender(); },
  });

  // ---- Leaderboard
  AMB_VIEWS.leaderboard = {
    title: 'Leaderboard',
    render() {
      const u = me(); const all = standings();
      const list = ui.lbTab === 'mine' ? all.filter(x => x.p.campus_id === u.campus_id) : all;
      const top = all.slice(0, 3);
      const mineL = db.ledger.filter(l => l.ambassador_id === u.id);
      const cat = k => mineL.filter(l => (k === 'social' ? ['social', 'text'].includes(l.category) : l.category === k)).reduce((s, l) => s + l.delta, 0);
      const segs = [{ label: 'Social posts', value: Math.max(0, cat('social')), color: SERIES[0] }, { label: 'Referrals', value: Math.max(0, cat('referral')), color: SERIES[1] }, { label: 'Events', value: Math.max(0, cat('event')), color: SERIES[2] }];
      const pts = pointsOf(u.id); const tier = tierOf(pts).cur;
      const s = db.season;
      const podium = [top[1], top[0], top[2]].map((x, i) => x ? `<div class="podium-col p${[2, 1, 3][i]} ${x.p.id === u.id ? 'you' : ''}">${avatar(x.p, 'lg')}<span class="who-name">${e(x.p.full_name)}</span><span class="who-sub">${e(campusShort(x.p.campus_id))}</span><div class="podium-block"><b>${x.rank}</b><span>${n(x.pts)} pts</span></div></div>` : '').join('');
      return `
      <div class="page-head"><div><h1>Leaderboard</h1><p>Ranked by points earned in ${e(s.name)} (${fDM.format(T(s.starts_at))} to ${fDM.format(T(s.ends_at))}).</p></div></div>
      <div class="grid g-side-main" style="align-items:start">
        <div class="stack">
          <section class="panel" style="overflow:hidden"><div class="panel-head"><h2>Top 3</h2><span class="badge">${e(s.name)}</span></div><div class="podium mt-16">${podium}</div></section>
          <section class="panel panel-pad"><h2>Your points breakdown</h2><div class="donut-wrap mt-16">${donut({ segs, center: n(pts), sub: 'pts', label: 'Your points by source' })}${legend(segs)}</div></section>
          <section class="panel panel-pad"><h2>Tiers</h2><p class="muted small mt-8">Based on season points. You are ${tier.name}.</p><div class="chips mt-12">${db.config.tiers.map(t => `<span class="badge ${t.name === tier.name ? 'b-navy' : 'b-neutral'}">${t.name} ${n(t.min)}</span>`).join('')}</div></section>
        </div>
        <section class="panel">
          <div class="panel-head"><h2>Season standings</h2><div class="seg" role="tablist" aria-label="Scope"><button role="tab" aria-selected="${ui.lbTab === 'all'}" data-act="lbtab" data-k="all">All campuses</button><button role="tab" aria-selected="${ui.lbTab === 'mine'}" data-act="lbtab" data-k="mine">${e(campusShort(u.campus_id))}</button></div></div>
          <div class="table-wrap mt-16"><table class="table stack-sm"><thead><tr><th>Rank</th><th>Ambassador</th><th class="r">Points</th><th>Completion</th><th class="r">Referrals</th><th>Trend</th></tr></thead><tbody>
          ${list.slice(0, 25).map(x => `<tr class="${x.p.id === u.id ? 'is-me' : ''}"><td data-label="Rank"><span class="rank ${x.rank <= 3 ? 'r' + x.rank : ''}">${x.rank}</span></td><td class="cell-main"><div class="who">${avatar(x.p, 'sm')}<div><div class="who-name">${e(x.p.full_name)}${x.p.id === u.id ? ' <span class="muted">(you)</span>' : ''}</div><div class="who-sub">${e(campusShort(x.p.campus_id))}</div></div></div></td><td class="r" data-label="Points"><span class="pts">${n(x.pts)}</span></td><td data-label="Completion">${pct(x.comp)}</td><td class="r" data-label="Referrals">${x.refs}</td><td data-label="Trend">${trend(x.p.rank_delta)}</td></tr>`).join('')}
          </tbody></table></div>
        </section>
      </div>`;
    },
  };
  addActions({ lbtab: t => { ui.lbTab = t.dataset.k; rerender(); } });

  // ---- Support (ambassador)
  AMB_VIEWS.support = {
    title: 'Support & Feedback',
    render() {
      const u = me();
      const mine = db.tickets.filter(t => t.ambassador_id === u.id).sort((a, b) => T(b.created_at) - T(a.created_at));
      const open = mine.filter(t => t.status !== 'resolved'), res = mine.filter(t => t.status === 'resolved');
      const list = ui.supTab === 'open' ? open : res;
      if (!ui.supSel || !list.find(t => t.id === ui.supSel)) ui.supSel = (list[0] || {}).id || null;
      const sel = db.tickets.find(t => t.id === ui.supSel);
      const f = ui.supForm || (ui.supForm = { type: 'question', task: '', subject: '', message: '', file: null });
      const myTasks = myLive(u.id).map(a => TK(a.task_id));
      return `
      <div class="page-head"><div><h1>Support &amp; Feedback</h1><p>Ask a question, report a problem or share an idea with the team.</p></div></div>
      <div class="grid g-half" style="align-items:start">
        <section class="panel panel-pad">
          <h2>New request</h2>
          <form id="sup-form" class="stack mt-16" style="gap:18px" novalidate>
            <div class="field"><span class="field-label" id="sup-type-l">Type</span><div class="choices" role="radiogroup" aria-labelledby="sup-type-l">${[['question', 'Question', 'question'], ['problem', 'Problem', 'warning'], ['feedback', 'Feedback', 'lightbulb']].map(([k, l, i]) => `<button type="button" class="choice" role="radio" aria-checked="${f.type === k}" data-act="sup-type" data-k="${k}">${ic(i)}${l}</button>`).join('')}</div></div>
            <div class="field"><label for="s-task">Related task <span class="opt">(optional)</span></label><select id="s-task" class="select"><option value="">None</option>${myTasks.map(t => `<option value="${t.id}" ${f.task === t.id ? 'selected' : ''}>${e(t.title)}</option>`).join('')}</select></div>
            <div class="field"><label for="s-subj">Subject</label><input id="s-subj" class="input" maxlength="90" value="${e(f.subject)}" placeholder="Summarise it in a few words" aria-describedby="e-subj"><div class="field-error" id="e-subj" hidden></div></div>
            <div class="field"><label for="s-msg">Message</label><textarea id="s-msg" class="textarea" rows="4" placeholder="What happened, and what did you expect?" aria-describedby="e-msg">${e(f.message)}</textarea><div class="field-error" id="e-msg" hidden></div></div>
            <div class="spread" style="flex-wrap:wrap">
              <label class="btn btn-secondary btn-sm" style="position:relative">${ic('paperclip')}${f.file ? e(f.file) : 'Attach screenshot'}<input id="s-file" type="file" accept="image/png,image/jpeg,image/webp" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label>
              <button class="btn btn-primary" type="submit">${ic('paper-plane-tilt')}Send request</button>
            </div>
          </form>
        </section>
        <section class="panel">
          <div class="panel-head"><h2>My requests</h2><div class="seg" role="tablist"><button role="tab" aria-selected="${ui.supTab === 'open'}" data-act="suptab" data-k="open">Open<span class="n">· ${open.length}</span></button><button role="tab" aria-selected="${ui.supTab === 'resolved'}" data-act="suptab" data-k="resolved">Resolved<span class="n">· ${res.length}</span></button></div></div>
          <div class="panel-body" style="padding-top:12px">
            ${list.length ? `<div class="qlist" style="padding:0">${list.map(t => `<button class="qitem" aria-selected="${t.id === ui.supSel}" data-act="supsel" data-id="${t.id}"><span class="li-icon">${ic({ question: 'question', problem: 'warning', feedback: 'lightbulb' }[t.type])}</span><span class="qitem-main"><span class="li-title">${e(t.subject)}</span><br><span class="li-sub">Sent ${when(t.created_at)} · ${t.status === 'open' ? 'Waiting for the team' : t.status === 'replied' ? 'The team replied' : 'Resolved'}</span></span>${ticketBadge(t)}</button>`).join('')}</div>` : `<div class="empty">${ic('chat-circle')}<b>${ui.supTab === 'open' ? 'No open requests' : 'No resolved requests yet'}</b></div>`}
            ${sel ? `<hr class="divider">${threadView(sel, 'ambassador')}` : ''}
          </div>
        </section>
      </div>`;
    },
    bind() {
      const f = ui.supForm;
      const form = $('#sup-form');
      ['s-task', 's-subj', 's-msg'].forEach(id => { const el = $('#' + id); el.oninput = el.onchange = () => { f.task = $('#s-task').value; f.subject = $('#s-subj').value; f.message = $('#s-msg').value; }; });
      $('#s-file').onchange = ev => { const fi = ev.target.files[0]; if (fi) { f.file = fi.name; rerender(); } };
      form.onsubmit = ev => {
        ev.preventDefault();
        const err = (id, m) => { const el = $('#e-' + id); el.hidden = !m; el.innerHTML = m ? ic('warning-circle') + e(m) : ''; $('#s-' + id).setAttribute('aria-invalid', m ? 'true' : 'false'); };
        let ok = true;
        if (f.subject.trim().length < 4) { err('subj', 'Add a short subject.'); ok = false; } else err('subj', '');
        if (f.message.trim().length < 10) { err('msg', 'Tell us a bit more (at least 10 characters).'); ok = false; } else err('msg', '');
        if (!ok) return;
        const u = me();
        const t = { id: uid('tkt'), ambassador_id: u.id, type: f.type, subject: f.subject.trim(), related_task_id: f.task || null, status: 'open', created_at: nowIso() };
        db.tickets.push(t);
        db.ticket_messages.push({ id: uid('msg'), ticket_id: t.id, sender_id: u.id, body: f.message.trim(), attachment_paths: f.file ? [f.file] : [], created_at: nowIso() });
        admins().forEach(a => sendNotification(a.id, { type: 'ticket', icon: 'lifebuoy', title: 'New support request', body: u.full_name + ' · ' + t.subject, link: '#/admin/tickets' }));
        touch(u.id); ui.supForm = null; ui.supTab = 'open'; ui.supSel = t.id; save(); toast('Request sent. The team usually replies within a day.'); rerender();
      };
      bindThread();
    },
  };
  const ticketBadge = t => t.status === 'resolved' ? '<span class="badge b-resolved">Resolved</span>' : t.status === 'replied' ? '<span class="badge b-replied">Replied</span>' : t.type === 'feedback' ? '<span class="badge b-feedback">Feedback</span>' : '<span class="badge b-open">Open</span>';
  function threadView(t, as) {
    const msgs = db.ticket_messages.filter(m => m.ticket_id === t.id).sort((a, b) => T(a.created_at) - T(b.created_at));
    return `<div class="thread" aria-label="Conversation">${msgs.map(m => { const p = P(m.sender_id); const isAdmin = p.role === 'admin'; return `<div class="msg ${isAdmin ? 'admin' : ''}">${avatar(p, 'sm')}<div class="msg-body"><div class="msg-head"><b>${isAdmin && as === 'ambassador' ? 'Jeroid Angels team' : e(p.full_name)}</b>${isAdmin && as === 'ambassador' ? `<span class="xs muted">${e(p.full_name)}</span>` : ''}<time datetime="${m.created_at}">${when(m.created_at)}${T(m.created_at) < Date.now() - DAY ? ', ' + fT.format(T(m.created_at)) : ''}</time></div><p>${e(m.body)}</p>${m.attachment_paths.length ? m.attachment_paths.map(a => `<span class="attach">${ic('image')}${e(a)}</span>`).join(' ') : ''}</div></div>`; }).join('')}
      ${as === 'ambassador' && t.status !== 'resolved' ? `<form class="row" id="amb-reply" style="align-items:flex-end"><div class="field" style="flex:1"><label class="sr-only" for="ar">Reply</label><textarea id="ar" class="textarea" rows="2" style="min-height:60px" placeholder="Add a reply"></textarea></div><button class="btn btn-secondary" type="submit">${ic('paper-plane-tilt')}Send</button></form>` : ''}</div>`;
  }
  function bindThread() {
    const f = $('#amb-reply'); if (!f) return;
    f.onsubmit = ev => {
      ev.preventDefault(); const v = $('#ar').value.trim(); if (!v) { $('#ar').focus(); return; }
      const t = db.tickets.find(x => x.id === ui.supSel);
      db.ticket_messages.push({ id: uid('msg'), ticket_id: t.id, sender_id: me().id, body: v, attachment_paths: [], created_at: nowIso() });
      t.status = 'open'; touch(me().id);
      admins().forEach(a => sendNotification(a.id, { type: 'ticket', icon: 'chat-circle-text', title: 'Ambassador replied', body: me().full_name + ' · ' + t.subject, link: '#/admin/tickets?open=' + t.id }));
      save(); toast('Reply sent'); rerender();
    };
  }
  addActions({
    'sup-type': t => { ui.supForm.type = t.dataset.k; rerender(); },
    suptab: t => { ui.supTab = t.dataset.k; ui.supSel = null; rerender(); },
    supsel: t => { ui.supSel = t.dataset.id; rerender(); },
  });

  // ---- Profile & alerts
  AMB_VIEWS.profile = {
    title: 'Profile & alerts',
    render() {
      const u = me(); const s = db.notification_settings;
      const tier = tierOf(pointsOf(u.id)).cur.name;
      const row = (id, icon, label, sub, on, disabledBy) => `<div class="setting">${ic(icon)}<div style="flex:1"><label for="${id}" class="strong">${label}</label><div class="small muted">${sub}</div>${disabledBy ? `<div class="xs warn-t mt-8">${disabledBy}</div>` : ''}</div><span class="switch"><input type="checkbox" id="${id}" ${on ? 'checked' : ''} role="switch"><span></span></span></div>`;
      return `
      <div class="page-head"><div><h1>Profile &amp; alerts</h1><p>Your details and how you hear from us.</p></div></div>
      <div class="grid g-half" style="align-items:start">
        <section class="panel panel-pad">
          <div class="who">${avatar(u, 'lg')}<div><div class="who-name" style="font-size:var(--fs-lg)">${e(u.full_name)}</div><div class="who-sub">${e(u.email)} · ${tier} tier · code ${e(u.referral_code)}</div></div></div>
          <form id="prof" class="stack mt-24" style="gap:18px" novalidate>
            <div class="field"><label for="p-name">Full name</label><input id="p-name" class="input" value="${e(u.full_name)}" autocomplete="name" aria-describedby="e-name"><div class="field-error" id="e-name" hidden></div></div>
            <div class="field"><label for="p-phone">Phone (for WhatsApp alerts)</label><input id="p-phone" class="input" value="${e(u.phone)}" type="tel" autocomplete="tel" aria-describedby="e-phone"><div class="field-error" id="e-phone" hidden></div></div>
            <div class="field"><label for="p-campus">Campus</label><select id="p-campus" class="select">${db.campuses.map(c => `<option value="${c.id}" ${u.campus_id === c.id ? 'selected' : ''}>${e(c.name)} (${e(c.short_name)})</option>`).join('')}</select><div class="field-hint">Changing campus moves you to that campus's targeted tasks from now on.</div></div>
            <div><button class="btn btn-primary" type="submit">Save changes</button></div>
          </form>
        </section>
        <section class="panel panel-pad">
          <h2>Alerts</h2><p class="muted small mt-8">In-app notifications are always on. Choose where else we reach you.</p>
          <div class="mt-12">
            ${row('o-email', 'envelope-simple', 'Email', e(u.email), u.email_opt_in, s.email ? '' : 'Email alerts are paused by the programme team.')}
            ${row('o-wa', 'whatsapp-logo', 'WhatsApp', e(u.phone || 'Add a phone number first'), u.whatsapp_opt_in, s.whatsapp ? '' : 'WhatsApp alerts are paused by the programme team.')}
            ${row('o-tg', 'telegram-logo', 'Telegram', u.telegram_chat_id ? 'Connected' : 'Turning this on connects your Telegram account', !!u.telegram_chat_id, s.telegram ? '' : 'Telegram alerts are paused by the programme team.')}
          </div>
        </section>
      </div>`;
    },
    bind() {
      const u = me();
      $('#prof').onsubmit = ev => {
        ev.preventDefault();
        const name = $('#p-name').value.trim(), phone = $('#p-phone').value.trim();
        const err = (id, m) => { const el = $('#e-' + id); el.hidden = !m; el.innerHTML = m ? ic('warning-circle') + e(m) : ''; $('#p-' + id).setAttribute('aria-invalid', m ? 'true' : 'false'); };
        let ok = true;
        if (name.length < 3) { err('name', 'Enter your full name.'); ok = false; } else err('name', '');
        if (phone && !/^\+?[\d\s-]{10,16}$/.test(phone)) { err('phone', 'Use a phone number like +234 803 000 0000.'); ok = false; } else err('phone', '');
        if (!ok) return;
        u.full_name = name; u.phone = phone; u.campus_id = $('#p-campus').value; touch(u.id); save(); toast('Profile saved'); rerender();
      };
      $('#o-email').onchange = ev => { u.email_opt_in = ev.target.checked; save(); toast('Email alerts ' + (ev.target.checked ? 'on' : 'off')); };
      $('#o-wa').onchange = ev => { u.whatsapp_opt_in = ev.target.checked; save(); toast('WhatsApp alerts ' + (ev.target.checked ? 'on' : 'off')); };
      $('#o-tg').onchange = ev => { u.telegram_chat_id = ev.target.checked ? 'tg_demo_' + u.id : null; save(); toast(ev.target.checked ? 'Telegram connected (demo)' : 'Telegram disconnected'); rerender(); };
    },
  };

  // ================================================================ ADMIN VIEWS
  const ADMIN_VIEWS = {};

  function weeklySeries(weeks, fn) {
    const out = [];
    const end = new Date(); end.setHours(23, 59, 59, 999);
    for (let i = weeks - 1; i >= 0; i--) { const to = end.getTime() - i * 7 * DAY, from = to - 7 * DAY; out.push({ from, to, v: fn(from, to) }); }
    return out;
  }
  const subsBetween = (from, to) => db.submissions.filter(s => { const t = T(s.created_at); return t > from && t <= to; }).length;
  function completionBetween(from, to) {
    let done = 0, tot = 0;
    db.assignments.forEach(a => { const t = TK(a.task_id); const due = T(t.due_at); if (due > from && due <= to && due < Date.now()) { tot++; if (a.status === 'approved') done++; } });
    return tot ? done / tot : null;
  }
  function turnaroundBetween(from, to) {
    const xs = [];
    db.reviews.forEach(r => { const t = T(r.created_at); if (t > from && t <= to) { const s = db.submissions.find(x => x.id === r.submission_id); if (s) xs.push((t - T(s.created_at)) / DAY); } });
    return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
  }

  // ---- Overview
  ADMIN_VIEWS.overview = {
    title: 'Overview',
    render() {
      const amb = ambassadorsActive(); const all = ambassadorsAll().filter(p => p.status !== 'pending');
      const weekAgo = Date.now() - 7 * DAY;
      const activeWeek = amb.filter(p => p.last_active_at && T(p.last_active_at) > weekAgo).length;
      const live = db.assignments.filter(a => TK(a.task_id).status === 'published');
      const done = db.assignments.filter(a => a.status === 'approved').length;
      const pending = live.filter(a => ['assigned', 'submitted', 'redo_requested'].includes(a.status)).length;
      const overdue = live.filter(isOverdue);
      const queue = pendingQueue();
      const oldest = queue[0];
      const inactive = amb.filter(p => activityState(p) === 'inactive');
      const byTask = {}; overdue.forEach(a => { byTask[a.task_id] = (byTask[a.task_id] || 0) + 1; });
      const tix = openTickets(); const stale = tix.filter(t => t.status === 'open' && Date.now() - T(t.created_at) > DAY).length;
      const top = standings().slice(0, 6);
      const series = ui.ovRange === '12w' ? weeklySeries(12, subsBetween).map((x, i) => ({ l: 'W' + (i + 1), v: x.v, t: fDM.format(x.from + DAY) + '–' + fDM.format(x.to) })) : Array.from({ length: 30 }, (_, i) => { const end = new Date(); end.setHours(23, 59, 59, 999); const to = end.getTime() - (29 - i) * DAY; return { l: fDM.format(to), v: subsBetween(to - DAY, to), t: fD.format(to) }; });
      return `
      <div class="page-head"><div><h1>Overview</h1><p>What is happening across the programme right now.</p></div><div class="page-actions"><button class="btn btn-secondary" data-act="export-amb">${ic('download-simple')}Export CSV</button><a class="btn btn-primary" href="#/admin/tasks/new">${ic('plus')}New task</a></div></div>
      <div class="panel kpis">
        <a class="kpi kpi-link" href="#/admin/ambassadors"><div class="kpi-label">Ambassadors</div><div class="kpi-value">${all.length}</div><div class="kpi-note"><span class="up">${activeWeek} active</span> this week</div></a>
        <a class="kpi kpi-link" href="#/admin/tasks"><div class="kpi-label">Tasks done vs pending</div><div class="kpi-value">${n(done)} <small>/ ${n(pending)}</small></div><div class="kpi-note">${pct(done / ((done + pending) || 1))} of all assigned work approved</div></a>
        <a class="kpi kpi-link" href="#/admin/ambassadors?tab=overdue"><div class="kpi-label">Overdue tasks</div><div class="kpi-value">${overdue.length}</div><div class="kpi-note ${overdue.length ? 'down' : ''}">${new Set(overdue.map(a => a.ambassador_id)).size} ambassadors</div></a>
        <a class="kpi kpi-link" href="#/admin/review"><div class="kpi-label">Awaiting review</div><div class="kpi-value">${queue.length}</div><div class="kpi-note ${oldest && Date.now() - T(oldest.submitted_at) > DAY ? 'down' : ''}">${oldest ? 'Oldest: ' + age(oldest.submitted_at) : 'Queue is clear'}</div></a>
      </div>
      <div class="grid g-main-side">
        <section class="panel">
          <div class="panel-head"><h2>Submissions per ${ui.ovRange === '12w' ? 'week' : 'day'}</h2><div class="seg"><button aria-pressed="${ui.ovRange === '12w'}" data-act="ovrange" data-k="12w">12 weeks</button><button aria-pressed="${ui.ovRange === '30d'}" data-act="ovrange" data-k="30d">30 days</button></div></div>
          <div class="panel-body">${lineChart({ labels: series.map(x => x.l), values: series.map(x => x.v), tip: (l, v) => `${v} submissions`, label: 'Submissions over time' })}</div>
        </section>
        <section class="panel">
          <div class="panel-head"><h2>Needs attention</h2></div>
          <div class="panel-body" style="padding-top:6px"><ul class="list">
            <li class="li"><span class="li-icon" style="color:var(--danger)">${ic('warning')}</span><div class="li-main"><div class="li-title">${inactive.length} ${plural(inactive.length, 'ambassador')} inactive ${db.config.inactiveDays}+ days</div><div class="li-sub">${inactive.length ? e(inactive.map(p => p.full_name.split(' ')[0] + ' ' + p.full_name.split(' ')[1][0] + '.').join(', ')) : 'Everyone has been active recently'}</div></div>${inactive.length ? '<button class="btn btn-secondary btn-sm" data-act="nudge-all">Nudge</button>' : ''}</li>
            <li class="li"><span class="li-icon" style="color:var(--warning-ink)">${ic('clock')}</span><div class="li-main"><div class="li-title">${overdue.length} overdue ${plural(overdue.length, 'task')}</div><div class="li-sub">${Object.entries(byTask).map(([k, v]) => e(TK(k).title.split(' ').slice(0, 3).join(' ')) + ' (' + v + ')').join(', ') || 'Nothing overdue'}</div></div>${overdue.length ? '<a class="btn btn-secondary btn-sm" href="#/admin/ambassadors?tab=overdue">View</a>' : ''}</li>
            <li class="li"><span class="li-icon" style="color:var(--blue)">${ic('lifebuoy')}</span><div class="li-main"><div class="li-title">${tix.length} open support ${plural(tix.length, 'ticket')}</div><div class="li-sub">${stale ? stale + ' waiting over 24 hours' : 'None waiting over 24 hours'}</div></div>${tix.length ? '<a class="btn btn-secondary btn-sm" href="#/admin/tickets">Reply</a>' : ''}</li>
          </ul></div>
        </section>
      </div>
      <div class="grid g-main-side mt-24">
        <section class="panel">
          <div class="panel-head"><h2>Top ambassadors</h2><a href="#/admin/ambassadors">View all ${all.length} ${ic('arrow-right')}</a></div>
          <div class="table-wrap mt-16"><table class="table stack-sm"><thead><tr><th>Ambassador</th><th class="r">Points</th><th>Completion</th><th class="r">Done</th><th>Status</th></tr></thead><tbody>
          ${top.map(x => `<tr data-act="amb-open" data-id="${x.p.id}" style="cursor:pointer"><td class="cell-main"><div class="who">${avatar(x.p, 'sm')}<div><div class="who-name">${e(x.p.full_name)}</div><div class="who-sub">${e(campusShort(x.p.campus_id))}</div></div></div></td><td class="r" data-label="Points"><span class="pts">${n(x.pts)}</span></td><td data-label="Completion">${compBar(x.comp)}</td><td class="r" data-label="Done">${db.assignments.filter(a => a.ambassador_id === x.p.id && a.status === 'approved').length}</td><td data-label="Status">${stateBadge(activityState(x.p))}</td></tr>`).join('')}
          </tbody></table></div>
        </section>
        <section class="panel">
          <div class="panel-head"><h2>Review queue</h2><a href="#/admin/review">Open ${ic('arrow-right')}</a></div>
          <div class="panel-body" style="padding-top:6px">${queue.length ? `<ul class="list">${queue.slice(0, 4).map(a => { const t = TK(a.task_id), p = P(a.ambassador_id); return `<li><a class="li" href="#/admin/review?open=${a.id}" style="color:inherit;text-decoration:none"><span class="li-icon" style="color:var(--blue)">${ic(TYPE[t.type].icon)}</span><span class="li-main"><span class="li-title truncate" style="display:block">${e(t.title)}</span><span class="li-sub">${e(p.full_name)} · ${e(campusShort(p.campus_id))}</span></span><span class="age ${Date.now() - T(a.submitted_at) > DAY ? 'old' : ''}">${age(a.submitted_at)}</span></a></li>`; }).join('')}</ul>` : `<div class="empty">${ic('check-circle')}<b>Queue is clear</b><span>New submissions appear here.</span></div>`}</div>
        </section>
      </div>`;
    },
    bind() { },
  };
  function nudge(list) {
    list.forEach(p => {
      sendNotification(p.id, { type: 'nudge', icon: 'hand-waving', title: 'We miss you', body: 'You have open tasks waiting. Even one this week keeps you in the running.', link: '#/a/tasks' }, 'alert_inactive');
      db.nudges.push({ ambassador_id: p.id, at: nowIso(), by: session.userId });
    });
    save();
    toast(db.notification_settings.alert_inactive ? `Nudge sent to ${list.length} ${plural(list.length, 'ambassador')}` : 'Inactivity nudges are turned off in Notifications', db.notification_settings.alert_inactive ? 'ok' : 'err');
  }
  addActions({
    ovrange: t => { ui.ovRange = t.dataset.k; rerender(); },
    'nudge-all': () => { const list = ambassadorsActive().filter(p => activityState(p) === 'inactive'); confirmDialog({ title: `Nudge ${list.length} inactive ${plural(list.length, 'ambassador')}?`, body: list.map(p => p.full_name).join(', ') + ' get an in-app reminder, plus email or WhatsApp where they opted in.', ok: 'Send nudge', onOk: () => { nudge(list); rerender(); } }); },
    'nudge-one': t => { nudge([P(t.dataset.id)]); rerender(); },
    'export-amb': () => downloadCSV('jeroid-angels-ambassadors.csv', [['Name', 'Campus', 'Email', 'Status', 'Points', 'Tier', 'Completion', 'Referrals', 'Last active'], ...ambassadorsAll().map(p => { const pts = pointsOf(p.id); return [p.full_name, campusShort(p.campus_id), p.email, activityState(p), pts, tierOf(pts).cur.name, pct(completion(p.id)), refCount(p.id), p.last_active_at ? p.last_active_at.slice(0, 10) : '']; })]),
    'amb-open': t => openAmbassador(t.dataset.id),
  });

  // ---- Tasks list
  ADMIN_VIEWS.tasks = {
    title: 'Tasks',
    render(r) {
      if (r.parts[2] === 'new' || r.parts[2] === 'edit') return taskForm(r);
      const tabs = [['published', 'Published'], ['draft', 'Drafts'], ['archived', 'Archived']].map(([k, l]) => [k, l, db.tasks.filter(t => t.status === k)]);
      const cur = tabs.find(t => t[0] === ui.tasksTab) || tabs[0];
      const list = cur[2].slice().sort((a, b) => cur[0] === 'archived' ? T(b.due_at) - T(a.due_at) : T(a.due_at) - T(b.due_at));
      return `
      <div class="page-head"><div><h1>Tasks</h1><p>Create tasks, target them, and track how far each one has got.</p></div><div class="page-actions"><a class="btn btn-primary" href="#/admin/tasks/new">${ic('plus')}New task</a></div></div>
      <div class="toolbar"><div class="seg" role="tablist">${tabs.map(([k, l, arr]) => `<button role="tab" aria-selected="${k === cur[0]}" data-act="tasktab" data-k="${k}">${l}<span class="n">· ${arr.length}</span></button>`).join('')}</div></div>
      <section class="panel">${list.length ? `<div class="table-wrap"><table class="table stack-sm"><thead><tr><th>Task</th><th>Audience</th><th>Due</th><th>Progress</th><th class="r">Points</th><th></th></tr></thead><tbody>
        ${list.map(t => { const as = db.assignments.filter(a => a.task_id === t.id); const ap = as.filter(a => a.status === 'approved').length; const sb = as.filter(a => a.status === 'submitted').length; const od = as.filter(isOverdue).length; return `<tr><td class="cell-main"><div class="who"><span class="li-icon" style="color:var(--blue)">${ic(TYPE[t.type].icon)}</span><div><a href="#/admin/tasks/edit/${t.id}" class="who-name" style="color:var(--ink)">${e(t.title)}</a><div class="who-sub">${TYPE[t.type].label} · ${PROOF[t.proof_type]}</div></div></div></td><td data-label="Audience">${audienceLabel(t)}</td><td data-label="Due">${t.status === 'published' ? dueLabel(t) : `<span class="due">${fD.format(T(t.due_at))}</span>`}</td><td data-label="Progress">${as.length ? `<div style="min-width:150px"><div class="bar thin"><i style="width:${ap / as.length * 100}%"></i></div><div class="xs muted mt-8">${ap}/${as.length} approved${sb ? ' · ' + sb + ' to review' : ''}${od ? ` · <span class="down">${od} overdue</span>` : ''}</div></div>` : '<span class="muted small">Not published</span>'}</td><td class="r" data-label="Points"><span class="pts">${t.points}</span></td><td><div class="row" style="justify-content:flex-end;gap:6px"><a class="btn btn-secondary btn-sm" href="#/admin/tasks/edit/${t.id}">${ic('pencil-simple')}Edit</a><button class="btn btn-secondary btn-sm" data-act="task-dup" data-id="${t.id}" aria-label="Duplicate ${e(t.title)}">${ic('copy-simple')}</button>${t.status !== 'archived' ? `<button class="btn btn-secondary btn-sm" data-act="task-arch" data-id="${t.id}" aria-label="Archive ${e(t.title)}">${ic('archive')}</button>` : `<button class="btn btn-secondary btn-sm" data-act="task-restore" data-id="${t.id}">Restore</button>`}</div></td></tr>`; }).join('')}
      </tbody></table></div>` : `<div class="empty">${ic('check-square')}<b>No ${cur[1].toLowerCase()} tasks</b>${cur[0] === 'draft' ? '<span>Save a task as a draft to finish it later.</span>' : ''}</div>`}</section>`;
    },
    bind(r) { if (r.parts[2] === 'new' || r.parts[2] === 'edit') bindTaskForm(r); },
  };
  const audienceLabel = t => t.audience_type === 'all' ? 'All ambassadors' : t.audience_type === 'campus' ? (t.campus_ids || []).map(campusShort).join(', ') || 'No campus' : (t.person_ids || []).map(id => (P(id) || {}).full_name).join(', ') || 'No one';
  addActions({
    tasktab: t => { ui.tasksTab = t.dataset.k; rerender(); },
    'task-dup': t => { const src = TK(t.dataset.id); const c = { ...JSON.parse(JSON.stringify(src)), id: uid('task'), title: src.title + ' (copy)', status: 'draft', published_at: null, created_at: nowIso(), created_by: session.userId }; db.tasks.push(c); save(); toast('Duplicated as a draft'); go('#/admin/tasks/edit/' + c.id); },
    'task-arch': t => { const x = TK(t.dataset.id); confirmDialog({ title: 'Archive this task?', body: `“${x.title}” is hidden from ambassadors. Submissions, reviews and points already awarded stay as they are.`, ok: 'Archive', onOk: () => { x.status = 'archived'; save(); toast('Task archived'); rerender(); } }); },
    'task-restore': t => { const x = TK(t.dataset.id); x.status = x.published_at ? 'published' : 'draft'; save(); toast('Task restored'); rerender(); },
  });

  // ---- Create / edit task
  function taskForm(r) {
    const editId = r.parts[2] === 'edit' ? r.parts[3] : null;
    const src = editId ? TK(editId) : null;
    if (!ui.taskForm || ui.taskForm._for !== (editId || 'new')) {
      const due = new Date(Date.now() + 7 * DAY); due.setHours(23, 59, 0, 0);
      ui.taskForm = src ? { _for: editId, title: src.title, description: src.description, type: src.type, due: toLocalInput(T(src.due_at)), points: src.points, proof: src.proof_type, target: src.target_count || 5, audience: src.audience_type, campuses: (src.campus_ids || []).slice(), people: (src.person_ids || []).slice(), notify: src.notify !== false }
        : { _for: 'new', title: '', description: '', type: 'social', due: toLocalInput(due.getTime()), points: 50, proof: 'link_screenshot', target: 5, audience: 'all', campuses: [], people: [], notify: true };
    }
    const f = ui.taskForm;
    const proofOpts = f.type === 'referral' ? ['auto'] : f.type === 'event' ? ['photos_attendance', 'screenshot'] : f.type === 'text' ? ['text'] : ['link', 'screenshot', 'link_screenshot'];
    if (!proofOpts.includes(f.proof)) f.proof = proofOpts[0];
    const published = src && src.status === 'published';
    return `
      <div class="page-head"><div><h1>${src ? 'Edit task' : 'Create task'}</h1><p>${src ? (published ? 'Changes apply to everyone already assigned. Existing submissions are kept.' : 'Finish it, then publish when ready.') : 'Set it up once, then assign it to everyone, a campus or one person.'}</p></div><div class="page-actions"><a class="btn btn-secondary" href="#/admin/tasks">${ic('arrow-left')}All tasks</a></div></div>
      <div class="grid g-main-side" style="align-items:start">
        <section class="panel panel-pad">
          <form id="tf" class="stack" style="gap:22px" novalidate>
            <div class="field"><label for="tf-title">Title</label><input id="tf-title" class="input" maxlength="90" value="${e(f.title)}" placeholder="e.g. Share the Crypto Swap explainer on X" aria-describedby="e-title"><div class="field-error" id="e-title" hidden></div></div>
            <div class="field"><label for="tf-desc">Description and instructions</label><textarea id="tf-desc" class="textarea" rows="4" placeholder="What to do, where to post, what to tag" aria-describedby="e-desc">${e(f.description)}</textarea><div class="field-error" id="e-desc" hidden></div></div>
            <div class="field"><span class="field-label" id="tt-l">Task type</span><div class="choices" role="radiogroup" aria-labelledby="tt-l">${Object.entries(TYPE).map(([k, v]) => `<button type="button" class="choice" role="radio" aria-checked="${f.type === k}" data-act="tf-type" data-k="${k}">${ic(v.icon)}${k === 'text' ? 'Text' : v.label}</button>`).join('')}</div></div>
            <div class="grid g-3" style="gap:16px">
              <div class="field"><label for="tf-due">Deadline</label><input id="tf-due" class="input" type="datetime-local" value="${f.due}" aria-describedby="e-due"><div class="field-error" id="e-due" hidden></div></div>
              <div class="field"><label for="tf-pts">Points</label><input id="tf-pts" class="input" type="number" min="5" max="1000" step="5" value="${f.points}" aria-describedby="e-pts"><div class="field-error" id="e-pts" hidden></div></div>
              <div class="field"><label for="tf-proof">Proof required</label><select id="tf-proof" class="select" ${proofOpts.length === 1 ? 'disabled' : ''}>${proofOpts.map(p => `<option value="${p}" ${f.proof === p ? 'selected' : ''}>${PROOF[p]}</option>`).join('')}</select></div>
            </div>
            ${f.type === 'referral' ? `<div class="field" style="max-width:260px"><label for="tf-target">Verified sign-ups needed</label><input id="tf-target" class="input" type="number" min="1" max="100" value="${f.target}"><div class="field-hint">Counts only sign-ups verified after the task is assigned. Completes automatically.</div></div>` : ''}
            <div class="field"><span class="field-label" id="at-l">Assign to</span><div class="choices" role="radiogroup" aria-labelledby="at-l">${[['all', 'All ambassadors', 'users-three'], ['campus', 'A campus', 'map-pin'], ['person', 'One person', 'user']].map(([k, l, i]) => `<button type="button" class="choice" role="radio" aria-checked="${f.audience === k}" data-act="tf-aud" data-k="${k}">${ic(i)}${l}</button>`).join('')}</div></div>
            ${f.audience === 'campus' ? `<div class="field"><span class="field-label">Campuses selected</span><div class="chips">${f.campuses.map(c => `<span class="chip removable">${e(campusShort(c))}<button type="button" data-act="tf-rmc" data-k="${c}" aria-label="Remove ${e(campusShort(c))}">${ic('x')}</button></span>`).join('')}<select id="tf-addc" class="select select-sm" style="width:170px;border-radius:999px"><option value="">Add campus</option>${db.campuses.filter(c => !f.campuses.includes(c.id)).map(c => `<option value="${c.id}">${e(c.short_name)}</option>`).join('')}</select></div><div class="field-error" id="e-aud" hidden></div></div>` : ''}
            ${f.audience === 'person' ? `<div class="field"><label for="tf-person">Ambassador</label><select id="tf-person" class="select" aria-describedby="e-aud"><option value="">Choose an ambassador</option>${ambassadorsActive().sort((a, b) => a.full_name.localeCompare(b.full_name)).map(p => `<option value="${p.id}" ${f.people[0] === p.id ? 'selected' : ''}>${e(p.full_name)} · ${e(campusShort(p.campus_id))}</option>`).join('')}</select><div class="field-error" id="e-aud" hidden></div></div>` : ''}
            <hr class="divider" style="margin:0">
            <div class="spread" style="flex-wrap:wrap;gap:16px">
              <label class="row" style="gap:12px;cursor:pointer"><span class="switch"><input type="checkbox" id="tf-notify" role="switch" ${f.notify ? 'checked' : ''}><span></span></span>Notify ambassadors on publish</label>
              <div class="row" style="gap:10px;flex-wrap:wrap">${published ? '' : '<button type="button" class="btn btn-secondary" data-act="tf-draft">Save draft</button>'}<button type="submit" class="btn btn-primary">${ic('paper-plane-tilt')}${published ? 'Save changes' : 'Publish task'}</button></div>
            </div>
          </form>
        </section>
        <div class="stack">
          <section class="panel"><div class="panel-head"><h2>Ambassador preview</h2><span class="badge">Live</span></div><div class="panel-body" id="tf-preview">${taskPreview()}</div></section>
          <section class="panel panel-pad" id="tf-aud">${audienceBox()}</section>
        </div>
      </div>`;
  }
  function toLocalInput(t) { const d = new Date(t); const p = x => String(x).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; }
  function draftTaskFromForm() { const f = ui.taskForm; return { title: f.title || 'Task title', description: f.description || 'The instructions you write appear here.', type: f.type, proof_type: f.proof, points: +f.points || 0, due_at: new Date(f.due || Date.now()).toISOString(), audience_type: f.audience, campus_ids: f.campuses, person_ids: f.people, status: 'published' }; }
  function taskPreview() {
    const t = draftTaskFromForm();
    return `<div class="preview-card tcard" style="padding:20px"><div class="spread"><span class="type-tag">${ic(TYPE[t.type].icon)}${TYPE[t.type].label}</span><span class="badge b-assigned">Assigned</span></div><h3>${e(t.title)}</h3><p>${e(t.description.length > 120 ? t.description.slice(0, 117) + '…' : t.description)}</p>${t.type === 'referral' ? `<div class="bar"><i style="width:0"></i></div><div class="xs muted">0 of ${ui.taskForm.target} verified</div>` : ''}<div class="tcard-foot"><span class="due">${ic('clock')}${isNaN(T(t.due_at)) ? 'No deadline' : fD.format(T(t.due_at))}</span><span class="pts">${t.points} pts</span></div></div>`;
  }
  function audienceBox() {
    const t = draftTaskFromForm(); const aud = audienceOf(t);
    const by = {}; aud.forEach(p => { by[p.campus_id] = (by[p.campus_id] || 0) + 1; });
    const s = db.notification_settings;
    const ch = ['in-app', s.email && 'email', s.whatsapp && 'WhatsApp', s.telegram && 'Telegram'].filter(Boolean);
    return `<h2>Audience</h2><div class="row mt-16" style="align-items:baseline;gap:10px"><span class="audience-num">${aud.length}</span><span class="muted">${plural(aud.length, 'ambassador')} will receive this task</span></div><p class="small muted mt-12">${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([c, k]) => `${e(campusShort(c))} ${k}`).join(' · ') || 'Pick who should get it.'}</p><p class="small muted mt-8">${ui.taskForm.notify ? 'Alerts go out by ' + ch.join(', ') + ', where each ambassador opted in.' : 'No alerts will be sent on publish.'}</p>`;
  }
  function bindTaskForm(r) {
    const f = ui.taskForm; const form = $('#tf');
    const sync = () => {
      f.title = $('#tf-title').value; f.description = $('#tf-desc').value; f.due = $('#tf-due').value; f.points = $('#tf-pts').value;
      if ($('#tf-proof')) f.proof = $('#tf-proof').value; if ($('#tf-target')) f.target = $('#tf-target').value;
      if ($('#tf-person')) f.people = $('#tf-person').value ? [$('#tf-person').value] : [];
      f.notify = $('#tf-notify').checked;
      $('#tf-preview').innerHTML = taskPreview(); $('#tf-aud').innerHTML = audienceBox();
    };
    form.oninput = sync; form.onchange = sync;
    const addc = $('#tf-addc'); if (addc) addc.onchange = () => { if (addc.value) { f.campuses.push(addc.value); rerender(); } };
    const err = (id, m) => { const el = $('#e-' + id); if (!el) return; el.hidden = !m; el.innerHTML = m ? ic('warning-circle') + e(m) : ''; const inp = $('#tf-' + id); if (inp) inp.setAttribute('aria-invalid', m ? 'true' : 'false'); };
    function validate(publish) {
      let ok = true;
      if (f.title.trim().length < 5) { err('title', 'Give the task a clear title (at least 5 characters).'); ok = false; } else err('title', '');
      if (publish) {
        if (f.description.trim().length < 15) { err('desc', 'Add instructions so ambassadors know what counts as done.'); ok = false; } else err('desc', '');
        if (!f.due || isNaN(Date.parse(f.due))) { err('due', 'Pick a deadline.'); ok = false; } else if (Date.parse(f.due) < Date.now()) { err('due', 'The deadline is in the past.'); ok = false; } else err('due', '');
        if (!(+f.points >= 5 && +f.points <= 1000)) { err('pts', 'Points must be between 5 and 1,000.'); ok = false; } else err('pts', '');
        if (f.audience === 'campus' && !f.campuses.length) { err('aud', 'Add at least one campus.'); ok = false; }
        else if (f.audience === 'person' && !f.people.length) { err('aud', 'Choose who gets this task.'); ok = false; } else err('aud', '');
      }
      if (!ok) { const first = $('[aria-invalid="true"]') || $('.field-error:not([hidden])'); if (first && first.focus) first.focus(); }
      return ok;
    }
    function persistTask(status) {
      const editId = f._for !== 'new' ? f._for : null;
      let t = editId ? TK(editId) : null;
      const data = { title: f.title.trim(), description: f.description.trim(), type: f.type, proof_type: f.proof, points: +f.points, due_at: new Date(f.due).toISOString(), target_count: f.type === 'referral' ? +f.target : null, audience_type: f.audience, campus_ids: f.audience === 'campus' ? f.campuses.slice() : [], person_ids: f.audience === 'person' ? f.people.slice() : [], notify: f.notify };
      if (!t) { t = { id: uid('task'), created_by: session.userId, created_at: nowIso(), published_at: null, status: 'draft' }; db.tasks.push(t); }
      Object.assign(t, data);
      let added = 0, removed = 0;
      if (status === 'published') {
        const wasPublished = t.status === 'published';
        t.status = 'published'; if (!t.published_at) t.published_at = nowIso();
        const aud = audienceOf(t); const ids = new Set(aud.map(p => p.id));
        aud.forEach(p => {
          if (!db.assignments.some(a => a.task_id === t.id && a.ambassador_id === p.id)) {
            db.assignments.push({ id: uid('asg'), task_id: t.id, ambassador_id: p.id, status: 'assigned', submitted_at: null, reviewed_at: null, points_awarded: null, created_at: nowIso() });
            added++;
            if (t.notify) sendNotification(p.id, { type: 'task', icon: 'check-square', title: 'New task', body: t.title + ' · ' + t.points + ' pts · due ' + fD.format(T(t.due_at)), link: '#/a/tasks' }, 'alert_new_task');
          }
        });
        // Retargeting never wipes work: only untouched assignments outside the new audience are removed.
        db.assignments = db.assignments.filter(a => { if (a.task_id !== t.id || ids.has(a.ambassador_id)) return true; const untouched = a.status === 'assigned' && !subsOf(a.id).length; if (untouched) removed++; return !untouched; });
        save();
        toast(wasPublished ? `Saved. ${added ? added + ' newly assigned. ' : ''}${removed ? removed + ' unassigned. ' : ''}Existing submissions kept.` : `Published to ${aud.length} ${plural(aud.length, 'ambassador')}${t.notify ? ' and notified them' : ''}`);
      } else { t.status = 'draft'; save(); toast('Draft saved'); }
      ui.taskForm = null; ui.tasksTab = t.status; go('#/admin/tasks');
    }
    form.onsubmit = ev => { ev.preventDefault(); sync(); if (validate(true)) persistTask('published'); };
    ACTIONS['tf-draft'] = () => { sync(); if (validate(false)) persistTask('draft'); };
  }
  addActions({
    'tf-type': t => { ui.taskForm.type = t.dataset.k; if (t.dataset.k === 'event' && +ui.taskForm.points < 100) ui.taskForm.points = 300; rerender(); },
    'tf-aud': t => { ui.taskForm.audience = t.dataset.k; rerender(); },
    'tf-rmc': t => { ui.taskForm.campuses = ui.taskForm.campuses.filter(c => c !== t.dataset.k); rerender(); },
  });

  // ---- Review queue
  ADMIN_VIEWS.review = {
    title: 'Review Queue',
    render(r) {
      if (r.q.open) { const a = db.assignments.find(x => x.id === r.q.open); if (a) { ui.revSel = a.id; ui.revTab = { submitted: 'pending', redo_requested: 'redo', approved: 'approved', rejected: 'rejected' }[a.status] || 'pending'; } }
      const byStatus = st => db.assignments.filter(a => a.status === st && lastSub(a.id));
      const tabs = [['pending', 'Pending', pendingQueue()], ['redo', 'Redo', byStatus('redo_requested')], ['approved', 'Approved', byStatus('approved')], ['rejected', 'Rejected', byStatus('rejected')]];
      const cur = tabs.find(t => t[0] === ui.revTab) || tabs[0];
      let list = cur[2].filter(a => ui.revType === 'all' || TK(a.task_id).type === ui.revType);
      if (cur[0] !== 'pending') list = list.sort((a, b) => T(b.reviewed_at || b.submitted_at) - T(a.reviewed_at || a.submitted_at));
      const pageSize = 25; const pages = Math.max(1, Math.ceil(list.length / pageSize)); ui.revPage = clamp(ui.revPage, 0, pages - 1);
      const pageList = list.slice(ui.revPage * pageSize, ui.revPage * pageSize + pageSize);
      if (!ui.revSel || !list.find(a => a.id === ui.revSel)) ui.revSel = (pageList[0] || {}).id || null;
      const sel = db.assignments.find(a => a.id === ui.revSel);
      return `
      <div class="page-head"><div><h1>Review Queue</h1><p>${tabs[0][2].length ? `${tabs[0][2].length} ${plural(tabs[0][2].length, 'submission')} waiting. Approve, reject or ask for a redo.` : 'Nothing waiting. New submissions appear here.'}</p></div></div>
      <div class="toolbar">
        <div class="seg" role="tablist">${tabs.map(([k, l, arr]) => `<button role="tab" aria-selected="${k === cur[0]}" data-act="revtab" data-k="${k}">${l}<span class="n">· ${arr.length}</span></button>`).join('')}</div>
        <div class="toolbar-right"><label class="sr-only" for="rtype">Task type</label><select id="rtype" class="select select-sm" style="width:160px"><option value="all">All types</option>${Object.entries(TYPE).map(([k, v]) => `<option value="${k}" ${ui.revType === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>
      </div>
      <div class="grid g-list-detail">
        <section class="panel" aria-label="Submissions">
          ${pageList.length ? `<div class="qlist" role="listbox" aria-label="Submissions">${pageList.map(a => { const t = TK(a.task_id), p = P(a.ambassador_id); const v = subsOf(a.id).length; return `<button class="qitem" role="option" aria-selected="${a.id === ui.revSel}" data-act="revsel" data-id="${a.id}">${avatar(p)}<span class="qitem-main"><span class="li-title truncate" style="display:block">${e(t.title)}</span><span class="li-sub">${e(p.full_name)} · ${e(campusShort(p.campus_id))}${v > 1 ? ' · v' + v : ''}</span></span><span class="age ${cur[0] === 'pending' && Date.now() - T(a.submitted_at) > DAY ? 'old' : ''}">${cur[0] === 'pending' ? age(a.submitted_at) : fDM.format(T(a.reviewed_at || a.submitted_at))}</span></button>`; }).join('')}</div>${pages > 1 ? `<div class="pager"><span>${ui.revPage * pageSize + 1}–${Math.min(list.length, (ui.revPage + 1) * pageSize)} of ${list.length}</span><span class="row" style="gap:6px"><button class="btn btn-secondary btn-sm" data-act="revpage" data-k="-1" ${ui.revPage === 0 ? 'disabled' : ''} aria-label="Previous page">${ic('caret-left')}</button><button class="btn btn-secondary btn-sm" data-act="revpage" data-k="1" ${ui.revPage >= pages - 1 ? 'disabled' : ''} aria-label="Next page">${ic('caret-right')}</button></span></div>` : ''}`
            : `<div class="empty">${ic('check-circle')}<b>${cur[0] === 'pending' ? 'Queue is clear' : 'Nothing here'}</b><span>${cur[0] === 'pending' ? 'You have reviewed everything. Nice.' : 'No submissions with this status.'}</span></div>`}
        </section>
        <section class="panel panel-pad" aria-live="polite">${sel ? reviewDetail(sel) : `<div class="empty">${ic('cursor-click')}<b>Select a submission</b></div>`}</section>
      </div>`;
    },
    bind() {
      $('#rtype').onchange = ev => { ui.revType = ev.target.value; ui.revSel = null; ui.revPage = 0; rerender(); };
      const fb = $('#rv-fb'); if (fb) fb.oninput = () => { const er = $('#e-fb'); er.hidden = true; fb.setAttribute('aria-invalid', 'false'); };
      $$('[data-shot]').forEach(b => b.onclick = () => lightbox(b.querySelector('img').src, b.dataset.alt));
    },
  };
  function reviewDetail(a) {
    const t = TK(a.task_id), p = P(a.ambassador_id); const subs = subsOf(a.id); const s = subs[subs.length - 1];
    const pts = pointsOf(p.id);
    const pending = a.status === 'submitted';
    const rv = reviewOf(s.id);
    return `
      <div class="detail-head">${avatar(p, 'lg')}<div class="grow"><div class="who-name" style="font-size:var(--fs-lg)">${e(p.full_name)}</div><div class="who-sub">${e(campusShort(p.campus_id))} · ${tierOf(pts).cur.name} tier · ${pct(completion(p.id))} completion</div></div>${pending ? `<span class="age ${Date.now() - T(a.submitted_at) > DAY ? 'old' : ''}">Submitted ${ago(a.submitted_at)}</span>` : statusBadge(a)}</div>
      <div class="detail-title"><span class="badge b-blue">${TYPE[t.type].label}</span><h3>${e(t.title)}</h3><span class="pts">${t.points} pts</span></div>
      <div class="grid ${s.file_paths.length ? 'g-half' : ''}" style="gap:20px">
        <div class="stack" style="gap:16px">
          ${s.link_url ? `<div class="field"><span class="field-label small muted">Submitted link</span><div class="proof-link">${ic('link-simple')}<a href="${e(s.link_url)}" target="_blank" rel="noopener noreferrer">${e(s.link_url.replace(/^https?:\/\//, ''))}</a></div></div>` : ''}
          ${s.text ? `<div class="field"><span class="field-label small muted">Response</span><div class="note-box">${e(s.text)}</div></div>` : ''}
          ${s.attendance_count ? `<div class="field"><span class="field-label small muted">Attendance</span><div class="strong">${s.attendance_count} people</div></div>` : ''}
          <div class="field"><span class="field-label small muted">Ambassador note</span><div class="note-box">${s.note ? e(s.note) : '<span class="muted">No note</span>'}</div></div>
          ${subs.length > 1 || (!pending && rv) ? `<div class="field"><span class="field-label small muted">History</span><div class="versions">${subs.map(x => { const r2 = reviewOf(x.id); return `<div class="version"><b>v${x.version}</b><span>${when(x.created_at)}${r2 ? ` · ${{ approved: '<span class="up">Approved</span>', rejected: '<span class="down">Rejected</span>', redo_requested: '<span class="warn-t">Redo requested</span>' }[r2.decision]}${r2.points_awarded ? ' +' + r2.points_awarded : ''}${r2.feedback ? ': ' + e(r2.feedback) : ''}` : ' · Waiting'}</span></div>`; }).join('')}</div></div>` : ''}
        </div>
        ${s.file_paths.length ? `<div class="field"><span class="field-label small muted">${t.proof_type === 'photos_attendance' ? 'Photos' : 'Screenshot'} (${s.file_paths.length}) · click to enlarge</span><div class="shots">${s.file_paths.map((src, i) => `<button class="shot" style="${s.file_paths.length === 1 ? 'width:100%;height:auto;max-height:340px' : ''}" data-shot="${i}" data-alt="${e(p.full_name + ' · ' + t.title)}"><img src="${src}" alt="Proof image ${i + 1} from ${e(p.full_name)}"></button>`).join('')}</div></div>` : ''}
      </div>
      ${pending ? `
      <div class="decision">
        <div class="field grow" style="min-width:240px"><label for="rv-fb">Feedback to ambassador <span class="opt">(required for redo or reject)</span></label><textarea id="rv-fb" class="textarea" rows="2" style="min-height:72px" placeholder="Sent with your decision" aria-describedby="e-fb"></textarea><div class="field-error" id="e-fb" hidden></div></div>
      </div>
      <div class="decision" style="border:0;padding-top:12px;margin-top:0">
        <div class="field"><label for="rv-pts">Points awarded</label><input id="rv-pts" class="input" type="number" min="0" max="${t.points * 3}" value="${t.points}"></div>
        <span class="grow"></span>
        <button class="btn btn-danger" data-act="decide" data-k="rejected">${ic('x')}Reject <kbd>X</kbd></button>
        <button class="btn btn-warning" data-act="decide" data-k="redo_requested">${ic('arrow-counter-clockwise')}Request redo <kbd>R</kbd></button>
        <button class="btn btn-success" data-act="decide" data-k="approved">${ic('check')}Approve <kbd>A</kbd></button>
      </div>
      <p class="kbd-hint">Shortcuts: <kbd>J</kbd> next, <kbd>K</kbd> previous, <kbd>A</kbd> approve, <kbd>R</kbd> redo, <kbd>X</kbd> reject.</p>` : `<div class="decision small muted">${a.status === 'redo_requested' ? 'Waiting for the ambassador to resubmit.' : `Decided ${when(a.reviewed_at)} by ${e((P((rv || {}).admin_id) || {}).full_name || 'an admin')}.`}</div>`}`;
  }
  function decide(kind) {
    const a = db.assignments.find(x => x.id === ui.revSel); if (!a || a.status !== 'submitted') return;
    const fbEl = $('#rv-fb'); const fb = fbEl ? fbEl.value.trim() : '';
    const t = TK(a.task_id); const s = lastSub(a.id);
    if (kind !== 'approved' && fb.length < 5) { const er = $('#e-fb'); er.hidden = false; er.innerHTML = ic('warning-circle') + (kind === 'rejected' ? 'Say why it was rejected.' : 'Say what needs to change.'); fbEl.setAttribute('aria-invalid', 'true'); fbEl.focus(); return; }
    const ptsEl = $('#rv-pts'); const pts = kind === 'approved' ? Math.max(0, Math.round(+ptsEl.value || 0)) : 0;
    const order = pendingQueue().filter(x => ui.revType === 'all' || TK(x.task_id).type === ui.revType); const idx = order.findIndex(x => x.id === a.id);
    db.reviews.push({ id: uid('rev'), submission_id: s.id, admin_id: session.userId, decision: kind, feedback: fb, points_awarded: pts, created_at: nowIso() });
    a.status = kind; a.reviewed_at = nowIso(); a.points_awarded = kind === 'approved' ? pts : 0;
    if (kind === 'approved' && pts) db.ledger.push({ id: uid('led'), ambassador_id: a.ambassador_id, season_id: db.season.id, delta: pts, category: t.type, reason: 'Approved: ' + t.title, source_type: 'review', source_id: a.id, created_at: nowIso() });
    const msg = { approved: ['Task approved', 'seal-check', `${t.title} · +${pts} pts`], rejected: ['Submission rejected', 'x-circle', `${t.title}: ${fb}`], redo_requested: ['Redo requested', 'arrow-counter-clockwise', `${t.title}: ${fb}`] }[kind];
    sendNotification(a.ambassador_id, { type: 'review', icon: msg[1], title: msg[0], body: msg[2], link: '#/a/tasks?tab=' + { approved: 'approved', rejected: 'rejected', redo_requested: 'redo' }[kind] }, 'alert_review');
    const next = order[idx + 1] || order[idx - 1];
    ui.revSel = next && next.id !== a.id ? next.id : null;
    save();
    toast({ approved: `Approved · +${pts} pts to ${P(a.ambassador_id).full_name}`, rejected: 'Rejected · ambassador notified', redo_requested: 'Redo requested · ambassador notified' }[kind]);
    rerender();
  }
  addActions({
    revtab: t => { ui.revTab = t.dataset.k; ui.revSel = null; ui.revPage = 0; history.replaceState(null, '', '#/admin/review'); rerender(); },
    revsel: t => { ui.revSel = t.dataset.id; history.replaceState(null, '', '#/admin/review'); rerender(); },
    revpage: t => { ui.revPage += +t.dataset.k; ui.revSel = null; rerender(); },
    decide: t => decide(t.dataset.k),
  });
  document.addEventListener('keydown', ev => {
    const r = parseHash(); if (r.path !== '/admin/review' || !session || document.querySelector('dialog[open]')) return;
    if (ev.target.closest && ev.target.closest('input, textarea, select')) return;
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    const k = ev.key.toLowerCase();
    const items = $$('.qitem'); const i = items.findIndex(x => x.getAttribute('aria-selected') === 'true');
    if (k === 'j' || k === 'k') { const nx = items[clamp(i + (k === 'j' ? 1 : -1), 0, items.length - 1)]; if (nx) { ui.revSel = nx.dataset.id; history.replaceState(null, '', '#/admin/review'); rerender(); const sel = $('.qitem[aria-selected="true"]'); sel && sel.focus(); } ev.preventDefault(); }
    else if (k === 'a') { decide('approved'); ev.preventDefault(); }
    else if (k === 'r') { decide('redo_requested'); ev.preventDefault(); }
    else if (k === 'x') { decide('rejected'); ev.preventDefault(); }
  });

  // ---- Analytics
  ADMIN_VIEWS.analytics = {
    title: 'Analytics',
    render() {
      const W = ui.anRange; const now = Date.now(); const from = now - W * 7 * DAY, prevFrom = from - W * 7 * DAY;
      const comp = completionBetween(from, now) || 0, compPrev = completionBetween(prevFrom, from);
      const ta = turnaroundBetween(from, now), taPrev = turnaroundBetween(prevFrom, from);
      const subs = subsBetween(from, now), subsPrev = subsBetween(prevFrom, from);
      const live = r => r.status !== 'rejected';
      const refs = db.referrals.filter(r => live(r) && T(r.signed_up_at) > from).length, refsPrev = db.referrals.filter(r => live(r) && T(r.signed_up_at) > prevFrom && T(r.signed_up_at) <= from).length;
      const delta = (a, b, unit = '%') => b == null || b < 10 ? '<span class="muted">No earlier data</span>' : (() => { const d = unit === '%' ? Math.round((a - b) / b * 100) : a - b; return `<span class="${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '+' : ''}${d}${unit === '%' ? '%' : ''}</span> vs prior ${W} weeks`; })();
      const series = weeklySeries(W, completionBetween);
      const vals = series.map(x => x.v == null ? 0 : Math.round(x.v * 100));
      const approvedIn = db.assignments.filter(a => a.status === 'approved' && T(a.reviewed_at) > from);
      const typeSegs = ['social', 'referral', 'event', 'text'].map((k, i) => ({ label: TYPE[k].label, value: approvedIn.filter(a => TK(a.task_id).type === k).length, color: SERIES[i], asPct: true }));
      const camp = db.campuses.map(c => ({ c, v: db.submissions.filter(s => { const a = db.assignments.find(x => x.id === s.assignment_id); return a && T(s.created_at) > from && P(a.ambassador_id).campus_id === c.id; }).length })).sort((a, b) => b.v - a.v);
      const ranked = ambassadorsActive().map(p => ({ p, c: completion(p.id) })).sort((a, b) => b.c - a.c);
      const row = (x, cls) => `<li class="li">${avatar(x.p, 'sm')}<div class="li-main"><div class="li-title">${e(x.p.full_name)}</div><div class="li-sub">${e(campusShort(x.p.campus_id))}</div></div><b class="${cls}">${pct(x.c)}</b>${cls === 'down' ? `<button class="btn btn-secondary btn-sm" data-act="amb-open" data-id="${x.p.id}">View</button>` : ''}</li>`;
      return `
      <div class="page-head"><div><h1>Analytics</h1><p>Completion, turnaround and campus activity. Last ${W} weeks.</p></div><div class="page-actions"><label class="sr-only" for="an-range">Date range</label><select id="an-range" class="select" style="width:180px">${[4, 8, 12].map(w => `<option value="${w}" ${W === w ? 'selected' : ''}>Last ${w} weeks</option>`).join('')}</select><button class="btn btn-primary" data-act="export-report">${ic('download-simple')}Export report</button></div></div>
      <div class="panel kpis">
        <div class="kpi"><div class="kpi-label">Completion rate</div><div class="kpi-value">${pct(comp)}</div><div class="kpi-note">${compPrev == null ? '<span class="muted">No earlier data</span>' : `<span class="${comp >= compPrev ? 'up' : 'down'}">${comp >= compPrev ? '+' : ''}${Math.round((comp - compPrev) * 100)} pts</span> vs prior ${W} weeks`}</div></div>
        <div class="kpi"><div class="kpi-label">Avg review turnaround</div><div class="kpi-value">${ta == null ? '–' : ta.toFixed(1)} <small>days</small></div><div class="kpi-note">${ta == null || taPrev == null ? '<span class="muted">No earlier data</span>' : `<span class="${ta <= taPrev ? 'up' : 'down'}">${ta <= taPrev ? (taPrev - ta).toFixed(1) + ' days faster' : (ta - taPrev).toFixed(1) + ' days slower'}</span>`}</div></div>
        <div class="kpi"><div class="kpi-label">Submissions</div><div class="kpi-value">${n(subs)}</div><div class="kpi-note">${delta(subs, subsPrev)}</div></div>
        <div class="kpi"><div class="kpi-label">Referral sign-ups</div><div class="kpi-value">${n(refs)}</div><div class="kpi-note">${delta(refs, refsPrev)}</div></div>
      </div>
      <div class="grid g-main-side" style="align-items:start">
        <section class="panel"><div class="panel-head"><h2>Completion rate over time</h2><span class="badge">Weekly</span></div><div class="panel-body">${lineChart({ labels: series.map((x, i) => 'W' + (i + 1)), values: vals, min: 0, max: 100, fmt: v => v + '%', tip: (l, v) => `${l}: ${v}% completed`, label: 'Completion rate by week' })}</div></section>
        <section class="panel"><div class="panel-head"><h2>Approved tasks by type</h2></div><div class="panel-body"><div class="donut-wrap">${donut({ segs: typeSegs, center: n(approvedIn.length), sub: 'approved', label: 'Approved tasks by type' })}${legend(typeSegs)}</div></div></section>
      </div>
      <div class="grid g-3 mt-24">
        <section class="panel"><div class="panel-head"><h2>Submissions by campus</h2></div><div class="panel-body">${barChart({ labels: camp.map(x => x.c.short_name === 'Covenant' ? 'CU' : x.c.short_name), values: camp.map(x => x.v), tip: (l, v) => `${v} submissions`, label: 'Submissions by campus' })}</div></section>
        <section class="panel"><div class="panel-head"><h2>Top performers</h2><span class="badge b-success">${ic('trend-up')}Highest completion</span></div><div class="panel-body" style="padding-top:4px"><ul class="list">${ranked.slice(0, 4).map(x => row(x, 'up')).join('')}</ul></div></section>
        <section class="panel"><div class="panel-head"><h2>Needs support</h2><span class="badge b-danger">${ic('trend-down')}Lowest completion</span></div><div class="panel-body" style="padding-top:4px"><ul class="list">${ranked.slice(-4).reverse().map(x => row(x, 'down')).join('')}</ul></div></section>
      </div>`;
    },
    bind() { $('#an-range').onchange = ev => { ui.anRange = +ev.target.value; rerender(); }; },
  };
  addActions({
    'export-report': () => {
      const W = ui.anRange; const rows = [['Week starting', 'Submissions', 'Completion rate', 'Avg turnaround (days)']];
      weeklySeries(W, () => 0).forEach(x => { const c = completionBetween(x.from, x.to), ta = turnaroundBetween(x.from, x.to); rows.push([new Date(x.from + DAY).toISOString().slice(0, 10), subsBetween(x.from, x.to), c == null ? '' : pct(c), ta == null ? '' : ta.toFixed(1)]); });
      rows.push([]); rows.push(['Campus', 'Ambassadors', 'Submissions (range)']);
      const from = Date.now() - W * 7 * DAY;
      db.campuses.forEach(c => rows.push([c.short_name, ambassadorsActive().filter(p => p.campus_id === c.id).length, db.submissions.filter(s => { const a = db.assignments.find(x => x.id === s.assignment_id); return a && T(s.created_at) > from && P(a.ambassador_id).campus_id === c.id; }).length]));
      downloadCSV(`jeroid-angels-report-${W}w.csv`, rows);
    },
  });

  // ---- Ambassadors
  ADMIN_VIEWS.ambassadors = {
    title: 'Ambassadors',
    render(r) {
      if (r.q.tab) ui.ambTab = r.q.tab;
      const all = ambassadorsAll().map(p => ({ p, st: activityState(p), pts: pointsOf(p.id), comp: completion(p.id), refs: refCount(p.id), od: db.assignments.filter(a => a.ambassador_id === p.id && isOverdue(a)).length }));
      const count = st => all.filter(x => x.st === st).length;
      const tabs = [['all', 'All', all.length], ['active', 'Active', count('active')], ['slowing', 'Slowing', count('slowing')], ['inactive', 'Inactive', count('inactive')], ['pending', 'Pending', count('pending')]];
      if (count('deactivated')) tabs.push(['deactivated', 'Deactivated', count('deactivated')]);
      if (ui.ambTab === 'overdue') tabs.push(['overdue', 'Overdue', all.filter(x => x.od).length]);
      let list = all.filter(x => ui.ambTab === 'all' || (ui.ambTab === 'overdue' ? x.od > 0 : x.st === ui.ambTab));
      const q = ui.ambQ.trim().toLowerCase();
      if (q) list = list.filter(x => (x.p.full_name + ' ' + campusShort(x.p.campus_id) + ' ' + x.p.email).toLowerCase().includes(q));
      if (ui.ambCampus !== 'all') list = list.filter(x => x.p.campus_id === ui.ambCampus);
      const order = { pending: 0, active: 1, slowing: 2, inactive: 3, deactivated: 4 };
      list.sort((a, b) => ui.ambTab === 'overdue' ? b.od - a.od : (order[a.st] - order[b.st]) || b.pts - a.pts);
      const pageSize = 25; const pages = Math.max(1, Math.ceil(list.length / pageSize)); ui.ambPage = clamp(ui.ambPage, 0, pages - 1);
      const pageList = list.slice(ui.ambPage * pageSize, (ui.ambPage + 1) * pageSize);
      const inactive = all.filter(x => x.st === 'inactive');
      return `
      <div class="page-head"><div><h1>Ambassadors</h1><p>${all.length} ambassadors across ${db.campuses.length} campuses.</p></div><div class="page-actions"><button class="btn btn-secondary" data-act="export-amb">${ic('download-simple')}Export</button><button class="btn btn-primary" data-act="invite">${ic('user-plus')}Invite ambassador</button></div></div>
      ${inactive.length ? `<div class="alert" role="status">${ic('warning')}<div style="flex:1"><div class="alert-title">${inactive.length} ${plural(inactive.length, 'ambassador has', 'ambassadors have')} been inactive for ${db.config.inactiveDays}+ days</div><div class="small muted">${e(inactive.map(x => x.p.full_name).join(', '))}. Send a nudge by in-app alert, email or WhatsApp.</div></div><button class="btn btn-danger" data-act="nudge-all">${ic('paper-plane-tilt')}Nudge all ${inactive.length}</button></div>` : ''}
      <div class="toolbar">
        <div class="seg" role="tablist">${tabs.map(([k, l, c]) => `<button role="tab" aria-selected="${k === ui.ambTab}" data-act="ambtab" data-k="${k}">${l}<span class="n">· ${c}</span></button>`).join('')}</div>
        <div class="toolbar-right"><div class="input-icon" style="width:240px">${ic('magnifying-glass')}<label class="sr-only" for="amb-q">Search name or campus</label><input id="amb-q" class="input" style="min-height:40px" placeholder="Search name or campus" value="${e(ui.ambQ)}"></div><label class="sr-only" for="amb-c">Campus</label><select id="amb-c" class="select select-sm" style="width:150px"><option value="all">All campuses</option>${db.campuses.map(c => `<option value="${c.id}" ${ui.ambCampus === c.id ? 'selected' : ''}>${e(c.short_name)}</option>`).join('')}</select></div>
      </div>
      <section class="panel">${pageList.length ? `<div class="table-wrap"><table class="table stack-sm"><thead><tr><th>Ambassador</th><th class="r">Points</th><th>Completion</th><th class="r">Referrals</th><th>Last active</th><th>Status</th><th></th></tr></thead><tbody>
        ${pageList.map(x => { const p = x.p; const idle = idleDays(p); return `<tr><td class="cell-main"><button class="who" data-act="amb-open" data-id="${p.id}" style="background:none;border:0;padding:0;text-align:left">${avatar(p)}<div><div class="who-name">${e(p.full_name)}</div><div class="who-sub">${e(campusShort(p.campus_id))}</div></div></button></td><td class="r" data-label="Points"><span class="pts">${n(x.pts)}</span></td><td data-label="Completion">${x.st === 'pending' ? '<span class="muted small">Not started</span>' : compBar(x.comp)}</td><td class="r" data-label="Referrals">${x.refs}</td><td data-label="Last active" class="${x.st === 'inactive' ? 'down' : ''}">${x.st === 'pending' ? 'Applied ' + fDM.format(T(p.created_at)) : lastActive(p.last_active_at)}${x.od ? `<div class="xs down">${x.od} overdue</div>` : ''}</td><td data-label="Status">${stateBadge(x.st)}</td><td class="r">${x.st === 'pending' ? `<button class="btn btn-primary btn-sm" data-act="approve-amb" data-id="${p.id}">Approve</button>` : x.st === 'inactive' ? `<button class="btn btn-secondary btn-sm" data-act="nudge-one" data-id="${p.id}">${ic('paper-plane-tilt')}Send nudge</button>` : `<button class="btn btn-secondary btn-sm" data-act="amb-open" data-id="${p.id}">View</button>`}</td></tr>`; }).join('')}
      </tbody></table></div>${pages > 1 ? `<div class="pager"><span>Showing ${ui.ambPage * pageSize + 1}–${Math.min(list.length, (ui.ambPage + 1) * pageSize)} of ${list.length}</span><span class="row" style="gap:6px"><button class="btn btn-secondary btn-sm" data-act="ambpage" data-k="-1" ${ui.ambPage === 0 ? 'disabled' : ''} aria-label="Previous page">${ic('caret-left')}</button><button class="btn btn-secondary btn-sm" data-act="ambpage" data-k="1" ${ui.ambPage >= pages - 1 ? 'disabled' : ''} aria-label="Next page">${ic('caret-right')}</button></span></div>` : ''}` : `<div class="empty">${ic('users-three')}<b>No ambassadors match</b><span>Try another search or filter.</span></div>`}</section>`;
    },
    bind(r) {
      const q = $('#amb-q'); q.oninput = () => { ui.ambQ = q.value; ui.ambPage = 0; clearTimeout(q._t); q._t = setTimeout(() => { rerender(); const nq = $('#amb-q'); nq.focus(); nq.setSelectionRange(nq.value.length, nq.value.length); }, 180); };
      $('#amb-c').onchange = ev => { ui.ambCampus = ev.target.value; ui.ambPage = 0; rerender(); };
      if (r.q.open) { history.replaceState(null, '', '#/admin/ambassadors'); openAmbassador(r.q.open); }
    },
  };
  function openAmbassador(pid) {
    const p = P(pid); if (!p) return;
    const st = activityState(p); const pts = pointsOf(p.id);
    const led = db.ledger.filter(l => l.ambassador_id === p.id).sort((a, b) => T(b.created_at) - T(a.created_at));
    const live = myLive(p.id).sort((a, b) => T(TK(a.task_id).due_at) - T(TK(b.task_id).due_at));
    const refs = refsOf(p.id).sort((a, b) => T(b.signed_up_at) - T(a.signed_up_at));
    const tix = db.tickets.filter(t => t.ambassador_id === p.id).sort((a, b) => T(b.created_at) - T(a.created_at));
    const d = openDialog(`<div class="drawer">
      <div class="modal-head"><div class="grow"><div class="who">${avatar(p, 'lg')}<div><h2 style="font-size:var(--fs-lg)">${e(p.full_name)}</h2><div class="who-sub">${e((C(p.campus_id) || {}).name || '')} · ${stateBadge(st)}</div></div></div></div><button class="close-btn" data-close aria-label="Close">${ic('x')}</button></div>
      <div class="modal-body">
        <dl class="facts" style="border-color:var(--border);background:var(--panel-2)"><div><dt>Points</dt><dd>${n(pts)}</dd></div><div><dt>Tier</dt><dd>${tierOf(pts).cur.name}</dd></div><div><dt>Completion</dt><dd>${pct(completion(p.id))}</dd></div><div><dt>Rank</dt><dd>${rankOf(p.id) ? '#' + rankOf(p.id) : '–'}</dd></div></dl>
        <div class="small muted">${e(p.email)} · ${e(p.phone || 'No phone')} · Code <b class="num">${e(p.referral_code)}</b> · Last active ${lastActive(p.last_active_at).toLowerCase()}</div>
        <div class="row" style="flex-wrap:wrap;gap:8px">
          ${st === 'pending' ? `<button class="btn btn-primary btn-sm" data-d="approve">${ic('check')}Approve applicant</button>` : ''}
          ${st !== 'pending' ? `<button class="btn btn-secondary btn-sm" data-d="adjust">${ic('plus-minus')}Adjust points</button><button class="btn btn-secondary btn-sm" data-d="nudge">${ic('paper-plane-tilt')}Send nudge</button>` : ''}
          ${p.status === 'inactive' ? `<button class="btn btn-secondary btn-sm" data-d="reactivate">Reactivate</button>` : st !== 'pending' ? `<button class="btn btn-danger btn-sm" data-d="deactivate">${ic('prohibit')}Deactivate</button>` : ''}
        </div>
        <div><h3 class="strong">Current tasks</h3>${live.length ? `<ul class="list mt-8">${live.map(a => { const t = TK(a.task_id); return `<li class="li"><span class="li-icon" style="color:var(--blue)">${ic(TYPE[t.type].icon)}</span><div class="li-main"><div class="li-title small">${e(t.title)}</div><div class="li-sub xs">Due ${fD.format(T(t.due_at))}${t.type === 'referral' ? ' · ' + referralProgress(a).done + ' of ' + t.target_count : ''}</div></div>${statusBadge(a)}</li>`; }).join('')}</ul>` : '<p class="muted small mt-8">No current tasks.</p>'}</div>
        <div><div class="spread"><h3 class="strong">Referrals · ${refs.filter(r => r.status === 'verified').length} verified, ${refs.filter(r => r.status === 'pending').length} pending</h3>${st !== 'pending' ? '<button class="link-btn small" data-d="addref">' + ic('plus') + 'Record sign-up</button>' : ''}</div>
          <p class="xs muted mt-8">Normally recorded by Jeroid's backend through the referral webhook. Verify or reject here when the webhook is not connected.</p>
          ${refs.length ? `<ul class="list mt-8">${refs.slice(0, 6).map(r => `<li class="li"><div class="li-main"><div class="li-title small num">${e(r.external_ref)}</div><div class="li-sub xs">Signed up ${fDM.format(T(r.signed_up_at))}</div></div>${r.status === 'pending' ? `<button class="btn btn-secondary btn-sm" data-ref="${r.id}" data-k="verified">Verify</button><button class="btn btn-danger btn-sm" data-ref="${r.id}" data-k="rejected">Reject</button>` : `<span class="badge ${r.status === 'verified' ? 'b-verified' : 'b-rejected'}">${r.status === 'verified' ? 'Verified' : 'Rejected'}</span>`}</li>`).join('')}</ul>${refs.length > 6 ? `<p class="xs muted mt-8">and ${refs.length - 6} earlier</p>` : ''}` : '<p class="muted small mt-8">No sign-ups yet.</p>'}</div>
        <div><h3 class="strong">Points ledger</h3>${led.length ? `<ul class="list mt-8">${led.slice(0, 8).map(l => `<li class="li"><div class="li-main"><div class="li-title small">${e(l.reason)}</div><div class="li-sub xs">${fDY.format(T(l.created_at))}${l.source_type === 'adjustment' ? ' · manual' : ''}</div></div><b class="${l.delta >= 0 ? 'pts' : 'down'}">${l.delta >= 0 ? '+' : ''}${n(l.delta)}</b></li>`).join('')}</ul>${led.length > 8 ? `<p class="xs muted mt-8">${led.length - 8} older entries</p>` : ''}` : '<p class="muted small mt-8">No points yet.</p>'}</div>
        <div><h3 class="strong">Support requests</h3>${tix.length ? `<ul class="list mt-8">${tix.map(t => `<li><a class="li" href="#/admin/tickets?open=${t.id}" data-close style="color:inherit"><div class="li-main"><div class="li-title small">${e(t.subject)}</div><div class="li-sub xs">${when(t.created_at)}</div></div>${ticketBadge(t)}</a></li>`).join('')}</ul>` : '<p class="muted small mt-8">None.</p>'}</div>
      </div></div>`, { drawer: true });
    const reopen = () => { d.close(); rerender(); openAmbassador(pid); };
    d.querySelectorAll('[data-d]').forEach(b => b.onclick = () => {
      const k = b.dataset.d;
      if (k === 'approve') { approveAmb(pid); reopen(); }
      else if (k === 'nudge') { nudge([p]); }
      else if (k === 'deactivate') { d.close(); confirmDialog({ title: `Deactivate ${p.full_name}?`, body: 'They can no longer sign in or receive tasks. Points and history are kept, and you can reactivate them later.', ok: 'Deactivate', danger: true, onOk: () => { p.status = 'inactive'; save(); toast(p.full_name + ' deactivated'); rerender(); } }); }
      else if (k === 'reactivate') { p.status = 'active'; p.last_active_at = nowIso(); save(); toast(p.full_name + ' reactivated'); reopen(); }
      else if (k === 'adjust') { d.close(); adjustPoints(p); }
      else if (k === 'addref') { db.referrals.push({ id: uid('ref'), ambassador_id: p.id, external_ref: 'JRD-' + Math.floor(100000 + Math.random() * 899999), status: 'pending', signed_up_at: nowIso(), verified_at: null }); save(); toast('Sign-up recorded as pending'); reopen(); }
    });
    d.querySelectorAll('[data-ref]').forEach(b => b.onclick = () => { setReferral(b.dataset.ref, b.dataset.k); reopen(); });
  }
  function setReferral(rid, status) {
    const r = db.referrals.find(x => x.id === rid); r.status = status; r.verified_at = status === 'verified' ? nowIso() : null;
    // Referral tasks auto-progress and auto-complete
    db.assignments.filter(a => a.ambassador_id === r.ambassador_id && a.status === 'assigned' && TK(a.task_id).type === 'referral' && TK(a.task_id).status === 'published').forEach(a => {
      const t = TK(a.task_id); const pr = referralProgress(a);
      if (pr.done >= t.target_count) {
        a.status = 'approved'; a.reviewed_at = nowIso(); a.submitted_at = nowIso(); a.points_awarded = t.points;
        db.ledger.push({ id: uid('led'), ambassador_id: a.ambassador_id, season_id: db.season.id, delta: t.points, category: 'referral', reason: 'Completed: ' + t.title, source_type: 'referral_task', source_id: a.id, created_at: nowIso() });
        sendNotification(a.ambassador_id, { type: 'review', icon: 'seal-check', title: 'Referral task complete', body: `${t.title} · +${t.points} pts`, link: '#/a/tasks?tab=approved' }, 'alert_review');
        toast(`${P(a.ambassador_id).full_name} reached ${t.target_count} verified sign-ups · +${t.points} pts`);
      }
    });
    save(); if (status === 'verified') toast('Sign-up verified'); else toast('Sign-up rejected');
  }
  function approveAmb(pid) { const p = P(pid); p.status = 'active'; p.last_active_at = nowIso(); sendNotification(pid, { type: 'account', icon: 'hand-waving', title: 'Welcome to Jeroid Angels', body: 'Your application was approved. Your first tasks are waiting.', link: '#/a/tasks' }); save(); toast(p.full_name + ' approved'); }
  function adjustPoints(p) {
    const d = openDialog(`<div class="modal" style="width:min(480px,calc(100vw - 32px))"><form id="adj" novalidate>
      <div class="modal-head"><div class="grow"><h2>Adjust points</h2><p class="muted mt-8">${e(p.full_name)} has ${n(pointsOf(p.id))} points. The change is written to the points ledger with your reason.</p></div><button type="button" class="close-btn" data-close aria-label="Close">${ic('x')}</button></div>
      <div class="modal-body"><div class="field" style="max-width:200px"><label for="adj-n">Points to add or remove</label><input id="adj-n" class="input" type="number" step="5" placeholder="e.g. 50 or -20" aria-describedby="e-adjn"><div class="field-error" id="e-adjn" hidden></div></div>
      <div class="field"><label for="adj-r">Reason <span class="opt">(required, shown to the ambassador)</span></label><input id="adj-r" class="input" maxlength="120" placeholder="e.g. Bonus for hosting the joint UNILAG–LASU meetup" aria-describedby="e-adjr"><div class="field-error" id="e-adjr" hidden></div></div></div>
      <div class="modal-foot"><span class="grow"></span><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="submit" class="btn btn-primary">Save adjustment</button></div></form></div>`);
    d.querySelector('#adj').onsubmit = ev => {
      ev.preventDefault();
      const v = Math.round(+d.querySelector('#adj-n').value), r = d.querySelector('#adj-r').value.trim();
      const er = (id, m) => { const el = d.querySelector('#e-' + id); el.hidden = !m; el.innerHTML = m ? ic('warning-circle') + e(m) : ''; };
      let ok = true;
      if (!v) { er('adjn', 'Enter a number other than 0.'); ok = false; } else if (pointsOf(p.id) + v < 0) { er('adjn', 'That would take the total below zero.'); ok = false; } else er('adjn', '');
      if (r.length < 5) { er('adjr', 'A reason is required.'); ok = false; } else er('adjr', '');
      if (!ok) return;
      db.ledger.push({ id: uid('led'), ambassador_id: p.id, season_id: db.season.id, delta: v, category: 'social', reason: 'Adjustment: ' + r, source_type: 'adjustment', source_id: null, admin_id: session.userId, created_at: nowIso() });
      sendNotification(p.id, { type: 'points', icon: 'plus-minus', title: 'Points adjusted', body: `${v > 0 ? '+' : ''}${v} pts · ${r}`, link: '#/a/dashboard' });
      save(); d.close(); toast(`${v > 0 ? '+' : ''}${v} pts for ${p.full_name}`); rerender(); openAmbassador(p.id);
    };
  }
  addActions({
    ambtab: t => { ui.ambTab = t.dataset.k; ui.ambPage = 0; history.replaceState(null, '', '#/admin/ambassadors'); rerender(); },
    ambpage: t => { ui.ambPage += +t.dataset.k; rerender(); },
    'approve-amb': t => { approveAmb(t.dataset.id); rerender(); },
    invite: () => {
      const d = openDialog(`<div class="modal" style="width:min(520px,calc(100vw - 32px))"><form id="inv" novalidate>
        <div class="modal-head"><div class="grow"><h2>Invite an ambassador</h2><p class="muted mt-8">They get an email to set a password. Until they accept, they show as pending.</p></div><button type="button" class="close-btn" data-close aria-label="Close">${ic('x')}</button></div>
        <div class="modal-body"><div class="field"><label for="inv-n">Full name</label><input id="inv-n" class="input" autocomplete="off"><div class="field-error" id="e-invn" hidden></div></div>
        <div class="field"><label for="inv-e">Email</label><input id="inv-e" class="input" type="email" autocomplete="off" placeholder="name@school.edu.ng"><div class="field-error" id="e-inve" hidden></div></div>
        <div class="field"><label for="inv-c">Campus</label><select id="inv-c" class="select">${db.campuses.map(c => `<option value="${c.id}">${e(c.name)}</option>`).join('')}</select></div></div>
        <div class="modal-foot"><span class="grow small">Demo: no email is actually sent.</span><button type="button" class="btn btn-secondary" data-close>Cancel</button><button type="submit" class="btn btn-primary">${ic('paper-plane-tilt')}Send invite</button></div></form></div>`);
      d.querySelector('#inv').onsubmit = ev => {
        ev.preventDefault();
        const nm = d.querySelector('#inv-n').value.trim(), em = d.querySelector('#inv-e').value.trim().toLowerCase();
        const er = (id, m) => { const el = d.querySelector('#e-' + id); el.hidden = !m; el.innerHTML = m ? ic('warning-circle') + e(m) : ''; };
        let ok = true;
        if (nm.split(' ').filter(Boolean).length < 2) { er('invn', 'Enter first and last name.'); ok = false; } else er('invn', '');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { er('inve', 'Enter a valid email address.'); ok = false; } else if (db.profiles.some(p => p.email === em)) { er('inve', 'Someone with this email is already in the programme.'); ok = false; } else er('inve', '');
        if (!ok) return;
        const first = nm.split(' ')[0].toUpperCase().replace(/[^A-Z]/g, '');
        db.profiles.push({ id: uid('amb'), role: 'ambassador', full_name: nm, email: em, phone: '', campus_id: d.querySelector('#inv-c').value, status: 'pending', referral_code: first + '-JA26', email_opt_in: true, whatsapp_opt_in: false, telegram_chat_id: null, last_active_at: null, created_at: nowIso(), rank_delta: 0 });
        save(); d.close(); ui.ambTab = 'pending'; toast('Invite sent to ' + em); rerender();
      };
    },
  });

  // ---- Announcements (admin)
  ADMIN_VIEWS.announcements = {
    title: 'Announcements',
    render() {
      const f = ui.compose || (ui.compose = { title: '', body: '', audience: 'all', category: 'update', channels: ['in_app', 'email', 'whatsapp'], pinned: false, when: '' });
      const sent = db.announcements.filter(a => a.published_at).sort((a, b) => T(b.published_at) - T(a.published_at));
      const sched = db.announcements.filter(a => !a.published_at).sort((a, b) => T(a.scheduled_at) - T(b.scheduled_at));
      const audSize = a => ambassadorsActive().filter(p => a.audience_type === 'all' || (a.campus_ids || []).includes(p.campus_id)).length;
      const reads = a => db.announcement_reads.filter(r => r.announcement_id === a.id).length;
      return `
      <div class="page-head"><div><h1>Announcements</h1><p>Tell ambassadors what is happening and choose how they are alerted.</p></div></div>
      <div class="grid g-main-side" style="align-items:start">
        <div class="stack">
          <section class="panel panel-pad">
            <h2>New announcement</h2>
            <form id="cmp" class="stack mt-16" style="gap:18px" novalidate>
              <div class="field"><label for="c-title">Title</label><input id="c-title" class="input" maxlength="100" value="${e(f.title)}" placeholder="e.g. Year-end leaderboard prizes announced" aria-describedby="e-ctitle"><div class="field-error" id="e-ctitle" hidden></div></div>
              <div class="field"><label for="c-body">Message</label><textarea id="c-body" class="textarea" rows="4" aria-describedby="e-cbody">${e(f.body)}</textarea><div class="field-error" id="e-cbody" hidden></div></div>
              <div class="grid g-half" style="gap:16px">
                <div class="field"><label for="c-aud">Audience</label><select id="c-aud" class="select"><option value="all">All ambassadors (${ambassadorsActive().length})</option>${db.campuses.map(c => `<option value="${c.id}" ${f.audience === c.id ? 'selected' : ''}>${e(c.short_name)} (${ambassadorsActive().filter(p => p.campus_id === c.id).length})</option>`).join('')}</select></div>
                <div class="field"><label for="c-cat">Category</label><select id="c-cat" class="select">${Object.entries(CAT).map(([k, v]) => `<option value="${k}" ${f.category === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></div>
              </div>
              <div class="field"><span class="field-label">Send via</span><div class="chips">${[['in_app', 'In-app'], ['email', 'Email'], ['whatsapp', 'WhatsApp'], ['telegram', 'Telegram']].map(([k, l]) => `<button type="button" class="chip" aria-pressed="${f.channels.includes(k)}" data-act="c-ch" data-k="${k}" ${k === 'in_app' ? 'disabled title="Always on"' : ''}>${f.channels.includes(k) ? ic('check') : ''}${l}</button>`).join('')}</div></div>
              <div class="spread" style="flex-wrap:wrap;gap:14px">
                <label class="row" style="gap:10px;cursor:pointer"><span class="switch"><input type="checkbox" id="c-pin" role="switch" ${f.pinned ? 'checked' : ''}><span></span></span>${ic('push-pin')}Pin to top of dashboards</label>
                <div class="row" style="gap:10px;flex-wrap:wrap">${ui.composeSchedule ? `<label class="sr-only" for="c-when">Publish at</label><input id="c-when" class="input" type="datetime-local" style="width:auto;min-height:42px" value="${f.when}"><button type="button" class="btn btn-secondary" data-act="c-sched">Schedule</button><button type="button" class="btn btn-secondary" data-act="c-sched-cancel" aria-label="Cancel scheduling">${ic('x')}</button>` : `<button type="button" class="btn btn-secondary" data-act="c-sched-open">${ic('calendar-blank')}Schedule</button>`}<button type="submit" class="btn btn-primary">${ic('paper-plane-tilt')}Publish now</button></div>
              </div>
              <div class="field-error" id="e-cwhen" hidden></div>
            </form>
          </section>
          ${sched.length ? `<section class="panel"><div class="panel-head"><h2>Scheduled</h2></div><div class="panel-body"><ul class="list">${sched.map(a => `<li class="li"><span class="li-icon">${ic('calendar-check')}</span><div class="li-main"><div class="li-title">${e(a.title)}</div><div class="li-sub">${a.audience_type === 'all' ? 'All ambassadors' : a.campus_ids.map(campusShort).join(', ')} · publishes ${fD.format(T(a.scheduled_at))}, ${fT.format(T(a.scheduled_at))}</div></div><button class="btn btn-secondary btn-sm" data-act="ann-pubnow" data-id="${a.id}">Publish now</button><button class="btn btn-danger btn-sm" data-act="ann-cancel" data-id="${a.id}">Cancel</button></li>`).join('')}</ul><p class="xs muted mt-8">In the real app the hourly job publishes these. In this demo they publish the next time a page loads after the time passes.</p></div></section>` : ''}
          <section class="panel"><div class="panel-head"><h2>Sent announcements</h2><span class="meta">${sent.length} sent</span></div><div class="panel-body"><ul class="list">${sent.map(a => `<li class="li"><span class="li-icon">${ic(a.pinned ? 'push-pin' : 'megaphone')}</span><div class="li-main"><div class="li-title">${e(a.title)}</div><div class="li-sub">${a.audience_type === 'all' ? 'All ambassadors' : a.campus_ids.map(campusShort).join(', ')} · ${when(a.published_at)} · ${CAT[a.category][0]}</div></div><span class="badge num">${audSize(a)}/${audSize(a)} delivered · ${reads(a)} read</span>${a.pinned ? `<button class="btn btn-secondary btn-sm" data-act="ann-unpin" data-id="${a.id}">Unpin</button>` : ''}</li>`).join('')}</ul></div></section>
        </div>
        <div class="stack">${channelPanels()}</div>
      </div>`;
    },
    bind() {
      const f = ui.compose; const form = $('#cmp');
      const sync = () => { f.title = $('#c-title').value; f.body = $('#c-body').value; f.audience = $('#c-aud').value; f.category = $('#c-cat').value; f.pinned = $('#c-pin').checked; const w = $('#c-when'); if (w) f.when = w.value; };
      form.oninput = sync; form.onchange = sync;
      const valid = () => {
        const er = (id, m) => { const el = $('#e-' + id); el.hidden = !m; el.innerHTML = m ? ic('warning-circle') + e(m) : ''; };
        let ok = true;
        if (f.title.trim().length < 5) { er('ctitle', 'Add a title (at least 5 characters).'); ok = false; } else er('ctitle', '');
        if (f.body.trim().length < 15) { er('cbody', 'Write the message (at least 15 characters).'); ok = false; } else er('cbody', '');
        return ok;
      };
      const make = () => ({ id: uid('ann'), title: f.title.trim(), body: f.body.trim(), category: f.category, audience_type: f.audience === 'all' ? 'all' : 'campus', campus_ids: f.audience === 'all' ? [] : [f.audience], pinned: f.pinned, channels: f.channels.slice(), scheduled_at: null, published_at: null, created_by: session.userId });
      form.onsubmit = ev => {
        ev.preventDefault(); sync(); if (!valid()) return;
        const a = make(); if (a.pinned) db.announcements.forEach(x => { x.pinned = false; });
        db.announcements.push(a); publishAnnouncement(a); ui.compose = null; ui.composeSchedule = false; save(); rerender();
      };
      ACTIONS['c-sched'] = () => {
        sync(); if (!valid()) return;
        const er = $('#e-cwhen');
        if (!f.when || Date.parse(f.when) <= Date.now()) { er.hidden = false; er.innerHTML = ic('warning-circle') + 'Pick a time in the future.'; return; }
        const a = make(); a.scheduled_at = new Date(f.when).toISOString(); db.announcements.push(a); ui.compose = null; ui.composeSchedule = false; save(); toast('Scheduled for ' + fD.format(T(a.scheduled_at)) + ', ' + fT.format(T(a.scheduled_at))); rerender();
      };
      bindChannelPanels();
    },
  };
  function channelPanels() {
    const s = db.notification_settings; const amb = ambassadorsActive();
    const ch = [['email', 'envelope-simple', 'Email', `${amb.filter(p => p.email_opt_in).length} ambassadors reachable`, 'Through Resend'], ['whatsapp', 'whatsapp-logo', 'WhatsApp', `${amb.filter(p => p.whatsapp_opt_in).length} ambassadors opted in`, 'Provider not connected yet'], ['telegram', 'telegram-logo', 'Telegram', `${amb.filter(p => p.telegram_chat_id).length} ambassadors connected`, 'Provider not connected yet']];
    const al = [['alert_new_task', 'New task assigned'], ['alert_deadline', 'Deadline in 24 hours'], ['alert_review', 'Submission approved, rejected or redo'], ['alert_inactive', `Inactive for ${db.config.inactiveDays} days (nudge)`], ['alert_weekly', 'Weekly leaderboard summary']];
    return `<section class="panel panel-pad"><h2>Alert channels</h2><div class="mt-8">${ch.map(([k, i, l, sub, note]) => `<div class="setting">${ic(i)}<div style="flex:1"><label class="strong" for="s-${k}">${l}</label><div class="small muted">${sub}</div><div class="xs muted">${note}</div></div><span class="switch"><input type="checkbox" id="s-${k}" data-set="${k}" role="switch" ${s[k] ? 'checked' : ''}><span></span></span></div>`).join('')}</div></section>
    <section class="panel panel-pad"><h2>Automatic alerts</h2><div class="mt-8">${al.map(([k, l]) => `<div class="setting"><label for="s-${k}" style="flex:1">${l}</label><span class="switch"><input type="checkbox" id="s-${k}" data-set="${k}" role="switch" ${s[k] ? 'checked' : ''}><span></span></span></div>`).join('')}</div></section>`;
  }
  function bindChannelPanels() { $$('[data-set]').forEach(el => el.onchange = () => { db.notification_settings[el.dataset.set] = el.checked; save(); toast('Setting saved'); }); }
  addActions({
    'c-ch': t => { const k = t.dataset.k; const f = ui.compose; f.channels = f.channels.includes(k) ? f.channels.filter(x => x !== k) : f.channels.concat(k); rerender(); },
    'c-sched-open': () => { ui.composeSchedule = true; if (!ui.compose.when) { const d = new Date(Date.now() + DAY); d.setHours(9, 0, 0, 0); ui.compose.when = toLocalInput(d.getTime()); } rerender(); },
    'c-sched-cancel': () => { ui.composeSchedule = false; rerender(); },
    'ann-pubnow': t => { const a = db.announcements.find(x => x.id === t.dataset.id); if (a.pinned) db.announcements.forEach(x => { if (x !== a) x.pinned = false; }); publishAnnouncement(a); save(); rerender(); },
    'ann-cancel': t => { db.announcements = db.announcements.filter(x => x.id !== t.dataset.id); save(); toast('Scheduled announcement cancelled'); rerender(); },
    'ann-unpin': t => { const a = db.announcements.find(x => x.id === t.dataset.id); a.pinned = false; save(); toast('Unpinned'); rerender(); },
  });

  // ---- Notifications (admin settings + delivery log)
  ADMIN_VIEWS.notifications = {
    title: 'Notifications',
    render() {
      const log = db.notification_deliveries.slice().sort((a, b) => T(b.sent_at) - T(a.sent_at)).slice(0, 25);
      return `
      <div class="page-head"><div><h1>Notifications</h1><p>Channels, automatic alerts and what was delivered.</p></div></div>
      <div class="grid g-main-side" style="align-items:start">
        <section class="panel"><div class="panel-head"><h2>Delivery log</h2><span class="meta">Latest 25</span></div>
          ${log.length ? `<div class="table-wrap mt-16"><table class="table stack-sm"><thead><tr><th>Recipient</th><th>Alert</th><th>Channel</th><th>Result</th><th>When</th></tr></thead><tbody>${log.map(x => `<tr><td class="cell-main">${e((P(x.user_id) || {}).full_name || '')}</td><td data-label="Alert">${e(x.title)}</td><td data-label="Channel">${{ email: 'Email', whatsapp: 'WhatsApp', telegram: 'Telegram' }[x.channel]}</td><td data-label="Result">${x.status === 'sent' ? `<span class="badge b-success">Sent</span>` : `<span class="badge b-neutral" title="${e(x.error)}">Skipped: ${e(x.error)}</span>`}</td><td data-label="When" class="small muted">${ago(x.sent_at)}</td></tr>`).join('')}</tbody></table></div>`
            : `<div class="empty">${ic('paper-plane-tilt')}<b>Nothing sent yet in this session</b><span>Approve a submission, publish a task or nudge someone and each alert shows up here with its channel and result.</span></div>`}
          <p class="xs muted" style="padding:12px 24px 20px">Email goes through Resend in the real app (not sent in this demo). WhatsApp and Telegram are logged as skipped until a provider is connected.</p>
        </section>
        <div class="stack">${channelPanels()}</div>
      </div>`;
    },
    bind() { bindChannelPanels(); },
  };

  // ---- Support tickets (admin)
  const TEMPLATES = [
    ['Referral waiting on KYC', 'Thanks for flagging this. The missing sign-up is waiting on KYC verification. It will count automatically once Jeroid verifies the account, usually within 48 hours.'],
    ['Event date change', 'Yes, you can move the date. Keep it before the task deadline, or reply here and we will extend it for you.'],
    ['Feedback received', 'Thank you for the idea. We have shared it with the programme team and will let you know if we try it.'],
  ];
  ADMIN_VIEWS.tickets = {
    title: 'Support Tickets',
    render(r) {
      if (r.q.open) { const t = db.tickets.find(x => x.id === r.q.open); if (t) { ui.tkSel = t.id; ui.tkTab = t.status === 'resolved' ? 'resolved' : 'open'; } }
      const all = db.tickets.slice().sort((a, b) => T(b.created_at) - T(a.created_at));
      const tabs = [['open', 'Open', all.filter(t => t.status !== 'resolved')], ['feedback', 'Feedback', all.filter(t => t.type === 'feedback' && t.status !== 'resolved')], ['resolved', 'Resolved', all.filter(t => t.status === 'resolved')]];
      const cur = tabs.find(t => t[0] === ui.tkTab) || tabs[0];
      const list = cur[2].filter(t => ui.tkType === 'all' || t.type === ui.tkType);
      if (!ui.tkSel || !list.find(t => t.id === ui.tkSel)) ui.tkSel = (list[0] || {}).id || null;
      const sel = db.tickets.find(t => t.id === ui.tkSel);
      return `
      <div class="page-head"><div><h1>Support Tickets</h1><p>Questions, problems and feedback from ambassadors.</p></div></div>
      <div class="toolbar">
        <div class="seg" role="tablist">${tabs.map(([k, l, arr]) => `<button role="tab" aria-selected="${k === cur[0]}" data-act="tktab" data-k="${k}">${l}<span class="n">· ${arr.length}</span></button>`).join('')}</div>
        <div class="toolbar-right"><label class="sr-only" for="tk-type">Type</label><select id="tk-type" class="select select-sm" style="width:150px"><option value="all">All types</option><option value="question" ${ui.tkType === 'question' ? 'selected' : ''}>Questions</option><option value="problem" ${ui.tkType === 'problem' ? 'selected' : ''}>Problems</option><option value="feedback" ${ui.tkType === 'feedback' ? 'selected' : ''}>Feedback</option></select></div>
      </div>
      <div class="grid g-list-detail">
        <section class="panel">${list.length ? `<div class="qlist">${list.map(t => { const p = P(t.ambassador_id); return `<button class="qitem" aria-selected="${t.id === ui.tkSel}" data-act="tksel" data-id="${t.id}">${avatar(p)}<span class="qitem-main"><span class="li-title truncate" style="display:block">${e(t.subject)}</span><span class="li-sub">${e(p.full_name)} · ${when(t.created_at)}</span></span>${ticketBadge(t)}</button>`; }).join('')}</div>` : `<div class="empty">${ic('lifebuoy')}<b>No tickets here</b></div>`}</section>
        <section class="panel panel-pad">${sel ? ticketDetail(sel) : `<div class="empty">${ic('cursor-click')}<b>Select a ticket</b></div>`}</section>
      </div>`;
    },
    bind() {
      $('#tk-type').onchange = ev => { ui.tkType = ev.target.value; ui.tkSel = null; rerender(); };
      const f = $('#tk-reply'); if (!f) return;
      let attach = [];
      $('#tk-file').onchange = ev => { const fi = ev.target.files[0]; if (fi) { attach = [fi.name]; $('#tk-file-l').textContent = fi.name; } };
      f.onsubmit = ev => {
        ev.preventDefault(); const v = $('#tk-msg').value.trim();
        if (v.length < 2) { const er = $('#e-tk'); er.hidden = false; er.innerHTML = ic('warning-circle') + 'Write a reply first.'; $('#tk-msg').focus(); return; }
        const t = db.tickets.find(x => x.id === ui.tkSel);
        db.ticket_messages.push({ id: uid('msg'), ticket_id: t.id, sender_id: session.userId, body: v, attachment_paths: attach, created_at: nowIso() });
        t.status = 'replied';
        sendNotification(t.ambassador_id, { type: 'ticket', icon: 'chat-circle-text', title: 'The team replied', body: t.subject, link: '#/a/support' });
        save(); toast('Reply sent to ' + P(t.ambassador_id).full_name); rerender();
      };
    },
  };
  function ticketDetail(t) {
    const p = P(t.ambassador_id); const task = t.related_task_id ? TK(t.related_task_id) : null;
    const refs = refsOf(p.id);
    const refCard = task && task.type === 'referral' ? `<div class="facts" aria-label="Referral check"><div><dt>Code</dt><dd>${e(p.referral_code)}</dd></div><div><dt>Sign-ups</dt><dd>${refs.filter(r => r.status !== 'rejected').length}</dd></div><div><dt>Verified</dt><dd>${refs.filter(r => r.status === 'verified').length}</dd></div><div><dt>Pending</dt><dd class="${refs.some(r => r.status === 'pending') ? 'warn-t' : ''}">${refs.filter(r => r.status === 'pending').length}</dd></div><div style="grid-column:1/-1" class="row"><span class="xs muted" style="flex:1">Pulled from referral records. Task progress: ${(() => { const a = db.assignments.find(x => x.ambassador_id === p.id && x.task_id === task.id); return a ? referralProgress(a).done + ' of ' + task.target_count + ' verified since assigned' : 'not assigned'; })()}.</span><button class="btn btn-secondary btn-sm" data-act="amb-open" data-id="${p.id}">Open referrals</button></div></div>` : '';
    return `
      <div class="spread" style="align-items:flex-start;flex-wrap:wrap"><span class="badge ${t.status === 'resolved' ? 'b-resolved' : t.status === 'replied' ? 'b-replied' : 'b-open'}">${{ open: 'Open', replied: 'Replied', resolved: 'Resolved' }[t.status]} · ${{ question: 'Question', problem: 'Problem', feedback: 'Feedback' }[t.type]}</span>${t.status !== 'resolved' ? `<button class="btn btn-secondary btn-sm" data-act="tk-resolve">${ic('check')}Mark resolved</button>` : `<button class="btn btn-secondary btn-sm" data-act="tk-reopen">Reopen</button>`}</div>
      <h2 class="mt-12" style="font-size:var(--fs-xl)">${e(t.subject)}</h2>
      <p class="muted mt-8"><button class="link-btn" data-act="amb-open" data-id="${p.id}">${e(p.full_name)}</button> · ${e(campusShort(p.campus_id))}${task ? ' · Related task: ' + e(task.title) : ''}</p>
      <hr class="divider">
      ${threadView(t, 'admin')}
      ${refCard ? `<div class="mt-16">${refCard}</div>` : ''}
      ${t.status !== 'resolved' ? `<form id="tk-reply" class="stack mt-16" style="gap:12px" novalidate>
        <div class="field"><label class="sr-only" for="tk-msg">Reply</label><textarea id="tk-msg" class="textarea" rows="3" placeholder="Write a reply" aria-describedby="e-tk"></textarea><div class="field-error" id="e-tk" hidden></div></div>
        <div class="spread" style="flex-wrap:wrap;gap:10px"><div class="row" style="gap:8px;flex-wrap:wrap"><label class="btn btn-secondary btn-sm" style="position:relative">${ic('paperclip')}<span id="tk-file-l">Attach</span><input id="tk-file" type="file" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label><label class="sr-only" for="tk-tpl">Use template</label><select id="tk-tpl" class="select select-sm" style="width:auto" data-tpl><option value="">Use template</option>${TEMPLATES.map((x, i) => `<option value="${i}">${e(x[0])}</option>`).join('')}</select></div><button class="btn btn-primary" type="submit">${ic('paper-plane-tilt')}Send reply</button></div>
      </form>` : ''}`;
  }
  document.addEventListener('change', ev => { if (ev.target.matches && ev.target.matches('[data-tpl]') && ev.target.value !== '') { const m = $('#tk-msg'); m.value = TEMPLATES[+ev.target.value][1]; ev.target.value = ''; m.focus(); } });
  addActions({
    tktab: t => { ui.tkTab = t.dataset.k; ui.tkSel = null; history.replaceState(null, '', '#/admin/tickets'); rerender(); },
    tksel: t => { ui.tkSel = t.dataset.id; history.replaceState(null, '', '#/admin/tickets'); rerender(); },
    'tk-resolve': () => { const t = db.tickets.find(x => x.id === ui.tkSel); t.status = 'resolved'; sendNotification(t.ambassador_id, { type: 'ticket', icon: 'check-circle', title: 'Request resolved', body: t.subject, link: '#/a/support' }); save(); toast('Marked resolved'); rerender(); },
    'tk-reopen': () => { const t = db.tickets.find(x => x.id === ui.tkSel); t.status = 'open'; save(); toast('Ticket reopened'); rerender(); },
  });

  // ---------------------------------------------------------------- boot
  window.addEventListener('hashchange', () => { ui.navOpen = false; ui.bellOpen = false; render(); const m = $('#main'); if (m && document.activeElement === document.body) m.focus({ preventScroll: true }); });
  window.addEventListener('storage', ev => { if (ev.key === KEY) { db = load(); rerender(); } });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && ui.bellOpen) { ui.bellOpen = false; rerender(); } });
  render();
})();
