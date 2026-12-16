// Pixel art: sprites + scenes drawn on a 192x108 canvas.
(function () {
  const W = 192, H = 108, GROUND = 92;

  // ---------- palette ----------
  const PAL = {
    h: '#3b2416', s: '#e8b48a', S: '#c08860', e: '#1a1a1a', m: '#9c4a3a',
    b: '#3f6fd8', B: '#2b4ea3', w: '#f4f4f4', j: '#34507e', J: '#22355a',
    k: '#f0f0f0', K: '#9a9a9a', p: '#c0392b', P: '#8e2a20',
    // teachers
    g: '#a8a8a8', L: '#202020', M: '#5a3a22', c: '#9fd0f0', T: '#c0392b',
    t: '#6b4b2a', n: '#6d5640', d: '#2a2a2a', r: '#7a4a28', R: '#c0394b',
    v: '#7b4fa0', q: '#2e6b6b', o: '#1e1712', G: '#3f9a52',
    // ars
    H: '#0d0d0d', f: '#8a6a52', E: '#1a1a1a', y: '#ffd23f', Y: '#c99a12',
    x: '#151515', X: '#2a2a2a', z: '#e8e8e8', l: '#7fd4ff', u: '#d9c79a', Z: '#d63a3a',
    a: '#c9ccd6', Q: '#d9b84a',
  };

  // ---------- sprite grids (all face right) ----------
  const PLAYER_TOP = [
    '......hhhh......',
    '.....hhhhhhh....',
    '....hhhhhhhhh...',
    '....hhhhsssss...',
    '....hhssssess...',
    '....hhssssssS...',
    '.....hsssssss...',
    '......sssmss....',
    '.......sss......',
    '....ppbbbbbb....',
    '...pppbbbbbbb...',
    '...pppbbbbbbb...',
    '...pppbbbbbbb...',
    '...pppbbwwbbb...',
    '...pppbbbbbbb...',
    '....ppbbbbbbb...',
    '.....jjjjjjj....',
    '.....jjjjjjj....',
  ];
  const LEGS_STAND = [
    '.....jjj.jjj....',
    '.....jjj.jjj....',
    '.....jjj.jjj....',
    '.....jjj.jjj....',
    '.....jjj.jjj....',
    '.....JJJ.JJJ....',
    '.....kkk.kkkk...',
    '.....KKK.KKKK...',
  ];
  const LEGS_WALK = [
    '....jjj..jjj....',
    '....jjj...jjj...',
    '...jjj....jjj...',
    '...jjj.....jjj..',
    '...jjj.....jjj..',
    '...JJJ.....JJJ..',
    '..kkkk.....kkkk.',
    '..KKKK.....KKKK.',
  ];

  const TEACHER_MATH = [
    '......ssssss....',
    '.....ssssssss...',
    '....gsssssssss..',
    '....ggssssssss..',
    '....ggsLLLsLLL..',
    '....ggsLeLsLeL..',
    '....gsssssssSs..',
    '.....sMMMMMMs...',
    '.....sssmmsss...',
    '......sssssss...',
    '.......ssss.....',
    '....cccccTccc...',
    '...ccccccTcccc..',
    '...ccccccTcccc..',
    '...ccccccTcccc..',
    '...cccccTTTccc..',
    '...ccccccccccc..',
    '...cccccccccc...',
    '....ttttttttt...',
    '....nnnnnnnnn...',
    '....nnnn.nnnn...',
    '....nnnn.nnnn...',
    '....nnnn.nnnn...',
    '....nnnn.nnnn...',
    '....nnnn.nnnn...',
    '....nnnn.nnnn...',
    '....dddd.ddddd..',
    '....dddd.ddddd..',
  ];
  const TEACHER_BUN = [
    '......rrr.......',
    '.....rrrrr......',
    '....rrrrrrrr....',
    '...rrrrrrrrrr...',
    '...rrrssssssr...',
    '...rrsLLLsLLL...',
    '...rrsLeLsLeL...',
    '...rrssssssss...',
    '....rsssRRsss...',
    '....r.sssssss...',
    '.......ssss.....',
    '....vvvvwwvvv...',
    '...vvvvvwwvvvv..',
    '...vvvvvwwvvvv..',
    '...vvvvvwwvvvv..',
    '...vvvvvwwvvvv..',
    '...vvvvvvvvvvv..',
    '...vvvvvvvvvv...',
    '....qqqqqqqqq...',
    '....qqqqqqqqq...',
    '...qqqqqqqqqqq..',
    '...qqqqqqqqqqq..',
    '...qqqqqqqqqqq..',
    '....ss....ss....',
    '....ss....ss....',
    '....ss....ss....',
    '...ddd...ddd....',
    '...ddd...ddd....',
  ];
  const TEACHER_BEARD = [
    '.....o.o.o......',
    '....ooooooo.....',
    '...ooooooooo....',
    '...oooooooooo...',
    '...oossssssss...',
    '...ossssssess...',
    '...osssssssSs...',
    '....oossssss....',
    '....oooommoo....',
    '.....oooooo.....',
    '.......sss......',
    '....GGGGGGGG....',
    '...GGGGGGGGGG...',
    '...GGGGGGGGGG...',
    '...GGGGGGGGGG...',
    '...GGGGGGGGGG...',
    '...GGGGGGGGGG...',
    '....GGGGGGGG....',
    '....jjjjjjjj....',
    '....jjjj.jjj....',
    '....jjjj.jjj....',
    '....jjjj.jjj....',
    '....jjjj.jjj....',
    '....jjjj.jjj....',
    '....JJJJ.JJJ....',
    '....JJJJ.JJJ....',
    '...kkkkk.kkkk...',
    '...KKKKK.KKKK...',
  ];
  // ערס: gelled fade, sunglasses, angry brows, toothpick, gold chain, tracksuit
  const ARS = [
    '......H.H.H.....',
    '.....HHHHHHH....',
    '....fHHHHHHHH...',
    '....ffsssEEEs...',
    '....ffssxxxxxx..',
    '....ffssxlxxlx..',
    '.....fsssssSss..',
    '.....sssssmmuu..',
    '......sssssm....',
    '.......sss......',
    '....xxxyyxxx....',
    '...xxxxxyxxxx...',
    '...zxxxxyxxxx...',
    '...zxxxyyyxxx...',
    '...zxxxxYxxxx...',
    '...zxxxxxxxxx...',
    '...zxxxxxxxxx...',
    '....xxxxxxxx....',
    '.....xxxxxxx....',
    '.....xzx.xzx....',
    '.....xzx.xzx....',
    '.....xzx.xzx....',
    '.....xzx.xzx....',
    '.....xzx.xzx....',
    '.....xxx.xxx....',
    '....wwww.wwww...',
    '....ZZZZ.ZZZZ...',
  ];
  // second ערס: silver tracksuit, black stripes, bleached gelled hair
  const ARS2 = ARS.map((row) => row.replace(/[xzH]/g, (c) => ({ x: 'a', z: 'x', H: 'Q' })[c]));
  const ARS_SIT = ARS.slice(0, 19).concat([
    '.....xxxxxxxxx..',
    '.....xzzzzzzxx..',
    '............xx..',
    '............xx..',
    '...........www..',
    '...........ZZZ..',
  ]);

  // ---------- arm overlays (sprite pixel coords, relative to shoulder) ----------
  const ARMS = {
    guard: (sl, sk) => [[sl, 0, 0, 3, 3], [sk, 2, -2, 2, 3], [sk, 2, -5, 3, 3]],
    punch: (sl, sk) => [[sl, 0, 0, 4, 2], [sk, 4, 0, 4, 2], [sk, 8, -1, 3, 4]],
    down: (sl, sk) => [[sl, -1, 0, 3, 5], [sk, -1, 5, 3, 2]],
    stop: (sl, sk) => [[sl, 0, 0, 3, 2], [sl, 3, 0, 2, 2], [sk, 5, -4, 2, 6], [sk, 4, -5, 1, 1], [sk, 7, -3, 1, 2]],
    crossed: (sl, sk, st) => [[sl, -7, 2, 11, 3], [st, -7, 2, 11, 1], [sk, -8, 2, 2, 2], [sk, 4, 3, 2, 2]],
    flail: (sl, sk) => [[sl, 0, -3, 2, 4], [sk, 0, -6, 2, 3]],
  };

  const CHARS = {
    player: { grid: PLAYER_TOP.concat(LEGS_STAND), walk: PLAYER_TOP.concat(LEGS_WALK), shoulder: [9, 10], sleeve: PAL.b, skin: PAL.s },
    math: { grid: TEACHER_MATH, shoulder: [9, 12], sleeve: PAL.c, skin: PAL.s },
    bun: { grid: TEACHER_BUN, shoulder: [9, 12], sleeve: PAL.v, skin: PAL.s },
    beard: { grid: TEACHER_BEARD, shoulder: [9, 12], sleeve: PAL.G, skin: PAL.s },
    ars: { grid: ARS, shoulder: [9, 11], sleeve: PAL.x, skin: PAL.s, stripe: PAL.z },
    ars2: { grid: ARS2, shoulder: [9, 11], sleeve: PAL.a, skin: PAL.s, stripe: PAL.x },
    arsSit: { grid: ARS_SIT, shoulder: [9, 11], sleeve: PAL.x, skin: PAL.s, stripe: PAL.z },
  };
  const TEACHERS = ['math', 'bun', 'beard'];

  // ---------- sprite building ----------
  const PADL = 9, PADR = 12, PADT = 7;
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  function rawSprite(ch, arm, walk) {
    const grid = walk && ch.walk ? ch.walk : ch.grid;
    const w = grid[0].length + PADL + PADR, h = grid.length + PADT + 2;
    const c = canvas(w, h), x = c.getContext('2d');
    grid.forEach((row, yy) => {
      for (let xx = 0; xx < row.length; xx++) {
        const col = PAL[row[xx]];
        if (col && row[xx] !== '.') { x.fillStyle = col; x.fillRect(xx + PADL, yy + PADT, 1, 1); }
      }
    });
    if (arm && ARMS[arm]) {
      const [sx, sy] = ch.shoulder;
      for (const [col, dx, dy, rw, rh] of ARMS[arm](ch.sleeve, ch.skin, ch.stripe || ch.sleeve)) {
        x.fillStyle = col; x.fillRect(sx + dx + PADL, sy + dy + PADT, rw, rh);
      }
    }
    return c;
  }

  function silhouette(src, color) {
    const c = canvas(src.width, src.height), x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
    return c;
  }

  function outlined(src) {
    const sil = silhouette(src, '#0b0710');
    const c = canvas(src.width, src.height), x = c.getContext('2d');
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) x.drawImage(sil, dx, dy);
    x.drawImage(src, 0, 0);
    return c;
  }

  const cache = {};
  function sprite(name, arm, walk, white) {
    const key = [name, arm, walk ? 1 : 0, white ? 1 : 0].join('|');
    if (!cache[key]) {
      const o = outlined(rawSprite(CHARS[name], arm, walk));
      cache[key] = white ? silhouette(o, '#ffffff') : o;
    }
    return cache[key];
  }

  // draws sprite with feet at (x, footY); flip = face left
  function drawChar(ctx, name, opt) {
    const { x, y = GROUND, arm, walk, flip, rot = 0, white, alpha = 1 } = opt;
    const img = sprite(name, arm, walk, white);
    const gw = CHARS[name].grid[0].length;
    const cx = PADL + gw / 2, footY = img.height - 2;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round(x), Math.round(y));
    if (rot) ctx.rotate(rot);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(img, -Math.round(cx), -footY);
    ctx.restore();
  }

  function shadow(ctx, x, w) {
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    ctx.fillRect(Math.round(x - w / 2), GROUND, w, 2);
  }

  // ---------- scenes ----------
  function rect(x, c, X, Y, w, h) { x.fillStyle = c; x.fillRect(X, Y, w, h); }

  function sky(x, w, top, mid, low) {
    const bands = [top, top, mid, mid, low];
    const bh = Math.ceil(GROUND / bands.length);
    bands.forEach((c, i) => rect(x, c, 0, i * bh, w, bh));
  }

  function block(x, X, Y, w, h, wall, win, roof) {
    rect(x, wall, X, Y, w, GROUND - Y);
    for (let yy = Y + 4; yy < GROUND - 8; yy += 8)
      for (let xx = X + 3; xx < X + w - 4; xx += 7) {
        rect(x, win, xx, yy, 4, 4);
        rect(x, 'rgba(0,0,0,.18)', xx, yy + 4, 4, 1);
      }
    if (roof) { // דוד שמש
      rect(x, '#e9e9e9', X + 4, Y - 5, 6, 4); rect(x, '#2b3f6b', X + 11, Y - 3, 7, 3);
      rect(x, '#555', X + 5, Y - 1, 1, 1); rect(x, '#555', X + 9, Y - 1, 1, 1);
    }
  }

  function palm(x, X) {
    rect(x, '#7a5a35', X, 52, 2, GROUND - 52);
    rect(x, '#2f7a3a', X - 8, 48, 18, 3); rect(x, '#2f7a3a', X - 5, 45, 12, 3);
    rect(x, '#3d9a4a', X - 10, 51, 5, 2); rect(x, '#3d9a4a', X + 7, 51, 5, 2);
  }

  function tree(x, X) {
    rect(x, '#6b4b2a', X + 5, 64, 3, GROUND - 64);
    rect(x, '#2f7a3a', X, 48, 14, 18); rect(x, '#3d9a4a', X + 2, 46, 10, 6); rect(x, '#25602d', X, 62, 14, 4);
  }

  function fence(x, w) {
    rect(x, '#2e6b4a', 0, 66, w, 2); rect(x, '#2e6b4a', 0, 88, w, 2);
    for (let xx = 0; xx < w; xx += 4) rect(x, '#3a8a5e', xx, 64, 1, 26);
  }

  function bench(x, X) {
    rect(x, '#8a5a2b', X, 75, 30, 3); rect(x, '#6b4220', X, 69, 30, 2);
    rect(x, '#444', X + 2, 78, 2, 8); rect(x, '#444', X + 26, 78, 2, 8);
  }

  // --- campus pieces (from photos of the real campus) ---
  // beige stone cladding in horizontal bands
  function stone(x, X, Y, w, h) {
    for (let yy = Y; yy < Y + h; yy += 3) rect(x, Math.floor(yy / 3) % 2 ? '#d8c39b' : '#cbb488', X, yy, w, Math.min(3, Y + h - yy));
  }
  // small brown wooden lattice window
  function lattice(x, X, Y, w, h) {
    rect(x, '#5a3a22', X, Y, w, h);
    for (let yy = Y + 1; yy < Y + h - 1; yy += 2) for (let xx = X + 1; xx < X + w - 1; xx += 2) rect(x, '#c98a52', xx, yy, 1, 1);
  }
  function plaque(x, X, Y, c) { rect(x, '#9aa3a8', X, Y, 7, 8); rect(x, c, X + 2, Y + 2, 3, 3); }
  function planterPalm(x, X) {
    rect(x, '#7a4a34', X - 6, GROUND - 4, 13, 4); rect(x, '#3d7a3a', X - 5, GROUND - 6, 11, 2);
    rect(x, '#8a7350', X, 40, 2, GROUND - 46);
    for (let i = 0; i < 6; i++) rect(x, '#8a7350', X - 1 + (i % 2) * 2, 44 + i * 7, 2, 1);
    rect(x, '#2f7a3a', X - 9, 37, 20, 3); rect(x, '#3d9a4a', X - 6, 34, 14, 3);
    rect(x, '#2f7a3a', X - 12, 40, 6, 2); rect(x, '#2f7a3a', X + 8, 40, 6, 2);
  }
  function bigTree(x, X) {
    rect(x, '#8b7a64', X + 7, 40, 4, GROUND - 40); rect(x, '#8b7a64', X + 3, 46, 4, 2);
    rect(x, '#2f6a35', X - 6, 18, 30, 24); rect(x, '#3d8a45', X - 2, 14, 22, 8); rect(x, '#25562b', X - 6, 38, 30, 4);
  }
  function signpost(x, X) {
    rect(x, '#4a2c18', X, 44, 2, GROUND - 44); rect(x, '#4a2c18', X + 22, 44, 2, GROUND - 44);
    rect(x, '#6b4225', X - 2, 34, 28, 12); rect(x, '#e9dcc0', X + 1, 37, 22, 1); rect(x, '#e9dcc0', X + 4, 41, 16, 1);
    for (let i = 0; i < 4; i++) {
      const yy = 50 + i * 7;
      rect(x, '#6b4225', X - 4, yy, 13, 5); rect(x, '#6b4225', X - 6, yy + 1, 2, 3); rect(x, '#e9dcc0', X - 2, yy + 2, 8, 1);
      rect(x, '#6b4225', X + 15, yy, 13, 5); rect(x, '#6b4225', X + 28, yy + 1, 2, 3); rect(x, '#e9dcc0', X + 17, yy + 2, 8, 1);
    }
  }
  function israeliFlag(x, X, Y, h) {
    rect(x, '#f4f4f4', X, Y, 9, h); rect(x, '#2a4fc0', X + 1, Y, 1, h); rect(x, '#2a4fc0', X + 7, Y, 1, h);
    const sy = Y + Math.floor(h / 2) - 2;
    rect(x, '#2a4fc0', X + 3, sy, 3, 1); rect(x, '#2a4fc0', X + 4, sy - 1, 1, 5); rect(x, '#2a4fc0', X + 3, sy + 2, 3, 1);
  }
  function boulder(x, X, w) { rect(x, '#d9d1bd', X, GROUND - 6, w, 6); rect(x, '#efe9d9', X + 1, GROUND - 6, w - 3, 2); rect(x, '#b9b09a', X, GROUND - 1, w, 1); }
  function picnic(x, X) { rect(x, '#7a5532', X, 74, 22, 2); rect(x, '#7a5532', X - 3, 79, 28, 2); rect(x, '#5a3a22', X + 2, 76, 2, 10); rect(x, '#5a3a22', X + 18, 76, 2, 10); }
  function statue(x, X) {
    // two seated bronze figures reading, on a concrete pedestal
    rect(x, '#a9a59a', X - 2, 76, 30, 10); rect(x, '#8f8b80', X - 2, 85, 30, 1); rect(x, '#d8d4c4', X + 10, 79, 6, 3);
    for (const dx of [2, 15]) {
      rect(x, '#56604f', X + dx, 58, 10, 18); rect(x, '#6c7864', X + dx + 2, 50, 6, 7);
      rect(x, '#56604f', X + dx + 1, 64, 9, 3); rect(x, '#8a9480', X + dx + 3, 63, 5, 2);
      rect(x, '#4a5444', X + dx + 1, 70, 3, 6); rect(x, '#4a5444', X + dx + 7, 70, 3, 6);
    }
  }

  function streetTree(x, X) {
    rect(x, '#c9c2b4', X + 4, 34, 2, GROUND - 34); rect(x, '#a8a090', X + 5, 34, 1, GROUND - 34);
    rect(x, '#3f7a3a', X - 6, 20, 22, 16); rect(x, '#4f9a45', X - 3, 16, 16, 6); rect(x, '#336a30', X - 6, 34, 22, 3);
  }
  // vertical bar fence with bent tops (the street fence / the gate fence)
  function barFence(x, w, c, d, from = 0) {
    rect(x, d, from, 64, w - from, 1); rect(x, d, from, 86, w - from, 1);
    for (let X = from; X < w; X += 3) { rect(x, c, X, 60, 1, 30); if ((X / 3) % 2) rect(x, c, X + 1, 59, 1, 1); }
  }
  function juniper(x, X) { rect(x, '#3d6b45', X, 82, 9, 8); rect(x, '#4e8256', X + 1, 80, 7, 3); rect(x, '#2f5536', X, 88, 9, 2); }
  function slowSign(x, X) { rect(x, '#666', X + 4, 66, 1, 24); rect(x, '#e6c35a', X, 58, 9, 10); rect(x, '#3a2a10', X + 2, 60, 5, 1); rect(x, '#3a2a10', X + 1, 63, 7, 1); rect(x, '#3a2a10', X + 2, 66, 5, 1); }
  function mirror(x, X) { rect(x, '#777', X, 56, 1, 34); rect(x, '#e8752a', X - 5, 48, 11, 11); rect(x, '#bfc6cc', X - 4, 49, 9, 9); rect(x, '#e8eef2', X - 3, 50, 3, 3); }
  function car(x, X, Y, c) {
    rect(x, c, X, Y + 2, 20, 5); rect(x, c, X + 4, Y - 1, 11, 4); rect(x, '#9fc3dc', X + 5, Y, 9, 2);
    rect(x, '#1a1a1a', X + 3, Y + 6, 4, 2); rect(x, '#1a1a1a', X + 14, Y + 6, 4, 2);
  }
  // pale limestone blocks (gate wall, booth base)
  function limestone(x, X, Y, w, h) {
    rect(x, '#e4dbc6', X, Y, w, h);
    for (let yy = Y + 4; yy < Y + h; yy += 5) {
      rect(x, '#cfc5ad', X, yy, w, 1);
      for (let xx = X + ((yy / 5) % 2 ? 3 : 7); xx < X + w; xx += 9) rect(x, '#cfc5ad', xx, yy - 4, 1, 4);
    }
    rect(x, '#f0e9d8', X, Y, w, 1);
  }
  // blue square-lattice gate leaf
  function lattice2(x, X, Y, w, h) {
    rect(x, '#2f5a8f', X, Y, w, h); rect(x, '#3f6fa8', X + 1, Y + 1, w - 2, h - 2);
    for (let yy = Y + 2; yy < Y + h - 2; yy += 3) for (let xx = X + 2; xx < X + w - 2; xx += 3) rect(x, '#9cb3c8', xx, yy, 2, 2);
  }
  // square spiral, the pattern on the blue car gate
  function meander(x, X, Y) {
    const c = '#3f6fa8';
    rect(x, c, X, Y, 10, 1); rect(x, c, X + 9, Y, 1, 10); rect(x, c, X, Y + 9, 10, 1); rect(x, c, X, Y + 2, 1, 8);
    rect(x, c, X, Y + 2, 7, 1); rect(x, c, X + 6, Y + 2, 1, 5); rect(x, c, X + 3, Y + 6, 4, 1); rect(x, c, X + 3, Y + 4, 1, 3);
  }
  // one loop of the green wavy pedestrian railing
  function greenLoop(x, X, top) {
    const c = '#2f6b4e', d = '#22503a';
    rect(x, c, X + 1, top, 10, 1); rect(x, c, X, top + 1, 1, GROUND - top - 1); rect(x, c, X + 11, top + 1, 1, GROUND - top - 1);
    rect(x, d, X, GROUND - 1, 1, 1); rect(x, d, X + 11, GROUND - 1, 1, 1);
  }
  function tallPalm(x, X) {
    rect(x, '#8a7350', X, 30, 2, GROUND - 30);
    for (let i = 0; i < 8; i++) rect(x, '#6f5c3e', X + (i % 2), 34 + i * 6, 1, 1);
    rect(x, '#5f8a35', X - 12, 26, 26, 3); rect(x, '#7aa83f', X - 8, 22, 18, 4); rect(x, '#5f8a35', X - 3, 19, 8, 3);
    rect(x, '#4f7a2d', X - 16, 29, 6, 2); rect(x, '#4f7a2d', X + 12, 29, 6, 2); rect(x, '#4f7a2d', X - 18, 31, 3, 2); rect(x, '#4f7a2d', X + 17, 31, 3, 2);
  }
  function woodBench(x, X) { rect(x, '#b07a45', X, 80, 26, 2); rect(x, '#b07a45', X, 74, 26, 2); rect(x, '#8a5a30', X + 2, 82, 2, 10); rect(x, '#8a5a30', X + 22, 82, 2, 10); rect(x, '#8a5a30', X + 2, 74, 1, 8); rect(x, '#8a5a30', X + 23, 74, 1, 8); }

  const SCENES = {
    // bus stop by the mall, highway noise wall behind
    bus(x, w) {
      sky(x, w, '#7fb8ee', '#a8d2f5', '#f5d9a8');
      rect(x, '#ffe59a', 150, 10, 10, 10);
      rect(x, '#bdb5a3', 0, 52, w, 14); for (let X = 0; X < w; X += 8) rect(x, '#a9a190', X, 52, 1, 14);
      // mall
      rect(x, '#e8dcc2', 150, 40, 140, GROUND - 40); rect(x, '#c9b994', 150, 38, 140, 3);
      for (let X = 156; X < 284; X += 18) { rect(x, '#5f86a8', X, 62, 14, 24); rect(x, '#8fb3cf', X + 1, 63, 5, 22); }
      rect(x, '#2f5fa8', 176, 44, 50, 10); rect(x, '#f2f2f2', 182, 47, 38, 1); rect(x, '#f2f2f2', 182, 50, 26, 1);
      rect(x, '#e8772a', 240, 45, 30, 8); rect(x, '#ffd23f', 244, 47, 6, 4);
      palm(x, 116); palm(x, 330);
      // bus stop
      rect(x, '#555', 40, 58, 2, 34); rect(x, '#555', 78, 58, 2, 34);
      rect(x, '#3b6fb6', 36, 54, 48, 5); rect(x, 'rgba(180,220,255,.45)', 42, 60, 36, 22);
      rect(x, '#8a5a2b', 44, 82, 32, 3);
      rect(x, '#444', 92, 50, 2, 42); rect(x, '#f2c230', 88, 44, 10, 8); rect(x, '#222', 90, 46, 6, 1); rect(x, '#222', 90, 49, 6, 1);
    },
    // דרך הדורות: tree-lined street, light-gray bar fence, junipers, SLOW sign, traffic mirror
    street(x, w) {
      sky(x, w, '#7fb8ee', '#a8d2f5', '#e9eef2');
      // campus buildings behind the fence: low stone block with dark-blue window grilles, white block above
      rect(x, '#f0eee8', 120, 30, 120, 22); rect(x, '#d9d6cc', 120, 30, 120, 2);
      stone(x, 0, 46, w, GROUND - 46);
      for (let X = 8; X < w; X += 14) { rect(x, '#25406e', X, 54, 8, 8); for (let i = 1; i < 8; i += 2) rect(x, '#3d5f96', X + i, 54, 1, 8); }
      for (const X of [10, 70, 150, 230, 300, 360]) streetTree(x, X);
      palm(x, 110); palm(x, 270);
      rect(x, '#5f8f4a', 0, 76, w, GROUND - 76);
      barFence(x, w, '#c7ccd1', '#9aa1a8');
      for (let X = 0; X < w; X += 9) juniper(x, X);
      slowSign(x, 200); mirror(x, 40);
    },
    // the main gate, from Street View: sports hall behind a gray bar fence, limestone wall with the
    // blue school-name lettering, blue lattice gate, rounded guard booth with blue window
    // frames under a flat roof, flag, blue meander car gate with the parking lot, green wavy railings
    gate(x, w) {
      sky(x, w, '#9cc2e6', '#c3d8ec', '#e3e9ee');
      // back: trees, sports hall (left), glass office block (right), lamp poles
      bigTree(x, -8); bigTree(x, 232); bigTree(x, 350);
      rect(x, '#b9c2ca', 8, 46, 118, 28); rect(x, '#eef0f0', 8, 42, 118, 6); rect(x, '#3a4a5a', 18, 44, 96, 2);
      for (let X = 30; X < 110; X += 3) rect(x, '#2f8a8a', X, 38, 2, 1);
      rect(x, '#4f8a5a', 70, 66, 40, 8); rect(x, '#3a6fb0', 84, 66, 8, 8); rect(x, '#e8e8e8', 14, 66, 22, 6);
      rect(x, '#c9c2b4', 300, 34, 84, 40); rect(x, '#7a8a96', 300, 34, 84, 3);
      for (let X = 318; X < 384; X += 6) for (let Y = 40; Y < 72; Y += 6) { rect(x, '#5f86a8', X, Y, 5, 5); rect(x, '#9fc3dc', X, Y, 2, 2); }
      for (const X of [150, 280]) { rect(x, '#9aa1a8', X, 26, 1, GROUND - 26); rect(x, '#9aa1a8', X - 2, 26, 5, 1); }
      tallPalm(x, 168);
      // parking lot behind the car gate
      rect(x, '#8e8e8c', 216, 74, 168, 18);
      for (const [X, c] of [[212, '#e8e8e8'], [232, '#c9ccd6'], [252, '#f0f0f0'], [272, '#8a2a2a'], [292, '#d0d0d0']]) car(x, X, 70, c);
      car(x, 226, 78, '#b8bcc4');
      rect(x, '#e8752a', 244, 84, 3, 6); rect(x, '#f2f2f2', 244, 86, 3, 1);
      // left: gray bar fence with the no-parking sign
      barFence(x, 104, '#c3c8cc', '#9aa1a8');
      rect(x, '#e6c35a', 30, 74, 12, 7); rect(x, '#2b4f8f', 31, 75, 3, 3); rect(x, '#d63a3a', 31, 75, 3, 1); rect(x, '#3a2a10', 35, 76, 6, 1); rect(x, '#3a2a10', 35, 78, 5, 1);
      // limestone wall with the blue lettering + bird
      limestone(x, 100, 64, 44, GROUND - 64); limestone(x, 140, 58, 6, GROUND - 58);
      rect(x, '#3f6fa8', 106, 67, 4, 1); rect(x, '#3f6fa8', 109, 66, 4, 1); rect(x, '#3f6fa8', 112, 67, 3, 1);
      for (let X = 108; X < 136; X += 2) { rect(x, '#3f6fa8', X, 72, 1, 2); if (X < 132) rect(x, '#3f6fa8', X + 1, 77, 1, 2); }
      // guest parking sign on a pole
      rect(x, '#8a8f94', 129, 52, 1, GROUND - 52); rect(x, '#e9d27a', 122, 50, 15, 13); rect(x, '#b89a3a', 122, 62, 15, 1);
      for (let Y = 52; Y < 61; Y += 2) rect(x, '#5a4a20', 124, Y, 11, 1);
      // blue lattice pedestrian gate
      lattice2(x, 146, 60, 12, GROUND - 60); lattice2(x, 159, 60, 12, GROUND - 60);
      rect(x, '#2f5a8f', 146, 59, 26, 2); rect(x, '#2f5a8f', 158, 60, 1, GROUND - 60);
      rect(x, '#e8e8e8', 160, 70, 5, 6); rect(x, '#e6c35a', 151, 66, 4, 3);
      // guard booth: flat roof slab, blue-framed glass band, stone base, rounded front corner
      rect(x, '#cfc6b0', 144, 54, 74, 3); rect(x, '#efe8d6', 142, 50, 78, 4); rect(x, '#bfb6a0', 142, 53, 78, 1);
      rect(x, '#2a2a2a', 152, 57, 5, 3); rect(x, '#9aa1a8', 154, 56, 1, 1);
      rect(x, '#3f6fa8', 172, 57, 40, 19);
      for (let X = 173; X < 211; X += 6) for (const Y of [58, 67]) { rect(x, '#56697a', X, Y, 5, 8); rect(x, '#8aa4b8', X, Y, 2, 2); }
      limestone(x, 172, 76, 40, GROUND - 76); rect(x, '#e3e9ee', 172, 57, 1, 2);
      limestone(x, 212, 54, 6, GROUND - 54);
      // flag on the booth roof
      rect(x, '#9aa1a8', 214, 24, 1, 26);
      rect(x, '#f4f4f4', 196, 25, 18, 13); rect(x, '#2a4fc0', 196, 26, 18, 2); rect(x, '#2a4fc0', 196, 35, 18, 2);
      for (const [dx, dy, ww] of [[2, 0, 1], [0, 1, 5], [1, 2, 1], [3, 2, 1], [0, 3, 5], [2, 4, 1]]) rect(x, '#2a4fc0', 203 + dx, 29 + dy, ww, 1);
      // blue meander car gate on a low stone base, then the solid blue fence
      limestone(x, 218, 84, 46, GROUND - 84);
      rect(x, '#3f6fa8', 218, 64, 2, 20); rect(x, '#3f6fa8', 262, 60, 3, GROUND - 60); rect(x, '#3f6fa8', 218, 64, 46, 1);
      for (let X = 222; X < 260; X += 12) meander(x, X, 68);
      rect(x, '#4a78b0', 265, 64, w - 265, GROUND - 64); rect(x, '#2f5a8f', 265, 64, w - 265, 1);
      for (let X = 266; X < w; X += 3) for (let Y = 67; Y < GROUND - 2; Y += 3) rect(x, '#6f98c8', X, Y, 1, 1);
      for (let X = 290; X < w; X += 30) rect(x, '#2f5a8f', X, 64, 1, GROUND - 64);
      // green wavy railings in front of the gate
      for (let X = 104; X < 262; X += 13) { const t = (X / 13) % 2 ? 80 : 83; greenLoop(x, X, t); }
      bench(x, 4);
    },
    // entrance plaza: stone building, white arcade, lattice windows, palms, wooden signpost
    plaza(x, w) {
      sky(x, w, '#7fb8ee', '#a8d2f5', '#f5e1b8');
      stone(x, 0, 22, w, GROUND - 22);
      for (let X = 6; X < w; X += 16) lattice(x, X, 28, 8, 7);
      rect(x, '#f1efe8', 0, 44, w, GROUND - 44);
      for (let X = 4; X < w; X += 28) {
        rect(x, '#e3ded0', X, 50, 6, GROUND - 50); rect(x, '#d9d2c0', X - 1, GROUND - 10, 8, 10); rect(x, '#c4bca8', X - 1, GROUND - 6, 8, 1);
        lattice(x, X + 12, 60, 8, 10);
      }
      plaque(x, 64, 48, '#d63a3a'); plaque(x, 92, 48, '#3d9a4a'); plaque(x, 236, 48, '#2a4fc0');
      rect(x, '#f7f7f7', 140, 46, 40, 10); rect(x, '#2a4fc0', 146, 49, 10, 1); rect(x, '#555', 160, 52, 16, 1);
      planterPalm(x, 120); planterPalm(x, 200); planterPalm(x, 300);
      signpost(x, 236);
    },
    // the lawn with the statue, boulders and picnic tables
    lawn(x, w) {
      sky(x, w, '#7fb8ee', '#a8d2f5', '#cfe6f5');
      rect(x, '#eeebe3', 0, 30, w, GROUND - 30); rect(x, '#d9d4c6', 0, 30, w, 2);
      for (let X = 4; X < w; X += 14) { rect(x, '#6b4a2a', X, 38, 8, 9); rect(x, '#6b4a2a', X, 56, 8, 9); }
      // metal staircase
      for (let i = 0; i < 12; i++) rect(x, '#8a8f96', 300 + i * 3, 74 - i * 3, 4, 1);
      rect(x, '#b6bcc4', 300, 62, 36, 1);
      bigTree(x, 20); bigTree(x, 140); bigTree(x, 270);
      rect(x, '#4f9a3f', 0, 80, w, GROUND - 80); rect(x, '#62b04f', 0, 80, w, 1);
      statue(x, 52); picnic(x, 200); picnic(x, 236);
      for (let X = 0; X < w; X += 13) boulder(x, X, 11 + (X % 3));
    },
    // main door: stone portal, blue canopy, hanging flags, red LED sign
    door(x, w) {
      sky(x, w, '#7fb8ee', '#a8d2f5', '#cfe6f5');
      stone(x, 0, 14, w, GROUND - 14);
      for (let X = 64; X < w + 64; X += 192) {
        rect(x, '#b9a378', X + 62, 30, 68, GROUND - 30); stone(x, X + 64, 32, 64, GROUND - 32);
        rect(x, '#3b2a20', X + 76, 46, 40, GROUND - 46);
        rect(x, '#3a7bc8', X + 72, 42, 48, 2); rect(x, '#3a7bc8', X + 74, 44, 1, 6); rect(x, '#3a7bc8', X + 117, 44, 1, 6);
        rect(x, '#2b4f8f', X + 80, 62, 14, GROUND - 62); rect(x, '#2b4f8f', X + 98, 62, 14, GROUND - 62);
        rect(x, '#8fb3cf', X + 82, 64, 10, GROUND - 66); rect(x, '#8fb3cf', X + 100, 64, 10, GROUND - 66);
        rect(x, '#111', X + 88, 51, 16, 5); for (let i = 0; i < 6; i++) rect(x, '#ff3b30', X + 89 + i * 2, 53, 1, 1);
        israeliFlag(x, X + 64, 18, 66); israeliFlag(x, X + 119, 18, 66);
        rect(x, '#a8ddf0', X + 140, 50, 18, 16); for (let i = 0; i < 4; i++) rect(x, '#2a4f6a', X + 142, 53 + i * 3, 12, 1);
        rect(x, '#2f7a3a', X + 40, 64, 18, GROUND - 64); rect(x, '#3d9a4a', X + 44, 58, 10, 8);
        rect(x, '#2f7a3a', X + 160, 66, 20, GROUND - 66);
      }
    },
    // lobby: white curved walls, tall glass-block wall, blue louvers, teal column, wooden benches
    lobby(x, w) {
      rect(x, '#f4f2ec', 0, 0, w, GROUND); rect(x, '#e2ddd0', 0, 0, w, 6);
      for (let X = 0; X < w; X += 192) {
        for (let yy = 8; yy < 52; yy += 4) for (let xx = X + 96; xx < X + 176; xx += 4) { rect(x, '#bfdde4', xx, yy, 3, 3); rect(x, '#e8f6f8', xx, yy, 1, 1); }
        rect(x, '#e7e3d8', X + 92, 52, 88, 4); rect(x, '#d3cebf', X + 92, 56, 88, 1);
        for (const dx of [20, 52]) { rect(x, '#fbfaf6', X + dx, 14, 18, 14); for (let i = 0; i < 4; i++) rect(x, '#2a4f8f', X + dx + 1, 16 + i * 3, 16, 1); }
        rect(x, '#2f8a99', X + 80, 8, 6, GROUND - 8); rect(x, '#3aa3b3', X + 80, 8, 2, GROUND - 8);
        rect(x, '#e3d9c4', X, 58, 80, GROUND - 58);
        rect(x, '#7a4a28', X + 10, 60, 14, GROUND - 60); rect(x, '#7a4a28', X + 50, 60, 14, GROUND - 60);
        rect(x, '#e6c44a', X + 21, 76, 1, 2); rect(x, '#e6c44a', X + 61, 76, 1, 2);
        woodBench(x, X + 120); woodBench(x, X + 30);
        rect(x, '#2a4f8f', X + 140, 62, 30, 18); rect(x, '#d9e6f2', X + 142, 64, 26, 14);
      }
    },
    // corridor: white walls, cream tile wainscot, row of framed pictures, fluorescent lights
    hall(x, w) {
      rect(x, '#e9e8e2', 0, 0, w, 8); for (let X = 6; X < w; X += 32) rect(x, '#fffdf2', X, 3, 16, 2);
      rect(x, '#f6f5f0', 0, 8, w, GROUND - 8);
      rect(x, '#e6dcc4', 0, 60, w, GROUND - 60);
      for (let X = 0; X < w; X += 6) rect(x, '#d6cbb0', X, 60, 1, GROUND - 60);
      for (let yy = 66; yy < GROUND; yy += 6) rect(x, '#d6cbb0', 0, yy, w, 1);
      rect(x, '#c9bea2', 0, 59, w, 1);
      const pics = ['#d65a4a', '#4a8ad6', '#e8c04a', '#5aa86a', '#9a6ad6'];
      for (let X = 8, i = 0; X < w; X += 22, i++) { rect(x, '#8a6a42', X, 30, 14, 18); rect(x, '#f3efe4', X + 1, 31, 12, 16); rect(x, pics[i % 5], X + 3, 34, 8, 8); }
      for (let X = 0; X < w; X += 128) { rect(x, '#23407a', X + 100, 18, 20, 26); rect(x, '#bfe0f2', X + 102, 20, 16, 22); rect(x, '#23407a', X + 109, 20, 2, 22); }
      woodBench(x, 60); woodBench(x, 250);
    },
    // teachers' room: light-blue walls, dark-blue window frames, glass-block wall, tables
    teachers(x, w) {
      rect(x, '#e9edf0', 0, 0, w, 8); for (let X = 10; X < w; X += 40) rect(x, '#fffdf2', X, 3, 18, 2);
      rect(x, '#a9c8e6', 0, 8, w, GROUND - 8);
      for (let X = 10; X < w; X += 96) {
        // windows with lattice outside
        for (const dx of [0, 22]) {
          rect(x, '#23407a', X + dx, 18, 18, 34); rect(x, '#d9c39a', X + dx + 2, 20, 14, 30);
          for (let yy = 22; yy < 50; yy += 3) for (let xx = X + dx + 3; xx < X + dx + 16; xx += 3) rect(x, '#b98a5a', xx, yy, 2, 2);
          rect(x, '#23407a', X + dx + 8, 20, 2, 30);
        }
        // glass-block column
        for (let yy = 14; yy < GROUND; yy += 4) for (let xx = X + 50; xx < X + 66; xx += 4) { rect(x, '#cfe8ea', xx, yy, 3, 3); rect(x, '#eef8f8', xx, yy, 1, 1); }
        // classroom door
        rect(x, '#23407a', X + 72, 40, 18, GROUND - 40); rect(x, '#8a5a35', X + 74, 42, 14, GROUND - 42); rect(x, '#e6c44a', X + 85, 66, 2, 2);
        // tables (blue + wood) with maroon chairs, kitchenette
        rect(x, '#3f5fc8', X + 4, 74, 22, 2); rect(x, '#333', X + 6, 76, 1, 16); rect(x, '#333', X + 23, 76, 1, 16);
        rect(x, '#c99a5a', X + 28, 74, 18, 2); rect(x, '#333', X + 30, 76, 1, 16); rect(x, '#333', X + 43, 76, 1, 16);
        for (const cx of [X + 2, X + 26, X + 46]) { rect(x, '#6b2a35', cx, 72, 2, 8); rect(x, '#6b2a35', cx, 80, 5, 2); rect(x, '#333', cx + 1, 82, 1, 10); }
        rect(x, '#f2efe6', X + 6, 56, 26, 2);
      }
    },
    office(x, w) {
      rect(x, '#8a5a35', 0, 0, w, GROUND); rect(x, '#9c6a40', 0, 0, w, 56); rect(x, '#6b4220', 0, 56, w, 2);
      for (let X = 0; X < w; X += 12) rect(x, '#7b4f2d', X, 58, 1, GROUND - 58);
      rect(x, '#f2e6c8', 20, 14, 36, 30); rect(x, '#8fd0ff', 22, 16, 32, 26); rect(x, '#f2e6c8', 37, 16, 2, 26);
      rect(x, '#ccc', 100, 10, 1, 50); israeliFlag(x, 101, 12, 26);
      rect(x, '#5a341a', 140, 70, 46, 4); rect(x, '#4a2a14', 142, 74, 42, 18); rect(x, '#d8d8d8', 150, 64, 12, 6); rect(x, '#333', 156, 60, 1, 4);
      rect(x, '#b05a3a', 70, 82, 8, 10); rect(x, '#3d9a4a', 68, 72, 12, 10);
    },
  };

  // ground: [base, line, curb, style]
  const GROUNDS = {
    bus: ['#b8b0a0', '#a59d8c', true, 'tiles'],
    street: ['#6e7176', '#5f6267', true, 'asphalt'],
    gate: ['#a3a09a', '#8c8982', true, 'pavers'],
    plaza: ['#a8553e', '#8f4532', false, 'brick'],
    lawn: ['#7d7f84', '#efe6cf', false, 'paving'],
    door: ['#5d5f63', '#f0f0f0', false, 'stripes'],
    lobby: ['#e8e2d2', '#c9c1ad', false, 'terrazzo'],
    hall: ['#eae6da', '#cfc8b4', false, 'terrazzo'],
    teachers: ['#e8e2d2', '#c9c1ad', false, 'terrazzo'],
    office: ['#8a2f2f', '#7a2828', false, 'tiles'],
  };

  const LAYER_W = 384;
  const layers = {};
  function layer(scene) {
    if (!layers[scene]) {
      const c = canvas(LAYER_W, H); (SCENES[scene] || SCENES.bus)(c.getContext('2d'), LAYER_W); layers[scene] = c;
    }
    return layers[scene];
  }

  // every area starts at its own "entrance view": the backdrop offset counts from when the scene began
  let lastScene = null, sceneBase = 0;
  function layerOff(scene, scroll) {
    if (scene !== lastScene) { lastScene = scene; sceneBase = scroll; }
    return ((Math.floor((scroll - sceneBase) * 0.5) % LAYER_W) + LAYER_W) % LAYER_W;
  }

  function drawBackground(ctx, scene, scroll) {
    const l = layer(scene);
    const off = layerOff(scene, scroll);
    ctx.drawImage(l, -off, 0); ctx.drawImage(l, LAYER_W - off, 0);
    const [a, b, curb, style] = GROUNDS[scene] || GROUNDS.bus;
    const s = Math.floor(scroll);
    rect(ctx, a, 0, GROUND, W, H - GROUND);
    if (style === 'brick') {
      for (let yy = GROUND; yy < H; yy += 3) for (let X = -(s % 8) + (Math.floor((yy - GROUND) / 3) % 2) * 4 - 4; X < W; X += 8) rect(ctx, b, X, yy, 1, 3);
      for (let yy = GROUND + 2; yy < H; yy += 3) rect(ctx, b, 0, yy, W, 1);
      for (let X = -(s % 48); X < W; X += 48) rect(ctx, '#7d7f84', X, GROUND, 14, H - GROUND);
    } else if (style === 'asphalt') {
      rect(ctx, '#d9d4c6', 0, GROUND, W, 3);
      for (let X = -(s % 40); X < W; X += 40) rect(ctx, '#e8e8e8', X, GROUND + 9, 16, 1);
      for (let X = -(s % 7); X < W; X += 7) rect(ctx, b, X + 3, GROUND + 5 + (X & 3), 1, 1);
    } else if (style === 'paving') {
      // gray + brick-red pavers with cream stripes in nested squares (the campus paths)
      rect(ctx, b, 0, GROUND + 1, W, 1); rect(ctx, b, 0, GROUND + 14, W, 1);
      for (let X = -(s % 48); X < W; X += 48) {
        rect(ctx, '#9a5546', X + 8, GROUND + 4, 32, 8); rect(ctx, '#7d7f84', X + 14, GROUND + 6, 20, 4); rect(ctx, '#9a5546', X + 20, GROUND + 7, 8, 2);
        rect(ctx, b, X + 8, GROUND + 4, 32, 1); rect(ctx, b, X + 8, GROUND + 11, 32, 1); rect(ctx, b, X + 8, GROUND + 4, 1, 8); rect(ctx, b, X + 39, GROUND + 4, 1, 8);
        rect(ctx, b, X + 23, GROUND, 2, 4); rect(ctx, b, X + 23, GROUND + 12, 2, 3);
      }
    } else if (style === 'pavers') {
      // gray interlocking bricks in a herringbone-ish pattern, with a white parking line
      for (let yy = GROUND; yy < H - 3; yy += 4) {
        const o = (Math.floor((yy - GROUND) / 4) % 2) * 3;
        for (let X = -(s % 6) + o - 6; X < W; X += 6) { rect(ctx, b, X, yy, 1, 4); rect(ctx, b, X + 1, yy + 3, 3, 1); }
      }
      for (let X = -(s % 96); X < W; X += 96) rect(ctx, '#e8e6e0', X + 40, GROUND, 2, H - GROUND - 3);
    } else if (style === 'stripes') {
      rect(ctx, b, 0, GROUND + 5, W, 1);
      for (let X = -(s % 32); X < W; X += 32) { rect(ctx, b, X, GROUND, 1, H - GROUND); rect(ctx, '#4f5155', X + 10, GROUND + 8, 12, 6); rect(ctx, b, X + 9, GROUND + 7, 14, 1); rect(ctx, b, X + 9, GROUND + 14, 14, 1); }
    } else if (style === 'terrazzo') {
      for (let X = -(s % 16); X < W; X += 16) { rect(ctx, b, X, GROUND, 1, H - GROUND); rect(ctx, '#b9b19c', X + 3, GROUND + 3, 1, 1); rect(ctx, '#9a927e', X + 9, GROUND + 9, 1, 1); rect(ctx, '#b9b19c', X + 12, GROUND + 5, 1, 1); rect(ctx, '#a99f88', X + 6, GROUND + 13, 1, 1); }
      rect(ctx, b, 0, GROUND + 8, W, 1);
    } else {
      for (let X = -(s % 16); X < W; X += 16) { rect(ctx, b, X, GROUND, 1, H - GROUND); rect(ctx, b, X + 8, GROUND + 8, 1, H - GROUND - 8); }
      rect(ctx, b, 0, GROUND + 7, W, 1);
    }
    if (curb) for (let X = -(s % 12); X < W; X += 12) { rect(ctx, '#d63a3a', X, H - 3, 6, 3); rect(ctx, '#f2f2f2', X + 6, H - 3, 6, 3); }
  }

  // ---------- particles ----------
  let parts = [];
  function burst(px, py, power) {
    const n = 6 + power * 5;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI - Math.PI / 2;
      const sp = 20 + Math.random() * (30 + power * 25);
      parts.push({ x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20, life: 0.5 + Math.random() * 0.4, kind: 'spark', c: ['#ffd23f', '#ff8a3d', '#fff'][i % 3] });
    }
    for (let i = 0; i < Math.max(0, power - 1) * 2; i++) {
      parts.push({ x: px, y: py - 4, vx: 10 + Math.random() * 40, vy: -40 - Math.random() * 30, life: 1.4, kind: 'paper', c: '#fdfdf5', r: Math.random() * 6 });
    }
  }
  function dust(px) {
    for (let i = 0; i < 4; i++) parts.push({ x: px, y: GROUND - 1, vx: -10 - Math.random() * 15, vy: -5 - Math.random() * 6, life: 0.4, kind: 'dust', c: '#d9cfb8' });
  }
  function updateParts(dt) {
    for (const p of parts) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += (p.kind === 'paper' ? 40 : 140) * dt;
      if (p.kind === 'paper') { p.vx *= 0.98; p.r += dt * 8; }
    }
    parts = parts.filter((p) => p.life > 0 && p.y < H + 4);
  }
  function drawParts(ctx) {
    for (const p of parts) {
      ctx.fillStyle = p.c;
      if (p.kind === 'paper') {
        const wob = Math.sin(p.r) > 0;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), wob ? 3 : 2, wob ? 2 : 3);
        ctx.fillStyle = '#8aa0c0'; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
      } else ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
    }
  }

  // ---------- main draw ----------
  // state: {scene, scroll, shake, player:{x, arm, walk}, enemy:{name, x, y, rot, arm, white, alpha}|null}
  function drawScene(ctx, st) {
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    if (st.shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * st.shake), Math.round((Math.random() - 0.5) * st.shake));
    drawBackground(ctx, st.scene, st.scroll);
    if (st.scene === 'gate') {
      const bx = 4 - layerOff(st.scene, st.scroll);
      for (const X of [bx, bx + LAYER_W]) {
        if (X > -40 && X < W) {
          drawChar(ctx, 'arsSit', { x: X + 9, y: 79, arm: 'crossed' });
          drawChar(ctx, 'arsSit', { x: X + 22, y: 79, arm: 'crossed', flip: true });
        }
      }
    }
    const p = st.player;
    shadow(ctx, p.x, 12);
    if (st.enemy && st.enemy.y >= GROUND - 1) shadow(ctx, st.enemy.x, 12);
    if (st.enemy) drawChar(ctx, st.enemy.name, { ...st.enemy, flip: true });
    drawChar(ctx, 'player', { x: p.x, y: GROUND - (p.bob || 0), arm: p.arm, walk: p.walk });
    drawParts(ctx);
    ctx.restore();
  }

  // pixel-perfect text: renders small, thresholded, for scaling with CSS pixelated
  function pixelText(cnv, text, opt) {
    const { size = 16, color = '#ffd23f', shade = '#c0392b', outline = '#0b0710', font = 'Rubik' } = opt || {};
    const m = canvas(1, 1).getContext('2d');
    m.font = `900 ${size}px ${font}, Arial, sans-serif`;
    const tw = Math.ceil(m.measureText(text).width) + 6, th = Math.ceil(size * 1.35) + 4;
    cnv.width = tw; cnv.height = th;
    const x = cnv.getContext('2d');
    const draw = (c, dy) => {
      const t = canvas(tw, th), tx = t.getContext('2d');
      tx.font = m.font; tx.textBaseline = 'middle'; tx.fillStyle = c; tx.direction = 'rtl'; tx.textAlign = 'center';
      tx.fillText(text, tw / 2, th / 2 + dy);
      const d = tx.getImageData(0, 0, tw, th);
      for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 110 ? 255 : 0;
      tx.putImageData(d, 0, 0);
      return t;
    };
    const main = draw(color, 0), low = draw(shade, 0), sil = silhouette(low, outline);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]]) x.drawImage(sil, dx, dy);
    x.drawImage(low, 0, 0);
    // top half in main color for a two-tone retro look
    x.save(); x.beginPath(); x.rect(0, 0, tw, Math.floor(th / 2)); x.clip(); x.drawImage(main, 0, 0); x.restore();
  }

  window.Art = { W, H, GROUND, TEACHERS, drawScene, drawChar, burst, dust, updateParts, pixelText };
})();
