/* ============================================================
   THE DREAM ARCHITECT — interactions.js
   Every interactive object, its reveal, and per-scene choreography.
   ============================================================ */
(function () {
  'use strict';

  var DA = window.DA || (window.DA = {});
  var U = DA.util;
  var C = DA.content;
  var engine = DA.engine;
  var sound = DA.sound;

  var timers = [];
  function later(fn, ms) {
    var id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  }
  function clearTimers() {
    for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
    timers.length = 0;
  }

  function state() { return DA.store.state; }
  function revealBlock(el) {
    if (!el) return;
    el.hidden = false;
    var add = function () { el.classList.add('is-in'); };
    if (window.requestAnimationFrame) {
      requestAnimationFrame(function () { requestAnimationFrame(add); });
    }
    // rAF can be parked in a background tab; this guarantees the reveal
    setTimeout(add, 90);
  }

  function burstAt(el, opts) {
    if (!el) return;
    var r = el.getBoundingClientRect();
    engine.burst(r.left + r.width / 2, r.top + r.height * .42, opts);
  }

  /* ------------------------------------------------------------
     Eight constellation artworks (drawn, then revealed)
     ------------------------------------------------------------ */
  var REASON_ART = {
    crescent:
      '<path class="r-glow" d="M74 20a44 44 0 1 0 0 80 36 36 0 1 1 0-80Z"/>' +
      '<path class="r-line" pathLength="1" d="M74 20a44 44 0 1 0 0 80 36 36 0 1 1 0-80Z"/>' +
      '<path class="r-line" pathLength="1" d="M22 36a54 54 0 0 1 18-14"/>' +
      '<circle class="r-dot" cx="92" cy="30" r="2.2"/>',

    heart:
      '<path class="r-glow" d="M60 98C34 80 18 64 18 46c0-13 9-22 21-22 9 0 17 6 21 14 4-8 12-14 21-14 12 0 21 9 21 22 0 18-16 34-42 52Z"/>' +
      '<path class="r-line" pathLength="1" d="M60 98C34 80 18 64 18 46c0-13 9-22 21-22 9 0 17 6 21 14 4-8 12-14 21-14 12 0 21 9 21 22 0 18-16 34-42 52Z"/>' +
      '<path class="r-line" pathLength="1" d="M60 44c4-9 13-13 20-8"/>',

    eyes:
      '<path class="r-line" pathLength="1" d="M18 62c12-16 26-24 42-24s30 8 42 24c-12 16-26 24-42 24S30 78 18 62Z"/>' +
      '<circle class="r-fill" cx="46" cy="62" r="9"/><circle class="r-fill" cx="74" cy="62" r="9"/>' +
      '<circle class="r-dot" cx="43" cy="59" r="2"/><circle class="r-dot" cx="71" cy="59" r="2"/>' +
      '<path class="r-line" pathLength="1" d="M38 38l-4-9M60 34v-9M82 38l4-9"/>',

    kaleidoscope:
      '<path class="r-line" pathLength="1" d="M60 18 78 60 60 102 42 60Z"/>' +
      '<path class="r-line" pathLength="1" d="M24 38h72M24 82h72"/>' +
      '<path class="r-line" pathLength="1" d="M38 28 82 92M82 28 38 92"/>' +
      '<path class="r-line" pathLength="1" d="M60 42 71 60 60 78 49 60Z"/>' +
      '<circle class="r-dot" cx="60" cy="60" r="3"/>',

    bloom:
      '<ellipse class="r-line r-petal" cx="60" cy="34" rx="10" ry="18"/>' +
      '<ellipse class="r-line r-petal" cx="60" cy="34" rx="10" ry="18" transform="rotate(60 60 60)"/>' +
      '<ellipse class="r-line r-petal" cx="60" cy="34" rx="10" ry="18" transform="rotate(120 60 60)"/>' +
      '<ellipse class="r-line r-petal" cx="60" cy="34" rx="10" ry="18" transform="rotate(180 60 60)"/>' +
      '<ellipse class="r-line r-petal" cx="60" cy="34" rx="10" ry="18" transform="rotate(240 60 60)"/>' +
      '<ellipse class="r-line r-petal" cx="60" cy="34" rx="10" ry="18" transform="rotate(300 60 60)"/>' +
      '<circle class="r-dot" cx="60" cy="60" r="4"/>',

    ripples:
      '<path class="r-line" pathLength="1" d="M48 42a28 28 0 0 1 0 36"/>' +
      '<path class="r-line" pathLength="1" d="M64 32a44 44 0 0 1 0 56"/>' +
      '<path class="r-line" pathLength="1" d="M80 22a60 60 0 0 1 0 76"/>' +
      '<circle class="r-dot" cx="36" cy="60" r="2.8"/>',

    constellation:
      '<path class="r-line" pathLength="1" d="M26 76 44 38 70 54 94 26"/>' +
      '<path class="r-line" pathLength="1" d="M44 38 64 86 94 26"/>' +
      '<path class="r-line" pathLength="1" d="M26 76 64 86"/>' +
      '<circle class="r-dot" cx="26" cy="76" r="2.4"/><circle class="r-dot" cx="44" cy="38" r="3"/>' +
      '<circle class="r-dot" cx="70" cy="54" r="2"/><circle class="r-dot" cx="94" cy="26" r="2.8"/>' +
      '<circle class="r-dot" cx="64" cy="86" r="2.2"/>',

    prism:
      '<path class="r-fill" d="M60 20 100 88H20Z"/>' +
      '<path class="r-line" pathLength="1" d="M60 20 100 88H20Z"/>' +
      '<path class="r-line" pathLength="1" d="M60 20v68M40 88l-10 8M80 88l10 8"/>' +
      '<path class="r-line" pathLength="1" d="M36 66h48"/>'
  };

  function reasonMarkup(item, i) {
    return '' +
      '<button class="reason reason--' + item.art + '" type="button" data-reason="' + item.id + '" aria-pressed="false">' +
        '<span class="reason__art" aria-hidden="true">' +
          '<svg viewBox="0 0 120 120" fill="none">' + (REASON_ART[item.art] || '') + '</svg>' +
        '</span>' +
        '<span class="reason__meta">' +
          '<span class="reason__index">' + item.index + '</span>' +
          '<span class="reason__title">' + item.title + '</span>' +
        '</span>' +
        '<span class="reason__foot">' +
          '<span class="reason__hint">reveal</span>' +
          '<span class="reason__note">' + item.text + '</span>' +
        '</span>' +
        '<span class="reason__check" aria-hidden="true">✓</span>' +
      '</button>';
  }

  /* ------------------------------------------------------------ */
  var els = {};
  var pointerTarget = { x: 0, y: 0 };
  var pointer = { x: 0, y: 0 };
  var parallaxEls = [];
  var tiltEls = [];
  var letterTexts = [];
  var letterStarted = false;

  function cache() {
    els.field = document.getElementById('reasons-field');
    els.count = document.getElementById('reasons-count');
    els.complete = document.getElementById('reasons-complete');
    els.reasonsNext = document.getElementById('reasons-next');
    els.artifacts = document.getElementById('artifacts');
    els.promises = document.getElementById('promises');
    els.promiseNext = document.getElementById('promise-next');
    els.promiseHint = document.getElementById('promise-hint');
    els.letterBody = document.getElementById('letter-body');
    els.letterSkip = document.getElementById('letter-skip');
    els.letterProgress = document.getElementById('letter-progress');
    els.giftCubeWrap = document.querySelector('.gift-cube-wrap');
    els.giftCube = document.getElementById('gift-cube');
    els.giftUnwrap = document.getElementById('gift-unwrap');
    els.gifts = U.$$('[data-gift]');
    els.giftNote = document.getElementById('gift-note');
    els.giftActions = document.getElementById('gift-actions');
    els.signatureWrap = document.querySelector('.signature-wrap');
    els.soundBtn = document.getElementById('sound-toggle');
    els.soundLabel = document.querySelector('[data-sound-label]');
    els.live = document.getElementById('live-region');
    els.resume = document.getElementById('resume-btn');
  }

  /* ---------- reasons ---------- */
  function buildReasons() {
    if (!els.field) return;
    var html = '';
    for (var i = 0; i < C.reasons.length; i++) html += reasonMarkup(C.reasons[i], i);
    els.field.innerHTML = html;
  }

  function updateReasons() {
    var done = state().reasons.length;
    if (els.count) els.count.textContent = done;
    var all = done >= C.reasons.length;
    if (els.complete) {
      if (all) {
        revealBlock(els.complete);
      } else {
        els.complete.hidden = true;
        els.complete.classList.remove('is-in');
      }
    }
    if (els.reasonsNext) els.reasonsNext.disabled = !all;
    if (all) {
      announce('All eight little things discovered.');
      if (DA.sound) DA.sound.chime('reveal');
      engine.burst(window.innerWidth / 2, window.innerHeight * .5, {
        count: 34, colors: [0, 1, 3], speed: 3.4, gravity: .01
      });
    }
  }

  function revealReason(btn) {
    if (!btn || btn.classList.contains('is-revealed')) return;
    btn.classList.add('is-revealed');
    btn.setAttribute('aria-pressed', 'true');
    var id = btn.getAttribute('data-reason');
    if (state().reasons.indexOf(id) === -1) state().reasons.push(id);
    DA.store.save();
    if (DA.sound) DA.sound.chime('tap');
    burstAt(btn.querySelector('.reason__art'), {
      count: 14, colors: [0, 1, 3], speed: 2, gravity: .012
    });
    updateReasons();
  }

  function restoreReasons() {
    if (!els.field) return;
    var buttons = U.$$('.reason', els.field);
    for (var i = 0; i < buttons.length; i++) {
      if (state().reasons.indexOf(buttons[i].getAttribute('data-reason')) > -1) {
        buttons[i].classList.add('is-revealed');
        buttons[i].setAttribute('aria-pressed', 'true');
      }
    }
    updateReasons();
  }

  /* ---------- chapter III artifacts ---------- */
  var ARTIFACT_KEYS = ['smile', 'happiness', 'presence'];

  function artifactBtn(key) {
    return document.querySelector('[data-artifact="' + key + '"]');
  }

  function revealArtifact(btn) {
    if (!btn || btn.classList.contains('is-revealed')) return;
    btn.classList.add('is-revealed');
    btn.setAttribute('aria-expanded', 'true');
    state().world[btn.getAttribute('data-artifact')] = true;
    DA.store.save();
    if (DA.sound) DA.sound.chime('tap');
    burstAt(btn, { count: 18, colors: [0, 1, 3], speed: 2.6, gravity: .012 });
  }

  function restoreArtifacts() {
    for (var i = 0; i < ARTIFACT_KEYS.length; i++) {
      var btn = artifactBtn(ARTIFACT_KEYS[i]);
      if (!btn) continue;
      if (state().world[ARTIFACT_KEYS[i]]) {
        btn.classList.add('is-revealed');
        btn.setAttribute('aria-expanded', 'true');
      }
    }
  }

  /* ---------- chapter VII promises ---------- */
  function updatePromises() {
    var kept = state().promises.length;
    var all = kept >= 3;
    if (els.promiseNext) els.promiseNext.disabled = !all;
    if (els.promiseHint) els.promiseHint.hidden = all;
    if (all) announce('All three promises are kept. Your final surprise is open.');
  }

  function activatePromise(btn) {
    if (!btn || btn.classList.contains('is-active')) return;
    var key = btn.getAttribute('data-promise');
    btn.classList.add('is-active');
    btn.setAttribute('aria-pressed', 'true');
    var stateEl = btn.querySelector('.promise__state');
    if (stateEl) stateEl.textContent = 'promise kept';

    var scene = document.getElementById('scene-7');
    if (scene) scene.classList.add('is-' + key);

    if (state().promises.indexOf(key) === -1) state().promises.push(key);
    DA.store.save();
    if (DA.sound) DA.sound.chime('warm');

    if (key === 'dreams') {
      engine.burst(window.innerWidth * .3, window.innerHeight * .22, {
        count: 26, colors: [2, 3, 0], speed: 3, gravity: .012, angle: -.3, spread: 1.2
      });
    } else if (key === 'feelings') {
      engine.burst(window.innerWidth / 2, window.innerHeight * .66, {
        count: 20, colors: [1, 0], speed: 2.4, gravity: -.004
      });
    } else {
      engine.burst(window.innerWidth / 2, window.innerHeight * .5, {
        count: 40, colors: [0, 1, 3], speed: 4.2, gravity: 0
      });
    }
    updatePromises();
  }

  function restorePromises() {
    var buttons = U.$$('[data-promise]');
    var scene = document.getElementById('scene-7');
    if (scene) scene.classList.remove('is-dreams', 'is-feelings', 'is-real');
    for (var i = 0; i < buttons.length; i++) {
      var key = buttons[i].getAttribute('data-promise');
      if (state().promises.indexOf(key) > -1) {
        buttons[i].classList.add('is-active');
        buttons[i].setAttribute('aria-pressed', 'true');
        var stateEl = buttons[i].querySelector('.promise__state');
        if (stateEl) stateEl.textContent = 'promise kept';
        if (scene) scene.classList.add('is-' + key);
      } else {
        buttons[i].classList.remove('is-active');
        buttons[i].setAttribute('aria-pressed', 'false');
        var reset = buttons[i].querySelector('.promise__state');
        if (reset) reset.textContent = 'activate';
      }
    }
    updatePromises();
  }

  /* ---------- chapter IV letter ---------- */
  function setLetterProgress(v) {
    if (els.letterProgress) els.letterProgress.style.transform = 'scaleX(' + U.clamp(v, 0, 1) + ')';
  }

  function markLetterComplete(message) {
    state().letterDone = true;
    DA.store.save();
    setLetterProgress(1);
    if (els.letterSkip) {
      els.letterSkip.disabled = true;
      els.letterSkip.textContent = 'Letter shown ♡';
    }
    if (message) announce(message);
  }

  function setupLetter() {
    if (!els.letterBody || letterTexts.length) return;
    var paras = U.$$('[data-para]', els.letterBody);
    for (var i = 0; i < paras.length; i++) letterTexts.push((paras[i].textContent || '').trim());
    DA.typer.setup(els.letterBody, {
      cps: 40,
      onProgress: setLetterProgress,
      onDone: function (kind) {
        markLetterComplete(kind === 'instant' ? null : 'The letter is complete.');
        if (kind !== 'instant' && DA.sound) DA.sound.chime('warm');
      }
    });
    for (var j = 0; j < DA.typer.paras.length; j++) {
      if (letterTexts[j] !== undefined) DA.typer.paras[j].full = letterTexts[j];
    }
  }

  function enterLetter() {
    setupLetter();
    if (state().letterDone) {
      // never re-type a finished letter
      if (els.letterSkip) {
        els.letterSkip.disabled = true;
        els.letterSkip.textContent = 'Letter shown ♡';
      }
      setLetterProgress(1);
      return;
    }
    if (els.letterSkip) {
      els.letterSkip.disabled = false;
      els.letterSkip.textContent = 'Skip animation →';
    }
    if (!letterStarted) {
      DA.typer.reset();
      letterStarted = true;
    }
    later(function () { DA.typer.start(); }, 800);
  }

  /* ---------- chapter VI gift ---------- */
  var giftBusy = false;

  function showGiftItem(index) {
    var item = els.gifts[index];
    if (!item) return;
    revealBlock(item);
    if (DA.sound) DA.sound.chime('tap');
    burstAt(item.querySelector('.gift__art'), {
      count: 16, colors: [1, 3, 0], speed: 2.2, gravity: -.002
    });
  }

  function restoreGift() {
    if (!els.giftCubeWrap) return;
    if (state().giftOpen) {
      els.giftCubeWrap.classList.add('is-done', 'is-collapsed');
      els.giftCubeWrap.classList.remove('is-shaking');
      if (els.giftCube) els.giftCube.classList.add('is-open');
      if (els.giftUnwrap) els.giftUnwrap.hidden = true;
      for (var i = 0; i < els.gifts.length; i++) {
        els.gifts[i].hidden = false;
        els.gifts[i].classList.add('is-in');
      }
      if (els.giftNote) {
        els.giftNote.hidden = false;
        els.giftNote.classList.add('is-in');
      }
      if (els.giftActions) els.giftActions.hidden = false;
    } else {
      els.giftCubeWrap.classList.remove('is-done', 'is-shaking', 'is-collapsed');
      if (els.giftCube) els.giftCube.classList.remove('is-open');
      if (els.giftUnwrap) {
        els.giftUnwrap.hidden = false;
        els.giftUnwrap.disabled = false;
      }
      for (var j = 0; j < els.gifts.length; j++) {
        els.gifts[j].hidden = true;
        els.gifts[j].classList.remove('is-in');
      }
      if (els.giftNote) {
        els.giftNote.hidden = true;
        els.giftNote.classList.remove('is-in');
      }
      if (els.giftActions) els.giftActions.hidden = true;
    }
  }

  function unwrapGift() {
    if (giftBusy || !els.giftCubeWrap || state().giftOpen) return;
    giftBusy = true;
    if (els.giftUnwrap) els.giftUnwrap.disabled = true;
    if (DA.sound) DA.sound.chime('warm');
    els.giftCubeWrap.classList.add('is-shaking');

    later(function () {
      els.giftCubeWrap.classList.remove('is-shaking');
      if (els.giftCube) els.giftCube.classList.add('is-open');
      if (DA.sound) DA.sound.chime('gift');
      var r = els.giftCubeWrap.getBoundingClientRect();
      engine.burst(r.left + r.width / 2, r.top + r.height / 2, {
        count: 64, colors: [0, 1, 3], speed: 5.4, gravity: .012, size: 1.15
      });
      later(function () { showGiftItem(0); }, 650);
      later(function () { showGiftItem(1); }, 1200);
      later(function () { showGiftItem(2); }, 1750);
      later(function () {
        revealBlock(els.giftNote);
        if (els.giftActions) els.giftActions.hidden = false;
        if (els.giftUnwrap) els.giftUnwrap.hidden = true;
        state().giftOpen = true;
        els.giftCubeWrap.classList.add('is-done');
        DA.store.save();
        announce('Your gift is open: a virtual hug, a bouquet of roses, and a royal promise.');
        if (DA.sound) DA.sound.chime('finale');
        giftBusy = false;
      }, 2350);
    }, 1500);
  }

  /* ---------- chapter VIII celebration ---------- */
  function enterCelebration() {
    var scene = document.getElementById('scene-8');
    var paras = U.$$('[data-celeb]', scene);
    if (DA.motion.reduce) {
      for (var i = 0; i < paras.length; i++) paras[i].classList.add('is-in');
      if (els.signatureWrap) els.signatureWrap.classList.add('is-signed');
      return;
    }
    if (els.signatureWrap) els.signatureWrap.classList.remove('is-signed');
    for (var j = 0; j < paras.length; j++) {
      (function (para, idx) {
        later(function () {
          para.classList.add('is-in');
          if (DA.sound) DA.sound.chime('tap');
          var r = para.getBoundingClientRect();
          engine.burst(r.left + r.width * .5, r.top + 10, {
            count: 6, colors: [1, 3], speed: 1.6, gravity: .01, size: .8
          });
        }, 420 + idx * 620);
      })(paras[j], j);
    }
    later(function () {
      if (els.signatureWrap) els.signatureWrap.classList.add('is-signed');
    }, 420 + paras.length * 620 + 200);

    later(function () { celebrationBurst(); }, 600);
    later(function () { celebrationBurst(); }, 2100);
    later(function () { celebrationBurst(); }, 3400);
  }

  function celebrationBurst() {
    if (DA.motion.reduce) return;
    var x = U.rand(window.innerWidth * .1, window.innerWidth * .9);
    var y = U.rand(window.innerHeight * .18, window.innerHeight * .55);
    engine.burst(x, y, {
      count: 22, colors: [0, 1, 2, 3], speed: 4.4, gravity: .02, lift: 1.2
    });
  }

  /* ---------- chapter IX finale ---------- */
  function enterFinale() {
    var scene = document.getElementById('scene-9');
    var message = document.getElementById('finale-message');
    if (!scene || !message) return;

    scene.classList.remove('is-playing', 'is-lit');
    message.classList.remove('is-in');
    var words = U.$$('.js-words', message);
    for (var w = 0; w < words.length; w++) words[w].classList.remove('is-in');
    void scene.offsetWidth;
    scene.classList.add('is-playing');

    later(function () {
      scene.classList.add('is-lit');
      if (DA.motion.reduce) return;
      var r = document.querySelector('.finale-stage').getBoundingClientRect();
      engine.burst(r.left + r.width / 2, r.top + r.height * .62, {
        count: 44, colors: [1, 3, 0], speed: 3.6, gravity: -.006
      });
      if (DA.sound) DA.sound.chime('finale');
    }, DA.motion.reduce ? 0 : 2700);

    later(function () {
      message.classList.add('is-in');
      for (var i = 0; i < words.length; i++) words[i].classList.add('is-in');
      announce('Royal hug delivered. You deserve all the happiness in the kingdom.');
      state().finaleSeen = true;
      DA.store.save();
    }, DA.motion.reduce ? 0 : 3900);
  }

  /* ---------- pointer choreography ---------- */
  function refreshParallax() {
    var active = document.querySelector('.scene.is-active');
    parallaxEls = active ? U.$$('[data-parallax]', active) : [];
    tiltEls = active ? U.$$('[data-tilt]', active) : [];
  }

  function onPointer(e) {
    pointerTarget.x = (e.clientX / window.innerWidth - .5) * 2;
    pointerTarget.y = (e.clientY / window.innerHeight - .5) * 2;
    if (engine.pointer) {
      engine.pointer.x = e.clientX;
      engine.pointer.y = e.clientY;
      engine.pointer.active = true;
    }
  }

  function tick(dt) {
    if (DA.motion.reduce) return;
    var k = Math.min(1, dt * 5);
    pointer.x += (pointerTarget.x - pointer.x) * k;
    pointer.y += (pointerTarget.y - pointer.y) * k;

    for (var i = 0; i < parallaxEls.length; i++) {
      var el = parallaxEls[i];
      var s = parseFloat(el.getAttribute('data-parallax')) || 0;
      el.style.transform = 'translate3d(' + (-pointer.x * s).toFixed(2) + 'px,' +
        (-pointer.y * s * .7).toFixed(2) + 'px,0)';
    }
    for (var j = 0; j < tiltEls.length; j++) {
      var t = tiltEls[j];
      t.style.setProperty('--ry', (pointer.x * 7).toFixed(2) + 'deg');
      t.style.setProperty('--rx', (-pointer.y * 7).toFixed(2) + 'deg');
    }
  }

  /* ---------- misc ---------- */
  function announce(msg) {
    if (els.live) els.live.textContent = msg;
  }

  function syncSoundUi() {
    if (!els.soundBtn) return;
    var on = !!state().sound;
    els.soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    els.soundBtn.setAttribute('aria-label', on ? 'Mute sound' : 'Enable sound');
    if (els.soundLabel) els.soundLabel.textContent = on ? 'Sound on' : 'Sound off';
  }

  var interactions = {
    init: function () {
      cache();
      buildReasons();
      setupLetter();
      refreshParallax();

      if (els.field) {
        els.field.addEventListener('click', function (e) {
          var btn = e.target.closest('.reason');
          if (btn) revealReason(btn);
        });
      }

      if (els.artifacts) {
        els.artifacts.addEventListener('click', function (e) {
          var btn = e.target.closest('[data-artifact]');
          if (btn) revealArtifact(btn);
        });
      }

      if (els.promises) {
        els.promises.addEventListener('click', function (e) {
          var btn = e.target.closest('[data-promise]');
          if (btn) activatePromise(btn);
        });
      }

      if (els.giftUnwrap) els.giftUnwrap.addEventListener('click', unwrapGift);

      if (els.letterSkip) {
        els.letterSkip.addEventListener('click', function () {
          if (state().letterDone) return;
          DA.typer.finish(false);
        });
      }

      if (els.soundBtn) {
        els.soundBtn.addEventListener('click', function () {
          if (!DA.sound) return;
          var on = DA.sound.toggle();
          state().sound = on;
          DA.store.save();
          syncSoundUi();
          if (on) DA.sound.chime('tap');
        });
      }

      if (els.resume) {
        els.resume.addEventListener('click', function () {
          DA.nav.goTo(state().maxScene);
        });
      }

      window.addEventListener('pointermove', onPointer, { passive: true });
      window.addEventListener('pointerdown', onPointer, { passive: true });
      window.addEventListener('blur', function () {
        if (engine.pointer) engine.pointer.active = false;
      });

      DA.hooks = DA.hooks || {};
      DA.hooks[1] = {
        enter: function () {
          if (els.resume) {
            if (state().maxScene > 1) {
              els.resume.hidden = false;
              els.resume.innerHTML = 'Resume chapter ' + state().maxScene + ' <span aria-hidden="true">→</span>';
            } else {
              els.resume.hidden = true;
            }
          }
          document.body.classList.toggle('is-returning', state().maxScene > 1);
        }
      };
      DA.hooks[3] = { enter: restoreArtifacts };
      DA.hooks[4] = {
        enter: enterLetter,
        leave: function () { DA.typer.cancel(); }
      };
      DA.hooks[5] = { enter: restoreReasons };
      DA.hooks[6] = { enter: restoreGift };
      DA.hooks[7] = { enter: restorePromises };
      DA.hooks[8] = { enter: enterCelebration };
      DA.hooks[9] = {
        enter: enterFinale,
        leave: function () {
          var scene = document.getElementById('scene-9');
          if (scene) scene.classList.remove('is-playing', 'is-lit');
        }
      };

      syncSoundUi();
      if (state().sound) {
        DA.sound.wanted = true;
        DA.sound.arm();
      }
    },

    tick: tick,
    refresh: refreshParallax,
    leave: function () {
      clearTimers();
    },
    announce: announce
  };

  DA.interactions = interactions;
})();
