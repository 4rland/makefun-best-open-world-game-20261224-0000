// Emberlight Vale — shared constants: screen, world extents, palette, tuning.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 4096;
export const WORLD_H = 3072;
export const SEED = 20261224;

export const TITLE = 'Emberlight Vale';

export const PAL = {
  sky: '#f6d7a7',
  grassA: '#5d7a44',
  grassB: '#6d8a4b',
  grassC: '#4f6c3d',
  moss: '#7f9a55',
  dry: '#a39a5c',
  sand: '#cfb37e',
  sandDark: '#a98d5c',
  rock: '#8d8a84',
  rockDark: '#625f5c',
  rockLight: '#b3aea4',
  waterDeep: '#2f5f6e',
  waterMid: '#3f7c86',
  waterShallow: '#6aa8a4',
  waterFoam: '#cfe6dc',
  road: '#c9a96e',
  roadEdge: '#8f7247',
  roadLine: '#ead9ae',
  trail: '#a98a5f',
  shadow: 'rgba(20, 26, 20, 0.30)',
  gold: '#ffc65c',
  goldHot: '#ffe6a3',
  ember: '#ff8a3c',
  emberDeep: '#c8491f',
  ink: '#1d2418',
  paper: '#f4ead2',
  paperDim: '#d9cbaa',
  accent: '#3fa7a0',
  accentDark: '#1f6d6a',
  danger: '#c4452f',
};

export const TUNE = {
  footSpeed: 198,
  footSprint: 322,
  staminaMax: 100,
  staminaDrain: 26,
  staminaRegen: 17,
  buggyAccel: 560,
  buggyBrake: 900,
  buggyMax: 560,
  buggyReverse: 190,
  buggyTurn: 2.7,
  buggyOffroad: 0.72,
  camLerp: 5.4,
  zoomFoot: 1.02,
  zoomDrive: 0.84,
  interactRadius: 78,
  discoverRadius: 360,
};

// Named places. Kind picks the prop drawing and the map glyph.
export const PLACES = [
  { id: 'cinderpost', name: 'Cinderpost', kind: 'town', x: 1780, y: 1460, r: 150 },
  { id: 'stones', name: 'The Nine Listeners', kind: 'stones', x: 1560, y: 1035, r: 120 },
  { id: 'mill', name: 'Alder Mill Ridge', kind: 'mill', x: 740, y: 780, r: 130 },
  { id: 'crag', name: 'Windward Crag', kind: 'crag', x: 3310, y: 650, r: 150 },
  { id: 'mast', name: 'Hollow Signal Mast', kind: 'mast', x: 3660, y: 1505, r: 130 },
  { id: 'bell', name: 'Bell of Tarnmere', kind: 'bell', x: 2950, y: 2330, r: 120 },
  { id: 'spire', name: 'Saltmarsh Spire', kind: 'spire', x: 1610, y: 2510, r: 120 },
];

export const BEACONS = [
  { id: 'beacon-mill', name: 'Alder Beacon', x: 720, y: 650 },
  { id: 'beacon-crag', name: 'Crag Beacon', x: 3310, y: 650 },
  { id: 'beacon-spire', name: 'Spire Beacon', x: 1610, y: 2510 },
];

export const SHARDS = [
  { id: 'shard-stones', name: 'Sun Shard', x: 1560, y: 1035 },
  { id: 'shard-mast', name: 'Sun Shard', x: 3660, y: 1505 },
  { id: 'shard-bell', name: 'Sun Shard', x: 2950, y: 2330 },
];

export const BUGGY_HOME = { x: 1400, y: 1690, angle: -0.35 };
