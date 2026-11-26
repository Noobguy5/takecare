/* ============================================================
   THE DREAM ARCHITECT — particle-engine.js
   One canvas, one pool, one render pass. Ambient particles plus
   transient bursts. Density adapts to device and measured FPS.
   ============================================================ */
(function () {
  'use strict';

  var DA = window.DA || (window.DA = {});

  var COLORS = [
    [201, 182, 255],
    [255, 211, 226],
    [116, 232, 255],
    [242, 223, 180]
  ];

  var MODES = {
    genesis:     { alpha: .9,  speed: .55, swirl: .9,  rise: -.02, size: 1.15, pull: .000045 },
    invitation:  { alpha: .6,  speed: .34, swirl: .25, rise: -.02, size: 1 },
    world:       { alpha: .58, speed: .34, swirl: .22, rise: -.03, size: 1 },
    letter:      { alpha: .32, speed: .18, swirl: .08, rise: -.015, size: .9 },
    reasons:     { alpha: .55, speed: .3,  swirl: .28, rise: -.02, size: .95 },
    gift:        { alpha: .7,  speed: .42, swirl: .3,  rise: -.04, size: 1.05 },
    promise:     { alpha: .5,  speed: .22, swirl: .12, rise: -.02, size: .95 },
    celebration: { alpha: .95, speed: 1,   swirl: .45, rise: -.14, size: 1.15 },
    finale:      { alpha: .9,  speed: .55, swirl: .22, rise: -.1,  size: 1.1 }
  };

  function rand(a, b) { return a + Math.random() * (b - a); }

  var engine = {
    canvas: null,
    ctx: null,
    reduced: false,
    w: 0,
    h: 0,
    dpr: 1,
    target: 46,
    quality: 'high',
    mode: 'genesis',
    particles: [],
    bursts: [],
    sprites: [],
    t: 0,
    pointer: { x: -9999, y: -9999, active: false },
    _frames: 0,
    _acc: 0,
    _downs: 0,

    init: function (canvas) {
      if (!canvas || !canvas.getContext) return;
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: true });
      this.reduced = !!(DA.motion && DA.motion.reduce);
      this.quality = this.detectQuality();
      this.target = this.targetForQuality();
      this.sprites = COLORS.map(makeSprite);
      this.resize();
      this.seedAll();
    },

    detectQuality: function () {
      var cores = navigator.hardwareConcurrency || 4;
      var mem = navigator.deviceMemory || navigator.deviceMemory === 0 ? navigator.deviceMemory : 4;
      var narrow = Math.min(window.innerWidth, window.innerHeight) < 420;
      var touch = 'ontouchstart' in window;
      if (cores <= 3 || mem <= 2 || (narrow && touch)) return 'low';
      if (cores <= 5 || narrow || touch) return 'medium';
      return 'high';
    },

    targetForQuality: function () {
      if (this.reduced) return 0;
      if (this.quality === 'low') return 8;
      if (this.quality === 'medium') return 18;
      return 46;
    },

    resize: function () {
      if (!this.canvas) return;
      var w = window.innerWidth;
      var h = window.innerHeight;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var ow = this.w || w;
      var oh = this.h || h;

      this.w = w;
      this.h = h;
      this.dpr = dpr;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.canvas.style.width = w + 'px';
      this.canvas.style.height = h + 'px';
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // keep existing particles proportionally placed
      for (var i = 0; i < this.particles.length; i++) {
        var p = this.particles[i];
        p.x = (p.x / ow) * w;
        p.y = (p.y / oh) * h;
      }
      this.bursts.length = 0;
    },

    makeParticle: function (spawn) {
      var c = COLORS[Math.floor(Math.random() * COLORS.length)];
      return {
        x: Math.random() * this.w,
        y: Math.random() * this.h,
        vx: rand(-.18, .18),
        vy: rand(-.18, .18),
        size: rand(6, 26),
        a: rand(.25, .9),
        ci: COLORS.indexOf(c),
        tw: rand(.4, 1.6),
        ph: rand(0, Math.PI * 2)
      };
    },

    seedAll: function () {
      this.particles.length = 0;
      for (var i = 0; i < this.target; i++) {
        this.particles.push(this.makeParticle(true));
      }
    },

    setCount: function (n) {
      this.target = n;
      while (this.particles.length < n) this.particles.push(this.makeParticle(true));
      if (this.particles.length > n) this.particles.length = n;
    },

    setMode: function (mode) {
      if (!MODES[mode]) return;
      this.mode = mode;
      this.bursts.length = 0;
    },

    setReduced: function (isReduced) {
      this.reduced = isReduced;
      this.setCount(isReduced ? 0 : this.targetForQuality());
    },

    burst: function (x, y, opts) {
      if (!this.ctx || this.reduced) return;
      opts = opts || {};
      var count = Math.min(opts.count || 24, 70);
      var speed = opts.speed || 3.4;
      var spread = opts.spread === undefined ? Math.PI * 2 : opts.spread;
      var base = opts.angle || 0;
      var gravity = opts.gravity === undefined ? .02 : opts.gravity;
      var size = opts.size || 1;
      var colors = opts.colors || [0, 1, 3];

      for (var i = 0; i < count; i++) {
        if (this.bursts.length >= 140) break;
        var a = base + rand(-spread / 2, spread / 2);
        var v = rand(speed * .35, speed);
        this.bursts.push({
          x: x,
          y: y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - (opts.lift || 0),
          size: rand(8, 22) * size,
          ci: colors[Math.floor(Math.random() * colors.length)],
          life: 0,
          max: rand(.9, 2.1),
          grav: gravity,
          drag: .985
        });
      }
    },

    tick: function (dt) {
      if (!this.ctx || this.reduced || this.w === 0) return;
      var ctx = this.ctx;
      var cfg = MODES[this.mode] || MODES.world;
      var t = this.t += dt;
      var cx = this.w / 2;
      var cy = this.h / 2;
      var maxSpeed = 2.4 * cfg.speed;

      ctx.clearRect(0, 0, this.w, this.h);
      ctx.globalCompositeOperation = 'lighter';

      for (var i = 0; i < this.particles.length; i++) {
        var p = this.particles[i];

        p.vx += Math.sin(t * .31 + p.ph) * cfg.swirl * .0025;
        p.vy += Math.cos(t * .27 + p.ph * 1.3) * cfg.swirl * .0025 + cfg.rise * .01;

        if (this.mode === 'genesis') {
          var dx = cx - p.x;
          var dy = cy - p.y;
          var dist = Math.sqrt(dx * dx + dy * dy) || 1;
          p.vx += dx * cfg.pull;
          p.vy += dy * cfg.pull;
          p.vx += -dy * .000012;
          p.vy += dx * .000012;
          if (dist < 120) {
            p.vx -= dx * .00012;
            p.vy -= dy * .00012;
          }
        }

        if (this.pointer.active) {
          var px = p.x - this.pointer.x;
          var py = p.y - this.pointer.y;
          var pd2 = px * px + py * py;
          if (pd2 < 16000 && pd2 > 1) {
            var force = (1 - pd2 / 16000) * .9;
            var pd = Math.sqrt(pd2);
            p.vx += (px / pd) * force * .32;
            p.vy += (py / pd) * force * .32;
          }
        }

        p.vx *= .994;
        p.vy *= .994;
        var sp = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
        if (sp > maxSpeed) {
          p.vx = (p.vx / sp) * maxSpeed;
          p.vy = (p.vy / sp) * maxSpeed;
        }

        p.x += p.vx * dt * 60;
        p.y += p.vy * dt * 60;

        var margin = 60;
        if (p.x < -margin) p.x = this.w + margin;
        if (p.x > this.w + margin) p.x = -margin;
        if (p.y < -margin) p.y = this.h + margin;
        if (p.y > this.h + margin) p.y = -margin;

        var twinkle = .62 + .38 * Math.sin(t * p.tw + p.ph);
        var alpha = p.a * cfg.alpha * twinkle;
        var size = p.size * cfg.size * (0.85 + .3 * twinkle);
        ctx.globalAlpha = alpha;
        ctx.drawImage(this.sprites[p.ci], p.x - size / 2, p.y - size / 2, size, size);
      }

      for (var b = this.bursts.length - 1; b >= 0; b--) {
        var q = this.bursts[b];
        q.life += dt;
        if (q.life >= q.max) {
          this.bursts.splice(b, 1);
          continue;
        }
        q.vy += q.grav * dt * 60;
        q.vx *= q.drag;
        q.vy *= q.drag;
        q.x += q.vx * dt * 60;
        q.y += q.vy * dt * 60;

        var lifeRatio = q.life / q.max;
        var fade = lifeRatio < .12 ? lifeRatio / .12 : 1 - (lifeRatio - .12) / .88;
        ctx.globalAlpha = Math.max(0, fade) * .9;
        var bs = q.size * (1 - lifeRatio * .35);
        ctx.drawImage(this.sprites[q.ci], q.x - bs / 2, q.y - bs / 2, bs, bs);
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';

      this.watchPerformance(dt);
    },

    watchPerformance: function (dt) {
      this._frames++;
      this._acc += dt;
      if (this._acc < 2) return;
      var fps = this._frames / this._acc;
      this._frames = 0;
      this._acc = 0;

      if (fps < 42 && this._downs < 2 && !this.reduced) {
        this._downs++;
        this.quality = this._downs === 1 ? 'medium' : 'low';
        var next = this._downs === 1 ? 20 : 9;
        if (this.target > next) this.setCount(next);
        document.body.setAttribute('data-quality', this.quality);
      }
    }
  };

  function makeSprite(rgb) {
    var s = document.createElement('canvas');
    s.width = s.height = 96;
    var g = s.getContext('2d');
    var grd = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    var col = rgb[0] + ',' + rgb[1] + ',' + rgb[2];
    grd.addColorStop(0, 'rgba(' + col + ',1)');
    grd.addColorStop(.2, 'rgba(' + col + ',.7)');
    grd.addColorStop(.52, 'rgba(' + col + ',.17)');
    grd.addColorStop(1, 'rgba(' + col + ',0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 96, 96);
    return s;
  }

  DA.engine = engine;
})();
