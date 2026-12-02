const colors = [
  ['Yellow', '#fff2b3', '#ffd23f'],
  ['Green', '#d4f5d0', '#8fdc85'],
  ['Blue', '#d3e7ff', '#8cbcf5'],
  ['Pink', '#ffd6e7', '#f59ac0'],
  ['Orange', '#ffe0c2', '#ffb366'],
  ['Purple', '#e6dcff', '#b9a2f5'],
];
const on = document.getElementById('on');
const box = document.getElementById('colors');
const size = document.getElementById('size');
const px = document.getElementById('px');
const tip = document.getElementById('tip');

chrome.storage.sync.get({ on: true, light: colors[0][1], dark: colors[0][2], size: 13, tip: true }).then(o => {
  on.checked = o.on;
  tip.checked = o.tip;
  size.value = o.size;
  px.textContent = o.size + 'px';
  for (const [name, light, dark] of colors) {
    const b = document.createElement('button');
    b.title = name;
    b.style.background = light;
    if (light === o.light) b.className = 'on';
    b.onclick = () => {
      chrome.storage.sync.set({ light, dark });
      box.querySelectorAll('button').forEach(x => x.className = x === b ? 'on' : '');
    };
    box.append(b);
  }
});

on.onchange = () => chrome.storage.sync.set({ on: on.checked });
tip.onchange = () => chrome.storage.sync.set({ tip: tip.checked });
size.oninput = () => px.textContent = size.value + 'px';
size.onchange = () => chrome.storage.sync.set({ size: +size.value });
