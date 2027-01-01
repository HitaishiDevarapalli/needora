'use strict';
document.getElementById('bar').append(logo());
document.getElementById('forms').append(...['customer', 'business', 'website'].map((id) =>
  h('div', { class: 'pick' },
    h('a', { href: `/${id}` }, h('b', null, FORMS[id].name), h('span', null, FORMS[id].who)),
    h('a', { class: 'report', href: `/${id}#problem` }, 'Report a problem'))));
