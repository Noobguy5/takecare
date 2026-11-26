/* ============================================================
   THE DREAM ARCHITECT — animation-engine.js
   One requestAnimationFrame ticker, word splitting, reveal
   choreography and the letter typewriter.
   ============================================================ */
(function () {
  'use strict';

  var DA = window.DA || (window.DA = {});

  /* ---------- tiny helpers ---------- */
  DA.util = {
    clamp: function (v, a, b) { return v < a ? a : v > b ? b : v; },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    rand: function (a, b) { return a + Math.random() * (b - a); },
    $: function (sel, root) { return (root || document).querySelector(sel); },
    $$: function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  };

  /* ---------- motion preference ---------- */
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  DA.motion = {
    reduce: !!(mq && mq.matches),
    listeners: [],
    onChange: function (fn) { this.listeners.push(fn); }
  };

  function motionChanged(e) {
    DA.motion.reduce = e.matches;
    for (var i = 0; i < DA.motion.listeners.length; i++) {
      DA.motion.listeners[i](e.matches);
    }
  }

  if (mq) {
    if (mq.addEventListener) mq.addEventListener('change', motionChanged);
    else if (mq.addListener) mq.addListener(motionChanged);
  }

  /* ---------- single global ticker ---------- */
  var ticker = {
    subs: [],
    raf: 0,
    running: false,
    last: 0,

    add: function (fn) {
      if (this.subs.indexOf(fn) === -1) this.subs.push(fn);
    },
    remove: function (fn) {
      var i = this.subs.indexOf(fn);
      if (i > -1) this.subs.splice(i, 1);
    },
    start: function () {
      if (this.running) return;
      this.running = true;
      this.last = performance.now();
      var self = this;
      function frame(now) {
        if (!self.running) return;
        var dt = (now - self.last) / 1000;
        self.last = now;
        if (dt > .05) dt = .05;
        for (var i = 0; i < self.subs.length; i++) {
          try { self.subs[i](dt); } catch (err) { /* keep the world running */ }
        }
        self.raf = requestAnimationFrame(frame);
      }
      this.raf = requestAnimationFrame(frame);
    },
    stop: function () {
      this.running = false;
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  };
  DA.ticker = ticker;

  /* ---------- word splitting ---------- */
  function splitWords(el) {
    if (!el || el.getAttribute('data-split-done') === 'true') return;
    var text = (el.textContent || '').trim().replace(/\s+/g, ' ');
    if (!text) return;
    var words = text.split(' ');
    el.textContent = '';
    var frag = document.createDocumentFragment();
    for (var i = 0; i < words.length; i++) {
      var span = document.createElement('span');
      span.className = 'word';
      span.style.setProperty('--w', i);
      span.textContent = words[i];
      frag.appendChild(span);
      if (i < words.length - 1) frag.appendChild(document.createTextNode(' '));
    }
    el.appendChild(frag);
    el.classList.add('js-words');
    el.removeAttribute('data-reveal');
    el.setAttribute('data-split-done', 'true');
  }

  var reveal = {
    prepare: function (root) {
      var split = DA.util.$$('[data-split]', root);
      for (var i = 0; i < split.length; i++) splitWords(split[i]);
    },

    enter: function (scene) {
      if (!scene) return;
      var els = DA.util.$$('[data-reveal], .js-words', scene);
      for (var i = 0; i < els.length; i++) {
        els[i].classList.remove('is-in');
      }

      // force a style flush so the entry animations restart
      void scene.offsetWidth;

      var self = this;
      setTimeout(function () {
        if (!scene.classList.contains('is-active')) return;
        for (var j = 0; j < els.length; j++) els[j].classList.add('is-in');
      }, DA.motion.reduce ? 0 : 140);
    },

    exit: function (scene) {
      if (!scene) return;
      var els = DA.util.$$('.is-in', scene);
      for (var i = 0; i < els.length; i++) els[i].classList.remove('is-in');
    }
  };
  DA.reveal = reveal;

  /* ---------- letter typewriter ---------- */
  var typer = {
    running: false,
    done: false,
    el: null,
    paras: [],
    index: 0,
    charIndex: 0,
    acc: 0,
    raf: 0,
    last: 0,
    cps: 40,
    pauseBetween: 560,
    pauseLeft: 0,
    onProgress: null,
    onDone: null,

    setup: function (body, opts) {
      if (!body) return;
      opts = opts || {};
      this.el = body;
      this.onProgress = opts.onProgress || null;
      this.onDone = opts.onDone || null;
      this.cps = opts.cps || 40;
      this.paras = DA.util.$$('[data-para]', body).map(function (p) {
        return {
          node: p,
          full: (p.textContent || '').trim(),
          textNode: null
        };
      });
    },

    reset: function () {
      this.cancel();
      this.done = false;
      this.index = 0;
      this.charIndex = 0;
      this.acc = 0;
      this.pauseLeft = 0;
      for (var i = 0; i < this.paras.length; i++) {
        var p = this.paras[i];
        p.node.textContent = '';
        p.node.classList.remove('is-typing', 'is-done');
        p.textNode = document.createTextNode('');
        p.node.appendChild(p.textNode);
      }
      if (this.onProgress) this.onProgress(0);
    },

    start: function () {
      if (this.done || this.running || !this.el) return;
      var self = this;
      if (DA.motion.reduce) {
        this.finish(false);
        return;
      }
      this.running = true;
      this.last = performance.now();
      function step(now) {
        if (!self.running) return;
        var dt = Math.min((now - self.last) / 1000, .05);
        self.last = now;
        self.advance(dt);
        if (self.running) self.raf = requestAnimationFrame(step);
      }
      this.raf = requestAnimationFrame(step);
    },

    advance: function (dt) {
      if (this.pauseLeft > 0) {
        this.pauseLeft -= dt;
        return;
      }
      this.acc += dt * this.cps;
      var budget = Math.floor(this.acc);
      if (budget <= 0) return;
      this.acc -= budget;

      var guard = 0;
      while (budget > 0 && guard < 400) {
        guard++;
        var para = this.paras[this.index];
        if (!para) {
          this.finish(true);
          return;
        }
        if (this.charIndex === 0) para.node.classList.add('is-typing');

        var remaining = para.full.length - this.charIndex;
        if (remaining <= 0) {
          para.node.classList.remove('is-typing');
          para.node.classList.add('is-done');
          this.index++;
          this.charIndex = 0;
          if (this.index < this.paras.length) this.pauseLeft = this.pauseBetween / 1000;
          this.report();
          return;
        }

        var take = Math.min(budget, remaining);
        this.charIndex += take;
        budget -= take;
        para.textNode.nodeValue = para.full.slice(0, this.charIndex);

        if (this.charIndex >= para.full.length) {
          para.node.classList.remove('is-typing');
          para.node.classList.add('is-done');
          this.index++;
          this.charIndex = 0;
          if (this.index < this.paras.length) this.pauseLeft = this.pauseBetween / 1000;
          this.report();
          return;
        }
      }
      this.report();
    },

    report: function () {
      if (!this.onProgress) return;
      var total = 0;
      for (var i = 0; i < this.paras.length; i++) total += this.paras[i].full.length;
      var shown = 0;
      for (var j = 0; j < this.paras.length; j++) {
        if (j < this.index) shown += this.paras[j].full.length;
        else if (j === this.index) shown += this.charIndex;
      }
      this.onProgress(total ? shown / total : 1);
    },

    finish: function (announce) {
      this.cancel();
      this.running = false;
      this.done = true;
      for (var i = 0; i < this.paras.length; i++) {
        var p = this.paras[i];
        p.node.textContent = p.full;
        p.node.classList.remove('is-typing');
        p.node.classList.add('is-done');
      }
      if (this.onProgress) this.onProgress(1);
      if (this.onDone) this.onDone(announce === false ? 'instant' : 'finished');
    },

    cancel: function () {
      this.running = false;
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = 0;
    },

    pause: function () {
      this.cancel();
      this.paused = true;
    },

    resume: function () {
      if (this.done) return;
      this.paused = false;
      this.start();
    }
  };
  DA.typer = typer;
})();
