'use strict';
// Special spots on the maps: one-off battles (legendaries, the invisible Kecleon, Voltorb/Electrode disguised as item
// balls), berry trees, and Dive / Mach Bike / Acro Bike ground. Checks the map data against the place pages and that
// the map page draws every marker, with come-back-later ones flagged.
// Run: node tests/map_special.js
const fs = require('fs'), path = require('path');
const { loadApp } = require('./harness');
const FILES = require('./files.json');
const fails = [], fail = m => fails.push(m);
(async () => {
  const app = await loadApp(FILES);
  const { state } = app, renderSpot = app.get('renderSpot');
  const dir = path.join(__dirname, '..', 'data', 'itemmaps');
  let battles = 0, berries = 0, zones = 0, later = 0;
  const seen = new Set();
  for (const f of fs.readdirSync(dir)) {
    const lid = f.slice(0, -5), ms = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).maps, loc = state.locations[lid];
    if (!loc) { fail(`${lid}: map data for an unknown place`); continue; }
    let stars = 0, soil = 0, bands = 0;
    for (const m of ms) {
      if (!Array.isArray(m.special) || !Array.isArray(m.ground)) { fail(`${lid} ${m.map}: no special/ground lists`); continue; }
      for (const s of m.special) {
        if (!(s.x >= 0 && s.y >= 0 && s.x < m.w && s.y < m.h)) fail(`${lid} ${m.map}: special spot ${s.name} is off the map`);
        if (m.tiles[s.y * m.w + s.x] === '#' && s.k === 'mon' && !/Kecleon/.test(s.name)) { /* sprites can stand on drawn walls (statues); fine */ }
        if (!s.note || !s.name) fail(`${lid} ${m.map}: special spot without a name or note`);
        if (s.later && !s.need) fail(`${lid} ${m.map}: ${s.name} is later but says nothing about what it needs`);
        if (s.later) later++;
        if (s.k === 'mon') { battles++; stars++; seen.add(s.name.split(' (')[0]); if (!s.dex) fail(`${lid}: ${s.name} has no dex number`); }
        else if (s.k === 'berry') { berries++; soil++; } else fail(`${lid} ${m.map}: unknown special kind ${s.k}`);
      }
      for (const [x, y, n, k] of m.ground) {
        zones++; bands++;
        if (!'dmr'.includes(k) || x < 0 || n < 1 || x + n > m.w || y < 0 || y >= m.h) fail(`${lid} ${m.map}: bad zone ${[x, y, n, k]}`);
      }
    }
    app.ctx.location.hash = `#/spot/${lid}/all`;
    await renderSpot(lid, 'all');
    const h = app.view.innerHTML || '';
    const count = c => (h.match(new RegExp('class="' + c + '"', 'g')) || []).length;
    if (count('spotspecial') !== ms.reduce((a, m) => a + m.special.length, 0)) fail(`${lid}: the map page doesn't draw every special spot`);
    if (!stars && !soil && !bands && /spotspecial/.test(h)) fail(`${lid}: special markers drawn with none in the data`);
    // a one-off battle on the map must also be an encounter on the place page (the Pokédex counts it)
    for (const m of ms) for (const s of m.special) if (s.k === 'mon') {
      const names = s.name.split(' (')[0].split(' or ');
      for (const nm of names) if (!loc.encounters.some(e => e.name === nm && ['static', 'gift'].includes(e.method))) fail(`${lid}: ${nm} is marked on the map but is not a static encounter on the page`);
    }
  }
  // every static encounter that has a script spot on a drawn map should be marked somewhere on that place's map
  for (const name of ['Registeel', 'Regirock', 'Regice', 'Groudon', 'Kyogre', 'Rayquaza', 'Lugia', 'Ho-Oh', 'Deoxys', 'Mew', 'Kecleon', 'Voltorb', 'Electrode', 'Latios or Latias'])
    if (!seen.has(name)) fail(`${name} is not marked on any map`);
  if (!berries) fail('no berry trees on any map');
  if (!later) fail('no special spot is flagged come-back-later (Kecleon on Route 119 and Rayquaza at least)');
  // Review fixes: the game decides what is a Dive spot, a bike slope or a battle, so check known cases by map name
  const byMap = {};
  for (const f of fs.readdirSync(dir)) for (const m of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).maps) byMap[m.map] = { place: f.slice(0, -5), ...m };
  // deep water where you can't Dive (a cave puzzle, the sea floor, a plain strait) isn't a Dive spot
  for (const n of ['AquaHideout_B1F', 'AquaHideout_B2F', 'MarineCave_End', 'NavelRock_Bottom', 'SeafloorCavern_Room9', 'Route132', 'Route133'])
    if (byMap[n] && byMap[n].ground.some(g => g[3] === 'd')) fail(`${n}: deep water is drawn as a Dive spot but you can't Dive there`);
  for (const m of Object.values(byMap)) if (/Underwater/.test(m.map) && m.ground.some(g => g[3] === 'd')) fail(`${m.map}: the sea floor is drawn as Dive spots`);
  // maps with only bike ground (nothing to collect) are still drawn
  for (const [n, k] of [['SkyPillar_2F', 'm'], ['SkyPillar_4F', 'm'], ['MirageTower_2F', 'm'], ['MirageTower_3F', 'm'], ['SafariZone_South', 'r'], ['Route119', 'r'], ['Route126', 'd']])
    if (fs.existsSync(path.join(dir, (byMap[n] ? byMap[n].place : '_') + '.json')) || ['SkyPillar_2F', 'MirageTower_2F', 'SafariZone_South'].includes(n) && fs.existsSync(path.join(dir, 'sky-pillar.json')))
      if (!byMap[n] || !byMap[n].ground.some(g => g[3] === k)) fail(`${n}: missing ${k} ground`);
  // Fortree's Kecleon flees when you use the Devon Scope (no battle): no star, no encounter
  if (byMap.FortreeCity && byMap.FortreeCity.special.some(s => /Kecleon/.test(s.name))) fail('Fortree City: the Kecleon there flees; it must not be marked as a battle');
  if (state.locations['fortree-city'] && state.locations['fortree-city'].encounters.some(e => e.name === 'Kecleon' && e.method === 'static')) fail('Fortree City: Kecleon listed as a static encounter');
  if (byMap.BattleFrontier_OutsideEast && !byMap.BattleFrontier_OutsideEast.special.some(s => /Sudowoodo/.test(s.name))) fail('Battle Frontier: Sudowoodo is not marked');
  // Seaglass: Steven's Kecleon on the Route 120 bridge exists in the ROM scripts and is marked; Kecleon notes mention the Devon Scope
  if (byMap.Route120 && fs.existsSync(path.join(dir, 'route-120.json'))) {
    const k = byMap.Route120.special.filter(s => /Kecleon/.test(s.name));
    if (k.length && !k.some(s => s.x === 12 && s.y === 16)) fail('Route 120: the bridge Kecleon (12,16) is not marked');
    if (k.some(s => !/Devon Scope/.test(s.note))) fail('Route 120: a Kecleon note does not mention the Devon Scope');
  }
  console.log(`${battles} one-off battles, ${berries} berry trees, ${zones} special-ground strips; ${later} come back later`);
  if (fails.length) { console.log(fails.slice(0, 40).join('\n')); console.log(`${fails.length} failures`); process.exit(1); }
  console.log('special spots are marked on the maps');
})();
