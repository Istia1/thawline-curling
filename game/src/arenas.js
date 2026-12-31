// arenas.js — 24 procedural sheets: ice speed, melt rate, curl and ridge layout.
const PLACES = [
  'Lantern Bay', 'Emberfall', 'Twin Pines', 'Saltmarsh', 'Cinderford', 'Glassmere',
  'North Hollow', 'Pale Harbour', 'Foxglove', 'Ironbridge', 'Mistral', 'Kestrel Point',
  'Amber Flats', 'Lowther', 'Sable Creek', 'Winterbourne', 'Heron Gate', 'Copperfield',
  'Rime Hollow', 'Seabrook', 'Tarnwick', 'Aldermere', 'Stormhaven', 'Last Light',
];
const MOODS = ['dawn ice', 'hard frost', 'slow thaw', 'mirror sheet', 'pebbled ice', 'black ice'];

export function makeArenas() {
  return PLACES.map((place, i) => {
    const mood = MOODS[i % MOODS.length];
    return {
      index: i,
      name: `${place} — ${mood}`,
      friction: 104 + ((i * 37) % 30),          // px/s^2 of slide deceleration
      melt: 0.55 + ((i * 29) % 10) / 9,        // how fast stones carve grooves
      curl: 0.8 + ((i * 17) % 8) / 10,         // lateral curl strength
      ridges: i % 4,                           // ice ridges that deflect stones
      hue: 198 + ((i * 23) % 40) - 20,
      seed: 1000 + i * 7919,
    };
  });
}

export function ridgePositions(arena, sheet) {
  const ridges = [];
  let s = arena.seed;
  const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  for (let i = 0; i < arena.ridges; i++) {
    ridges.push({
      x: sheet.x + sheet.w * (0.42 + rnd() * 0.3),
      y: sheet.y + sheet.h * (0.18 + rnd() * 0.64),
      r: 26 + rnd() * 30,
    });
  }
  return ridges;
}
