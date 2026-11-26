/* ============================================================
   THE DREAM ARCHITECT — content.js
   All structured copy for interactive objects lives here.
   Prose headings and letters live in index.html.
   ============================================================ */
(function () {
  'use strict';

  window.DA = window.DA || {};

  DA.content = {
    /* Page 3 — the three environmental objects */
    artifacts: {
      smile: {
        title: 'YOUR SMILE',
        note: 'It can make an ordinary day feel beautiful.'
      },
      happiness: {
        title: 'YOUR HAPPINESS',
        note: 'Your happiness will always be worth celebrating.'
      },
      presence: {
        title: 'YOUR PRESENCE',
        note: 'You make ordinary little moments feel special.'
      }
    },

    /* Page 5 — eight independently interactive constellations */
    reasons: [
      {
        id: 'smile',
        index: '01',
        title: 'YOUR SMILE',
        text: 'It can make an ordinary day feel beautiful.',
        art: 'crescent'
      },
      {
        id: 'heart',
        index: '02',
        title: 'YOUR HEART',
        text: 'Your kindness makes the world a little softer.',
        art: 'heart'
      },
      {
        id: 'eyes',
        index: '03',
        title: 'YOUR EYES',
        text: 'They hold a little sparkle of their own.',
        art: 'eyes'
      },
      {
        id: 'personality',
        index: '04',
        title: 'YOUR PERSONALITY',
        text: "There's something wonderful about being uniquely you.",
        art: 'kaleidoscope'
      },
      {
        id: 'kindness',
        index: '05',
        title: 'YOUR KINDNESS',
        text: 'Even the smallest gestures can mean so much.',
        art: 'bloom'
      },
      {
        id: 'laughter',
        index: '06',
        title: 'YOUR LAUGHTER',
        text: 'It makes happy moments even happier.',
        art: 'ripples'
      },
      {
        id: 'dreams',
        index: '07',
        title: 'YOUR DREAMS',
        text: 'The world deserves to see you achieve them.',
        art: 'constellation'
      },
      {
        id: 'magic',
        index: '08',
        title: 'YOUR MAGIC',
        text: 'You make ordinary little moments feel special.',
        art: 'prism'
      }
    ],

    /* Page 7 — three promises */
    promises: {
      dreams: {
        title: "I'll Cheer for Your Dreams",
        reaction: 'A comet crosses the horizon; the sky fills with small stars.'
      },
      feelings: {
        title: "I'll Respect Your Feelings",
        reaction: 'The horizon softens into blush ripples, slow and warm.'
      },
      real: {
        title: "I'll Celebrate the Real You",
        reaction: 'A mirror lattice opens; every edge catches the light.'
      }
    },

    chapters: [
      { n: 1, title: 'Genesis' },
      { n: 2, title: 'The Invitation' },
      { n: 3, title: 'Your Little World' },
      { n: 4, title: 'The Letter' },
      { n: 5, title: 'Eight Little Things' },
      { n: 6, title: 'The Gift' },
      { n: 7, title: 'My Promise' },
      { n: 8, title: 'Celebration' },
      { n: 9, title: 'Orbit' }
    ]
  };
})();
