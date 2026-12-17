/* Orient Fashions — Newsroom interactions
   Everything here is progressive: with JavaScript off, posts still read in
   full, the contents links still jump, and every card on the blog home is
   still a plain link. */
(function () {
  'use strict';

  var root = document.documentElement;
  var hdr = document.querySelector('.hdr');

  /* ---- Header height, so sticky bars sit right under it ---- */
  /* ...and the mobile contents bar height, so section links land below both */
  var tocBar = document.querySelector('.toc__bar');
  var hdrH = 76, tocH = 0;
  var setOffsets = function () {
    if (hdr) { hdrH = hdr.offsetHeight; root.style.setProperty('--hdr-h', hdrH + 'px'); }
    tocH = (tocBar && getComputedStyle(tocBar).display !== 'none') ? tocBar.offsetHeight : 0;
    root.style.setProperty('--toc-h', tocH + 'px');
  };
  setOffsets();
  window.addEventListener('resize', setOffsets);

  /* ---- Copy a link (article link, or a section link) ---- */
  var copyText = function (text, el, doneLabel) {
    var finish = function () {
      el.classList.add('is-done');
      var lbl = el.querySelector('[data-label]');
      var old = lbl ? lbl.textContent : null;
      if (lbl) lbl.textContent = doneLabel;
      el.setAttribute('aria-live', 'polite');
      setTimeout(function () { el.classList.remove('is-done'); if (lbl) lbl.textContent = old; }, 1800);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(finish, finish);
    } else {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'absolute'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta); finish();
    }
  };
  var pageUrl = function () { return location.href.split('#')[0]; };

  document.querySelectorAll('[data-copy-page]').forEach(function (btn) {
    btn.addEventListener('click', function () { copyText(pageUrl(), btn, 'Link copied'); });
  });
  document.querySelectorAll('.h-anchor').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.closest('h2, h3').id;
      history.replaceState(null, '', '#' + id);
      copyText(pageUrl() + '#' + id, btn, '');
    });
  });

  /* ---- Contents: highlight the section being read ---- */
  var toc = document.querySelector('.toc');
  if (toc) {
    var links = Array.prototype.slice.call(toc.querySelectorAll('.toc__panel a'));
    var heads = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); }).filter(Boolean);
    var prog = toc.querySelector('.toc__prog');
    var read = toc.querySelector('.toc__read');
    var cur = toc.querySelector('.toc__bar-v');
    var bar = toc.querySelector('.toc__bar');
    var article = document.querySelector('.prose');
    var first = cur ? cur.textContent : '';
    var active = -1;

    var setActive = function (i) {
      if (i === active) return;
      active = i;
      links.forEach(function (a, n) {
        a.classList.toggle('is-active', n === i);
        if (n === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
      if (prog) {
        if (i < 0) { prog.style.height = '0'; }
        else {
          var li = links[i].parentElement;
          prog.style.height = (li.offsetTop + li.offsetHeight) + 'px';
        }
      }
      if (cur) cur.textContent = i < 0 ? first : links[i].textContent;
    };

    var ticking = false;
    var onScroll = function () {
      ticking = false;
      var line = hdrH + tocH + 60;
      var i = -1;
      for (var n = 0; n < heads.length; n++) { if (heads[n].getBoundingClientRect().top <= line) i = n; }
      setActive(i);
      if (read && article) {
        var r = article.getBoundingClientRect();
        var total = r.height - window.innerHeight * 0.6;
        var pct = Math.min(1, Math.max(0, (-r.top + line) / Math.max(total, 1)));
        read.style.width = (pct * 100) + '%';
      }
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();

    /* Mobile and tablet: the bar opens the list; choosing a section closes it */
    if (bar) {
      var setOpen = function (open) {
        toc.classList.toggle('is-open', open);
        bar.setAttribute('aria-expanded', String(open));
      };
      bar.addEventListener('click', function () { setOpen(!toc.classList.contains('is-open')); });
      links.forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
      document.addEventListener('click', function (e) { if (!toc.contains(e.target)) setOpen(false); });
    }
  }

  /* ---- Sources and accordions unfold for printing ---- */
  window.addEventListener('beforeprint', function () {
    document.querySelectorAll('.src').forEach(function (d) { d.setAttribute('open', ''); });
    document.querySelectorAll('.faq .acc__item').forEach(function (i) { i.classList.add('is-open'); });
  });

  /* ---- Blog home: "Load more" reveals the next batch of cards ---- */
  var more = document.querySelector('[data-more]');
  if (more) {
    var step = parseInt(more.getAttribute('data-more'), 10) || 9;
    var btn = more.querySelector('button');
    var cards = document.querySelectorAll('.pgrid > .pcard');
    if (cards.length > step) {
      for (var c = step; c < cards.length; c++) cards[c].hidden = true;
      more.hidden = false;
    }
    var reveal = function () {
      var hidden = document.querySelectorAll('.pgrid > .pcard[hidden]');
      for (var n = 0; n < Math.min(step, hidden.length); n++) {
        hidden[n].hidden = false;
        if (n === 0) { var a = hidden[n].querySelector('a'); if (a) a.focus({ preventScroll: true }); }
      }
      if (document.querySelectorAll('.pgrid > .pcard[hidden]').length === 0) more.hidden = true;
    };
    btn.addEventListener('click', reveal);
  }
})();
