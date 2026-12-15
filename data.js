/* Jeroid Angels demo — mock dataset.
   All people, numbers and dates are DEMO DATA, generated relative to "now" so the demo stays current.
   Table and field names follow BUILD_PROMPT.md section 4. */
(function () {
  const DAY = 86400000;
  const HOUR = 3600000;

  // Deterministic PRNG so every reset produces the same demo.
  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const TIERS = [
    { name: 'Bronze', min: 0 },
    { name: 'Silver', min: 500 },
    { name: 'Gold', min: 1000 },
    { name: 'Platinum', min: 1500 },
  ];
  const CONFIG = { inactiveDays: 14, slowingDays: 7, slowingRate: 0.6, tiers: TIERS };

  const CAMPUSES = [
    { id: 'unilag', name: 'University of Lagos', short_name: 'UNILAG' },
    { id: 'ui', name: 'University of Ibadan', short_name: 'UI' },
    { id: 'oau', name: 'Obafemi Awolowo University', short_name: 'OAU' },
    { id: 'lasu', name: 'Lagos State University', short_name: 'LASU' },
    { id: 'unn', name: 'University of Nigeria, Nsukka', short_name: 'UNN' },
    { id: 'cu', name: 'Covenant University', short_name: 'Covenant' },
    { id: 'futa', name: 'Federal University of Technology, Akure', short_name: 'FUTA' },
    { id: 'uniben', name: 'University of Benin', short_name: 'UNIBEN' },
  ];

  // [id, name, campus, season points, referrals, completion target, days since active, prev rank delta]
  const PEOPLE = [
    ['chioma', 'Chioma Eze', 'uniben', 1860, 48, 0.94, 0, 0],
    ['ibrahim', 'Ibrahim Musa', 'ui', 1520, 41, 0.91, 0, 0],
    ['adaeze', 'Adaeze Okafor', 'unilag', 1240, 37, 0.88, 0, 2],
    ['tunde', 'Tunde Bakare', 'lasu', 1190, 33, 0.85, 1, -1],
    ['folake', 'Folake Adeyemi', 'oau', 1110, 29, 0.86, 0, 1],
    ['emeka', 'Emeka Nwosu', 'unn', 980, 24, 0.79, 4, -2],
    ['zainab', 'Zainab Lawal', 'cu', 940, 26, 0.80, 0, 1],
    ['seun', 'Seun Ogunleye', 'futa', 870, 19, 0.74, 2, 0],
    ['femi', 'Femi Alabi', 'unilag', 860, 22, 0.86, 1, 1],
    ['tolu', 'Tolulope Adebayo', 'lasu', 820, 18, 0.77, 0, -1],
    ['chidi', 'Chidi Okonkwo', 'unn', 790, 15, 0.75, 2, 0],
    ['aisha', 'Aisha Bello', 'ui', 760, 17, 0.78, 1, 2],
    ['david', 'David Ojo', 'oau', 720, 12, 0.72, 3, -1],
    ['grace', 'Grace Etim', 'cu', 690, 14, 0.73, 0, 0],
    ['bolaji', 'Bolaji Afolabi', 'futa', 650, 11, 0.70, 1, 1],
    ['esther', 'Esther Igbinosa', 'uniben', 620, 13, 0.71, 2, -1],
    ['kunle', 'Kunle Adeyemi', 'unilag', 600, 10, 0.69, 1, 0],
    ['nneka', 'Nneka Obi', 'ui', 570, 9, 0.68, 3, 1],
    ['samuel', 'Samuel Akpan', 'lasu', 540, 8, 0.66, 5, -2],
    ['halima', 'Halima Yusuf', 'oau', 510, 9, 0.65, 2, 0],
    ['victor', 'Victor Osagie', 'uniben', 480, 7, 0.63, 4, -1],
    ['kelechi', 'Kelechi Obi', 'unn', 410, 6, 0.52, 9, -3],
    ['ngozi', 'Ngozi Umeh', 'unn', 280, 3, 0.44, 15, -2],
    ['yusuf', 'Yusuf Abdullahi', 'futa', 250, 2, 0.41, 18, -1],
    ['blessing', 'Blessing Udoh', 'uniben', 190, 1, 0.38, 21, -1],
  ];

  const PAST_TITLES = [
    ['social', 'Share the Jeroid app launch video'],
    ['text', 'Campus pulse: what do students use to send money?'],
    ['social', 'Post a Crypto Swap screenshot story'],
    ['event', 'Freshers fair stand'],
    ['social', 'Explain P2P trading in a thread'],
    ['text', 'Weekly check-in survey (wk 40)'],
    ['social', 'Duet the gift card redemption reel'],
    ['social', 'Share the referral poster in 3 class groups'],
    ['event', 'Host a Jeroid study-break hangout'],
    ['text', 'Weekly check-in survey (wk 44)'],
    ['social', 'Dispute Management explainer reel'],
    ['social', 'Swap thread quote-tweet (October)'],
    ['event', 'Department week booth'],
    ['social', 'Post a Savings Plan carousel'],
    ['text', 'Weekly check-in survey (wk 48)'],
    ['social', 'Reply to the Jeroid AMA with a campus question'],
  ];
  // Earlier weeks of the season (weeks 1-12), oldest first; prepended to PAST_TITLES at seed time.
  const EARLY_TITLES = [
    ['social', 'Welcome post: introduce yourself as a Jeroid Angel'],
    ['text', 'Campus survey: which payment apps do students use?'],
    ['referral', 'Refer 3 classmates with your code (July)'],
    ['social', 'Share the Jeroid Card waitlist link'],
    ['event', 'Matriculation week info stand'],
    ['social', 'Post a gift card redemption walkthrough'],
    ['text', 'Weekly check-in survey (wk 32)'],
    ['referral', 'Refer 3 classmates with your code (August)'],
    ['social', 'Explain crypto-to-naira withdrawals in a thread'],
    ['event', 'Sports day hydration stand'],
    ['social', 'Story: show the app in under 30 seconds'],
    ['text', 'Weekly check-in survey (wk 36)'],
  ];

  function initials(name) {
    return name.split(/\s+/).map(s => s[0]).slice(0, 2).join('').toUpperCase();
  }

  // An authored "screenshot" of a social post, drawn as SVG (demo proof image).
  function shot(o) {
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const lines = [];
    const words = o.text.split(' ');
    let cur = '';
    words.forEach(w => { if ((cur + ' ' + w).trim().length > 42) { lines.push(cur.trim()); cur = w; } else cur += ' ' + w; });
    if (cur.trim()) lines.push(cur.trim());
    const h = 150 + lines.length * 24;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="${h}" viewBox="0 0 480 ${h}">
<rect width="480" height="${h}" fill="#ffffff"/>
<circle cx="44" cy="46" r="20" fill="#EBF0FF"/><text x="44" y="51" font-family="Poppins,Arial" font-size="13" font-weight="600" fill="#0E1280" text-anchor="middle">${esc(initials(o.name))}</text>
<text x="76" y="42" font-family="Poppins,Arial" font-size="15" font-weight="600" fill="#0F1419">${esc(o.name)}</text>
<text x="76" y="62" font-family="Poppins,Arial" font-size="13" fill="#536471">@${esc(o.handle)} · ${esc(o.when || '2h')}</text>
${lines.map((l, i) => `<text x="24" y="${100 + i * 24}" font-family="Poppins,Arial" font-size="15" fill="#0F1419">${esc(l)}</text>`).join('')}
<line x1="24" x2="456" y1="${h - 44}" y2="${h - 44}" stroke="#EFF3F4"/>
<text x="24" y="${h - 18}" font-family="Poppins,Arial" font-size="13" fill="#536471">${esc(o.stats || '1.2k views   84 likes   19 reposts')}</text>
</svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function photo(label, n) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320" viewBox="0 0 480 320">
<rect width="480" height="320" fill="#DCE3F5"/>
<rect x="0" y="210" width="480" height="110" fill="#C3CDEA"/>
${Array.from({ length: 9 }, (_, i) => `<circle cx="${40 + i * 50}" cy="${190 - (i % 2) * 14}" r="18" fill="#9AA8D6"/><rect x="${22 + i * 50}" y="${208 - (i % 2) * 14}" width="36" height="60" rx="16" fill="#9AA8D6"/>`).join('')}
<rect x="150" y="40" width="180" height="70" rx="8" fill="#0E1280"/>
<text x="240" y="82" font-family="Poppins,Arial" font-size="18" font-weight="600" fill="#fff" text-anchor="middle">JEROID</text>
<rect x="12" y="12" width="${label.length * 8 + 24}" height="26" rx="6" fill="rgba(0,2,48,0.65)"/>
<text x="24" y="30" font-family="Poppins,Arial" font-size="12" fill="#fff">${label} · photo ${n}</text>
</svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function seed() {
    const now = Date.now();
    const r = rng(20261211);
    const iso = t => new Date(t).toISOString();
    let idn = 0;
    const id = p => `${p}_${(++idn).toString(36)}`;

    const season = { id: 'season_3', name: 'Season 3', starts_at: iso(now - 172 * DAY), ends_at: iso(now + 20 * DAY), is_current: true };

    const profiles = PEOPLE.map(([pid, name, campus, points, refs, rate, idle, delta], i) => ({
      id: pid, role: 'ambassador', full_name: name, email: name.toLowerCase().replace(/[^a-z ]/g, '').replace(' ', '.') + '@' + campus + '.edu.ng',
      phone: '+234 80' + String(31000000 + i * 271937).slice(0, 8), campus_id: campus, status: 'active',
      referral_code: name.split(' ')[0].toUpperCase() + '-JA26',
      email_opt_in: true, whatsapp_opt_in: i % 6 !== 5, telegram_chat_id: i % 3 === 0 ? 'tg_' + pid : null,
      last_active_at: iso(now - idle * DAY - (idle ? 3 * HOUR : 20 * 60000)),
      created_at: iso(now - (95 - i) * DAY),
      _target: { points, refs, rate, delta },
    }));
    // Pending applicant
    profiles.push({ id: 'amara', role: 'ambassador', full_name: 'Amara Chukwu', email: 'amara.chukwu@unilag.edu.ng', phone: '+234 803 555 0192', campus_id: 'unilag', status: 'pending', referral_code: 'AMARA-JA26', email_opt_in: true, whatsapp_opt_in: true, telegram_chat_id: null, last_active_at: null, created_at: iso(now - 2 * DAY) });
    // Admins
    profiles.push({ id: 'haleem', role: 'admin', full_name: 'Haleem Taiwo', title: 'Campus Coordinator', email: 'haleem@jeroid.demo', phone: '', campus_id: null, status: 'active', created_at: iso(now - 200 * DAY) });
    profiles.push({ id: 'ruth', role: 'admin', full_name: 'Ruth Adekunle', title: 'Programme Lead', email: 'ruth@jeroid.demo', phone: '', campus_id: null, status: 'active', created_at: iso(now - 220 * DAY) });
    // Adaeze's real-looking details
    const ada = profiles.find(p => p.id === 'adaeze');
    ada.email = 'adaeze.okafor@unilag.edu.ng'; ada.phone = '+234 803 412 7756'; ada.whatsapp_opt_in = true; ada.telegram_chat_id = null; ada.referral_code = 'ADAEZE-JA26';

    const ambassadors = profiles.filter(p => p.role === 'ambassador' && p.status === 'active');

    const tasks = [], assignments = [], submissions = [], reviews = [], ledger = [], referrals = [];

    // ---- Past (archived) tasks over 12 weeks ----
    const ALL_PAST = EARLY_TITLES.concat(PAST_TITLES).map(x => x.slice());
    ALL_PAST[ALL_PAST.length - 4] = ['referral', 'Refer 3 classmates with your code (November)'];
    const pastTasks = ALL_PAST.map(([type, title], i) => {
      const due = now - (166 - i * (164 / ALL_PAST.length)) * DAY;
      const t = {
        id: id('task'), title, type, description: 'Closed task from earlier in the season.',
        proof_type: type === 'event' ? 'photos_attendance' : type === 'text' ? 'text' : type === 'referral' ? 'auto' : 'link',
        points: type === 'event' ? 40 : type === 'text' ? 10 : type === 'referral' ? 30 : 10 + (i % 3) * 5,
        due_at: iso(due), target_count: null, audience_type: 'all', campus_ids: [], person_ids: [],
        status: 'archived', notify: true, created_by: 'haleem', created_at: iso(due - 6 * DAY), published_at: iso(due - 6 * DAY),
      };
      tasks.push(t);
      return t;
    });

    ambassadors.forEach(p => {
      const rate = p._target.rate;
      const nApprove = Math.round(pastTasks.length * rate);
      // later tasks slightly more likely approved -> gently rising completion curve
      const scored = pastTasks.map((t, i) => ({ t, i, s: r() * 0.9 + (i / pastTasks.length) * 0.55 }));
      scored.sort((a, b) => b.s - a.s);
      const approvedSet = new Set(scored.slice(0, nApprove).map(x => x.t.id));
      pastTasks.forEach((t, i) => {
        const due = Date.parse(t.due_at);
        const a = { id: id('asg'), task_id: t.id, ambassador_id: p.id, status: 'assigned', submitted_at: null, reviewed_at: null, points_awarded: null, created_at: t.published_at };
        if (approvedSet.has(t.id)) {
          const sub = due - (0.2 + r() * 2.6) * DAY;
          const rev = sub + (0.3 + r() * 2.8) * DAY;
          a.status = 'approved'; a.submitted_at = iso(sub); a.reviewed_at = iso(rev); a.points_awarded = t.points;
          const s = { id: id('sub'), assignment_id: a.id, version: 1, link_url: t.proof_type === 'link' ? 'https://x.com/' + p.id + '/status/' + (18000000 + i * 7919) : '', note: t.type === 'referral' ? 'Completed automatically from verified referrals.' : '', file_paths: [], attendance_count: t.type === 'event' ? 12 + Math.floor(r() * 20) : null, text: t.type === 'text' ? 'Submitted response.' : '', note: '', status: 'submitted', created_at: iso(sub) };
          submissions.push(s);
          reviews.push({ id: id('rev'), submission_id: s.id, admin_id: 'haleem', decision: 'approved', feedback: '', points_awarded: t.points, created_at: iso(rev) });
          ledger.push({ id: id('led'), ambassador_id: p.id, season_id: season.id, delta: t.points, category: t.type, reason: 'Approved: ' + t.title, source_type: 'review', source_id: a.id, created_at: iso(rev) });
        } else if (r() < 0.35) {
          const sub = due - r() * DAY;
          const rev = sub + (0.5 + r() * 2) * DAY;
          a.status = 'rejected'; a.submitted_at = iso(sub); a.reviewed_at = iso(rev); a.points_awarded = 0;
          const s = { id: id('sub'), assignment_id: a.id, version: 1, link_url: 'https://x.com/' + p.id + '/status/' + (17000000 + i * 31), file_paths: [], attendance_count: null, text: '', note: '', status: 'submitted', created_at: iso(sub) };
          submissions.push(s);
          reviews.push({ id: id('rev'), submission_id: s.id, admin_id: 'haleem', decision: 'rejected', feedback: 'Post was removed before we could verify it.', points_awarded: 0, created_at: iso(rev) });
        }
        assignments.push(a);
      });
    });
    // Adaeze: exactly 14 approved, 2 rejected (match brief's demo numbers)
    (function fixAda() {
      const mine = assignments.filter(a => a.ambassador_id === 'adaeze');
      mine.forEach((a, i) => {
        if (a.status === 'assigned') {
          const t = pastTasks.find(t => t.id === a.task_id);
          const due = Date.parse(t.due_at);
          a.status = 'rejected'; a.submitted_at = iso(due - DAY); a.reviewed_at = iso(due); a.points_awarded = 0;
          const s = { id: id('sub'), assignment_id: a.id, version: 1, link_url: 'https://x.com/adaeze_okafor/status/' + (17100000 + i), file_paths: [], attendance_count: null, text: '', note: '', status: 'submitted', created_at: iso(due - DAY) };
          submissions.push(s);
          reviews.push({ id: id('rev'), submission_id: s.id, admin_id: 'haleem', decision: 'rejected', feedback: 'Post was set to private, so we could not verify it.', points_awarded: 0, created_at: iso(due) });
        }
      });
      // rename the latest rejection so the activity feed reads naturally
      const swap = pastTasks.find(t => t.title.startsWith('Swap thread'));
      const sa = mine.find(a => a.task_id === swap.id);
      if (sa && sa.status !== 'rejected') {
        const other = mine.find(a => a.status === 'rejected');
        if (other) {
          // swap statuses so "Swap thread" is the rejected one
          const tmp = { ...sa };
          ['status', 'points_awarded'].forEach(k => { sa[k] = other[k]; other[k] = tmp[k]; });
          const sSub = submissions.find(s => s.assignment_id === sa.id), oSub = submissions.find(s => s.assignment_id === other.id);
          const sRev = reviews.find(v => v.submission_id === sSub.id), oRev = reviews.find(v => v.submission_id === oSub.id);
          const tmpR = { ...sRev };
          ['decision', 'feedback', 'points_awarded'].forEach(k => { sRev[k] = oRev[k]; oRev[k] = tmpR[k]; });
          ledger.forEach(l => { if (l.source_id === sa.id) { l.source_id = other.id; const t = pastTasks.find(t => t.id === other.task_id); l.reason = 'Approved: ' + t.title; l.delta = t.points; l.category = t.type; other.points_awarded = t.points; sRev.points_awarded = 0; oRev.points_awarded = t.points; } });
        }
      }
      // most recent approved = Dispute explainer, reviewed 2h ago
      const disp = pastTasks.find(t => t.title.startsWith('Dispute'));
      const da = mine.find(a => a.task_id === disp.id);
      if (da && da.status === 'approved') {
        da.reviewed_at = iso(now - 2 * HOUR);
        const l = ledger.find(l => l.source_id === da.id); if (l) { l.created_at = da.reviewed_at; l.delta = 60; l.reason = 'Approved: ' + disp.title; da.points_awarded = 60; }
        const s = submissions.find(s => s.assignment_id === da.id); if (s) { const v = reviews.find(v => v.submission_id === s.id); if (v) { v.created_at = da.reviewed_at; v.points_awarded = 60; } }
      }
      const swapA = mine.find(a => a.task_id === swap.id);
      if (swapA) { swapA.reviewed_at = iso(now - 26 * HOUR); const s = submissions.find(s => s.assignment_id === swapA.id); if (s) { const v = reviews.find(v => v.submission_id === s.id); if (v) { v.created_at = swapA.reviewed_at; v.feedback = 'The quote-tweet was deleted before review. Repost and resubmit on the next swap task.'; } } }
    })();

    // ---- Live tasks ----
    const T = (o) => { const t = { id: id('task'), target_count: null, audience_type: 'all', campus_ids: [], person_ids: [], status: 'published', notify: true, created_by: 'haleem', ...o }; t.created_at = t.published_at; tasks.push(t); return t; };
    const t1 = T({ title: 'Quote-tweet the Crypto Swap launch thread', type: 'social', proof_type: 'link_screenshot', points: 40, due_at: iso(now + 20 * HOUR), published_at: iso(now - 4 * DAY), description: 'Quote-tweet the launch thread with your own take on swapping crypto in seconds. Tag @jeroidapp and keep the post public.' });
    const t2 = T({ title: 'Post the Savings Plan explainer on X', type: 'social', proof_type: 'link_screenshot', points: 50, due_at: iso(now + 3 * DAY), published_at: iso(now - 5 * DAY), description: 'Share a short explainer on the Jeroid Savings Plan using the campaign hashtag #JeroidSaves.' });
    const t3 = T({ title: 'Weekly check-in survey', type: 'text', proof_type: 'text', points: 20, due_at: iso(now + 30 * HOUR), published_at: iso(now - 3 * DAY), description: 'Tell us what your campus is saying about Jeroid this week: questions, complaints, features people like.' });
    const t4 = T({ title: 'Share the Withdrawal feature reel', type: 'social', proof_type: 'link', points: 60, due_at: iso(now + 5 * DAY), published_at: iso(now - 6 * DAY), description: 'Post the reel on Instagram or TikTok and submit the link. Keep the post public for at least 7 days.' });
    const t5 = T({ title: 'Host a Jeroid campus meetup', type: 'event', proof_type: 'photos_attendance', points: 300, due_at: iso(now + 7 * DAY), published_at: iso(now - 9 * DAY), description: 'Run a meetup with at least 15 students. Submit photos and the attendance count. The meetup toolkit has posters and a talking guide.' });
    const t6 = T({ title: 'Refer 5 new users with your code', type: 'referral', proof_type: 'auto', points: 150, target_count: 5, due_at: iso(now + 9 * DAY), published_at: iso(now - 5 * DAY), description: 'Tracked automatically from your referral code. Only verified sign-ups after this task was assigned count.' });
    const t7 = T({ title: 'Repost the Swap thread with the campaign hashtag', type: 'social', proof_type: 'link', points: 30, due_at: iso(now - 2 * DAY), published_at: iso(now - 8 * DAY), description: 'Repost the Crypto Swap thread and add #JeroidSwap.' });
    const t8 = T({ title: 'Share the meetup RSVP form', type: 'social', proof_type: 'link', points: 20, due_at: iso(now - 1 * DAY), published_at: iso(now - 6 * DAY), description: 'Share the RSVP form in your class and hostel groups.' });
    const t9 = T({ title: 'Lagos campus takeover video', type: 'social', proof_type: 'link_screenshot', points: 80, due_at: iso(now + 12 * DAY), published_at: null, status: 'draft', audience_type: 'campus', campus_ids: ['unilag', 'lasu'], description: 'Draft: a 30-second video touring your campus with the Jeroid app.' });

    const live = [t1, t2, t3, t4, t5, t6, t7, t8];
    ambassadors.forEach(p => {
      live.forEach(t => {
        const a = { id: id('asg'), task_id: t.id, ambassador_id: p.id, status: 'assigned', submitted_at: null, reviewed_at: null, points_awarded: null, created_at: t.published_at };
        assignments.push(a);
      });
    });
    const A = (pid, t) => assignments.find(a => a.ambassador_id === pid && a.task_id === t.id);
    function approve(a, t, at) {
      const sub = at - (0.5 + r()) * DAY;
      a.status = 'approved'; a.submitted_at = iso(sub); a.reviewed_at = iso(at); a.points_awarded = t.points;
      const s = { id: id('sub'), assignment_id: a.id, version: 1, link_url: t.proof_type.includes('link') ? 'https://x.com/' + a.ambassador_id + '/status/' + Math.floor(18230000 + r() * 9999) : '', file_paths: [], attendance_count: null, text: t.proof_type === 'text' ? 'Students keep asking how fast swaps settle.' : '', note: '', status: 'submitted', created_at: iso(sub) };
      submissions.push(s);
      reviews.push({ id: id('rev'), submission_id: s.id, admin_id: 'haleem', decision: 'approved', feedback: '', points_awarded: t.points, created_at: iso(at) });
      ledger.push({ id: id('led'), ambassador_id: a.ambassador_id, season_id: season.id, delta: t.points, category: t.type, reason: 'Approved: ' + t.title, source_type: 'review', source_id: a.id, created_at: iso(at) });
    }
    // t7 / t8 closed for most; a few left overdue
    const overdue7 = ['kelechi', 'samuel', 'victor', 'ngozi', 'yusuf', 'blessing'];
    const overdue8 = ['halima', 'david', 'ngozi', 'yusuf', 'blessing'];
    ambassadors.forEach(p => {
      if (!overdue7.includes(p.id)) approve(A(p.id, t7), t7, now - (1 + r() * 2) * DAY);
      if (!overdue8.includes(p.id)) approve(A(p.id, t8), t8, now - r() * DAY);
    });
    // some early finishers on live tasks
    ['chioma', 'ibrahim', 'folake', 'grace', 'tolu', 'aisha'].forEach(pid => approve(A(pid, t3), t3, now - (0.4 + r()) * DAY));
    ['chioma', 'ibrahim', 'kunle'].forEach(pid => approve(A(pid, t1), t1, now - (1 + r()) * DAY));
    ['chioma', 'zainab'].forEach(pid => approve(A(pid, t2), t2, now - (0.6 + r()) * DAY));

    // Pending review queue (7)
    function submit(pid, t, agoH, extra) {
      const a = A(pid, t);
      const p = profiles.find(x => x.id === pid);
      a.status = 'submitted'; a.submitted_at = iso(now - agoH * HOUR);
      const s = { id: id('sub'), assignment_id: a.id, version: 1, link_url: '', file_paths: [], attendance_count: null, text: '', note: '', status: 'submitted', created_at: a.submitted_at, ...extra };
      if (!extra.version && extra._prev) delete s._prev;
      submissions.push(s);
      return s;
    }
    submit('tunde', t1, 50, {
      link_url: 'https://x.com/tundebakare/status/1823411907',
      note: 'Posted at 4 PM. 1.2k impressions after 24 hours.',
      file_paths: [shot({ name: 'Tunde Bakare', handle: 'tundebakare', text: 'Swapping crypto used to mean three apps and a lot of waiting. With Jeroid Swap it takes seconds. #JeroidSwap', stats: '1.2k views   84 likes   19 reposts', when: '2d' })],
    });
    submit('folake', t5, 26, { attendance_count: 22, note: 'Held in the Faculty of Arts lecture theatre. 22 students signed the attendance sheet, 9 downloaded the app on the spot.', file_paths: [photo('OAU meetup', 1), photo('OAU meetup', 2), photo('OAU meetup', 3)] });
    submit('adaeze', t2, 3, { link_url: 'https://x.com/adaeze_okafor/status/1823498812', note: 'Thread with 4 posts, pinned to my profile.', file_paths: [shot({ name: 'Adaeze Okafor', handle: 'adaeze_okafor', text: 'Saving on campus is hard. Jeroid Savings Plan locks a little away every week so you stop spending it on suya. #JeroidSaves', stats: '640 views   51 likes   12 reposts', when: '3h' })] });
    submit('zainab', t4, 5, { link_url: 'https://www.instagram.com/reel/C9xJeroidW1', note: 'Posted on Instagram and TikTok. The TikTok link is in my bio.' });
    submit('emeka', t3, 24, { text: 'Students at UNN keep asking whether withdrawals to OPay are instant. Two people said the Savings Plan is the reason they installed the app. Main complaint: KYC took a day for some.' });
    submit('ibrahim', t2, 6, { link_url: 'https://x.com/ibrahim_musa/status/1823477120', file_paths: [shot({ name: 'Ibrahim Musa', handle: 'ibrahim_musa', text: 'If you are not using the Jeroid Savings Plan yet, you are leaving money on the table. Thread below #JeroidSaves', stats: '2.4k views   132 likes   40 reposts', when: '6h' })] });
    submit('seun', t1, 9, { link_url: 'https://x.com/seun_ogunleye/status/1823466001', note: 'Quote-tweeted from my main account.', file_paths: [shot({ name: 'Seun Ogunleye', handle: 'seun_ogunleye', text: 'Tested Jeroid Swap between classes. BTC to USDT in under 10 seconds. #JeroidSwap', stats: '410 views   28 likes   6 reposts', when: '9h' })] });

    // Redo requested (2) — with version 1 + review feedback
    function redo(pid, t, agoH, s1, feedback) {
      const a = A(pid, t);
      a.status = 'redo_requested'; a.submitted_at = iso(now - (agoH + 20) * HOUR); a.reviewed_at = iso(now - agoH * HOUR);
      const s = { id: id('sub'), assignment_id: a.id, version: 1, link_url: '', file_paths: [], attendance_count: null, text: '', note: '', status: 'submitted', created_at: a.submitted_at, ...s1 };
      submissions.push(s);
      reviews.push({ id: id('rev'), submission_id: s.id, admin_id: 'haleem', decision: 'redo_requested', feedback, points_awarded: 0, created_at: a.reviewed_at });
    }
    redo('adaeze', t4, 30, { link_url: 'https://www.instagram.com/reel/C9xAdaezePriv' }, 'Link is private. Please make the post public.');
    redo('femi', t1, 18, { link_url: 'https://x.com/femialabi/status/1823300001' }, 'This is a retweet, not a quote-tweet. Add your own comment and resubmit.');

    // Adaeze referral task in progress is computed from referrals below.

    // ---- Ledger: season balances by category so totals match the demo standings ----
    profiles.filter(p => p._target).forEach(p => {
      const target = p._target.points;
      const split = p.id === 'adaeze' ? { social: 620, referral: 380, event: 240 } : null;
      const mine = ledger.filter(l => l.ambassador_id === p.id);
      const sum = cat => mine.filter(l => (cat === 'social' ? (l.category === 'social' || l.category === 'text') : l.category === cat)).reduce((s, l) => s + l.delta, 0);
      const have = mine.reduce((s, l) => s + l.delta, 0);
      if (split) {
        [['social', 'Campaign multiplier bonus (October double points)'], ['referral', 'Referral sign-up bonuses (season to date)'], ['event', 'Event attendance bonus']].forEach(([cat, reason]) => {
          const d = split[cat] - sum(cat);
          if (d) ledger.push({ id: id('led'), ambassador_id: p.id, season_id: season.id, delta: d, category: cat, reason, source_type: 'bonus', source_id: null, created_at: iso(now - (20 + r() * 40) * DAY) });
        });
      } else {
        const gap = target - have;
        if (gap > 0) {
          const ref = Math.round(gap * 0.6 / 10) * 10;
          ledger.push({ id: id('led'), ambassador_id: p.id, season_id: season.id, delta: ref, category: 'referral', reason: 'Referral sign-up bonuses (season to date)', source_type: 'bonus', source_id: null, created_at: iso(now - (14 + r() * 50) * DAY) });
          const rest = gap - ref;
          if (rest) ledger.push({ id: id('led'), ambassador_id: p.id, season_id: season.id, delta: rest, category: 'social', reason: 'Campaign multiplier bonus (October double points)', source_type: 'bonus', source_id: null, created_at: iso(now - (30 + r() * 30) * DAY) });
        } else if (gap < 0) {
          ledger.push({ id: id('led'), ambassador_id: p.id, season_id: season.id, delta: gap, category: 'social', reason: 'Manual adjustment: duplicate submissions removed', source_type: 'adjustment', source_id: null, created_at: iso(now - 40 * DAY), admin_id: 'haleem' });
        }
      }
    });

    // ---- Referrals ----
    profiles.filter(p => p._target).forEach(p => {
      const n = p._target.refs;
      for (let i = 0; i < n; i++) {
        const t = now - (2 + Math.pow(r(), 0.8) * 160) * DAY;
        referrals.push({ id: id('ref'), ambassador_id: p.id, external_ref: 'JRD-' + Math.floor(100000 + r() * 899999), status: 'verified', signed_up_at: iso(t), verified_at: iso(t + (0.2 + r()) * DAY) });
      }
    });
    // Adaeze: 3 verified after the referral task was assigned + 1 pending KYC (37 total = 36 verified + 1 pending)
    const adaRefs = referrals.filter(x => x.ambassador_id === 'adaeze');
    // Adaeze's sign-ups grow over the last two months (a readable trend on her dashboard)
    adaRefs.forEach(x => { const t = now - (6 + Math.pow(r(), 1.6) * 52) * DAY; x.signed_up_at = iso(t); x.verified_at = iso(t + DAY); });
    const assignedAt = Date.parse(t6.published_at);
    adaRefs.forEach(x => { if (Date.parse(x.signed_up_at) > assignedAt) { x.signed_up_at = iso(assignedAt - (3 + r() * 30) * DAY); x.verified_at = iso(Date.parse(x.signed_up_at) + DAY); } });
    [3.5, 3.2, 1.6].forEach((d, i) => { const x = adaRefs[i]; x.signed_up_at = iso(now - d * DAY); x.verified_at = iso(now - (d - 0.3) * DAY); });
    const pend = adaRefs[3]; pend.status = 'pending'; pend.signed_up_at = iso(now - 3.4 * DAY); pend.verified_at = null;

    // ---- Announcements ----
    const announcements = [
      { id: id('ann'), title: 'December campaign brief: double points on Crypto Swap posts', body: 'Until 20 December, every approved Crypto Swap post earns double points. Use the campaign hashtag and keep posts public so we can verify them. Brand assets are attached.', category: 'campaign', audience_type: 'all', campus_ids: [], pinned: true, channels: ['in_app', 'email', 'whatsapp'], scheduled_at: null, published_at: iso(now - 5 * HOUR), created_by: 'haleem' },
      { id: id('ann'), title: 'Campus meetup toolkit is live', body: 'Planning a meetup? Download the poster templates, attendance sheet and a short talking guide for the Savings Plan and Dispute Management features.', category: 'event', audience_type: 'all', campus_ids: [], pinned: false, channels: ['in_app', 'email', 'whatsapp'], scheduled_at: null, published_at: iso(now - 27 * HOUR), created_by: 'haleem' },
      { id: id('ann'), title: 'Reminder: weekly check-in', body: 'The weekly check-in closes tomorrow night. Two minutes, 20 points.', category: 'update', audience_type: 'campus', campus_ids: ['unn', 'ui'], pinned: false, channels: ['in_app', 'whatsapp'], scheduled_at: null, published_at: iso(now - 4 * DAY), created_by: 'haleem' },
      { id: id('ann'), title: 'New: Dispute Management explainer', body: 'Students keep asking about disputes. Here is a short summary you can share, with the key points on real-time status updates.', category: 'update', audience_type: 'all', campus_ids: [], pinned: false, channels: ['in_app', 'email'], scheduled_at: null, published_at: iso(now - 4 * DAY - 6 * HOUR), created_by: 'ruth' },
      { id: id('ann'), title: 'Gold tier perks confirmed', body: 'Gold ambassadors now get early access to new features and a priority line to the product team.', category: 'rewards', audience_type: 'all', campus_ids: [], pinned: false, channels: ['in_app', 'email'], scheduled_at: null, published_at: iso(now - 8 * DAY), created_by: 'ruth' },
    ];
    const announcement_reads = [];
    announcements.forEach((an, i) => {
      const aud = ambassadors.filter(p => an.audience_type === 'all' || an.campus_ids.includes(p.campus_id));
      const frac = [0.68, 0.9, 1, 0.85, 0.95][i];
      aud.forEach(p => {
        if (p.id === 'adaeze' && i < 2) return; // Adaeze has 2 unread
        if (p.id === 'adaeze' || r() < frac) announcement_reads.push({ announcement_id: an.id, user_id: p.id, read_at: iso(Date.parse(an.published_at) + r() * DAY) });
      });
    });

    // ---- Notifications ----
    const notifications = [
      { id: id('ntf'), user_id: 'adaeze', type: 'review', icon: 'seal-check', title: 'Task approved', body: 'Dispute Management explainer reel · +60 pts', link: '#/a/tasks?tab=approved', read_at: null, created_at: iso(now - 2 * HOUR) },
      { id: id('ntf'), user_id: 'adaeze', type: 'deadline', icon: 'clock', title: 'Deadline tomorrow', body: 'Quote-tweet the Crypto Swap launch thread', link: '#/a/tasks', read_at: null, created_at: iso(now - 4 * HOUR) },
      { id: id('ntf'), user_id: 'adaeze', type: 'review', icon: 'arrow-counter-clockwise', title: 'Redo requested', body: 'Share the Withdrawal feature reel: link is private', link: '#/a/tasks?tab=redo', read_at: iso(now - 20 * HOUR), created_at: iso(now - 30 * HOUR) },
      { id: id('ntf'), user_id: 'adaeze', type: 'ticket', icon: 'chat-circle-text', title: 'Admin replied', body: 'Can the meetup count for two campuses?', link: '#/a/support', read_at: iso(now - 2 * DAY), created_at: iso(now - 3 * DAY) },
      { id: id('ntf'), user_id: 'haleem', type: 'submission', icon: 'tray-arrow-down', title: 'New submission', body: 'Adaeze Okafor · Post the Savings Plan explainer on X', link: '#/admin/review', read_at: null, created_at: iso(now - 3 * HOUR) },
      { id: id('ntf'), user_id: 'haleem', type: 'ticket', icon: 'lifebuoy', title: 'New support request', body: 'Adaeze Okafor · Referral count looks short', link: '#/admin/tickets', read_at: null, created_at: iso(now - 2.5 * HOUR) },
      { id: id('ntf'), user_id: 'haleem', type: 'submission', icon: 'tray-arrow-down', title: 'New submission', body: 'Zainab Lawal · Share the Withdrawal feature reel', link: '#/admin/review', read_at: iso(now - 4 * HOUR), created_at: iso(now - 5 * HOUR) },
    ];
    const notification_deliveries = [];

    // ---- Tickets ----
    const tickets = [], ticket_messages = [];
    function ticket(o, msgs) {
      const t = { id: id('tkt'), related_task_id: null, ...o };
      tickets.push(t);
      msgs.forEach(m => ticket_messages.push({ id: id('msg'), ticket_id: t.id, attachment_paths: [], ...m }));
      return t;
    }
    ticket({ ambassador_id: 'adaeze', type: 'problem', subject: 'Referral count looks short', related_task_id: t6.id, status: 'open', created_at: iso(now - 2.5 * HOUR) },
      [{ sender_id: 'adaeze', body: 'Three of my referrals signed up with my code on Monday but only two show on my dashboard. Could you check?', attachment_paths: ['referral-screens.png'], created_at: iso(now - 2.5 * HOUR) }]);
    ticket({ ambassador_id: 'kelechi', type: 'question', subject: 'Can I swap my event date?', related_task_id: t5.id, status: 'open', created_at: iso(now - 6 * HOUR) },
      [{ sender_id: 'kelechi', body: 'Our faculty has exams on the 17th. Can I hold the meetup on the 19th instead and still get the points?', created_at: iso(now - 6 * HOUR) }]);
    ticket({ ambassador_id: 'tunde', type: 'feedback', subject: 'Idea: weekly campus challenge', status: 'open', created_at: iso(now - 28 * HOUR) },
      [{ sender_id: 'tunde', body: 'What if each week the campus with the most approved posts gets a shout-out on the Jeroid page? People here would compete for it.', created_at: iso(now - 28 * HOUR) }]);
    ticket({ ambassador_id: 'zainab', type: 'problem', subject: 'Proof upload fails on mobile', status: 'replied', created_at: iso(now - 4 * DAY) },
      [{ sender_id: 'zainab', body: 'When I pick a screenshot on my phone the upload spins and never finishes.', created_at: iso(now - 4 * DAY) },
       { sender_id: 'haleem', body: 'Thanks Zainab. Screenshots over 5 MB are refused. Can you try cropping it, or send it as a link for now?', created_at: iso(now - 3.8 * DAY) }]);
    ticket({ ambassador_id: 'adaeze', type: 'question', subject: 'Can the meetup count for two campuses?', related_task_id: t5.id, status: 'replied', created_at: iso(now - 3.2 * DAY) },
      [{ sender_id: 'adaeze', body: 'I want to co-host with a LASU ambassador. Can one meetup count for both of us?', created_at: iso(now - 3.2 * DAY) },
       { sender_id: 'haleem', body: 'Yes, a meetup between two campuses can count once for each host. Split the attendance count in the note and we will award the full 300 points to each of you.', created_at: iso(now - 3 * DAY) }]);
    ticket({ ambassador_id: 'adaeze', type: 'problem', subject: 'Proof upload fails on mobile', status: 'resolved', created_at: iso(now - 9 * DAY) },
      [{ sender_id: 'adaeze', body: 'The upload button does nothing on Safari.', created_at: iso(now - 9 * DAY) },
       { sender_id: 'haleem', body: 'Fixed in the latest update. Please try again and let us know.', created_at: iso(now - 8 * DAY) }]);
    [['grace', 'feedback', 'Love the new leaderboard'], ['seun', 'question', 'When do Gold perks start?'], ['aisha', 'feedback', 'Poster template for events'], ['david', 'problem', 'Points missing for freshers fair'], ['halima', 'feedback', 'More text tasks please']].forEach(([pid, type, subject], i) => {
      ticket({ ambassador_id: pid, type, subject, status: 'resolved', created_at: iso(now - (10 + i * 6) * DAY) },
        [{ sender_id: pid, body: subject + '.', created_at: iso(now - (10 + i * 6) * DAY) }, { sender_id: 'haleem', body: 'Thanks, noted and sorted.', created_at: iso(now - (9.5 + i * 6) * DAY) }]);
    });

    const notification_settings = { email: true, whatsapp: true, telegram: false, alert_new_task: true, alert_deadline: true, alert_review: true, alert_inactive: true, alert_weekly: false };

    const drafts = {}; // assignment_id -> draft fields

    profiles.forEach(p => { delete p._targetKeep; });
    // keep prev rank delta for trend, drop other targets
    profiles.forEach(p => { if (p._target) { p.rank_delta = p._target.delta; delete p._target; } });

    return {
      version: 3, seeded_at: iso(now), config: CONFIG, season, campuses: CAMPUSES, profiles, tasks, assignments, submissions, reviews,
      ledger, referrals, announcements, announcement_reads, notifications, notification_deliveries, tickets, ticket_messages,
      notification_settings, drafts, nudges: [],
    };
  }

  window.JA_DATA = { seed, initials, CONFIG, DAY, HOUR };
})();
