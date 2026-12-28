/*!
 * 梦羽逐风制作 · 轻量轮盘插件 (DreamFeather Wheel)
 * 零依赖 · 约 7KB · 拖入任意页面即可用
 *
 * 用法：
 *   <script src="wheel-plugin.js"></script>
 *   <script>DFWheel.init({ items: [...] });</script>
 *
 * 快捷键：W 呼出 / ESC 关闭；点中心关闭；鼠标或触摸滑过扇区高亮
 */
(function (global) {
  'use strict';

  var DEFAULT_ITEMS = [
    { id: 'bili',   label: 'B站整套',   icon: '◈', color: '#ff4d1c', run: function () { go('#library'); } },
    { id: 'yt',     label: 'YouTube',   icon: '▶', color: '#e02f2f', run: function () { selectTab('YouTube'); go('#global'); } },
    { id: 'gh',     label: 'GitHub',    icon: '⌘', color: '#1f3bff', run: function () { selectTab('GitHub'); go('#global'); } },
    { id: 'dev',    label: 'Dev.to',    icon: '✎', color: '#139b58', run: function () { selectTab('Dev.to'); go('#global'); } },
    { id: 'feat',   label: '精选整套',  icon: '★', color: '#d97706', run: function () { go('#featured'); } },
    { id: 'search', label: '快速搜索',  icon: '⌕', color: '#7c3aed', run: function () { go('#top'); setTimeout(function () { var q = document.getElementById('q'); if (q) q.focus(); }, 350); } },
    { id: 'random', label: '随机一课',  icon: '⚄', color: '#0891b2', run: function () { randomPick(); } },
    { id: 'top',    label: '回到顶部',  icon: '↑', color: '#475569', run: function () { window.scrollTo({ top: 0, behavior: 'smooth' }); } }
  ];

  function go(sel) {
    var el = document.querySelector(sel);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }
  function selectTab(name) {
    document.querySelectorAll('#g-tabs .g-tab').forEach(function (b) {
      if (b.dataset.t === name) b.click();
    });
  }
  function toast(msg) {
    var box = document.getElementById('toast');
    if (!box) return;
    var el = document.createElement('div');
    el.className = 'tst';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(function () { el.remove(); }, 2600);
  }
  function randomPick() {
    var pool = [];
    try {
      var d = JSON.parse(document.getElementById('integrated-data').textContent);
      d.forEach(function (v) { pool.push({ title: v.title, url: v.url, tag: 'B站 · ' + v.author }); });
    } catch (e) {}
    try {
      var g = JSON.parse(document.getElementById('global-data').textContent);
      (g.youtube || []).forEach(function (v) { pool.push({ title: v.title, url: v.url, tag: 'YouTube · ' + v.channel }); });
      (g.github || []).forEach(function (v) { pool.push({ title: v.title, url: v.url, tag: 'GitHub · ★ ' + v.stars }); });
    } catch (e) {}
    if (!pool.length) { toast('暂无可随机教程'); return; }
    var pick = pool[Math.floor(Math.random() * pool.length)];
    showPick(pick);
  }
  function showPick(pick) {
    var box = document.getElementById('dfw-pick');
    if (!box) return;
    box.innerHTML = '<button class="dfw-pick-x" aria-label="关闭">✕</button>' +
      '<div class="dfw-pick-k">⚄ 今日随机一课</div>' +
      '<div class="dfw-pick-t">' + esc(pick.title) + '</div>' +
      '<div class="dfw-pick-m">' + esc(pick.tag || '') + '</div>' +
      '<a href="' + esc(pick.url) + '" target="_blank" rel="noopener" class="dfw-pick-go">打开学习 ↗</a>' +
      '<button class="dfw-pick-again">再摇一次</button>';
    box.classList.add('show');
    if (pickTimer) clearTimeout(pickTimer);
    pickTimer = setTimeout(hidePick, 15000);
    box.querySelector('.dfw-pick-x').addEventListener('click', hidePick);
    box.querySelector('.dfw-pick-go').addEventListener('click', hidePick);
    box.querySelector('.dfw-pick-again').addEventListener('click', randomPick);
  }
  function hidePick() {
    var box = document.getElementById('dfw-pick');
    if (pickTimer) { clearTimeout(pickTimer); pickTimer = null; }
    if (box) box.classList.remove('show');
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var CSS = [
    '#dfw-root{position:fixed;right:22px;bottom:84px;z-index:9500;font-family:var(--sans,"Noto Sans SC",system-ui,sans-serif)}',
    '#dfw-btn{width:56px;height:56px;border-radius:50%;background:var(--sig,#ff4d1c);color:#fff;border:0;cursor:pointer;display:grid;place-items:center;font-size:22px;font-weight:900;box-shadow:0 8px 26px -6px rgba(255,77,28,.7),0 0 0 4px rgba(255,255,255,.14);transition:transform .3s cubic-bezier(.34,1.5,.64,1),box-shadow .3s;user-select:none}',
    '#dfw-btn:hover{transform:scale(1.08) rotate(45deg)}',
    '#dfw-root.open #dfw-btn{transform:rotate(45deg) scale(.92)}',
    '#dfw-wheel{position:absolute;right:196px;bottom:196px;width:0;height:0;pointer-events:none}',
    '#dfw-root.open #dfw-wheel{pointer-events:none}',
    '#dfw-root.open .dfw-sector path{pointer-events:visiblePainted}',
    '.dfw-sector{position:absolute;left:0;top:0;width:300px;height:300px;right:auto;bottom:auto;transform-origin:0 0;pointer-events:none;opacity:0;transition:opacity .28s,filter .2s}',
    '#dfw-root.open .dfw-sector{opacity:1}',
    '.dfw-sector svg{width:300px;height:300px;display:block;filter:drop-shadow(0 10px 24px rgba(0,0,0,.22))}',
    '.dfw-sector path{pointer-events:visiblePainted;cursor:pointer;transition:opacity .18s,transform .18s;transform-origin:150px 150px}',
    '.dfw-sector:hover path,.dfw-sector.active path{opacity:1}',
    '.dfw-sector .dfw-lbl{position:absolute;font-size:11px;font-weight:800;color:#fff;letter-spacing:.03em;pointer-events:none;white-space:nowrap;text-shadow:0 1px 4px rgba(0,0,0,.35);transition:transform .2s}',
    '.dfw-sector .dfw-ico{position:absolute;font-size:18px;font-weight:900;color:#fff;pointer-events:none;text-shadow:0 1px 4px rgba(0,0,0,.35)}',
    '.dfw-sector:hover .dfw-lbl,.dfw-sector.active .dfw-lbl{transform:scale(1.12)}',
    '#dfw-center{position:absolute;right:174px;bottom:174px;width:44px;height:44px;border-radius:50%;background:var(--surface,#161822);color:var(--ink,#fff);border:2px solid rgba(255,255,255,.45);display:grid;place-items:center;font-size:10.5px;font-weight:800;pointer-events:none;cursor:pointer;opacity:0;transition:opacity .25s;box-shadow:0 6px 18px rgba(0,0,0,.35)}',
    '#dfw-root.open #dfw-center{opacity:1}',
    '#dfw-pick{position:fixed;right:22px;bottom:150px;width:min(340px,calc(100vw - 44px));background:var(--surface,#fff);color:var(--ink,#121318);border:1px solid var(--line-2,#ccc);border-radius:14px;padding:18px;box-shadow:0 24px 60px -20px rgba(0,0,0,.45);z-index:9501;opacity:0;pointer-events:none;transform:translateY(12px) scale(.96);transition:all .3s cubic-bezier(.34,1.5,.64,1)}',
    '#dfw-pick.show{opacity:1;pointer-events:auto;transform:none}',
    '.dfw-pick-x{position:absolute;top:10px;right:10px;width:26px;height:26px;border-radius:50%;border:0;background:rgba(0,0,0,.06);color:var(--muted,#888);font-size:13px;font-weight:700;cursor:pointer;display:grid;place-items:center;transition:all .2s}',
    '.dfw-pick-x:hover{background:var(--sig,#ff4d1c);color:#fff}',
    '.dfw-pick-k{font-family:var(--mono,monospace);font-size:10px;letter-spacing:.14em;color:var(--sig,#ff4d1c);font-weight:700;margin-bottom:8px}',
    '.dfw-pick-t{font-size:14px;font-weight:800;line-height:1.45;margin-bottom:6px}',
    '.dfw-pick-m{font-size:11px;color:var(--muted,#888);margin-bottom:14px}',
    '.dfw-pick-go{display:inline-block;background:var(--sig,#ff4d1c);color:#fff;padding:8px 14px;border-radius:8px;font-size:12px;font-weight:700;margin-right:8px}',
    '.dfw-pick-again{border:1px solid var(--line-2,#ccc);border-radius:8px;padding:8px 12px;font-size:12px;font-weight:700;color:inherit;cursor:pointer}',
    '@media(max-width:600px){.dfw-sector svg,.dfw-sector{width:240px;height:240px}.dfw-sector .dfw-lbl{font-size:9.5px}}'
  ].join('');

  var opts = { items: DEFAULT_ITEMS };
  var root, btn, wheel, open = false;
  var pickTimer = null;

  function polar(r, deg) {
    var rad = (deg - 90) * Math.PI / 180;
    return [r * Math.cos(rad), r * Math.sin(rad)];
  }
  function wedgePath(R, r, a0, a1) {
    var p0 = polar(R, a0), p1 = polar(R, a1), p2 = polar(r, a1), p3 = polar(r, a0);
    return 'M ' + p0[0] + ' ' + p0[1] + ' A ' + R + ' ' + R + ' 0 0 1 ' + p1[0] + ' ' + p1[1] +
      ' L ' + p2[0] + ' ' + p2[1] + ' A ' + r + ' ' + r + ' 0 0 0 ' + p3[0] + ' ' + p3[1] + ' Z';
  }

  function build() {
    var style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    root = document.createElement('div');
    root.id = 'dfw-root';
    btn = document.createElement('button');
    btn.id = 'dfw-btn';
    btn.title = '教程轮盘 · 快捷键 W';
    btn.textContent = '◉';
    wheel = document.createElement('div');
    wheel.id = 'dfw-wheel';
    var center = document.createElement('div');
    center.id = 'dfw-center';
    center.textContent = '关闭';
    root.appendChild(wheel);
    root.appendChild(btn);
    center.setAttribute('role', 'button');
    center.setAttribute('tabindex', '0');
    center.addEventListener('click', function (e) { e.stopPropagation(); close(); });
    root.appendChild(center);
    document.body.appendChild(root);

    var pick = document.createElement('div');
    pick.id = 'dfw-pick';
    document.body.appendChild(pick);

    var n = opts.items.length;
    var step = 360 / n;
    var R = 146, r = 38;
    opts.items.forEach(function (it, i) {
      var a0 = i * step + 0.6, a1 = (i + 1) * step - 0.6;
      var mid = (a0 + a1) / 2;
      var sec = document.createElement('div');
      sec.className = 'dfw-sector';
      // svg viewBox 以圆心 0,0 绘制，容器中心在 (150,150)，平移 -150 让圆心对齐按钮中心
      sec.style.transform = 'translate(-150px,-150px)';
      var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '-150 -150 300 300');
      var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', wedgePath(R, r, a0, a1));
      path.setAttribute('fill', it.color || '#ff4d1c');
      path.setAttribute('opacity', '.95');
      svg.appendChild(path);
      sec.appendChild(svg);

      var pIco = polar(118, mid), pLbl = polar(82, mid);
      var ico = document.createElement('span');
      ico.className = 'dfw-ico';
      ico.textContent = it.icon || '•';
      ico.style.left = (150 + pIco[0] - 9) + 'px';
      ico.style.top = (150 + pIco[1] - 11) + 'px';
      var lbl = document.createElement('span');
      lbl.className = 'dfw-lbl';
      lbl.textContent = it.label;
      lbl.style.left = (150 + pLbl[0] - lbl.textContent.length * 6) + 'px';
      lbl.style.top = (150 + pLbl[1] - 7) + 'px';
      sec.appendChild(ico);
      sec.appendChild(lbl);

      path.addEventListener('click', function (e) {
        e.stopPropagation();
        close();
        if (typeof it.run === 'function') it.run();
      });
      wheel.appendChild(sec);
    });

    btn.addEventListener('click', function (e) { e.stopPropagation(); toggle(); });
    document.addEventListener('click', function (e) {
      var pickEl = document.getElementById('dfw-pick');
      if (open && !root.contains(e.target) && !pickEl.contains(e.target)) close();
      if (pickEl.classList.contains('show') && !pickEl.contains(e.target) && !root.contains(e.target)) hidePick();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { if (open) close(); hidePick(); }
      if ((e.key === 'w' || e.key === 'W') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) toggle();
    });
  }

  function toggle() { open ? close() : show(); }
  function show() { hidePick(); open = true; root.classList.add('open'); root.querySelector('#dfw-center').style.pointerEvents = 'auto'; }
  function close() { open = false; root.classList.remove('open'); hidePick(); root.querySelector('#dfw-center').style.pointerEvents = ''; }

  global.DFWheel = {
    init: function (cfg) { opts = Object.assign({}, opts, cfg || {}); build(); return this; },
    open: show,
    close: close,
    toggle: toggle,
    random: randomPick,
    hidePick: hidePick
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { build(); });
  else build();
})(window);
