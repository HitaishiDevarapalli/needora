'use strict';
/* Both values are public by design. What they can do is decided by the rules in the database. */
const DATABASE = 'https://cevnblhplgkthxmcqhcd.supabase.co';
const PUBLIC_KEY = 'sb_publishable_50NNDjbq8a5uKTaf7SEcgA_lsEu-mk4';
const PHOTO_PLACE = 'feedback-photos';

/** Makes an element. Text always goes in as text, never as markup. */
function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(props || {})) {
    if (value === undefined || value === null || value === false) continue;
    if (name.startsWith('on')) el.addEventListener(name.slice(2), value);
    else if (name === 'value' || name === 'checked' || name === 'disabled' || name === 'hidden') el[name] = value;
    else el.setAttribute(name, value === true ? '' : value);
  }
  el.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
  return el;
}

/** Puts new things in an element, leaving out the ones that are not there. */
const fill = (el, ...children) => el.replaceChildren(...children.flat().filter(Boolean));

const YES = 'Yes, I saw a problem';
const NO = 'No, everything was fine';
const EASY = ['Very easy', 'Easy', 'Okay', 'Difficult', 'I did not try'];
const WRONG = ['It did not open', 'It was very slow', 'A button did not work', 'Pictures or videos did not show', 'Text or pictures were cut or overlapping', 'It closed by itself', 'I saw wrong details', 'I could not sign in'];
const PHONE = { key: 'device', kind: 'text', title: 'Which phone do you use?', hint: 'Example: Redmi Note 12, Samsung M14' };
const one = (key, title, options, other) => ({ key, kind: 'one', title, options, other });
const many = (key, title, options, other = true) => ({ key, kind: 'many', title, options, other });
const grid = (rows) => ({ key: 'easy', kind: 'grid', title: 'How easy was each of these?', rows, options: EASY });

const FORMS = {
  customer: {
    name: 'Customer app', product: 'the Needora app', who: 'For customers who find shops, products and services',
    device: PHONE,
    use: [
      one('install', 'How did you install the app?', ['It was easy', 'It was a little confusing', 'I needed help', 'I could not install it']),
      many('used_for', 'What did you use the app for?', ['Find a shop', 'Book a service', 'Order a product', 'Watch reels', 'Look for a job', 'See offers', 'See events', 'Ask Dora']),
      grid(['Searching', 'Finding shops near me', 'Ordering a product', 'Booking a service', 'Calling or messaging a shop']),
      one('near', 'Did the app show shops and services near you?', ['Yes', 'Some were near, some were far', 'No', 'I did not allow location']),
      one('clear', 'Were the prices and shop details clear?', ['Yes, very clear', 'Mostly clear', 'Not clear']),
      one('dora', 'Did Dora give you a useful answer?', ['Yes', 'Sometimes', 'No', 'I did not use Dora']),
      one('reels', 'How do you like the reels?', ['I like them', 'They are okay', 'I do not like them', 'I did not watch them']),
      one('language', 'Which language do you like to use?', ['English', 'Telugu', 'Hindi'], true),
    ],
    pages: ['Home page', 'Search', 'Shop page', 'Product page', 'Service booking', 'Cart or order', 'Reels', 'Dora chat', 'Sign in', 'My account'],
    addOns: ['Live order tracking', 'Chat with the shop inside the app', 'Reward points', 'Booking reminders', 'Dark mode', 'More languages'],
  },
  business: {
    name: 'Business app', product: 'the Needora Business app', who: 'For shop owners and service providers',
    device: PHONE,
    use: [
      one('offer', 'What do you offer?', ['Products', 'Services', 'Both products and services']),
      one('register', 'How was registering your business?', ['Very easy', 'Easy', 'Difficult', 'I needed help']),
      many('used_for', 'Which parts of the dashboard do you use?', ['Products', 'Services', 'Orders', 'Bookings', 'Enquiries', 'Storefront page', 'Menu or rate card', 'Reels', 'Offers', 'Jobs']),
      grid(['Adding a product or service', 'Uploading photos', 'Uploading a reel', 'Changing price or stock', 'Answering an enquiry']),
      one('adding', 'How do you add your items?', ['One by one', 'From a photo of my list', 'Both ways', 'I have not added items yet']),
      one('on_time', 'Do you see new orders, bookings and enquiries on time?', ['Yes, always', 'Sometimes late', 'No', 'I have not received any yet']),
      one('shop_page', 'Are you happy with how your shop page looks to customers?', ['Yes', 'It is okay', 'No', 'I have not seen it']),
      one('new_customers', 'Did you get new customers from Needora?', ['Yes, many', 'Yes, a few', 'Not yet']),
    ],
    pages: ['Dashboard', 'Products', 'Services', 'Orders', 'Bookings', 'Enquiries', 'Storefront page', 'Photo upload', 'Reel upload', 'Menu or rate card', 'Gold badge or payment', 'Sign in'],
    addOns: ['Staff logins', 'Printed bill or invoice', 'Selling by kg, litre or piece', 'Monthly sales report', 'New order alert on WhatsApp', 'QR code for my shop'],
  },
  website: {
    name: 'Website', product: 'the Needora website', who: 'For everyone who visits the Needora website',
    device: one('device', 'What did you use to open the website?', ['Android phone', 'iPhone', 'Laptop or computer', 'Tablet']),
    use: [
      one('who', 'Are you a customer or a business owner?', ['Customer', 'Shop owner', 'Service provider', 'Just looking']),
      one('browser', 'Which browser did you use?', ['Chrome', 'Safari', 'Edge', 'Firefox', 'I do not know'], true),
      one('understood', 'When you opened the home page, did you understand what Needora does?', ['Yes, at once', 'After some time', 'No']),
      many('used_for', 'What did you come to the website for?', ['Find a shop', 'Book a service', 'Order a product', 'Watch reels', 'Look for a job', 'See offers or events', 'Register my business', 'Download the app']),
      grid(['Searching', 'Choosing my area', 'Finding shops near me', 'Opening the menu and pages', 'Signing in or registering']),
      one('found', 'Did you find what you were looking for?', ['Yes', 'Some of it', 'No']),
      one('effects', 'How are the moving pictures and effects on the home page?', ['I like them', 'They are okay', 'Too much movement', 'They made the page slow']),
      one('dora', 'Did Dora give you a useful answer?', ['Yes', 'Sometimes', 'No', 'I did not use Dora']),
    ],
    pages: ['Home page', 'Search', 'Shops', 'Products', 'Services', 'Reels', 'Jobs', 'Offers or events', 'Cart or order', 'Dora chat', 'Sign in', 'Register business'],
    addOns: ['Live order tracking', 'Chat with the shop on the website', 'Compare prices of two shops', 'Reward points', 'Dark mode', 'More languages'],
  },
  admin: {
    name: 'Admin app', product: 'the Needora Admin app', who: 'Only for the Needora team',
    device: PHONE,
    use: [
      one('work', 'What is your main work in the Admin app?', ['Checking new businesses', 'Orders and bookings', 'Home page and banners', 'Customers and support', 'Everything'], true),
      many('used_for', 'Which parts do you use most?', ['New businesses', 'Orders', 'Bookings', 'Customers', 'Categories', 'Home page', 'Banners', 'Offers', 'Reviews and comments', 'Jobs', 'Payments']),
      grid(['Approving a business', 'Finding a customer or an order', 'Changing categories', 'Changing the home page', 'Removing a wrong review or comment']),
      one('documents', 'Can you see a business\'s documents clearly before you approve it?', ['Yes', 'Sometimes', 'No', 'I do not do this work']),
      one('numbers', 'Are the numbers on the first page correct and useful?', ['Yes', 'Some are wrong', 'They are not useful', 'I am not sure']),
      one('sign_in', 'How is signing in as an admin?', ['Easy and safe', 'Takes too long', 'I had a problem']),
      one('buttons', 'Is it clear what each button will do before you press it?', ['Yes, always', 'Mostly', 'No, I am sometimes afraid to press']),
      one('on_phone', 'Is the Admin app comfortable on a phone?', ['Yes', 'It is okay', 'No, I prefer a computer']),
    ],
    pages: ['First page', 'New businesses', 'Orders', 'Bookings', 'Customers', 'Categories', 'Home page editor', 'Banners and offers', 'Reviews and comments', 'Payments', 'Sign in'],
    addOns: ['Download as Excel', 'Different access for each team member', 'Daily summary by email', 'Approve many at once', 'Message to all businesses', 'History of who changed what'],
  },
};

/** The pages of a form, each with its questions. Twenty questions in all. */
function pagesOf(form) {
  return [
    { id: 'you', title: 'About you', questions: [
      { key: 'contact', kind: 'text', title: 'Your name and mobile number', hint: 'Only if you want us to reply to you.' },
      form.device,
      one('often', `How often do you use ${form.product}?`, ['Every day', 'A few times a week', 'A few times a month', 'This is my first time']),
    ] },
    { id: 'use', title: `Using ${form.product}`, questions: form.use },
    { id: 'look', title: 'Look, speed and problems', questions: [
      { key: 'look', kind: 'scale', title: 'How do you like the look and colours?', from: 1, to: 5, ends: ['I do not like it', 'I love it'] },
      one('speed', 'How fast does it open and move?', ['Fast', 'Okay', 'Slow', 'Very slow']),
      one('glitch', 'Did you see any glitch or problem?', [YES, NO]),
    ] },
    { id: 'problem', title: 'Show us the problem', questions: [
      { key: 'explain', kind: 'long', title: 'Explain it in your own words', hint: 'What did you press, and what happened?' },
      many('where', 'Where did it happen?', form.pages),
      many('wrong', 'What went wrong?', WRONG),
    ] },
    { id: 'ideas', title: 'Your ideas', questions: [
      many('add_ons', 'What new features would you like?', form.addOns),
      { key: 'friend', kind: 'scale', title: `Would you tell a friend to use ${form.product}?`, from: 0, to: 10, ends: ['No', 'Yes, surely'] },
      { key: 'change', kind: 'long', title: 'If you could change one thing, what would it be?' },
    ] },
  ];
}

function logo() {
  return h('a', { class: 'logo', href: '/', 'aria-label': 'Needora feedback' }, 'Need', h('img', { src: '/pin.svg', alt: '' }), 'ra');
}
