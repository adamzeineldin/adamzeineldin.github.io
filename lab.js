/* TEMP design lab: a floating panel for flipping between design variants.
   Each choice is stored on <html data-*> and mirrored into the URL so a
   variant can be linked to. Delete this file (and its <script> tags in
   index.html) once a design is picked. */
(() => {
  const GROUPS = [
    { key: 'hover', label: 'Hover', options: ['both', 'spot', 'trail'] },
    { key: 'theme', label: 'Theme', options: ['paper', 'night', 'cobalt'] },
    { key: 'type', label: 'Font', options: ['grotesk', 'jost'] },
    { key: 'size', label: 'Photo', options: ['large', 'medium'] },
    { key: 'bio', label: 'Bio', options: ['full', 'short', 'none'] },
    { key: 'posts', label: 'Posts', options: ['list', 'full'] },
  ];
  const html = document.documentElement;

  const style = document.createElement('style');
  style.textContent = `
    .lab { position: fixed; right: 16px; bottom: 16px; z-index: 50; display: grid; gap: 8px;
      padding: 12px 14px; border-radius: 14px; background: #1d1d22; color: #e9e9ee;
      font: 500 12.5px/1.2 var(--font); box-shadow: 0 8px 30px rgba(0,0,0,.25); }
    .lab.is-min .lab-row { display: none; }
    .lab-title { cursor: pointer; color: #8d8d99; font-size: 11px; letter-spacing: .08em; text-transform: uppercase; }
    .lab-row { display: flex; align-items: center; gap: 10px; }
    .lab-row > span { width: 48px; color: #8d8d99; }
    .lab-opts { display: flex; gap: 2px; padding: 2px; border-radius: 9px; background: #2c2c33; }
    .lab button { padding: 5px 10px; border: 0; border-radius: 7px; background: none; color: inherit;
      font: inherit; cursor: pointer; }
    .lab button[aria-pressed="true"] { background: #f6f4f1; color: #1d1d22; }
  `;
  document.head.append(style);

  function choose(key, value) {
    html.dataset[key] = value;
    const url = new URL(location.href);
    url.searchParams.set(key, value);
    history.replaceState(null, '', url);
    panel.querySelectorAll(`[data-key="${key}"]`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.value === value)));
    document.dispatchEvent(new Event('lab:change'));
  }

  function row({ key, label, options }) {
    const wrap = document.createElement('div');
    wrap.className = 'lab-row';
    const name = document.createElement('span');
    name.textContent = label;
    const opts = document.createElement('div');
    opts.className = 'lab-opts';
    for (const value of options) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = value;
      b.dataset.key = key;
      b.dataset.value = value;
      b.setAttribute('aria-pressed', String(html.dataset[key] === value));
      b.addEventListener('click', () => choose(key, value));
      opts.append(b);
    }
    wrap.append(name, opts);
    return wrap;
  }

  const panel = document.createElement('div');
  panel.className = 'lab';
  panel.setAttribute('aria-label', 'Design variants');
  const title = document.createElement('div');
  title.className = 'lab-title';
  title.textContent = 'Design lab ▾';
  title.setAttribute('role', 'button');
  title.tabIndex = 0;
  title.title = 'Collapse / expand';
  const toggle = () => panel.classList.toggle('is-min');
  title.addEventListener('click', toggle);
  title.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
  panel.append(title, ...GROUPS.map(row));
  document.body.append(panel);
})();
