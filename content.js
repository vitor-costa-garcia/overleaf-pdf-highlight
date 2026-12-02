const project = location.pathname.split('/')[2];
const get = typeof content !== 'undefined' ? content.fetch.bind(content) : fetch;
const editorId = crypto.randomUUID();
const synctex = new Map();
const threadAt = new Map();
const color = t => t === hovered ? opts.dark : opts.light;
let state = null;
let marks = [];
let hovered = null;
let opts = { on: true, light: '#fff2b3', dark: '#ffd23f', size: 13, tip: true };
let tipTimer;

const css = document.createElement('style');
document.head.append(css);

const redraw = () => {
  css.textContent = `
    .ol-cm-change-c { background-color: color-mix(in srgb, ${opts.dark} 35%, transparent) !important; }
    .ol-cm-change-highlight-c, .ol-cm-change-focus-c { background-color: color-mix(in srgb, ${opts.dark} 70%, transparent) !important; }`;
  document.querySelectorAll('.olc-layer').forEach(e => e.remove());
  document.querySelectorAll('[data-olc]').forEach(s => delete s.dataset.olc);
  draw();
};
chrome.storage.sync.get(opts).then(o => { opts = o; redraw(); });
chrome.storage.onChanged.addListener(ch => {
  for (const k in ch) opts[k] = ch[k].newValue;
  redraw();
});

const words = s => s
  .replace(/(^|[^\\])%.*$/gm, '$1')
  .replace(/\\(cite|ref|eqref|label|url)\*?(\[[^\]]*\])?\{[^}]*\}/g, ' ')
  .replace(/\$[^$]*\$/g, ' ')
  .replace(/\\[a-zA-Z]+/g, ' ')
  .toLowerCase().match(/\p{L}{3,}/gu) || [];

const pathOf = id => {
  const parts = [];
  let e = document.querySelector(`.entity[data-file-id="${id}"]`);
  for (; e; e = e.parentElement.closest('.entity[data-file-type="folder"]')) parts.unshift(e.querySelector('.item-name').textContent);
  return parts.join('/');
};

async function load() {
  const a = document.querySelector('a[href*="/build/"][href*="output.pdf"]');
  if (!a) return;
  const url = new URL(a.href);
  const b = url.pathname.split('/build/')[1].split('/')[0];
  const [ranges, threads] = await Promise.all(['ranges', 'threads'].map(p => get(`/project/${project}/${p}`).then(r => r.json())));
  const active = c => threads[c.op.t] && !threads[c.op.t].resolved;
  threadAt.clear();
  ranges.forEach(d => (d.ranges.comments || []).forEach(c => threadAt.set(c.op.p, c.op.t)));
  const s = b + ranges.flatMap(d => (d.ranges.comments || []).filter(active).map(c => [c.id, threads[c.op.t].messages.length])).join();
  if (s === state) return;
  state = s;
  const next = [];
  for (const doc of ranges) {
    const comments = (doc.ranges.comments || []).filter(active);
    const path = pathOf(doc.id);
    if (!comments.length || !path) continue;
    const text = await get(`/Project/${project}/doc/${doc.id}/download`).then(r => r.text());
    next.push(...await Promise.all(comments.map(async ({ op }) => {
      const boxes = (await Promise.all([...new Set([op.p, op.p + op.c.length])].map(i => {
        const before = text.slice(0, i).split('\n');
        const u = `/project/${project}/sync/code?file=${encodeURIComponent(path)}&line=${before.length}&column=${before.at(-1).length}&buildId=${b}&clsiserverid=${url.searchParams.get('clsiserverid')}&editorId=${editorId}`;
        if (!synctex.has(u)) synctex.set(u, get(u).then(r => r.ok ? r.json().then(j => j.pdf) : []));
        return synctex.get(u);
      }))).flat();
      const label = threads[op.t].messages.map(m => `${m.user.first_name}: ${m.content}`).join('\n');
      return { boxes, words: words(op.c || text.slice(op.p, op.p + 60)), point: !op.c, label, t: op.t };
    })));
  }
  marks = next;
  redraw();
}

function draw() {
  if (!opts.on) return;
  for (const page of document.querySelectorAll('.pdfViewer .page')) {
    const tl = page.querySelector('.textLayer');
    if (!tl || !tl.children.length) continue;
    let layer = page.querySelector('.olc-layer');
    if (layer && layer.tl === tl && layer.n === tl.children.length) continue;
    layer?.remove();
    layer = document.createElement('div');
    layer.className = 'olc-layer';
    layer.tl = tl;
    layer.n = tl.children.length;
    layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;mix-blend-mode:multiply';
    tl.before(layer);
    tl.querySelectorAll('[data-olc]').forEach(s => delete s.dataset.olc);

    const [W, H] = page.getAttribute('style').match(/[\d.]+(?=px)/g).map(Number);
    const pr = page.getBoundingClientRect();
    const rel = r => ({ x: (r.left - pr.left) / pr.width, y: (r.top - pr.top) / pr.height, w: r.width / pr.width, h: r.height / pr.height });
    const add = (p, t) => {
      const d = document.createElement('div');
      d.dataset.t = t;
      d.style.cssText = `position:absolute;left:${p.x * 100}%;top:${p.y * 100}%;width:${p.w * 100}%;height:${p.h * 100}%;background:${color(t)}`;
      layer.append(d);
    };
    const spans = [...tl.querySelectorAll('span')].filter(s => !s.children.length);
    const flat = spans.flatMap((s, i) => [...s.textContent.toLowerCase().matchAll(/\p{L}{3,}/gu)].map(r => [r[0], i, r.index]));
    const size = spans.map(s => parseFloat(s.style.getPropertyValue('--font-height')));

    for (const m of marks) {
      const boxes = m.boxes.filter(b => b.page == page.dataset.pageNumber);
      if (!boxes.length) continue;
      const w = m.words, n = w.length;
      const align = (k, from, upto) => {
        let j = k, s0 = size[flat[k][1]];
        const ks = [];
        for (const x of w.slice(from, upto)) {
          const q = flat.slice(j, j + 6).findIndex((f, q) => f[0] === x && (q === 0 || Math.abs(size[f[1]] / s0 - 1) < 0.15));
          if (q >= 0) { ks.push(j + q); s0 = size[flat[j + q][1]]; j += q + 1; }
        }
        return ks;
      };
      let best = null;
      flat.forEach(([x, i], k) => {
        const from = w.slice(0, 3).indexOf(x);
        if (from < 0) return;
        const p = rel(spans[i].getBoundingClientRect()), y = p.y + p.h / 2;
        const d = Math.min(...boxes.map(b => Math.hypot(
          Math.max(b.h / W - p.x, 0, p.x - (b.h + b.width) / W),
          Math.max((b.v - b.height) / H - y, 0, y - b.v / H))));
        if (d > 0.1) return;
        const hit = align(k, from, from + 8).length;
        if (!best || hit > best.hit || (hit === best.hit && d < best.d)) best = { k, from, hit, d };
      });
      if (best && best.hit >= Math.min(3, n - best.from)) {
        const ks = m.point ? [best.k] : align(best.k, best.from, n);
        const [, i0, c0] = flat[ks[0]];
        const [last, i1, c1] = flat[ks.at(-1)];
        const idx = [...new Set(ks.map(k => flat[k][1]))];
        const fill = idx.flatMap((a, n) => {
          const b = idx[n + 1], ra = spans[a].getBoundingClientRect(), rb = b && spans[b].getBoundingClientRect();
          const js = [];
          for (let j = a + 1; b && j < b; j++) {
            const r = spans[j].getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
            if (y >= Math.min(ra.top, rb.top) && y <= Math.max(ra.bottom, rb.bottom) && x >= Math.min(ra.left, rb.left) && x <= Math.max(ra.right, rb.right)) js.push(j);
          }
          return js;
        });
        for (const i of [...idx, ...fill]) {
          const t = spans[i].firstChild;
          if (!t) continue;
          const r = document.createRange();
          r.setStart(t, i === i0 ? c0 : 0);
          r.setEnd(t, i === i1 ? c1 + last.length : t.length);
          const sr = spans[i].getBoundingClientRect();
          for (const rc of r.getClientRects()) add(rel({ left: rc.left, top: sr.top, width: rc.width, height: sr.height }), m.t);
          spans[i].dataset.olc = m.label;
        }
      } else {
        for (const b of boxes) add({ x: b.h / W, y: (b.v - b.height) / H, w: b.width / W, h: b.height / H }, m.t);
      }
    }
  }
}

let timer;
new MutationObserver(() => {
  clearTimeout(timer);
  timer = setTimeout(draw, 300);
}).observe(document.body, { childList: true, subtree: true });

const tip = document.createElement('div');
tip.style.cssText = 'position:fixed;z-index:9999;max-width:360px;padding:6px 8px;border-radius:4px;background:#333;color:#fff;white-space:pre-wrap;pointer-events:none;display:none';
document.body.append(tip);

document.addEventListener('mouseover', e => {
  const s = e.target.closest?.('[data-olc]');
  clearTimeout(tipTimer);
  tip.style.display = 'none';
  if (s && opts.tip) tipTimer = setTimeout(() => {
    tip.textContent = s.dataset.olc;
    tip.style.fontSize = opts.size + 'px';
    tip.style.display = '';
    tip.style.left = Math.min(e.clientX + 12, innerWidth - tip.offsetWidth - 8) + 'px';
    tip.style.top = Math.min(e.clientY + 12, innerHeight - tip.offsetHeight - 8) + 'px';
  }, 600);

  const card = e.target.closest?.('.review-panel-entry-comment');
  const t = card ? threadAt.get(+card.dataset.pos) : null;
  if (t === hovered) return;
  hovered = t;
  document.querySelectorAll('.olc-layer div').forEach(d => d.style.background = color(d.dataset.t));
}, true);

(async function poll() {
  await load().catch(() => {});
  setTimeout(poll, 3000);
})();
