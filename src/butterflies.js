import {TAU} from './config.js';
import {blend} from './draw.js';

// Butterflies live in a unit local space, wings spread along +x for the right
// side and mirrored for the left. Root of the wings is the thorax at (0, 0);
// the head sits above it and the abdomen below. Shapes are tuned to stay
// legible from a 14px thumbnail up to a full poster.

const SPECIES = {
  monarch:  {name:'Monarch',       base:'#e08a35', edge:'#22171a', spot:'#f8ead2', ink:'#3a2320', span:1.05, body:.075, border:.05},
  morpho:   {name:'Blue morpho',   base:'#4a7fe0', edge:'#121d3d', spot:'#e8f1ff', ink:'#1c2b52', span:1.14, body:.082, border:.045},
  swallow:  {name:'Swallowtail',   base:'#f0d087', edge:'#241d18', spot:'#f6f0e2', ink:'#2a231d', span:1.0,  body:.07,  border:.045, tails:true},
  peacock:  {name:'Peacock',       base:'#c0553f', edge:'#241619', spot:'#f4dfc2', ink:'#37201f', span:1.02, body:.078, border:.045},
  white:    {name:'Cabbage white', base:'#f2ecdd', edge:'#2b2723', spot:'#2b2723', ink:'#4a4439', span:.9,   body:.062, border:.035},
  luna:     {name:'Luna moth',     base:'#b9d7a6', edge:'#2a3a2b', spot:'#efe6b8', ink:'#3c4c38', span:1.08, body:.085, border:.035, tails:true, fuzzy:true},
  glass:    {name:'Glasswing',     base:'#dfeaf0', edge:'#2a2328', spot:'#f7f4ee', ink:'#3d3438', span:.95,  body:.058, border:.045, clear:true},
  painted:  {name:'Painted lady',  base:'#d77845', edge:'#2a1b1c', spot:'#f7ecd9', ink:'#3c2622', span:1.0,  body:.072, border:.04},
};

export const butterflyKinds = Object.fromEntries(Object.entries(SPECIES).map(([k, v]) => [k, v.name]));
export const butterflyList = Object.entries(SPECIES).map(([key, v]) => ({key, ...v}));

function colorsFor(kind, c, harmony = .35) {
  const S = SPECIES[kind] || SPECIES.monarch;
  const h = Math.max(0, Math.min(1, harmony));
  return {
    ...S,
    base: blend(S.base, c.petals, h * .62),
    edge: S.clear ? blend(S.edge, S.spot, .34) : blend(S.edge, c.text, h * .35),
    spot: blend(S.spot, c.accents, h * .55),
    ink: blend(S.ink, c.paper, h * .3),
  };
}

// —— wing silhouettes ————————————————————————————————————————————————
const SHAPES = {
  monarch: {
    fore: 'M0 -.08C.18 -.45 .46 -.82 .74 -.87C.95 -.91 1.07 -.68 .98 -.42C.88 -.12 .52 .04 .16 .02C.06 .01 0 -.02 0 -.08Z',
    hind: 'M0 .06C.28 .06 .62 .2 .72 .42C.82 .66 .62 .84 .4 .76C.18 .68 .04 .46 0 .22Z',
  },
  morpho: {
    fore: 'M0 -.08C.2 -.46 .5 -.86 .82 -.88C1.05 -.88 1.11 -.6 .98 -.34C.84 -.06 .46 .08 .14 .02C.05 .01 0 -.02 0 -.08Z',
    hind: 'M0 .06C.32 .08 .68 .26 .74 .54C.8 .82 .56 .9 .34 .78C.12 .66 .02 .4 0 .2Z',
  },
  swallow: {
    fore: 'M0 -.1C.2 -.45 .5 -.8 .8 -.83C1.02 -.84 1.05 -.58 .9 -.34C.72 -.08 .36 .04 .1 .0C.03 0 0 -.04 0 -.1Z',
    hind: 'M0 .05C.3 .06 .64 .22 .76 .46C.88 .7 .7 .92 .48 .86C.26 .8 .05 .52 0 .26Z',
    tail: 'M.42 .72C.47 .71 .5 .75 .51 .81C.54 .98 .56 1.14 .52 1.3C.44 1.14 .38 .96 .34 .8C.33 .75 .37 .72 .42 .72Z',
  },
  peacock: {
    fore: 'M0 -.08C.2 -.45 .46 -.8 .76 -.84C.98 -.87 1.02 -.6 .88 -.36C.72 -.08 .36 .05 .08 .01C.02 .01 0 -.02 0 -.08Z',
    hind: 'M0 .05C.3 .06 .62 .24 .68 .5C.74 .78 .5 .88 .3 .74C.1 .6 .02 .36 0 .18Z',
  },
  white: {
    fore: 'M0 -.08C.18 -.42 .42 -.74 .68 -.78C.88 -.81 .92 -.57 .78 -.35C.6 -.1 .28 .03 .04 0Z',
    hind: 'M0 .04C.24 .05 .48 .22 .52 .44C.58 .68 .38 .78 .2 .64C.05 .52 0 .28 0 .14Z',
  },
  luna: {
    fore: 'M0 -.09C.18 -.42 .44 -.77 .72 -.84C.92 -.88 .97 -.64 .81 -.42C.62 -.18 .3 .02 .04 0Z',
    hind: 'M0 .05C.26 .08 .5 .28 .52 .52C.54 .78 .38 .98 .3 1.24C.24 1.0 .1 .88 .03 .66C0 .5 0 .28 0 .14Z',
    tail: 'M.24 .5C.3 .51 .33 .56 .33 .62C.33 .84 .4 1.06 .32 1.26C.22 1.04 .16 .84 .15 .62C.15 .56 .19 .51 .24 .5Z',
  },
  glass: {
    fore: 'M0 -.08C.16 -.38 .4 -.7 .62 -.74C.8 -.78 .82 -.56 .68 -.36C.5 -.14 .24 .02 .03 0Z',
    hind: 'M0 .04C.22 .05 .42 .2 .45 .4C.5 .62 .3 .72 .16 .58C.04 .48 0 .26 0 .12Z',
  },
  painted: {
    fore: 'M0 -.08C.2 -.44 .44 -.78 .74 -.84C.95 -.88 .99 -.63 .85 -.38C.69 -.12 .36 .05 .06 .01Z',
    hind: 'M0 .05C.28 .06 .56 .22 .62 .48C.68 .76 .44 .84 .26 .7C.08 .57 .01 .32 0 .16Z',
  },
};

const spot = (b, x, y, r, col) => b.dot(x, y, r, col);
const line = (b, pts, col, w) => b.stroke(pts, col, w);

function veins(b, S, col, w) {
  line(b, [[.02, -.06], [.42, -.58], [.8, -.8]], col, w);
  line(b, [[.03, -.04], [.62, -.42]], col, w * .9);
  line(b, [[.02, .04], [.36, .42], [.56, .68]], col, w);
}

function eyespot(b, x, y, r, S, ink) {
  spot(b, x, y, r, S.edge);
  spot(b, x, y, r * .74, S.spot);
  spot(b, x, y, r * .44, ink);
  spot(b, x, y, r * .16, S.spot);
}

function pattern(b, kind, S, pi) {
  const e = S.edge, w = S.border * .7;
  if (kind === 'monarch') {
    veins(b, S, e, w);
    for (let i = 0; i < 5; i++) spot(b, .9 - i * .06, -.78 + i * .13, .026, S.spot);
    for (let i = 0; i < 4; i++) spot(b, .52 + i * .048, .64 + i * .035, .024, S.spot);
    line(b, [[.03, .04], [.34, .48]], e, w);
    line(b, [[.2, .02], [.42, .2]], e, w * .8);
  } else if (kind === 'morpho') {
    line(b, [[.05, -.08], [.66, -.66], [1.0, -.6]], S.ink, w);
    line(b, [[.06, .02], [.55, .52]], S.ink, w);
    spot(b, .7, -.64, .085, blend(S.base, S.spot, .3));
    for (let i = 0; i < 6; i++) spot(b, .99 - i * .035, -.6 + i * .13, .022, S.spot);
    for (let i = 0; i < 3; i++) spot(b, .5 + i * .045, .7 + i * .02, .02, S.spot);
  } else if (kind === 'swallow') {
    for (let i = 0; i < 4; i++) {
      const t = .18 + i * .2;
      line(b, [[.06 + t * .1, -.02 - t * .08], [.4 + t * .36, -.5 - t * .34]], e, w * 1.15);
    }
    line(b, [[.02, -.06], [.56, -.62]], e, w);
    spot(b, .3, .56, .05, e);
    spot(b, .3, .56, .026, blend(S.base, '#4f8fd0', .72));
    spot(b, .44, .66, .036, '#d97a45');
    spot(b, .52, .77, .022, S.spot);
    spot(b, .61, .84, .017, S.spot);
  } else if (kind === 'peacock') {
    eyespot(b, .6, -.53, .17, S, S.ink);
    eyespot(b, .38, .52, .15, S, S.ink);
    spot(b, .87, -.72, .026, S.spot);
    spot(b, .22, .35, .022, S.spot);
    spot(b, .68, .62, .018, S.spot);
  } else if (kind === 'white') {
    b.path('M.46 -.62C.58 -.72 .72 -.77 .8 -.78C.9 -.8 .89 -.58 .76 -.38C.72 -.46 .6 -.57 .46 -.62Z', e);
    spot(b, .58, -.5, .034, e);
    spot(b, .68, -.37, .02, e);
    spot(b, .24, .4, .015, S.spot);
  } else if (kind === 'luna') {
    line(b, [[.02, -.04], [.4, -.55], [.62, -.78]], blend(S.base, e, .35), w);
    b.path('M.28 -.5C.4 -.58 .5 -.58 .56 -.5', 'none', S.spot, .026);
    b.path('M.26 -.45C.38 -.53 .48 -.53 .54 -.45', 'none', S.spot, .018);
    line(b, [[.02, .05], [.24, .38]], blend(S.base, e, .3), w);
    b.path('M.2 .48C.28 .55 .34 .53 .38 .46', 'none', S.spot, .022);
  } else if (kind === 'glass') {
    line(b, [[.04, -.04], [.34, -.5], [.6, -.68]], e, w);
    line(b, [[.04, .02], [.24, .32]], e, w * .9);
    spot(b, .47, -.52, .015, e);
    spot(b, .14, -.24, .012, e);
  } else if (kind === 'painted') {
    spot(b, .25, -.42, .062, e);
    spot(b, .55, -.6, .046, e);
    spot(b, .74, -.72, .022, S.spot);
    spot(b, .86, -.58, .018, S.spot);
    spot(b, .2, .44, .04, e);
    spot(b, .4, .58, .022, S.spot);
    spot(b, .48, .68, .016, S.spot);
    line(b, [[.03, -.06], [.5, -.56]], e, w);
  }
}

function wings(b, kind, S, flap, p, soft) {
  const shape = SHAPES[kind] || SHAPES.monarch;
  const clear = S.clear ? .76 : 1;
  for (const side of [-1, 1]) {
    b.group(0, 0, side * flap, 1, -side * (1 - flap) * .16, 1);
    if (shape.tail) b.path(shape.tail, blend(S.base, S.edge, .25), S.edge, .022);
    b.group(0, 0, 1, 1, 0, clear);
    b.path(shape.hind, blend(S.base, S.edge, .12), S.edge, S.border * .8);
    b.path(shape.fore, S.base, S.edge, S.border);
    pattern(b, kind, S, p);
    b.end();
    b.end();
  }
  if (soft) {
    b.group(0, 0, flap * .96, .96, 0, .18);
    b.path(shape.fore, S.base);
    b.path(shape.hind, S.base);
    b.end();
  }
}

function body(b, S, kind) {
  const ink = S.edge;
  const w = S.body;
  // abdomen: a soft tapered teardrop
  b.path('M-.075 -.3C-.1 -.08-.075 .2-.04 .44C-.02 .56 0 .64 0 .68C0 .64 .02 .56 .04 .44C.075 .2 .1 -.08 .075 -.3C.05 -.4-.05 -.4-.075 -.3Z', ink);
  // thorax
  b.path('M-.1 -.34C-.14 -.14-.1 .02 0 .04C.1 .02 .14 -.14 .1 -.34C.08 -.46-.08 -.46-.1 -.34Z', blend(ink, S.base, .18));
  // head
  b.dot(0, -.47, w * .82, blend(ink, S.spot, .18));
  // abdomen banding
  if (!S.clear) for (let i = 0; i < 3; i++) b.dot(0, .16 + i * .15, w * .55, blend(ink, S.base, .22));
  if (S.fuzzy) for (let i = 0; i < 4; i++) b.dot((i - 1.5) * w * .4, -.34 + (i % 2) * .05, w * .52, blend(S.base, S.spot, .34));
  // antennae with club tips
  const wide = kind === 'luna' || kind === 'glass' ? 1.18 : 1;
  const a = [[0, -.5], [-.1 * wide, -.72], [-.21 * wide, -.9], [.1 * wide, -.72], [.21 * wide, -.9]];
  line(b, [a[0], a[1], a[2]], ink, w * .4);
  line(b, [a[0], a[3], a[4]], ink, w * .4);
  b.dot(a[2][0], a[2][1], w * .5, ink);
  b.dot(a[4][0], a[4][1], w * .5, ink);
  // front legs tucked under the head
  line(b, [[0, -.44], [-.13, -.28], [-.18, -.19]], ink, w * .28);
  line(b, [[0, -.44], [.13, -.28], [.18, -.19]], ink, w * .28);
}

/**
 * Draw one butterfly. `r` is the wing-span radius in scene units, `p` is the
 * loop phase (0..TAU) that drives the wingbeat.
 */
export function butterfly(b, x, y, r, p, c, angle = 0, kind = 'monarch', opts = {}) {
  const S = colorsFor(kind, c, opts.harmony ?? .35);
  const speed = opts.flap ?? 1;
  const beat = p * 8 * speed + (opts.offset || 0);
  const flap = .56 + .44 * Math.abs(Math.cos(beat));
  const tilt = Math.sin(beat * 2) * .06;
  const bob = Math.sin(beat) * .045;
  b.group(x, y + (opts.bob ?? 0) + bob * r, r * S.span, r * S.span, angle + tilt, opts.alpha ?? 1);
  wings(b, kind, S, flap, p, r < .012);
  body(b, S, kind);
  b.end();
}

export {TAU};
