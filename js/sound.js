/* ============================================================
   THE DREAM ARCHITECT — sound.js
   Optional, gesture-started WebAudio chimes. No files, no autoplay.
   ============================================================ */
(function () {
  'use strict';

  var DA = window.DA || (window.DA = {});

  var CUES = {
    tap: [587.33],
    reveal: [523.25, 783.99],
    warm: [392, 523.25, 659.25],
    gift: [349.23, 523.25, 698.46],
    finale: [523.25, 659.25, 783.99, 1046.5]
  };

  var sound = {
    ctx: null,
    master: null,
    enabled: false,
    armed: false,

    ensure: function () {
      if (this.ctx) return true;
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      try {
        this.ctx = new Ctx();
        this.master = this.ctx.createGain();
        this.master.gain.value = .16;
        this.master.connect(this.ctx.destination);
      } catch (err) {
        this.ctx = null;
        return false;
      }
      return true;
    },

    enable: function (silent) {
      if (!this.ensure()) return false;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      this.enabled = true;
      if (!silent) this.chime('warm');
      return true;
    },

    disable: function () {
      this.enabled = false;
      if (this.ctx && this.ctx.state === 'running') this.ctx.suspend();
    },

    toggle: function () {
      if (this.enabled) {
        this.disable();
        return false;
      }
      return this.enable();
    },

    /* enable on the first real gesture when sound was left on */
    arm: function () {
      if (this.armed || this.enabled) return;
      this.armed = true;
      var self = this;
      function kick() {
        window.removeEventListener('pointerdown', kick);
        window.removeEventListener('keydown', kick);
        if (self.wanted) self.enable(true);
      }
      window.addEventListener('pointerdown', kick);
      window.addEventListener('keydown', kick);
    },

    chime: function (kind) {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      var notes = CUES[kind] || CUES.tap;
      var now = this.ctx.currentTime;
      for (var i = 0; i < notes.length; i++) {
        var t = now + i * .095;
        var osc = this.ctx.createOscillator();
        var gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(notes[i], t);
        gain.gain.setValueAtTime(.0001, t);
        gain.gain.exponentialRampToValueAtTime(.20, t + .03);
        gain.gain.exponentialRampToValueAtTime(.0001, t + 1.15);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(t);
        osc.stop(t + 1.2);
      }
    }
  };

  DA.sound = sound;
})();
