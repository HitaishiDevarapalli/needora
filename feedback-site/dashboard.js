'use strict';
{
  const main = document.getElementById('page');
  const bar = document.getElementById('bar');
  const STATUS = { new: 'New', fixing: 'Fixing', fixed: 'Fixed' };
  const VIEWS = { overview: 'Overview', problems: 'Problems', answers: 'Answers', links: 'Form links' };
  const SESSION = 'needora_feedback_session';
  let session = null;
  let all = [];
  let pictures = new Map();
  let product = 'all', days = 0, view = 'overview', status = 'open';
  try { session = JSON.parse(sessionStorage.getItem(SESSION)); } catch { /* Sign in again. */ }

  const keepSession = (value) => {
    session = value && { access_token: value.access_token, refresh_token: value.refresh_token, until: Date.now() + (value.expires_in - 60) * 1000 };
    try { if (session) sessionStorage.setItem(SESSION, JSON.stringify(session)); else sessionStorage.removeItem(SESSION); } catch { /* Kept for this page only. */ }
  };

  async function auth(path, body, token) {
    const reply = await fetch(`${DATABASE}/auth/v1/${path}`, { method: 'POST', headers: { apikey: PUBLIC_KEY, 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) }, body: JSON.stringify(body) });
    const data = await reply.json().catch(() => ({}));
    if (!reply.ok) throw Object.assign(new Error(data.msg || data.error_description || 'failed'), { status: reply.status });
    return data;
  }

  let renewing = null;
  async function api(path, options = {}) {
    if (session && Date.now() > session.until) {
      renewing ??= auth('token?grant_type=refresh_token', { refresh_token: session.refresh_token }).then(keepSession).finally(() => { renewing = null; });
      try { await renewing; } catch (error) { if (error.status) signOut('Please sign in again.'); throw error; }
    }
    const reply = await fetch(DATABASE + path, { ...options, headers: { apikey: PUBLIC_KEY, authorization: `Bearer ${session?.access_token}`, 'content-type': 'application/json', ...options.headers } });
    if (reply.status === 401) { signOut('Please sign in again.'); throw new Error('signed out'); }
    if (!reply.ok) throw new Error(`failed ${reply.status}`);
    const text = await reply.text();
    return text ? JSON.parse(text) : null;
  }

  /* ---- Sign in ---- */
  function signOut(message = '') {
    if (session) void fetch(`${DATABASE}/auth/v1/logout?scope=local`, { method: 'POST', headers: { apikey: PUBLIC_KEY, authorization: `Bearer ${session.access_token}` } }).catch(() => {});
    keepSession(null);
    all = [];
    pictures = new Map();
    showSignIn(message);
  }

  function panel(title, lead, fields, action, submit, message) {
    const note = h('p', { class: 'bad', role: 'alert', hidden: !message }, message || '');
    const button = h('button', { class: 'main' }, action);
    bar.replaceChildren(logo());
    fill(main, h('form', { class: 'sign', onsubmit: async (e) => {
      e.preventDefault();
      note.hidden = true;
      button.disabled = true;
      try { await submit(); } catch (error) {
        note.textContent = error.status === 429 ? 'Too many tries. Please wait a minute.' : error.status ? error.say || 'That did not match. Please check and try again.' : 'Could not connect. Check your internet and try again.';
        note.hidden = false;
        button.disabled = false;
      }
    } }, h('h1', null, title), h('p', { class: 'lead' }, lead), fields, note, button));
    main.querySelector('input').focus();
  }

  function showSignIn(message) {
    const email = h('input', { type: 'email', id: 'email', autocomplete: 'username', required: true });
    const password = h('input', { type: 'password', id: 'password', autocomplete: 'current-password', required: true });
    panel('Feedback dashboard', 'Sign in with the same email and password as Needora Admin.', [
      h('label', { for: 'email' }, 'Email'), email, h('label', { for: 'password' }, 'Password'), password,
    ], 'Sign in', async () => {
      const found = await auth('token?grant_type=password', { email: email.value.trim(), password: password.value });
      const factor = (found.user?.factors || []).find((item) => item.status === 'verified' && item.factor_type === 'totp');
      if (factor) showCode(found, factor.id); else await enter(found);
    }, message);
  }

  function showCode(found, factor) {
    const code = h('input', { id: 'code', inputmode: 'numeric', autocomplete: 'one-time-code', pattern: '[0-9]{6}', maxlength: 6, required: true });
    panel('Enter your code', 'Open your authenticator app and type the 6 numbers for Needora.', [h('label', { for: 'code' }, '6-number code'), code], 'Continue', async () => {
      const challenge = await auth(`factors/${factor}/challenge`, {}, found.access_token);
      await enter(await auth(`factors/${factor}/verify`, { challenge_id: challenge.id, code: code.value }, found.access_token));
    });
  }

  async function enter(found) {
    keepSession(found);
    if (!(await api('/rest/v1/rpc/can_read_feedback', { method: 'POST', body: '{}' }))) {
      keepSession(null);
      throw Object.assign(new Error('not admin'), { status: 403, say: 'This account is not a Needora admin, so it cannot open the answers.' });
    }
    await load();
  }

  /* ---- Answers ---- */
  async function load() {
    if (!all.length) fill(main, h('p', { class: 'lead' }, 'Getting the answers…'));
    const found = [];
    for (let from = 0; ; from += 1000) {
      const part = await api(`/rest/v1/app_feedback?select=*&order=created_at.desc,id&limit=1000&offset=${from}`);
      found.push(...part);
      if (part.length < 1000) break;
    }
    all = found;
    draw();
  }

  const shown = () => all.filter((row) => (product === 'all' || row.product === product) && (!days || Date.parse(row.created_at) > Date.now() - days * 86400000));
  const when = (row) => new Date(row.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  const questionsOf = (id) => pagesOf(FORMS[id]).flatMap((page) => page.questions);
  const inWords = (value) => (Array.isArray(value) ? value.join(', ') : value && typeof value === 'object' ? Object.entries(value).map(([row, answer]) => `${row}: ${answer}`).join('; ') : String(value ?? ''));
  const average = (rows, key) => { const values = rows.map((row) => row.answers[key]).filter((value) => typeof value === 'number'); return values.length ? (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1) : '–'; };

  function tabs(label, options, chosen, pick) {
    return h('div', { class: 'tabs', role: 'group', 'aria-label': label }, Object.entries(options).map(([id, text]) =>
      h('button', { type: 'button', 'aria-pressed': String(id === String(chosen)), onclick: () => { pick(id); draw(); } }, text)));
  }

  function draw() {
    const rows = shown();
    const waiting = all.filter((row) => row.has_problem && row.status === 'new').length;
    bar.replaceChildren(logo(), h('span', { class: 'which' }, 'Feedback'),
      h('button', { type: 'button', class: 'quiet', id: 'refresh', onclick: async (e) => { e.target.disabled = true; await load().catch(() => say('Could not refresh. Please try again.')); } }, 'Refresh'),
      h('button', { type: 'button', class: 'quiet', onclick: () => signOut() }, 'Sign out'));
    const count = (id) => all.filter((row) => id === 'all' || row.product === id).length;
    fill(main,
      tabs('Page', { ...VIEWS, problems: waiting ? `Problems (${waiting} new)` : 'Problems' }, view, (id) => { view = id; }),
      view !== 'links' && h('div', { class: 'filters' },
        tabs('App or website', { all: `All (${count('all')})`, ...Object.fromEntries(['customer', 'business', 'website', 'admin'].map((id) => [id, `${FORMS[id].name} (${count(id)})`])) }, product, (id) => { product = id; }),
        h('select', { id: 'days', 'aria-label': 'Time', onchange: (e) => { days = Number(e.target.value); draw(); } }, [[0, 'All time'], [1, 'Last 24 hours'], [7, 'Last 7 days'], [30, 'Last 30 days']].map(([value, text]) => h('option', { value: String(value), selected: value === days }, text)))),
      h('p', { class: 'bad', id: 'say', role: 'alert', hidden: true }),
      { overview, problems, answers, links }[view](rows));
    void loadPictures();
  }

  function say(text) { const note = document.getElementById('say'); if (note) { note.textContent = text; note.hidden = false; } const again = document.getElementById('refresh'); if (again) again.disabled = false; }
  const empty = (text) => h('div', { class: 'empty' }, h('h2', null, text), h('p', null, 'Share the form links with your customers and shops, and the answers will come here.'), h('button', { type: 'button', class: 'main', onclick: () => { view = 'links'; draw(); } }, 'See the form links'));

  function bars(title, counts, total, hint) {
    const list = [...counts].sort((a, b) => b[1] - a[1]);
    return h('section', { class: 'chart' }, h('h3', null, title), h('p', { class: 'fine' }, hint || `${total} answered`), list.map(([name, amount]) => {
      const line = h('i');
      line.style.width = `${(amount / total) * 100}%`;
      return h('div', { class: 'bar' }, h('span', null, name), h('b', null, `${amount} (${Math.round((amount / total) * 100)}%)`), h('div', null, line));
    }));
  }

  function overview(rows) {
    if (!rows.length) return empty(all.length ? 'No answers here yet' : 'No answers yet');
    const open = rows.filter((row) => row.has_problem && row.status !== 'fixed').length;
    const figures = [[rows.length, rows.length === 1 ? 'answer' : 'answers'], [open, open === 1 ? 'problem not fixed yet' : 'problems not fixed yet'], [average(rows, 'look'), 'for the look, out of 5'], [average(rows, 'friend'), 'would tell a friend, out of 10']];
    const from = product === 'all' ? Object.keys(FORMS) : [product];
    const common = new Set(['often', 'speed', 'glitch', 'wrong', 'where', 'add_ons']);
    const merged = new Map();
    for (const id of from) for (const q of questionsOf(id)) {
      if (!['one', 'many', 'grid', 'scale'].includes(q.kind) || (product === 'all' && !common.has(q.key)) || (q.kind === 'scale' && product === 'all')) continue;
      merged.set(q.key, product === 'all' ? { ...q, title: q.key === 'often' ? 'How often do you use it?' : q.title } : q);
    }
    const charts = [...merged.values()].map((q) => {
      const given = rows.filter((row) => row.answers[q.key] !== undefined);
      if (!given.length) return null;
      const counts = new Map();
      if (q.kind === 'grid') {
        // What people found difficult is what needs work first.
        for (const row of q.rows) {
          const tried = given.filter((item) => item.answers[q.key][row] && item.answers[q.key][row] !== 'I did not try');
          if (tried.length) counts.set(row, [tried.filter((item) => item.answers[q.key][row] === 'Difficult').length, tried.length]);
        }
        return counts.size ? h('section', { class: 'chart' }, h('h3', null, 'Which of these were difficult?'), h('p', { class: 'fine' }, 'From people who tried it'), [...counts].map(([name, [hard, tried]]) => {
          const line = h('i');
          line.style.width = `${(hard / tried) * 100}%`;
          return h('div', { class: 'bar' }, h('span', null, name), h('b', null, `${hard} of ${tried}`), h('div', null, line));
        })) : null;
      }
      for (const row of given) for (const value of [].concat(row.answers[q.key])) counts.set(String(value), (counts.get(String(value)) || 0) + 1);
      return bars(q.title, counts, given.length);
    });
    const wishes = rows.filter((row) => row.answers.change).slice(0, 8);
    return h('div', null, h('dl', { class: 'figures' }, figures.map(([value, name]) => h('div', null, h('dt', null, name), h('dd', null, String(value))))),
      h('div', { class: 'charts' }, charts),
      wishes.length > 0 && h('section', { class: 'wishes' }, h('h2', null, 'If they could change one thing'), wishes.map((row) => h('blockquote', null, h('p', null, row.answers.change), h('footer', null, `${FORMS[row.product].name}, ${when(row)}`)))));
  }

  const shots = (row) => row.photos.length > 0 && h('div', { class: 'proof' }, row.photos.map((name, n) => h('button', { type: 'button', 'data-photo': name, 'aria-label': `Open screenshot ${n + 1}` }, h('span', null, 'Screenshot'))));

  function problems(rows) {
    const found = rows.filter((row) => row.has_problem);
    const list = found.filter((row) => (status === 'all' ? true : status === 'open' ? row.status !== 'fixed' : row.status === status));
    return h('div', null,
      tabs('Status', { open: 'Not fixed', fixed: 'Fixed', all: 'All problems' }, status, (id) => { status = id; }),
      list.length ? h('div', { class: 'list' }, list.map((row) => h('article', { class: row.photos.length ? 'problem' : 'problem no-proof' }, shots(row), h('div', null,
        h('p', { class: 'fine' }, `${FORMS[row.product].name}, ${when(row)}`),
        h('h2', null, row.answers.explain || inWords(row.answers.wrong) || 'No explanation was written'),
        h('dl', { class: 'facts' }, [['Where', row.answers.where], ['What went wrong', row.answers.wrong], ['Phone or device', row.answers.device], ['From', row.contact]].filter(([, value]) => value && inWords(value)).map(([name, value]) => h('div', null, h('dt', null, name), h('dd', null, inWords(value))))),
        h('div', { class: 'work' },
          h('select', { 'aria-label': 'Status', id: `status-${row.id}`, onchange: (e) => void change(row, { status: e.target.value }) }, Object.entries(STATUS).map(([id, text]) => h('option', { value: id, selected: id === row.status }, text))),
          h('input', { type: 'text', id: `note-${row.id}`, maxlength: 1000, value: row.team_note || '', placeholder: 'Write a note for your team', 'aria-label': 'Note for your team', onchange: (e) => void change(row, { team_note: e.target.value.trim() || null }) }),
          h('button', { type: 'button', class: 'plain', onclick: () => confirmDelete(row) }, 'Delete')))))) : h('div', { class: 'empty' }, h('h2', null, found.length ? 'Nothing in this list' : 'No problems reported')));
  }

  function answers(rows) {
    if (!rows.length) return empty(all.length ? 'No answers here yet' : 'No answers yet');
    return h('div', null, h('p', null, h('button', { type: 'button', class: 'plain', id: 'download', onclick: () => download(rows) }, 'Download for Excel')),
      h('div', { class: 'list' }, rows.map((row) => h('details', { class: 'answer' },
        h('summary', null, h('b', null, row.contact || 'No name given'), h('span', null, `${FORMS[row.product].name}, ${when(row)}`), row.has_problem && h('em', { class: row.status }, `Problem: ${STATUS[row.status]}`)),
        h('dl', { class: 'facts' }, questionsOf(row.product).filter((q) => q.key !== 'contact' && row.answers[q.key] !== undefined).map((q) => h('div', null, h('dt', null, q.title), h('dd', null, inWords(row.answers[q.key]))))),
        shots(row), h('button', { type: 'button', class: 'plain', onclick: () => confirmDelete(row) }, 'Delete')))));
  }

  function links() {
    return h('div', null, h('h1', null, 'Share these links'), h('p', { class: 'lead' }, 'Send the right link to the right people. They do not need to sign in.'), h('div', { class: 'list' }, ['customer', 'business', 'website', 'admin'].map((id) => {
      const url = `${location.origin}/${id}`;
      return h('div', { class: 'link' }, h('div', null, h('b', null, FORMS[id].name), h('a', { href: url, target: '_blank', rel: 'noopener' }, url)),
        h('button', { type: 'button', class: 'plain', onclick: async (e) => { try { await navigator.clipboard.writeText(url); e.target.textContent = 'Copied'; } catch { e.target.textContent = 'Please copy it by hand'; } } }, 'Copy link'),
        h('a', { class: 'plain', target: '_blank', rel: 'noopener', href: `https://wa.me/?text=${encodeURIComponent(`Please tell us about ${FORMS[id].product}. It takes about 4 minutes: ${url}`)}` }, 'Send on WhatsApp'));
    })));
  }

  async function change(row, values) {
    try {
      await api(`/rest/v1/app_feedback?id=eq.${row.id}`, { method: 'PATCH', headers: { prefer: 'return=minimal' }, body: JSON.stringify(values) });
      Object.assign(row, values);
      if (values.status) draw();
    } catch { if (session) { draw(); say('That was not saved. Please try again.'); } }
  }

  function confirmDelete(row) {
    const box = document.getElementById('ask');
    box.replaceChildren(h('h2', null, 'Delete this answer?'), h('p', null, 'Its screenshots are deleted too. This cannot be undone.'), h('div', { class: 'moves' },
      h('button', { type: 'button', class: 'plain', onclick: () => box.close() }, 'Keep it'),
      h('button', { type: 'button', class: 'danger', onclick: async () => {
        box.close();
        try {
          if (row.photos.length) await api(`/storage/v1/object/${PHOTO_PLACE}`, { method: 'DELETE', body: JSON.stringify({ prefixes: row.photos }) });
          await api(`/rest/v1/app_feedback?id=eq.${row.id}`, { method: 'DELETE' });
          all = all.filter((item) => item !== row);
          draw();
        } catch { if (session) say('That was not deleted. Please try again.'); }
      } }, 'Delete')));
    box.showModal();
  }

  /** Screenshots are private, so each one is opened with a link that stops working after an hour. */
  async function loadPictures() {
    const places = [...main.querySelectorAll('[data-photo]')];
    const wanted = [...new Set(places.map((place) => place.dataset.photo))].filter((name) => !(pictures.get(name)?.until > Date.now()));
    try {
      for (let from = 0; from < wanted.length; from += 100) {
        const found = await api(`/storage/v1/object/sign/${PHOTO_PLACE}`, { method: 'POST', body: JSON.stringify({ expiresIn: 3600, paths: wanted.slice(from, from + 100) }) });
        for (const one of found) if (one.signedURL) pictures.set(one.path, { url: `${DATABASE}/storage/v1${one.signedURL}`, until: Date.now() + 3300000 });
      }
    } catch { return; }
    for (const place of places) {
      const url = pictures.get(place.dataset.photo)?.url;
      if (!url || !place.isConnected) continue;
      place.replaceChildren(h('img', { src: url, alt: '', loading: 'lazy' }));
      place.onclick = () => {
        const box = document.getElementById('photo');
        box.replaceChildren(h('button', { type: 'button', class: 'main', onclick: () => box.close() }, 'Close'), h('img', { src: url, alt: 'Screenshot' }));
        box.showModal();
      };
    }
  }

  function download(rows) {
    // A cell that starts like a formula would run in Excel, so it is marked as text.
    const cell = (value) => { const text = inWords(value); return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`; };
    const questions = new Map();
    for (const id of new Set(rows.map((row) => row.product))) for (const q of questionsOf(id)) if (q.key !== 'contact') questions.set(`${q.key}|${q.title}`, q);
    const lines = [['Date', 'Form', 'Name and mobile', 'Problem', 'Status', 'Team note', ...[...questions.values()].map((q) => q.title)],
      ...rows.map((row) => [when(row), FORMS[row.product].name, row.contact, row.has_problem ? 'Yes' : 'No', row.has_problem ? STATUS[row.status] : '', row.team_note, ...[...questions.values()].map((q) => (questionsOf(row.product).some((mine) => mine.key === q.key && mine.title === q.title) ? row.answers[q.key] : ''))])];
    const url = URL.createObjectURL(new Blob([`\ufeff${lines.map((line) => line.map(cell).join(',')).join('\r\n')}`], { type: 'text/csv' }));
    h('a', { href: url, download: 'needora-feedback.csv' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  for (const box of document.querySelectorAll('dialog')) box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  if (session) load().catch(() => { if (session) { fill(main, h('p', { class: 'bad' }, 'Could not get the answers. Check your internet.'), h('button', { type: 'button', class: 'main', onclick: () => location.reload() }, 'Try again')); } });
  else showSignIn();
}
