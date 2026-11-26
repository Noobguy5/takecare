THE DREAM ARCHITECT
A Princess Day experience from Piyush to Princess
=================================================

A nine-chapter interactive world. No frameworks, no build step, no server,
no external requests. Open index.html and it runs.


HOW TO OPEN
-----------
1. Double-click index.html (works from file:// as-is), or
2. Serve the folder if you prefer a local URL:
     python -m http.server 8000
     then visit http://localhost:8000

The site is ready for GitHub Pages: upload the whole folder, keep index.html
at the root, and every path stays relative. Nothing needs configuring.


WHAT IS INSIDE
--------------
index.html                 All nine chapters and their prose
README.txt                 This file
css/styles.css             Design tokens, shell, HUD, typography, controls
css/scenes.css             Shared world architecture + chapters I-IV
css/chapters.css           Chapters V-IX
css/animations.css         Every keyframe + reduced-motion behaviour
js/content.js              Titles and messages for the interactive objects
js/particle-engine.js      Single canvas particle system (pooled, adaptive)
js/animation-engine.js     One RAF ticker, word reveals, letter typewriter
js/sound.js                Optional WebAudio chimes (off by default)
js/interactions.js         Artifacts, eight reasons, gifts, promises, finale
js/navigation.js           Scene manager, transitions, rail, saved progress
js/app.js                  Boot sequence and shared lifecycle
assets/illustrations/      favicon.svg and grain.svg

The 3D architecture, floating islands, gift structure and characters are built
from CSS transforms, inline SVG and Canvas — there are no model or font files
to load, which keeps the whole experience instant and tiny.


THE JOURNEY
-----------
1  Genesis          the universe forms around a single point of light
2  The Invitation   a floating invitation that follows your pointer
3  Your Little World three luminous sculptures to wake up
4  The Letter       typed at 40 characters/second, with a Skip button
5  Eight Little Things  eight separate interactive constellations
6  The Gift         a 3D object that bursts open into three gifts
7  My Promise       three keystones that change the sky
8  Celebration      light, rays and a handwritten signature
9  Orbit            the two characters meet; a royal hug is delivered


HOW TO EDIT
-----------
Text
  Chapter headings, letters and buttons live directly in index.html.
  The eight reasons, three promises, three artifacts and chapter names
  live in js/content.js — edit there and nothing else needs to change.

Colours and type
  All tokens are at the top of css/styles.css (:root). Change --lav, --blush,
  --champagne, --electric or the --serif/--sans stacks and the whole world
  follows.

Motion
  Keyframes are in css/animations.css. Scene-specific choreography is in
  css/scenes.css and css/chapters.css. The letter speed is the cps option in
  setupLetter() inside js/interactions.js (currently 40).

Particles
  js/particle-engine.js. Density is chosen from hardware, then measured FPS
  can lower it further. The mode per chapter is set in js/navigation.js (MODES).

Saved progress
  Current chapter, opened reason objects, awakened artifacts, kept promises,
  letter completion, gift opening, sound and finale are stored under
  localStorage key "dream-architect-v1". To start fresh, clear that key
  (DevTools > Application > Local Storage), or run:
     localStorage.removeItem('dream-architect-v1')


SOUND
-----
Sound is off until you press the button in the top-right. It is generated with
the Web Audio API on your first gesture, so nothing autoplays and there are no
audio files. The choice is remembered.


PERFORMANCE NOTES
-----------------
- One requestAnimationFrame loop drives the canvas and pointer parallax.
- Particles are pooled and capped (about 46 desktop / 18 mid / 8 low), and are
  reduced automatically if measured frame rate drops.
- Only the active chapter is displayed, so its animations are the only ones
  that run; everything is paused while the tab is hidden.
- Animations use transform, opacity and stroke-dashoffset, never width/height.
- prefers-reduced-motion is respected: transitions collapse, particles stop,
  and every chapter remains fully readable and navigable.


BROWSER SUPPORT
---------------
Modern Chrome, Edge, Firefox and Safari. Touch, mouse and keyboard all work;
nothing requires hover. On very small screens the eight reasons become a
single column below 360px so no text or control is clipped.
