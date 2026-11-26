/* ============================================================
   THE DREAM ARCHITECT — app.js
   Boot: one ticker, one engine, one set of listeners.
   ============================================================ */
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  var DA = window.DA;
  var booted = false;

  function boot() {
    if (booted) return;
    booted = true;

    DA.store.load();

    DA.reveal.prepare(document);

    DA.engine.init(document.getElementById('dream-canvas'));
    if (DA.motion.reduce) DA.engine.setReduced(true);

    DA.interactions.init();
    DA.nav.init();

    DA.ticker.add(function (dt) {
      DA.engine.tick(dt);
      DA.interactions.tick(dt);
    });
    DA.ticker.start();

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        DA.ticker.stop();
        document.documentElement.classList.add('is-paused');
      } else {
        document.documentElement.classList.remove('is-paused');
        DA.ticker.start();
      }
    });

    var resizeTimer = 0;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        DA.engine.resize();
        DA.interactions.refresh();
      }, 180);
    });

    DA.motion.onChange(function (reduce) {
      DA.engine.setReduced(reduce);
      DA.interactions.refresh();
      document.body.classList.toggle('reduce-motion', reduce);
    });

    document.body.classList.toggle('reduce-motion', DA.motion.reduce);

    // keep the visible chapter's reveal state sane after orientation changes
    window.addEventListener('orientationchange', function () {
      setTimeout(function () {
        DA.engine.resize();
        DA.interactions.refresh();
      }, 320);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
