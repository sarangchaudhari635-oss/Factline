const sanitizeHtml = require('sanitize-html');

function normalize(text) {
  if (!text) return '';
  let t = sanitizeHtml(String(text), { allowedTags: [], allowedAttributes: {} });
  t = t.toLowerCase();
  t = t.replace(/https?:\/\/\S+/g, ''); // remove urls
  t = t.replace(/[^\w\s]/g, ' ');       // remove punctuation
  t = t.replace(/\s+/g, ' ').trim();
  const stop = new Set(['the','is','a','an','of','in','on','for','to','and','with','that','this','it','by','are','be']);
  t = t.split(' ').filter(w => w && !stop.has(w)).join(' ');
  return t;
}

module.exports = { normalize };
