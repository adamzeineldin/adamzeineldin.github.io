/*
 * Recent Activity feed.
 * Posts live in posts.json (newest are shown first). Each post:
 *   date  (required) "YYYY-MM-DD"
 *   text  (required) post text; the first paragraph is the title, use \n\n between paragraphs
 *   image (optional) path to an image, e.g. "posts/my-photo.jpg"
 *   alt   (optional) short description of the image
 *   link  (optional) URL shown under the post
 *   builtWith (optional) [{ "name": "Full Name", "linkedin": "https://www.linkedin.com/in/..." }]
 *   url   (optional) full blog post the row opens (local path, or https://... in a new tab)
 * A row links to url, falling back to link.
 */
(() => {
  const feed = document.getElementById('feed');
  if (!feed) return;

  const PAGE_SIZE = 5; // posts shown before (and per) "See more"

  /** @param {unknown} post @returns {boolean} */
  function isValidPost(post) {
    return Boolean(post)
      && typeof post === 'object'
      && typeof post.text === 'string'
      && /^\d{4}-\d{2}-\d{2}$/.test(post.date)
      && (post.image === undefined || typeof post.image === 'string')
      && (post.link === undefined || /^https?:\/\//.test(post.link))
      && (post.url === undefined || /^https:\/\//.test(post.url) || /^[a-z0-9/_-]+\/?$/i.test(post.url))
      && (post.builtWith === undefined || (Array.isArray(post.builtWith) && post.builtWith.every(isValidPerson)));
  }

  /** @param {unknown} p @returns {boolean} */
  function isValidPerson(p) {
    return Boolean(p) && typeof p.name === 'string'
      && (p.linkedin === undefined || /^https:\/\/(www\.)?linkedin\.com\//.test(p.linkedin));
  }

  /** @param {string} url @returns {boolean} */
  function isExternal(url) {
    return /^https?:\/\//.test(url);
  }

  /** @param {string} iso @returns {string} e.g. "Nov 2026" */
  function formatDate(iso) {
    const [y, m] = iso.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  }

  /** The post's title: its first paragraph, without a trailing period. */
  function titleOf(text) {
    return text.split(/\n\s*\n/)[0].trim().replace(/\.$/, '');
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  /** One post: a row (thumbnail, date, title) that opens the full post page. */
  function renderPost(post) {
    const target = post.url || post.link;
    const row = el(target ? 'a' : 'div', 'post');
    if (target) {
      row.href = target;
      if (isExternal(target)) { row.target = '_blank'; row.rel = 'noopener'; }
    }

    if (post.image) {
      const thumb = el('img', 'post-thumb');
      thumb.src = post.image;
      thumb.alt = ''; // decorative: the title names the post
      thumb.loading = 'lazy';
      row.append(thumb);
    }

    const time = el('time', 'post-date', formatDate(post.date));
    time.dateTime = post.date;
    const heading = el('span', 'post-heading');
    heading.append(time, el('span', 'post-title', titleOf(post.text)));
    row.append(heading);

    if (target) {
      const arrow = el('span', 'post-arrow', isExternal(target) ? '↗' : '→');
      arrow.setAttribute('aria-hidden', 'true');
      row.append(arrow);
    }
    return row;
  }

  function showMessage(text) {
    feed.replaceChildren(el('p', 'feed-message', text));
  }

  /** Shows PAGE_SIZE posts at a time, with a "See more" button for the next batch. */
  function renderPaged(posts) {
    let shown = 0;
    const more = el('button', 'feed-more', 'See more');
    more.type = 'button';

    function showNext() {
      const batch = posts.slice(shown, shown + PAGE_SIZE).map(renderPost);
      more.before(...batch);
      shown += batch.length;
      const left = posts.length - shown;
      more.hidden = left <= 0;
    }

    more.addEventListener('click', showNext);
    feed.replaceChildren(more);
    showNext();
  }

  fetch('posts.json', { cache: 'no-cache' })
    .then(res => {
      if (!res.ok) throw new Error(`posts.json returned ${res.status}`);
      return res.json();
    })
    .then(data => {
      if (!Array.isArray(data)) throw new Error('posts.json must be a list of posts');
      const posts = data.filter(isValidPost);
      if (posts.length !== data.length) console.warn(`Skipped ${data.length - posts.length} invalid post(s) in posts.json`);
      if (posts.length === 0) return showMessage('nothing here yet.');
      const sorted = [...posts].sort((a, b) => b.date.localeCompare(a.date));
      renderPaged(sorted);
    })
    .catch(err => {
      console.error('Could not load posts:', err);
      showMessage('couldn’t load posts right now.');
    });
})();
