/* retropunk — interactions du site et de la planche. Aucune dépendance, aucun tracking.
   1. Toggle de thème (papier <-> terminal), clé "theme" partagée avec theme-init.js
      qui synchronise la coloration du code (window.socleSyncCodeTheme).
   2. Burst de pixels au clic sur les touches (désactivé si reduced-motion).
   3. Comportements de contenu repris de l'ancien site.js : paragraphes <br><br>
      des news, tableaux larges dans leur propre cadre.
   4. Bouton retour en haut (.rp-top). */
(function () {
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  var KEY = 'theme';

  try {
    var stored = localStorage.getItem(KEY);
    if (stored === 'light' || stored === 'dark') root.dataset.theme = stored;
  } catch (e) { /* mode privé */ }

  /* Barre du navigateur : suit le thème choisi, pas seulement l'OS. */
  function syncThemeColor() {
    var dark = root.dataset.theme === 'dark' || (!root.dataset.theme && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    Array.prototype.forEach.call(document.querySelectorAll('meta[name="theme-color"][data-rp-theme-color]'), function (m) {
      var isDark = m.getAttribute('data-rp-theme-color') === 'dark';
      m.setAttribute('media', isDark === dark ? 'all' : 'not all');
    });
  }
  syncThemeColor();

  Array.prototype.forEach.call(document.querySelectorAll('[data-rp-theme-toggle]'), function (btn) {
    btn.addEventListener('click', function () {
      var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      if (!root.dataset.theme) {
        var dark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        next = dark ? 'light' : 'dark';
      }
      root.dataset.theme = next;
      try { localStorage.setItem(KEY, next); } catch (e) { /* mode privé */ }
      if (typeof window.socleSyncCodeTheme === 'function') window.socleSyncCodeTheme();
      syncThemeColor();
    });
  });

  /* Burst de pixels au clic sur les touches. */
  var COLORS = ['--rp-klein', '--rp-m-green', '--rp-m-yellow', '--rp-m-orange', '--rp-m-pink', '--rp-amber'];
  var layer = null;

  function spawn(x, y) {
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'rp-pixels';
      layer.setAttribute('aria-hidden', 'true');
      document.body.appendChild(layer);
    }
    var n = 9;
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2 + Math.random() * 0.6;
      var d = 22 + Math.random() * 26;
      var p = document.createElement('i');
      p.style.left = x + 'px';
      p.style.top = y + 'px';
      p.style.setProperty('--c', 'var(' + COLORS[i % COLORS.length] + ')');
      p.style.setProperty('--dx', (Math.cos(a) * d).toFixed(1) + 'px');
      p.style.setProperty('--dy', (Math.sin(a) * d).toFixed(1) + 'px');
      p.style.setProperty('--r', Math.round(Math.random() * 360 - 180) + 'deg');
      if (i % 3 === 0) p.style.setProperty('--s', '4px');
      layer.appendChild(p);
      (function (el) { setTimeout(function () { el.remove(); }, 650); })(p);
    }
  }

  if (!calm) {
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('.rp-touche');
      if (!t || t.disabled || t.getAttribute('aria-disabled') === 'true') return;
      var x = e.clientX, y = e.clientY;
      if (!x && !y) { /* activation clavier : centre de la touche */
        var r = t.getBoundingClientRect();
        x = r.left + r.width / 2;
        y = r.top + r.height / 2;
      }
      spawn(x, y);
    }, { passive: true });
  }

  /* News : les résumés séparent les paragraphes par <br><br> dans un seul <p>.
     On les éclate en vrais paragraphes pour retrouver l'espacement normal. */
  Array.prototype.forEach.call(document.querySelectorAll('.rp-prose p'), function (p) {
    var parts = p.innerHTML.split(/<br\s*\/?>\s*<br\s*\/?>/i);
    if (parts.length < 2) return;
    parts.forEach(function (html) {
      if (!html.trim()) return;
      var np = document.createElement('p');
      np.innerHTML = html;
      p.parentNode.insertBefore(np, p);
    });
    p.parentNode.removeChild(p);
  });

  /* Tableaux larges : ils défilent dans leur propre cadre au lieu de la page. */
  Array.prototype.forEach.call(document.querySelectorAll('.rp-prose table'), function (table) {
    if (table.parentElement.classList.contains('rp-table-wrap')) return;
    var wrap = document.createElement('div');
    wrap.className = 'rp-table-wrap';
    table.parentNode.insertBefore(wrap, table);
    wrap.appendChild(table);
    if (wrap.scrollWidth > wrap.clientWidth) {
      wrap.tabIndex = 0;
      wrap.setAttribute('role', 'region');
      wrap.setAttribute('aria-label', 'Scrollable table');
    }
  });

  /* Retour en haut. */
  var top = document.querySelector('.rp-top');
  if (top) {
    var onScroll = function () {
      top.hidden = (window.scrollY || window.pageYOffset) < 600;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    top.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    });
  }
})();
