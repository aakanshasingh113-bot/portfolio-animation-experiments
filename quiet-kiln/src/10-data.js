// Clay bodies and glazes. Colours are chosen from real reference behaviour:
// wet clay is darker and glossy, bisque is pale and dry, fired clay settles in between;
// raw glaze is a chalky powder that only shows its true colour after the kiln.
const CLAYS = [
  { id: 'stoneware', name: 'Speckled stoneware', short: 'Stoneware', wet: '#7d7262', bisque: '#d9cfbf', fired: '#cdb593', speck: .0055, speckCol: '#3b281b', grain: .085, firedRough: .82 },
  { id: 'terracotta', name: 'Terracotta', short: 'Terracotta', wet: '#6f3b27', bisque: '#d8a283', fired: '#b56a4a', speck: .0006, speckCol: '#5a2a18', grain: .075, firedRough: .86 },
  { id: 'porcelain', name: 'Porcelain', short: 'Porcelain', wet: '#a9a49a', bisque: '#ece8e1', fired: '#f1eee8', speck: 0, speckCol: '#888', grain: .035, firedRough: .62 },
];

// thin = colour where glaze breaks thin over edges; thick = where it pools.
// k = how quickly it becomes opaque, gloss = fired roughness, cc = clearcoat, react = variegation.
const GLAZES = [
  { id: 'celadon', name: 'Celadon', raw: '#b7c6b9', thin: '#b8cbbd', thick: '#5d8f7f', k: 1.25, gloss: .09, cc: 1, react: .25 },
  { id: 'tenmoku', name: 'Tenmoku', raw: '#a28b74', thin: '#9b5428', thick: '#1c130e', k: 2.2, gloss: .1, cc: 1, react: .35 },
  { id: 'shino', name: 'Shino', raw: '#f3f2ee', thin: '#e08f58', thick: '#eee3d2', k: 2.4, gloss: .48, cc: .2, react: .55 },
  { id: 'chun', name: 'Chun blue', raw: '#c3cbd6', thin: '#a9b8c6', thick: '#6f8fbf', k: 2.0, gloss: .16, cc: .85, react: .45 },
  { id: 'honey', name: 'Honey', raw: '#d6c097', thin: '#d6a35a', thick: '#7c4113', k: 1.3, gloss: .08, cc: 1, react: .2 },
  { id: 'ash', name: 'Wood ash', raw: '#b8b29a', thin: '#b5ab78', thick: '#5f6a3c', k: 1.8, gloss: .34, cc: .45, react: .8 },
  { id: 'white', name: 'Satin white', raw: '#f8f7f4', thin: '#e6ddcf', thick: '#f2eee6', k: 3.2, gloss: .32, cc: .35, react: .12 },
  { id: 'persimmon', name: 'Persimmon', raw: '#b99d8a', thin: '#c46a3a', thick: '#7d2c17', k: 2.4, gloss: .38, cc: .45, react: .4 },
];
// The fired colour of a glaze at a normal coat, for the test tiles.
function tileColor(g) { const a = toLin(g.thin), b = toLin(g.thick), c = lin3(a, b, .62); return 'rgb(' + c.map((v) => Math.round(toSRGB(v))).join(',') + ')'; }

const INVITATIONS = [
  'Today, perhaps: a small bowl for morning tea.',
  'Today, perhaps: something for a single flower.',
  'Today, perhaps: a cup that fits your hands.',
  'Today, perhaps: a little jar for keeping things.',
  'Today, perhaps: whatever the clay suggests.',
  'Today, perhaps: something lopsided, on purpose.',
  'Today, perhaps: a dish for the kitchen windowsill.',
];

function formName(p) {
  const maxR = Math.max(...p.R), top = p.R[p.R.length - 1], ratio = p.H / (2 * maxR);
  if (ratio < .28) return 'dish';
  if (p.handle) return ratio > .85 ? 'mug' : 'cup';
  if (ratio < .62) return top > maxR * .9 ? 'bowl' : 'moon jar';
  if (top < maxR * .45 && ratio > 1) return ratio > 1.6 ? 'bottle' : 'bud vase';
  if (ratio > 1.35) return 'vase';
  if (p.H < .1) return top > maxR * .85 ? 'tea bowl' : 'little jar';
  return top > maxR * .85 ? 'cup' : 'jar';
}
