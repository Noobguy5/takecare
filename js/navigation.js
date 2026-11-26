/* ============================================================
   THE DREAM ARCHITECT — navigation.js
   Scene manager, cinematic transitions, progress rail, state.
   ============================================================ */
(function () {
  'use strict';

  var DA = window.DA;
  var U = DA.util;
  var TOTAL = 9;
  var MODES = {
    1: 'genesis', 2: 'invitation', 3: 'world', 4: 'letter', 5: 'reasons',
    6: 'gift', 7: 'promise', 8: 'celebration', 9: 'finale'
  };

  var store = {
    KEY: 'dream-architect-v1',
    state: {
      scene: 1,
      maxScene: 1,
      world: {},
      reasons: [],
      promises: [],
      letterDone: false,
      giftOpen: false,
      sound: false,
      finaleSeen: false
    },

    load: function () {
      var s = this.state;
      try {
        var raw = window.localStorage.getItem(this.KEY);
        if (!raw) return;
        var p = JSON.parse(raw);
        if (!p || typeof p !== 'object') return;

        if (typeof p.scene === 'number') s.scene = U.clamp(Math.round(p.scene), 1, TOTAL);
        if (typeof p.maxScene === 'number') s.maxScene = U.clamp(Math.round(p.maxScene), 1, TOTAL);
        if (p.world && typeof p.world === 'object') {
          s.world = {
            smile: !!p.world.smile,
            happiness: !!p.world.happiness,
            presence: !!p.world.presence
          };
        }
        if (Object.prototype.toString.call(p.reasons) === '[object Array]') {
          s.reasons = p.reasons.filter(function (id) { return typeof id === 'string'; }).slice(0, 8);
        }
        if (Object.prototype.toString.call(p.promises) === '[object Array]') {
          s.promises = p.promises.filter(function (id) { return typeof id === 'string'; }).slice(0, 3);
        }
        s.letterDone = !!p.letterDone;
        s.giftOpen = !!p.giftOpen;
        s.sound = !!p.sound;
        s.finaleSeen = !!p.finaleSeen;
        if (s.maxScene < s.scene) s.maxScene = s.scene;
      } catch (err) { /* private mode or corrupted state — start clean */ }
    },

    save: function () {
      try {
        window.localStorage.setItem(this.KEY, JSON.stringify(this.state));
      } catch (err) { /* storage unavailable */ }
    }
  };
  DA.store = store;

  var current = 0;
  var busy = false;
  var wipe = null;
  var railButtons = [];

  function scenes() { return U.$$('.scene'); }

  function buildRail() {
    var list = document.getElementById('rail-list');
    if (!list) return;
    railButtons = [];
    for (var n = 1; n <= TOTAL; n++) {
      var chapter = DA.content.chapters[n - 1];
      var li = document.createElement('li');
      li.className = 'rail__item';
      li.setAttribute('data-label', chapter.title);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rail__dot';
      btn.setAttribute('aria-label', 'Chapter ' + n + ': ' + chapter.title);
      btn.setAttribute('data-rail', n);
      li.appendChild(btn);
      list.appendChild(li);
      railButtons.push(btn);
    }
  }

  function updateRail() {
    for (var i = 0; i < railButtons.length; i++) {
      var n = i + 1;
      var visited = n <= store.state.maxScene;
      var isCurrent = n === current;
      railButtons[i].classList.toggle('is-visited', visited);
      railButtons[i].classList.toggle('is-current', isCurrent);
      railButtons[i].disabled = !visited;
      if (isCurrent) railButtons[i].setAttribute('aria-current', 'step');
      else railButtons[i].removeAttribute('aria-current');
    }
  }

  function syncUrl(n, replace) {
    if (!window.history || !window.history.pushState) return;
    var url = window.location.pathname + window.location.search + '#chapter-' + n;
    try {
      if (replace) window.history.replaceState({ scene: n }, '', url);
      else window.history.pushState({ scene: n }, '', url);
    } catch (err) { /* file:// history can be restricted */ }
  }

  function activate(n, opts) {
    opts = opts || {};
    if (current && DA.hooks && DA.hooks[current] && DA.hooks[current].leave) {
      DA.hooks[current].leave(current);
    }
    if (DA.interactions) DA.interactions.leave();

    current = n;
    var all = scenes();
    var activeEl = null;
    for (var i = 0; i < all.length; i++) {
      var s = all[i];
      var on = Number(s.getAttribute('data-scene')) === n;
      s.classList.toggle('is-active', on);
      s.setAttribute('aria-hidden', on ? 'false' : 'true');
      if (on) {
        s.removeAttribute('inert');
        activeEl = s;
      } else {
        s.setAttribute('inert', '');
      }
    }

    document.body.setAttribute('data-scene', String(n));
    window.scrollTo(0, 0);

    if (DA.engine) DA.engine.setMode(MODES[n]);
    if (DA.interactions) DA.interactions.refresh();
    if (DA.reveal) DA.reveal.enter(activeEl);

    if (DA.hooks && DA.hooks[n] && DA.hooks[n].enter) DA.hooks[n].enter(n, opts);

    store.state.scene = n;
    if (n > store.state.maxScene) store.state.maxScene = n;
    store.save();
    document.body.classList.toggle('is-returning', store.state.maxScene > 1);

    updateRail();
    if (!opts.fromPop) syncUrl(n, !!opts.initial);

    if (activeEl) {
      setTimeout(function () {
        try { activeEl.focus({ preventScroll: true }); } catch (err) { activeEl.focus(); }
      }, 80);
    }

    if (DA.interactions) {
      var chapter = DA.content.chapters[n - 1];
      DA.interactions.announce('Chapter ' + n + ' of ' + TOTAL + '. ' + chapter.title + '.');
    }
  }

  function goTo(n, opts) {
    opts = opts || {};
    n = U.clamp(parseInt(n, 10) || 1, 1, TOTAL);
    if (busy) return;
    if (n === current && !opts.force) return;

    busy = true;
    if (DA.sound) DA.sound.chime('tap');

    if (opts.instant || DA.motion.reduce) {
      activate(n, opts);
      busy = false;
      return;
    }

    if (wipe) wipe.classList.add('is-active');
    setTimeout(function () {
      activate(n, opts);
      setTimeout(function () {
        if (wipe) wipe.classList.remove('is-active');
        setTimeout(function () { busy = false; }, 380);
      }, 280);
    }, 430);
  }

  function parseHash() {
    var m = /chapter-(\d+)/.exec(window.location.hash || '');
    return m ? U.clamp(parseInt(m[1], 10), 1, TOTAL) : 0;
  }

  var nav = {
    init: function () {
      wipe = document.getElementById('wipe');
      buildRail();

      document.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('[data-goto]') : null;
        if (!btn) return;
        if (btn.disabled) return;
        var raw = btn.getAttribute('data-goto');
        var target = raw === 'resume' ? store.state.maxScene : raw;
        goTo(target);
      });

      var rail = document.getElementById('rail');
      if (rail) {
        rail.addEventListener('click', function (e) {
          var dot = e.target.closest ? e.target.closest('[data-rail]') : null;
          if (!dot || dot.disabled) return;
          goTo(dot.getAttribute('data-rail'));
        });
      }

      window.addEventListener('popstate', function (e) {
        var n = e.state && e.state.scene ? e.state.scene : parseHash();
        goTo(n || 1, { fromPop: true });
      });

      var start = parseHash() || store.state.scene || 1;
      if (start > store.state.maxScene) store.state.maxScene = start;
      activate(start, { initial: true });
    },

    goTo: goTo,
    get current() { return current; }
  };

  DA.nav = nav;
})();
