/* ==========================================================================
   config.js — everything you may want to change lives here
   ========================================================================== */

export const CONFIG = {
  couple: { groom: 'Mohamed', bride: 'Aliaa' },

  /* The countdown targets this local time in the wedding's time zone.
     No ceremony time was given, so it counts to the start of the day.
     Change `localTime` (24h, "HH:MM") once the evening's time is confirmed. */
  wedding: {
    date: '2027-01-28',
    localTime: '00:00',
    timeZone: 'Africa/Cairo',
  },

  venue: {
    name: 'Marseille Hall',
    place: 'Teachers Club (Nady El Moalemeen)',
    mapsQuery: 'Marseille Hall, Teachers Club, Alexandria, Egypt',
  },

  /* ---------------------------------------------------------------- audio
     Leave a path as null to use the built-in synthesized sound (Web Audio).
     To use your own files, drop them in /assets/audio and set e.g.
       ambient: 'assets/audio/ambient.mp3'
     Nothing ever plays until the visitor clicks, and only if sound is on.  */
  audio: {
    ambient: null,
    enter: null,
    chime: null,
    volume: 0.5,        // master volume for the ambient bed (0 – 1)
    defaultOn: true,    // the intro shows "Sound on"; the visitor can switch it off before entering
  },

};
