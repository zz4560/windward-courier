// WINDWARD COURIER — content data.
// Ride visible wind ribbons through storm rings to deliver the mail:
// 36 routes, 8 aircraft, 12 terrain zones, 240 rings, 18 weather patterns,
// 24 upgrades, 6 storm bosses, 48 named landmarks. Every number in the
// title is a real table below; COUNTS at the bottom is computed from them.
'use strict';
var WC = window.WC || (window.WC = {});

// ---------------------------------------------------------------- zones (12)
// Each zone owns a palette, a terrain recipe and 4 named landmarks (48 total).
// sky: [top, horizon]; ground: patch colours for the field grid; obj: the
// roadside scenery set the renderer plants along the route.
WC.ZONES = [
  { name:'Emerald Vale', kind:'fields', sky:['#2e7cd6','#cfeeff'], sun:'#fff3c4', fog:'#cfe8f7',
    ground:['#5da244','#6fb44e','#4c8f3a','#83c25c','#a8c256'], water:'#3f9fd8', accent:'#ffd94d',
    obj:['tree','tree','house','windmill','barn'], landmarks:['Millbrook','Sunspire Farm','Heron Bridge','Vale Post Office'],
    desc:'Patchwork farms and slow rivers — where every courier earns their wings.' },
  { name:'Azure Coast', kind:'coast', sky:['#1f6fd0','#ffe3b3'], sun:'#ffdf9e', fog:'#f7e3c0',
    ground:['#e8d29a','#7fb069','#8fbc6a','#e2c98c','#6aa85e'], water:'#1b9aaa', accent:'#ff8c42',
    obj:['palm','house','lighthouse','tree','boat'], landmarks:['Coral Bay','Lighthouse Point','Saltmarket','Pelican Pier'],
    desc:'Golden-hour shoreline, fishing boats and a runway that ends at the sea.' },
  { name:'Amber Desert', kind:'desert', sky:['#3a7bd5','#ffd9a0'], sun:'#fff0b0', fog:'#f2d8ae',
    ground:['#e0aa5e','#d99a4a','#ecc07c','#cf8f42','#e8bc72'], water:'#4fb3c9', accent:'#c1443c',
    obj:['cactus','rock','mesa','cactus','ruin'], landmarks:['Oasis of Bells','Red Mesa','Caravan Rest','Dune Post'],
    desc:'Thermals over endless dunes; the ribbons here run hot and fast.' },
  { name:'Frostpine Highlands', kind:'snow', sky:['#5b8fd6','#e8f4ff'], sun:'#ffffff', fog:'#e6f0fa',
    ground:['#eef4fa','#dfeaf4','#ffffff','#cfe0ee','#e4eef7'], water:'#7fc4e8', accent:'#3a6ea5',
    obj:['pine','pine','cabin','rock','pine'], landmarks:['Frostpine Lodge','Mirror Lake','Aurora Ridge','Icicle Falls'],
    desc:'Snow pines, frozen lakes and crosswinds that bite through gloves.' },
  { name:'Neon Harbor City', kind:'city', sky:['#141b3d','#4a3a78'], sun:'#ffd9ec', fog:'#3a3468',
    ground:['#2c2f4a','#343856','#262a44','#3b4066','#2f3352'], water:'#1d3a6e', accent:'#ff4fd8',
    obj:['tower','tower','tower','billboard','tower'], landmarks:['Neon Harbor','Skyline Post','Rooftop Garden','Tram Depot'],
    desc:'A night city of lit towers; thread the rings between the billboards.' },
  { name:'Crimson Canyon', kind:'canyon', sky:['#7a4a9e','#ffb37a'], sun:'#ffd2a0', fog:'#e8b48f',
    ground:['#b85c38','#a34d2e','#c96f42','#96502f','#d07f4e'], water:'#3f8f7a', accent:'#ffe08a',
    obj:['mesa','rock','cactus','arch','mesa'], landmarks:['Echo Arch','Crimson Bend','Prospector Camp','River of Glass'],
    desc:'Sunset rock walls and a green river snaking far below the ribbon.' },
  { name:'Misty Rice Terraces', kind:'terraces', sky:['#4a90c2','#dff3e4'], sun:'#fff6d8', fog:'#d8ecdc',
    ground:['#7cc46a','#93d47e','#5fb457','#a8e08e','#6fbf8f'], water:'#a8d8c8', accent:'#ff9e5e',
    obj:['tree','pagoda','house','tree','bamboo'], landmarks:['Terrace Village','Cloud Pagoda','Jade Steps','Mist Falls'],
    desc:'Emerald steps climb into the mist; dawn deliveries smell of rain.' },
  { name:'Volcano Isles', kind:'volcano', sky:['#4a3a6e','#ff9e6e'], sun:'#ffb37a', fog:'#c98a72',
    ground:['#4a4038','#5a4a3c','#3c342e','#6e5844','#54463a'], water:'#2e7a9e', accent:'#ff6e3c',
    obj:['palm','rock','pine','ruin','palm'], landmarks:['Ember Peak','Black Sand Bay','Sulfur Springs','Turtle Cove'],
    desc:'Black beaches, warm updrafts and a volcano that breathes on schedule.' },
  { name:'Golden Steppe', kind:'steppe', sky:['#3f8fd2','#fff0c8'], sun:'#fff3c4', fog:'#f2e4bc',
    ground:['#d8b45e','#cba84e','#e6c672','#bfa04a','#e0bc62'], water:'#5ea8c9', accent:'#8a5a2b',
    obj:['tree','yurt','rock','tree','windmill'], landmarks:['Nomad Camp','Eagle Stone','Grass Sea Post','Long Horizon'],
    desc:'A sea of grass under a huge sky; the wind never truly rests here.' },
  { name:'Crystal Fjord', kind:'fjord', sky:['#2e5a8e','#c8e8f4'], sun:'#eaf6ff', fog:'#c4dcea',
    ground:['#5e7a6e','#4c6a5e','#6e8a7a','#3f5c50','#7a9484'], water:'#2e8fb8', accent:'#aef2ff',
    obj:['pine','cabin','rock','pine','lighthouse'], landmarks:['Crystal Fjord','Glacier Gate','Whale Watch','Fjord Post'],
    desc:'Sheer green walls, glacier water and ribbons that funnel like rivers.' },
  { name:'Twilight Jungle', kind:'jungle', sky:['#2a6e5e','#ffe0b3'], sun:'#ffd9a0', fog:'#b8d8bc',
    ground:['#2e7a44','#359152','#256b3a','#3fa05e','#2f8550'], water:'#3fa88f', accent:'#ffd94d',
    obj:['jungletree','jungletree','ruin','palm','jungletree'], landmarks:['Canopy Post','Temple of Bells','Firefly River','Jaguar Falls'],
    desc:'Canopy mist, temple bells and fireflies rising to meet the mail.' },
  { name:'Stormspire Peaks', kind:'storm', sky:['#2c3550','#7a86a8'], sun:'#cfd8ee', fog:'#6e7a96',
    ground:['#5a6472','#4c5563','#68727f','#424b58','#757f8c'], water:'#3a5a78', accent:'#ffe94d',
    obj:['pine','rock','tower','pine','rock'], landmarks:['Stormspire','Thunder Gate','Widow Peak','Last Post'],
    desc:'The final range. The storms here have names, and they know yours.' },
];

// ------------------------------------------------------------- weather (18)
// wind: steady crosswind push (m/s), gust: turbulence amplitude, rain/snow:
// particle density 0..1, fog: visibility squeeze 0..1, light: time of day.
WC.WEATHER = [
  { name:'Clear Morning',   wind: 2, gust:0.5, rain:0,   snow:0,   fog:0.05, light:'day'   },
  { name:'Golden Hour',     wind: 3, gust:0.6, rain:0,   snow:0,   fog:0.10, light:'dusk'  },
  { name:'Sea Breeze',      wind: 6, gust:1.2, rain:0,   snow:0,   fog:0.08, light:'day'   },
  { name:'Dawn Mist',       wind: 2, gust:0.4, rain:0,   snow:0,   fog:0.55, light:'dawn'  },
  { name:'Crosswind Alley', wind:11, gust:2.5, rain:0,   snow:0,   fog:0.05, light:'day'   },
  { name:'Light Drizzle',   wind: 4, gust:1.0, rain:0.35,snow:0,   fog:0.25, light:'day'   },
  { name:'Monsoon Burst',   wind: 8, gust:3.5, rain:1,   snow:0,   fog:0.45, light:'dusk'  },
  { name:'Snow Flurry',     wind: 5, gust:1.8, rain:0,   snow:0.6, fog:0.35, light:'day'   },
  { name:'Blizzard Edge',   wind:12, gust:4.5, rain:0,   snow:1,   fog:0.65, light:'day'   },
  { name:'Starlit Night',   wind: 3, gust:0.7, rain:0,   snow:0,   fog:0.05, light:'night' },
  { name:'Neon Rain',       wind: 5, gust:1.4, rain:0.7, snow:0,   fog:0.30, light:'night' },
  { name:'Desert Thermal',  wind: 4, gust:3.0, rain:0,   snow:0,   fog:0.08, light:'day'   },
  { name:'Sand Haze',       wind: 9, gust:2.8, rain:0,   snow:0,   fog:0.60, light:'dusk'  },
  { name:'Volcanic Ash',    wind: 6, gust:2.2, rain:0,   snow:0.4, fog:0.50, light:'dusk'  },
  { name:'Fjord Funnel',    wind:13, gust:3.2, rain:0.2, snow:0,   fog:0.20, light:'day'   },
  { name:'Jungle Steam',    wind: 3, gust:1.0, rain:0.25,snow:0,   fog:0.50, light:'dawn'  },
  { name:'Thunderhead',     wind:10, gust:5.0, rain:0.9, snow:0,   fog:0.40, light:'dusk'  },
  { name:'Eye of the Storm',wind:14, gust:6.0, rain:1,   snow:0,   fog:0.35, light:'night' },
];

// ------------------------------------------------------------ aircraft (8)
// stats 1..10: speed, agility (roll/pitch authority), cargo (score bonus),
// fuel (tank size), grip (ribbon charge rate). unlock = routes completed.
WC.AIRCRAFT = [
  { name:'Sparrow Mk.I',    kind:'prop', desc:'The post-office trainer. Forgiving, cheerful, slow.',
    speed:4, agility:6, cargo:4, fuel:5, grip:6, unlock:0,  cost:0,
    body:'#e8eef4', wing:'#3a7bd5', accent:'#ffd94d', trim:'#2c5a9e' },
  { name:'Kestrel Courier', kind:'prop', desc:'A nimble mailplane that loves the ribbon\'s edge.',
    speed:5, agility:8, cargo:4, fuel:5, grip:7, unlock:3,  cost:600,
    body:'#f4f0e6', wing:'#e85d3c', accent:'#2c2c34', trim:'#b03a22' },
  { name:'Albatross Twin',  kind:'twin', desc:'Twin props, huge tanks, built for the long coast runs.',
    speed:6, agility:5, cargo:7, fuel:9, grip:5, unlock:8,  cost:1400,
    body:'#dfe8ee', wing:'#2e8f7a', accent:'#ffd94d', trim:'#1f6a5a' },
  { name:'Dartwing Jet',    kind:'jet',  desc:'A retired racer with a mail pod. Fast and twitchy.',
    speed:9, agility:7, cargo:3, fuel:5, grip:6, unlock:14, cost:2600,
    body:'#f2f2f6', wing:'#8a3ffc', accent:'#ff4fd8', trim:'#5e27b8' },
  { name:'Mule Hauler',     kind:'twin', desc:'Carries anything, anywhere, eventually.',
    speed:5, agility:4, cargo:10,fuel:8, grip:6, unlock:18, cost:3200,
    body:'#e6ddc8', wing:'#8a6a3c', accent:'#c1443c', trim:'#6e522c' },
  { name:'Aurora Glider+',  kind:'prop', desc:'Slipstream coils drink the ribbon dry. Barely sips fuel.',
    speed:6, agility:7, cargo:5, fuel:10,grip:10,unlock:23, cost:4500,
    body:'#eaf6ff', wing:'#37c8d8', accent:'#aef2ff', trim:'#1f8fa8' },
  { name:'Stormchaser X',   kind:'jet',  desc:'Weatherproofed, lightning-rodded, boss-hunting jet.',
    speed:8, agility:8, cargo:6, fuel:7, grip:8, unlock:29, cost:6500,
    body:'#3c4356', wing:'#ffd94d', accent:'#ffe94d', trim:'#232838' },
  { name:'Windward Prime',  kind:'jet',  desc:'The legendary last courier. The ribbons part for her.',
    speed:10,agility:10,cargo:8, fuel:9, grip:10,unlock:34, cost:10000,
    body:'#ffffff', wing:'#ff8c42', accent:'#ffd94d', trim:'#d86a24' },
];

// -------------------------------------------------------------- upgrades (24)
// 6 families x 4 ranks. Effects stack in the flight model (see engine.js).
WC.UPGRADE_FAMILIES = [
  { id:'engine', name:'Engine Tuning',   ranks:['Polished Prop','Turbocharger','Racing Camshaft','Afterburner Kit'],
    effect:'+top speed & acceleration', costs:[300,700,1400,2600] },
  { id:'wings',  name:'Wing Kit',        ranks:['Trim Tabs','Winglets','Carbon Spars','Ribbon Rudders'],
    effect:'+roll & pitch authority', costs:[250,600,1200,2200] },
  { id:'tank',   name:'Fuel System',     ranks:['Aux Tank','Drop Tanks','Lean-Burn Jets','Vapour Recovery'],
    effect:'+fuel capacity, slower burn', costs:[250,550,1100,2000] },
  { id:'coil',   name:'Slipstream Coil', ranks:['Copper Coil','Twin Coils','Resonant Coil','Storm Coil'],
    effect:'+ribbon charge rate & boost power', costs:[350,800,1600,3000] },
  { id:'cargo',  name:'Cargo Bay',       ranks:['Padded Racks','Shock Mounts','Climate Bay','Vault Pod'],
    effect:'+delivery earnings per route', costs:[300,650,1300,2400] },
  { id:'armor',  name:'Weatherproofing', ranks:['Rain Seals','De-Ice Boots','Lightning Rods','Storm Hull'],
    effect:'-crosswind & gust push, gentler stalls', costs:[300,700,1400,2600] },
];
WC.UPGRADES = [];
WC.UPGRADE_FAMILIES.forEach(f => f.ranks.forEach((r, i) =>
  WC.UPGRADES.push({ family:f.id, familyName:f.name, rank:i + 1, name:r, effect:f.effect, cost:f.costs[i] })));

// ----------------------------------------------------------- storm bosses (6)
// The third route of every second zone ends in a boss gate: a rotating
// lightning ring that drifts and shrinks. Thread it to break the storm.
WC.BOSSES = [
  { name:'GALEHOUND',    title:'the Crosswind Hound',  trait:'rings drift sideways, hard' },
  { name:'FROSTMAW',     title:'the Blizzard Maw',     trait:'rings shrink as you approach' },
  { name:'EMBERJACK',    title:'the Volcano Jack',     trait:'thermal gusts shove you upward' },
  { name:'MOTHER ASH',   title:'the Ash Mother',       trait:'ash fog hides the next ring' },
  { name:'TIDEWRAITH',   title:'the Fjord Wraith',     trait:'funnel winds double outside the ribbon' },
  { name:'THE POSTMASTER', title:'the Storm Postmaster', trait:'every trick at once — deliver anyway' },
];

// ---------------------------------------------------------------- routes (36)
// 12 zones x 3 routes. Ring counts per zone sum to exactly 240.
const RING_COUNTS = [
  [5,6,7],[5,7,7],[6,7,7],[6,7,8],[6,7,7],[6,8,8],
  [5,6,7],[6,7,8],[6,6,7],[6,7,8],[6,7,7],[6,7,8],
];
const ROUTE_NAMES = [
  ['First Post','Millbrook Run','Heron Bridge Dash'],
  ['Salt Air Post','Lighthouse Circuit','GALEHOUND Gate'],
  ['Oasis Letters','Mesa Shortcut','Caravan Express'],
  ['Pinewood Post','Mirror Lake Run','FROSTMAW Gate'],
  ['Rooftop Letters','Neon Circuit','Midnight Express'],
  ['Echo Arch Run','Crimson Bend','EMBERJACK Gate'],
  ['Terrace Letters','Cloud Pagoda Climb','Mist Falls Run'],
  ['Black Sand Post','Sulfur Circuit','MOTHER ASH Gate'],
  ['Grass Sea Post','Eagle Stone Run','Long Horizon'],
  ['Fjord Letters','Glacier Gate Run','TIDEWRAITH Gate'],
  ['Canopy Post','Temple Bells','Firefly Express'],
  ['Stormspire Climb','Thunder Gate','THE POSTMASTER'],
];
const CARGO = [
  'birthday letters','seed packets','a wedding dress','insulin, keep cold','grandma\'s quilt',
  'violin strings','exam results','a telescope lens','sourdough starter','love letters (sealed)',
  'baby photos','a chess trophy','spare lighthouse bulbs','antivenom','a bride\'s bouquet',
  'clockwork gears','honey jars','a rare orchid','mountain rescue radio','a poet\'s manuscript',
  'winter boots','a kite for the festival','star charts','a wedding ring','hot soup, somehow',
  'a baby goat (calm)','film reels','a sailor\'s compass','paint for the mural','a birthday cake',
  'antique maps','a lullaby recording','spare glider wings','the mayor\'s speech','a jar of fireflies',
  'the last letter home',
];
const ROUTE_WEATHER = [ // indices into WC.WEATHER, varied on purpose
  [0,2,3],[1,2,4],[11,0,12],[7,0,8],[9,10,9],[1,11,16],
  [3,15,5],[1,13,16],[0,4,1],[2,14,17],[15,3,9],[16,8,17],
];
WC.ROUTES = [];
for (let z = 0; z < 12; z++) {
  for (let r = 0; r < 3; r++) {
    const i = z * 3 + r;
    const boss = (r === 2 && z % 2 === 1) ? WC.BOSSES[(z - 1) / 2] : null;
    const rings = RING_COUNTS[z][r];
    WC.ROUTES.push({
      index: i, zone: z, name: ROUTE_NAMES[z][r], rings,
      from: WC.ZONES[z].landmarks[r], to: WC.ZONES[z].landmarks[(r + 1) % 4],
      cargo: CARGO[i], weather: ROUTE_WEATHER[z][r],
      par: 55 + rings * 14 + z * 3,                 // par time, seconds
      reward: 220 + i * 55 + (boss ? 900 : 0),      // base earnings
      boss, seed: 1000 + i * 7919,
    });
  }
}

// Computed proof of the title numbers (used by README/tests, shown in help).
WC.COUNTS = {
  routes: WC.ROUTES.length,
  aircraft: WC.AIRCRAFT.length,
  zones: WC.ZONES.length,
  rings: WC.ROUTES.reduce((s, r) => s + r.rings, 0),
  weather: WC.WEATHER.length,
  upgrades: WC.UPGRADES.length,
  bosses: WC.BOSSES.length,
  landmarks: WC.ZONES.reduce((s, z) => s + z.landmarks.length, 0),
};
WC.TITLE = 'WINDWARD COURIER: ride visible wind ribbons through storm rings to deliver the mail — ' +
  '36 routes, 8 aircraft, 12 terrain zones, 240 rings, 18 weather patterns, 24 upgrades, 6 storm bosses';
