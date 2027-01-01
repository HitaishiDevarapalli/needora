'use strict';
{
  const product = location.pathname.replace(/\W/g, '').replace(/html$/, '');
  const form = FORMS[product];
  const main = document.getElementById('page');
  const MOST_PHOTOS = 3;

  if (!form) location.replace('/');
  else {
    document.title = `${form.name} feedback · Needora`;
    document.getElementById('bar').append(logo(), h('span', { class: 'which' }, form.name));
    const pages = pagesOf(form);
    const draftKey = `needora_feedback_${product}`;
    const store = {
      read() { try { return JSON.parse(localStorage.getItem(draftKey)) || {}; } catch { return {}; } },
      write(value) { try { localStorage.setItem(draftKey, JSON.stringify(value)); } catch { /* Private window: nothing is kept. */ } },
      clear() { try { localStorage.removeItem(draftKey); } catch { /* Nothing was kept. */ } },
    };
    // The same id is used when sending again, so a lost reply never makes two answers.
    let id = crypto.randomUUID();
    let answers = store.read();
    let photos = [];
    let at = 0;
    // Came only to report a problem: one page, then send.
    let quick = location.hash === '#problem';
    let sending = false;

    const keep = (key, value) => {
      if (value === undefined || value === '' || (Array.isArray(value) && !value.length)) delete answers[key]; else answers[key] = value;
      store.write(answers);
    };

    /* One kind of question each. An answer is text, a list, a number, or a row → answer table. */
    const controls = {
      text: (q) => h('input', { id: q.key, type: 'text', maxlength: 160, value: answers[q.key] || '', autocomplete: q.key === 'contact' ? 'name' : 'off', oninput: (e) => keep(q.key, e.target.value.trim()) }),
      long: (q) => h('textarea', { id: q.key, rows: 5, maxlength: 2000, value: answers[q.key] || '', oninput: (e) => keep(q.key, e.target.value.trim()) }),
      one: (q) => {
        const other = otherBox(q);
        const known = (value) => q.options.includes(value);
        return h('div', { class: 'options' }, [...q.options, ...(q.other ? ['Other'] : [])].map((option) => {
          const chosen = option === 'Other' ? answers[q.key] !== undefined && !known(answers[q.key]) : answers[q.key] === option;
          return choice('radio', q.key, option, chosen, (on) => {
            keep(q.key, on ? (option === 'Other' ? other.text() || 'Other' : option) : undefined);
            other.show(on && option === 'Other');
          });
        }), other.box);
      },
      many: (q) => {
        const other = otherBox(q);
        const list = () => answers[q.key] || [];
        return h('div', { class: 'options' }, [...q.options, ...(q.other ? ['Other'] : [])].map((option) => {
          const chosen = option === 'Other' ? list().some((value) => !q.options.includes(value)) : list().includes(option);
          return choice('checkbox', q.key, option, chosen, (on) => {
            if (option === 'Other') {
              keep(q.key, [...list().filter((value) => q.options.includes(value)), ...(on ? [other.text() || 'Other'] : [])]);
              other.show(on);
            } else keep(q.key, on ? [...list(), option] : list().filter((value) => value !== option));
          });
        }), other.box);
      },
      scale: (q) => h('div', { class: 'scale' },
        h('div', { class: 'steps' }, Array.from({ length: q.to - q.from + 1 }, (_, n) => n + q.from).map((value) =>
          choice('radio', q.key, String(value), answers[q.key] === value, (on) => keep(q.key, on ? value : undefined)))),
        h('div', { class: 'ends' }, h('span', null, `${q.from}: ${q.ends[0]}`), h('span', null, `${q.to}: ${q.ends[1]}`))),
      grid: (q) => h('div', { class: 'grid' }, q.rows.map((row, n) => h('fieldset', null, h('legend', null, row),
        h('div', { class: 'options small' }, q.options.map((option) => choice('radio', `${q.key}-${n}`, option, (answers[q.key] || {})[row] === option, (on) => {
          const all = { ...answers[q.key] };
          if (on) all[row] = option; else delete all[row];
          keep(q.key, Object.keys(all).length ? all : undefined);
        })))))),
    };

    function choice(type, name, text, checked, change) {
      const input = h('input', { type, name, checked, onchange: () => change(input.checked) });
      // Every question is optional, so a second press takes a choice back.
      let was = false;
      if (type === 'radio') {
        const note = () => { was = input.checked; };
        input.addEventListener('click', () => { if (was) { input.checked = false; was = false; change(false); } });
        return h('label', { class: 'choice', onpointerdown: note }, input, h('span', null, text));
      }
      return h('label', { class: 'choice' }, input, h('span', null, text));
    }

    function otherBox(q) {
      const value = [].concat(answers[q.key] ?? []).find((item) => !q.options.includes(item));
      const box = h('input', {
        class: 'other', type: 'text', maxlength: 160, placeholder: 'Please write it here', 'aria-label': `${q.title} Other`, hidden: value === undefined, value: value && value !== 'Other' ? value : '',
        oninput: () => {
          const text = box.value.trim() || 'Other';
          keep(q.key, q.kind === 'many' ? [...(answers[q.key] || []).filter((item) => q.options.includes(item)), text] : text);
        },
      });
      return { box, text: () => box.value.trim(), show: (on) => { box.hidden = !on; if (on) box.focus(); } };
    }

    function question(q) {
      const words = [q.title, (q.hint || q.kind === 'many') && h('small', null, q.hint || 'You can choose more than one.')];
      if (q.kind === 'text' || q.kind === 'long') return h('div', { class: 'question' }, h('label', { class: 'title', for: q.key }, words), controls[q.kind](q));
      return h('fieldset', { class: 'question' }, h('legend', { class: 'title' }, words), controls[q.kind](q));
    }

    /* ---- Screenshots ---- */
    const shots = h('ul', { class: 'shots' });
    const photoError = h('p', { class: 'bad', role: 'alert', hidden: true });
    const picker = h('input', { type: 'file', id: 'photos', accept: 'image/*', multiple: true, onchange: () => { void addPhotos([...picker.files]); picker.value = ''; } });
    const drop = h('label', {
      class: 'drop', for: 'photos',
      ondragover: (e) => { e.preventDefault(); drop.classList.add('over'); },
      ondragleave: () => drop.classList.remove('over'),
      ondrop: (e) => { e.preventDefault(); drop.classList.remove('over'); void addPhotos([...e.dataTransfer.files]); },
    }, picker, h('b', null, 'Add a screenshot'), h('span', { class: 'for-phone' }, 'Tap here and choose it from your photos'), h('span', { class: 'for-computer' }, 'Click to choose, drop it here, or paste with Ctrl + V'));
    addEventListener('paste', (e) => {
      const files = [...(e.clipboardData?.files || [])].filter((file) => file.type.startsWith('image/'));
      if (files.length && pages[at].id === 'problem' && !sending) { e.preventDefault(); void addPhotos(files); }
    });

    /** Screenshots are big; a smaller copy uploads fast and is still easy to read. */
    async function shrink(file) {
      const picture = await createImageBitmap(file);
      const part = Math.min(1, 1800 / Math.max(picture.width, picture.height));
      const canvas = h('canvas', { width: Math.max(1, Math.round(picture.width * part)), height: Math.max(1, Math.round(picture.height * part)) });
      const pen = canvas.getContext('2d');
      pen.fillStyle = '#fff';
      pen.fillRect(0, 0, canvas.width, canvas.height);
      pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.82));
      if (!blob) throw new Error('empty');
      return blob;
    }

    async function addPhotos(files) {
      let problem = '';
      for (const file of files) {
        if (photos.length >= MOST_PHOTOS) { problem = `You can add up to ${MOST_PHOTOS} pictures.`; break; }
        try {
          const blob = await shrink(file);
          if (photos.length < MOST_PHOTOS) photos.push({ blob, url: URL.createObjectURL(blob), sent: '' });
        } catch { problem = `"${file.name}" could not be opened. Please choose a JPG or PNG picture.`; }
      }
      photoError.textContent = problem;
      photoError.hidden = !problem;
      drawPhotos();
    }

    function drawPhotos() {
      drop.hidden = photos.length >= MOST_PHOTOS;
      drop.querySelector('b').textContent = photos.length ? 'Add another screenshot' : 'Add a screenshot';
      shots.replaceChildren(...photos.map((photo, n) => h('li', null, h('img', { src: photo.url, alt: `Screenshot ${n + 1}` }),
        h('button', { type: 'button', 'aria-label': `Remove screenshot ${n + 1}`, onclick: () => { URL.revokeObjectURL(photo.url); photos = photos.filter((item) => item !== photo); photoError.hidden = true; drawPhotos(); } }, 'Remove'))));
    }

    /* ---- Pages ---- */
    const skipsProblem = () => answers.glitch !== YES;
    const next = () => { let to = at + 1; if (pages[to]?.id === 'problem' && skipsProblem()) to += 1; return to; };
    const back = () => { let to = at - 1; if (pages[to]?.id === 'problem' && skipsProblem()) to -= 1; return to; };
    const note = h('p', { class: 'bad', role: 'alert', hidden: true });

    function go(to) {
      at = to;
      draw();
      scrollTo(0, 0);
      main.focus({ preventScroll: true });
    }

    function draw() {
      const page = pages[at];
      const last = quick || at === pages.length - 1;
      const done = quick ? 50 : Math.round((at / pages.length) * 100);
      const bar = document.getElementById('progress');
      bar.setAttribute('aria-valuenow', done);
      bar.firstElementChild.style.width = `${Math.max(done, 4)}%`;
      note.hidden = true;
      const body = page.questions.map(question);
      if (page.id === 'problem') {
        drawPhotos();
        body.splice(0, 1, h('div', { class: 'show-and-tell' },
          h('div', { class: 'question' }, h('p', { class: 'title' }, 'Screenshot', h('small', null, `Up to ${MOST_PHOTOS} pictures. Hide any password or OTP first.`)), drop, shots, photoError,
            h('details', null, h('summary', null, 'How do I take a screenshot?'), h('p', null, 'Android phone: press Power and Volume down together.'), h('p', null, 'iPhone: press the side button and Volume up together.'), h('p', null, 'Windows computer: press Windows, Shift and S, then come back here and press Ctrl + V.'))),
          body[0]));
      }
      fill(main,
        at === 0 && h('div', { class: 'intro' }, h('h1', null, `How is ${form.product}?`), h('p', { class: 'lead' }, 'About 4 minutes. Skip any question you like.'),
          h('button', { type: 'button', class: 'report', onclick: () => { quick = true; go(3); } }, 'I only want to report a problem')),
        at === 0 ? h('h2', null, page.title) : h('h1', null, page.title),
        ...body, note,
        h('div', { class: 'moves' },
          quick ? h('button', { type: 'button', class: 'plain', onclick: () => { quick = false; history.replaceState(null, '', location.pathname); go(0); } }, 'Answer all questions')
            : at > 0 && h('button', { type: 'button', class: 'plain', onclick: () => go(back()) }, 'Back'),
          h('button', { type: 'button', class: 'main', id: 'next', onclick: () => (last ? void send() : go(next())) }, last ? 'Send' : 'Next')),
        h('p', { class: 'fine' }, 'Only the Needora team can read this. Please do not write passwords, OTPs or bank details.'));
    }

    async function call(path, options) {
      const reply = await fetch(DATABASE + path, { ...options, headers: { apikey: PUBLIC_KEY, ...options.headers } });
      if (reply.ok || reply.status === 409) return;
      const details = await reply.json().catch(() => ({}));
      // A picture that already went up on an earlier try.
      if (details.statusCode === '409' || details.error === 'Duplicate') return;
      throw new Error(/FEEDBACK_BUSY/.test(details.message || '') ? 'busy' : 'failed');
    }

    async function send() {
      if (sending) return;
      const problem = quick || answers.glitch === YES;
      const given = { ...answers };
      if (quick) given.glitch = YES;
      // A page that was skipped in the end is not part of the answer.
      if (!problem) for (const q of pages[3].questions) delete given[q.key];
      const shown = problem ? photos : [];
      if (quick && !shown.length && !given.explain && !given.where && !given.wrong) return fail('Please add a screenshot or a few words first.');
      if (!Object.keys(given).length) return fail('Please answer at least one question first.');
      sending = true;
      const button = document.getElementById('next');
      main.querySelectorAll('button, input, textarea').forEach((el) => { el.disabled = true; });
      note.hidden = true;
      try {
        for (const [n, photo] of shown.entries()) {
          if (photo.sent) continue;
          button.textContent = `Sending picture ${n + 1} of ${shown.length}`;
          const name = `${crypto.randomUUID()}.jpg`;
          await call(`/storage/v1/object/${PHOTO_PLACE}/${name}`, { method: 'POST', headers: { 'content-type': 'image/jpeg' }, body: photo.blob });
          photo.sent = name;
        }
        button.textContent = 'Sending';
        const { contact, ...rest } = given;
        await call('/rest/v1/app_feedback', {
          method: 'POST', headers: { 'content-type': 'application/json', prefer: 'return=minimal' },
          body: JSON.stringify({ id, product, contact: contact || null, answers: rest, has_problem: problem, photos: shown.map((photo) => photo.sent), device: `${navigator.userAgent} | ${innerWidth}x${innerHeight}`.slice(0, 400) }),
        });
        store.clear();
        thanks();
      } catch (error) {
        sending = false;
        draw();
        fail(error.message === 'busy' ? 'Many people are sending right now. Please try again in some time. Your answers are still here.' : 'It was not sent. Check your internet and press Send again. Your answers are still here.');
      }
    }

    function fail(text) {
      note.textContent = text;
      note.hidden = false;
      note.scrollIntoView({ block: 'center' });
    }

    function thanks() {
      const bar = document.getElementById('progress');
      bar.setAttribute('aria-valuenow', 100);
      bar.firstElementChild.style.width = '100%';
      fill(main, h('div', { class: 'thanks' }, h('h1', null, 'Thank you'), h('p', { class: 'lead' }, 'We got it. Your answers help us make Needora better.'),
        h('div', { class: 'moves' }, h('button', { type: 'button', class: 'plain', onclick: () => {
          id = crypto.randomUUID(); answers = {}; photos = []; sending = false; quick = false; picker.disabled = false; history.replaceState(null, '', location.pathname); go(0);
        } }, 'Send another'), h('a', { class: 'main', href: 'https://needora-theta.vercel.app' }, 'Go to Needora'))));
      scrollTo(0, 0);
      main.focus({ preventScroll: true });
    }

    if (quick) at = 3;
    draw();
  }
}
