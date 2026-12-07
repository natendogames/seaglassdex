'use strict';
// Per-game settings for the shared code in shared/ (progress, catch plan). Everything game-specific lives here; shared/ files are identical in all three apps.

const PROG_BADGES = [
  { id: 'roxanne', loc: 'rustboro-city', name: 'Stone Badge' }, { id: 'brawly', loc: 'dewford-town', name: 'Knuckle Badge' },
  { id: 'wattson', loc: 'mauville-city', name: 'Dynamo Badge' }, { id: 'flannery', loc: 'lavaridge-town', name: 'Heat Badge' },
  { id: 'norman', loc: 'petalburg-city', name: 'Balance Badge' }, { id: 'winona', loc: 'fortree-city', name: 'Feather Badge' },
  { id: 'tate-and-liza', loc: 'mossdeep-city', name: 'Mind Badge' }, { id: 'juan', loc: 'sootopolis-city', name: 'Rain Badge' }];
const PROG_ABILITIES = {
  cut: { name: 'Cut', gift: ['rustboro-city', 'item-cutter-s-house-hm01', 'HM01 Cut (Cutter\'s House, Rustboro City)'], badge: 'roxanne', re: /^Cut\b/i },
  'rock-smash': { name: 'Rock Smash', gift: ['mauville-city', 'item-house-1-hm06', 'HM06 Rock Smash (Mauville City)'], badge: 'wattson', re: /^Rock Smash\b/ },
  strength: { name: 'Strength', gift: ['rusturf-tunnel', 'item-outside-hm04', 'HM04 Strength (Rusturf Tunnel)'], badge: 'flannery', re: /^Strength\b/i },
  surf: { name: 'Surf', gift: ['petalburg-city', 'item-wally-s-house-hm03', 'HM03 Surf (Wally\'s father, Petalburg City)'], badge: 'norman', re: /^Surf\b/i },
  dive: { name: 'Dive', gift: ['mossdeep-city', 'item-steven-s-house-hm08', 'HM08 Dive (Steven, Mossdeep City)'], badge: 'tate-and-liza', re: /^Dive\b/i },
  waterfall: { name: 'Waterfall', gift: ['pacifidlog-town', 'item-outside-hm07', 'HM07 Waterfall (Scuba Safari, Pacifidlog Town)'], allBadges: true, re: /^Waterfall\b/i },
  'mach-bike': { name: 'Mach Bike', gift: ['mauville-city', 'item-bike-shop-mach-bike', 'Mach Bike (Rydel, Mauville City)'], alt: ['mauville-city', 'item-bike-shop-acro-bike'], re: /Mach Bike/ },
  'acro-bike': { name: 'Acro Bike', gift: ['mauville-city', 'item-bike-shop-acro-bike', 'Acro Bike (Rydel, Mauville City)'], alt: ['mauville-city', 'item-bike-shop-mach-bike'], re: /Acro Bike/ },
  'devon-scope': { name: 'Devon Scope', gift: ['route-120', 'item-outside-devon-scope', 'Devon Scope (Steven, Route 120)'], re: /Devon Scope/ },
  'go-goggles': { name: 'Go-Goggles', gift: ['lavaridge-town', 'item-outside-go-goggles', 'Go-Goggles (your rival, Lavaridge Town)'], re: /Go-Goggles/ },
  'old-rod': { name: 'Old Rod', gift: ['dewford-town', 'item-outside-old-rod', 'Old Rod (Dewford Town)'] },
  'good-rod': { name: 'Good Rod', gift: ['route-118', 'item-outside-good-rod', 'Good Rod (Route 118)'] },
  'super-rod': { name: 'Super Rod', gift: ['mossdeep-city', 'item-house-3-super-rod', 'Super Rod (Mossdeep City)'] }
};
const STORY_EVENTS = {
  'route-110': 'Walked through Route 110 on your way to Mauville City',
  'slateport-city': "Finished your business in Slateport City (Stern's parts, the Museum)",
  'granite-cave': "Delivered Mr. Stone's letter to Steven in Granite Cave",
  'jagged-pass': 'Came through Jagged Pass',
  'mirage-tower': 'Took a fossil from Mirage Tower',
  'sky-pillar': 'Rayquaza calmed Groudon and Kyogre (Sky Pillar story done)',
  'ever-grande-city': 'Reached Ever Grande City'
};

const SHOP_WHEN = { 'After you earn four badges': () => stageOf('lavaridge-town') + 0.5,
  'After you meet the Devon employee on Route 116': () => stageOf('rusturf-tunnel') + 0.5 };
const CATCH_BALLS = ['Poké Ball', 'Great Ball', 'Ultra Ball', 'Net Ball', 'Nest Ball', 'Dive Ball', 'Repeat Ball', 'Timer Ball'];
function safariPlanHtml(p, rate, c, flee) {
  return `<h2>Safari Zone plan</h2><div class="card"><table class="mini"><tr><td>Safari Ball, each throw</td><td><b>${fmtPct(c)}</b> (${throwsText(c)})</td></tr>
      <tr><td>Chance it runs each turn</td><td><b>about ${flee}%</b></td></tr></table>
      <p class="note"><b>Recommended:</b> ${flee >= 40 && c < 0.3 ? 'it runs often, so throw a Safari Ball every turn and hope.' : 'throw Safari Balls every turn. A Pokéblock of a flavour it likes makes it less likely to run, but never raises the catch odds.'}
      You get 30 Safari Balls and 500 steps a visit. You can't battle or use your own balls here.</p></div>`;
}
