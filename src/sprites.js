export const PALETTE = {
  '.': null, K: '#14101f', W: '#f5ead2', G: '#e8b93e', J: '#37c8a3',
  R: '#e5484d', P: '#8e6cc8', B: '#3e7cb1', S: '#c8ccd4', D: '#2e5e4e', L: '#57a773',
};

export const SPRITES = {
  hero: [
    '..KKKK..', '.KWWWWK.', '.KWKKWK.', '..KGGK..',
    '.KJJJJK.', 'KJKJJJKJ', '.KJJJJK.', '..K..K..',
  ],
  slime: [
    '........', '..KKKK..', '.KRRRRK.', 'KRKRRKRK',
    'KRRRRRRK', 'KRRKKRRK', '.KKKKKK.', '........',
  ],
  runner: [
    '...KK...', '..KPPK..', '..KPPK..', '.KPPPPK.',
    'KPPPPPPK', '..KPPK..', '.K.K.K..', 'K..K..K.',
  ],
  tank: [
    '.KKKKKK.', 'KSSSSSSK', 'KSKSSKSK', 'KSSSSSSK',
    'KSSKKSSK', 'KSSSSSSK', 'KKKKKKKK', 'K.K..K.K',
  ],
  tree: [
    '...KK...', '..KLLK..', '.KLLLLK.', 'KLLLLLLK',
    '.KDDDDK.', '...KK...', '...KK...', '........',
  ],
  gem: [
    '........', '...KK...', '..KBBK..', '.KBBBBK.',
    '..KBBK..', '...KK...', '........', '........',
  ],
};

export function buildAtlas(scale = 4) {
  const names = Object.keys(SPRITES);
  const cell = 8 * scale;
  const canvas = document.createElement('canvas');
  canvas.width = cell * names.length;
  canvas.height = cell;
  const ctx = canvas.getContext('2d');
  const index = {};
  names.forEach((name, i) => {
    index[name] = i * cell;
    const rows = SPRITES[name];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const c = PALETTE[rows[y][x]];
      if (!c) continue;
      ctx.fillStyle = c;
      ctx.fillRect(i * cell + x * scale, y * scale, scale, scale);
    }
  });
  return { canvas, index, cell };
}
