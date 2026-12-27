// Procedural pixel fruit: idle/blink frames, a white hit-flash frame, shields
// and per-fruit cross-section ("flesh") colours used when sliced.
import { PixelBuf, makeCanvas, ctx2d, shade } from './canvas.js';
import { FRUITS } from '../data/fruits.js';

const OUT = '#1a0f14';
const cache = new Map();

function face(pb, cx, cy, r, { angry = true, blink = false, dizzy = false } = {}) {
  const ex = Math.max(2, Math.round(r * 0.38));
  const ey = Math.round(cy - r * 0.05);
  for (const s of [-1, 1]) {
    const x = Math.round(cx + s * ex - (s > 0 ? 1 : 0));
    if (dizzy) {
      pb.set(x - 1, ey - 1, '#fff'); pb.set(x + 1, ey + 1, '#fff'); pb.set(x + 1, ey - 1, '#fff'); pb.set(x - 1, ey + 1, '#fff');
      continue;
    }
    if (blink) {
      pb.rect(x - 1, ey, 3, 1, OUT);
    } else {
      pb.rect(x - 1, ey - 1, 2, 2, '#fff');
      pb.set(x - (s > 0 ? 1 : 0), ey, OUT);
    }
    if (angry) {
      pb.set(x - s * 1, ey - 3, OUT);
      pb.set(x, ey - 2, OUT);
      pb.set(x + s * 1, ey - 2, OUT);
    }
  }
  // mouth
  const my = Math.round(cy + r * 0.38);
  pb.rect(Math.round(cx) - 1, my, 3, 1, OUT);
}

function body(pb, cx, cy, rx, ry, c, pattern) {
  pb.ellipse(cx, cy, rx, ry, (x, y, dx, dy, d) => {
    let col = c.body;
    const l = -dx * 0.6 - dy * 0.8;
    if (l > 0.55 && d < 0.6) col = c.light;
    else if (dx * 0.6 + dy * 0.8 > 0.55) col = c.dark;
    if (pattern) col = pattern(x, y, dx, dy, d, col) || col;
    return col;
  });
}

const R = Math.round;

// Accessories that mark Captains and act bosses.
function accessory(pb, acc, cx, cy, r) {
  const top = R(cy - r);
  if (acc === 'headband') {
    pb.rect(R(cx - r + 2), R(cy - r * 0.5), R(r * 2 - 4), 2, '#efe9df');
    pb.rect(R(cx + r - 4), R(cy - r * 0.5) + 1, 4, 3, '#c0283a');
    pb.rect(R(cx + r - 1), R(cy - r * 0.5) + 3, 3, 2, '#c0283a');
  } else if (acc === 'kabuto') {
    pb.ellipse(cx, top + 3, r * 0.85, 4, (x, y, dx, dy) => (dy < -0.2 ? '#4a4f5a' : '#2a2e36'));
    pb.rect(R(cx - r * 0.95), top + 4, R(r * 1.9), 2, '#2a2e36');
    // gold crest (kuwagata)
    pb.line(cx - 1, top + 1, cx - 5, top - 4, '#f2c230');
    pb.line(cx + 1, top + 1, cx + 5, top - 4, '#f2c230');
  } else if (acc === 'crown') {
    pb.rect(R(cx - 5), top - 2, 11, 3, '#f2c230');
    for (let i = -1; i <= 1; i++) pb.rect(R(cx + i * 4) - 1, top - 5, 2, 3, '#f2c230');
    pb.set(R(cx), top - 1, '#d8343f');
  } else if (acc === 'shogun') {
    // great helmet with a crescent crest and lamellar shoulder plates
    pb.ellipse(cx, top + 5, r * 0.8, 6, (x, y, dx, dy) => (dy < -0.3 ? '#5a2a2a' : '#3a1a1e'));
    pb.rect(R(cx - r * 0.95), top + 7, R(r * 1.9), 3, '#2a1418');
    for (let k = -6; k <= 6; k++) pb.set(R(cx + k), top - 3 + R(Math.abs(k) * Math.abs(k) / 12) - 2, '#f2c230');
    pb.rect(R(cx - 1), top - 1, 3, 4, '#f2c230');
    for (const sd of [-1, 1]) {
      for (let k = 0; k < 3; k++) pb.rect(R(cx + sd * (r - 3)) - 3, R(cy + 2 + k * 4), 7, 3, k % 2 ? '#7a2a2a' : '#5a1a1e');
    }
  } else if (acc === 'daimyo') {
    pb.rect(R(cx - r * 0.7), top - 2, R(r * 1.4), 4, '#1e2a3a');
    pb.rect(R(cx - 2), top - 7, 5, 6, '#1e2a3a');
    pb.rect(R(cx - r * 0.7), top + 1, R(r * 1.4), 1, '#c9a030');
  } else if (acc === 'tiara') {
    // the Matriarch's crown of icicles
    pb.rect(R(cx - r * 0.55), top, R(r * 1.1), 2, '#e8fbff');
    for (let i = -3; i <= 3; i++) {
      const h = 3 + (3 - Math.abs(i)) * 2;
      pb.rect(R(cx + i * r * 0.17) - 1, top - h, 2, h, i % 2 ? '#9fdcff' : '#ffffff');
    }
    pb.set(R(cx), top - 1, '#5ad0ff');
  } else if (acc === 'storm') {
    // the Raiju: tall ears and a mane that stands on end
    for (const sd of [-1, 1]) {
      for (let k = 0; k < 9; k++) pb.rect(R(cx + sd * (r * 0.55 + k * 0.5)) - (k < 6 ? 2 : 1), top + 4 - k, k < 6 ? 4 : 2, 1, k < 3 ? '#ffe95c' : '#5a6ad0');
      for (let k = 0; k < 4; k++) pb.line(cx + sd * (r - 1), cy - r * 0.4 + k * 6, cx + sd * (r + 5 - (k % 2) * 2), cy - r * 0.65 + k * 6, '#ffe95c');
    }
    pb.line(cx - 3, top + 1, cx + 1, top - 3, '#fff3a6');
    pb.line(cx + 1, top - 3, cx, top - 6, '#ffffff');
  } else if (acc === 'oni') {
    // oni horns and a tiger-stripe band
    for (const sd of [-1, 1]) {
      pb.line(cx + sd * r * 0.35, top + 3, cx + sd * r * 0.55, top - 7, '#f2e0a0');
      pb.line(cx + sd * r * 0.35 + sd, top + 3, cx + sd * r * 0.55 + sd, top - 6, '#c9b070');
      pb.set(R(cx + sd * r * 0.55), top - 8, '#ffffff');
    }
    pb.rect(R(cx - r * 0.8), R(cy - r * 0.62), R(r * 1.6), 3, '#f2c230');
    for (let k = -3; k <= 3; k++) pb.rect(R(cx + k * r * 0.2), R(cy - r * 0.62), 1, 3, '#1d1b22');
  } else if (acc === 'hat') {
    // a pointed wizard-straw hat
    pb.rect(R(cx - r * 0.95), top + 1, R(r * 1.9), 2, '#3a2a4a');
    for (let y = 0; y < 8; y++) pb.rect(R(cx - 4 + y * 0.5), top - y, Math.max(1, R(8 - y)), 1, y % 3 ? '#4a3a6a' : '#ffd030');
  } else if (acc === 'wyrm') {
    for (const sd of [-1, 1]) {
      pb.line(cx + sd * r * 0.4, top + 2, cx + sd * r * 0.8, top - 6, '#f2e0a0');
      pb.line(cx + sd * r * 0.8, top - 6, cx + sd * r * 0.7, top - 9, '#f2e0a0');
    }
  }
}

function leafTop(pb, cx, top, leaf) {
  pb.rect(R(cx) - 1, top - 2, 2, 3, '#5a3a1a');
  pb.rect(R(cx) + 1, top - 2, 3, 2, leaf);
  pb.set(R(cx) + 4, top - 1, leaf);
}

function drawShape(pb, shape, def, cx, cy, r, c, frame = 'idle') {
  switch (shape) {
    case 'apple':
      body(pb, cx, cy + 0.5, r, r - 0.5, c);
      leafTop(pb, cx, R(cy - r), c.leaf);
      return { fy: cy + 1 };
    case 'cherry': {
      body(pb, cx, cy + 1, r, r, c);
      pb.line(cx, cy - r + 1, cx + r * 0.6, cy - r - 4, '#3f6a1a');
      pb.rect(R(cx + r * 0.6), R(cy - r - 5), 3, 2, c.leaf);
      return { fy: cy + 1.5, small: r < 8 };
    }
    case 'grape':
    case 'grapeMini': {
      if (shape === 'grapeMini') {
        body(pb, cx, cy, r, r, c);
        return { fy: cy, tiny: true };
      }
      const k = r / 8;
      const berries = [[0, -0.55], [-0.5, -0.15], [0.5, -0.15], [0, 0.25], [-0.45, 0.6], [0.45, 0.6], [0, 0.85]];
      for (const [bx, by] of berries) body(pb, cx + bx * r, cy + by * r - 1, 3.4 * k, 3.4 * k, c);
      pb.rect(R(cx) - 1, R(cy - r) - 3, 2, 3, '#5a4a1a');
      pb.rect(R(cx) + 1, R(cy - r) - 3, 4, 2, c.leaf);
      return { fy: cy + 1 };
    }
    case 'banana': {
      // a curved crescent standing upright
      pb.ellipse(cx, cy, r * 0.75, r, (x, y, dx, dy, d) => {
        const bend = (dx + 0.55) * (dx + 0.55) + dy * dy * 0.75;
        if (bend < 0.42) return null;
        let col = c.body;
        if (dx < -0.1) col = c.light;
        else if (dx > 0.55) col = c.dark;
        return col;
      });
      pb.rect(R(cx + r * 0.1), R(cy - r) - 2, 2, 3, '#5a4a2a');
      pb.rect(R(cx + r * 0.1), R(cy + r) - 1, 2, 2, '#3a2a1a');
      return { fy: cy, fx: cx + r * 0.25, small: true };
    }
    case 'coconut':
      body(pb, cx, cy, r, r, c, (x, y, dx, dy, d, col) => ((x * 7 + y * 3) % 5 === 0 ? shade(col, -0.25) : null));
      for (let i = -1; i <= 1; i++) pb.set(R(cx + i * 2), R(cy - r + 3), '#2a1a0e');
      return { fy: cy + 1 };
    case 'pineapple': {
      body(pb, cx, cy + 1, r - 1, r, c, (x, y, dx, dy, d, col) => (((x + y) % 4 === 0 || (x - y + 64) % 4 === 0) ? shade(col, -0.3) : null));
      const top = R(cy + 1 - r);
      for (let i = -3; i <= 3; i++) {
        const h = 4 - Math.abs(i) + (i % 2 === 0 ? 1 : 0);
        pb.rect(R(cx) + i, top - h, 1, h, i % 2 ? shade(c.leaf, 0.2) : c.leaf);
      }
      for (const sd of [-1, 1]) for (let k = -1; k <= 1; k++) pb.set(R(cx + sd * r), R(cy + 1 + k * 4), '#fff3c0');
      return { fy: cy + 2 };
    }
    case 'watermelon':
      body(pb, cx, cy + 1, r, r - (r > 16 ? 2 : 1), c, (x, y, dx) => (Math.abs(Math.sin(dx * 5.5)) < 0.33 ? shade(c.body, -0.35) : null));
      if (r > 16 && !def.acc) pb.line(cx - r * 0.5, cy + 2, cx - r * 0.2, cy + r * 0.55, '#f0d8c0');
      return { fy: cy + 2, fr: r > 16 ? r * 0.8 : r };
    case 'kiwi':
      body(pb, cx, cy + 1, r, r - 1, c, (x, y) => ((x * 5 + y * 11) % 7 === 0 ? c.dark : null));
      return { fy: cy + 1 };
    case 'blueberry': {
      // a bat: berry body with leathery wings
      for (const sd of [-1, 1]) {
        const wx = cx + sd * (r + 2);
        pb.ellipse(wx, cy - 1, r * 0.9, r * 0.45, (x, y, dx, dy) => (dy > 0.3 && Math.abs(Math.sin(dx * 6)) > 0.7 ? null : '#2a2a4a'));
      }
      body(pb, cx, cy, r, r, c);
      pb.rect(R(cx) - 2, R(cy - r), 5, 1, c.leaf);
      return { fy: cy, small: true };
    }
    case 'lemon':
      body(pb, cx, cy + 1, r, r * 0.85, c, (x, y, dx, dy, d, col) => ((x + y * 2) % 6 === 0 ? shade(col, 0.15) : null));
      pb.rect(R(cx - r) - 1, R(cy) + 1, 2, 2, c.dark);
      pb.rect(R(cx + r) - 1, R(cy) + 1, 2, 2, c.dark);
      return { fy: cy + 1 };
    case 'lychee': {
      // a round shell of raised bumps
      body(pb, cx, cy + 1, r, r - 0.5, c, (x, y, dx, dy, d, co) => ((R(x) + (R(y) >> 1)) % 3 === 0 && R(y) % 2 === 0 ? c.dark : (R(x) + (R(y) >> 1)) % 3 === 1 && R(y) % 2 && dx + dy < 0.4 ? c.light : co));
      const n = Math.max(8, R(r * 1.1));
      for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; pb.set(R(cx + Math.cos(a) * (r + 0.4)), R(cy + 1 + Math.sin(a) * (r + 0.2)), Math.sin(a) < 0 ? c.light : c.dark); }
      pb.rect(R(cx) - 1, R(cy - r) - 3, 2, 3, '#5a3a1a');
      pb.rect(R(cx) + 1, R(cy - r) - 3, 4, 2, c.leaf);
      return { fy: cy + 1 };
    }
    case 'durian': {
      body(pb, cx, cy + 1, r, r, c);
      const n = Math.max(10, R(r * 1.6));
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        const x0 = cx + Math.cos(a) * (r - 1), y0 = cy + 1 + Math.sin(a) * (r - 1);
        pb.line(x0, y0, cx + Math.cos(a) * (r + 3), cy + 1 + Math.sin(a) * (r + 3), c.light);
      }
      return { fy: cy + 2 };
    }
    case 'chili': {
      // a tall thin pepper in a ninja mask
      pb.ellipse(cx, cy + 1, r * 0.6, r, (x, y, dx, dy) => (dx < -0.3 ? c.light : dx > 0.4 ? c.dark : c.body));
      pb.rect(R(cx) - 1, R(cy - r) - 2, 3, 3, c.leaf);
      pb.rect(R(cx - r * 0.6), R(cy - r * 0.2), R(r * 1.2) + 1, 3, '#1a1a22');
      pb.rect(R(cx + r * 0.5), R(cy - r * 0.2), 4, 1, '#1a1a22');
      return { fy: cy - r * 0.08, ninja: true, fr: r * 0.7 };
    }
    case 'dragonfruit': {
      if (def.flying) {
        // ribbed membrane wings with a scalloped trailing edge; 'flap' lifts them
        const lift = frame === 'flap' ? -0.45 : 0.1;
        const memb = shade(c.leaf, -0.35), rib = shade(c.leaf, -0.6), bone = c.leaf;
        for (const sd of [-1, 1]) {
          const rw = r * 0.9 + 1, rh = r * 0.55 + 1;
          const wx = cx + sd * (r * 0.75 + rw * 0.7), wy = cy - 1 + lift * r;
          pb.ellipse(wx, wy, rw, rh, (x, y, dx, dy) => {
            const ox = dx * sd; // 0 at the body side, +1 at the tip
            if (dy > -0.1 && Math.abs(Math.sin((ox + 1) * 4.7)) > 1.05 - dy * 0.9) return null;
            if (dy < -0.62 + ox * 0.15) return bone;
            if (Math.abs(Math.sin((ox + 1.1) * 3.4 + dy * 0.8)) < 0.16) return rib;
            return memb;
          });
        }
      }
      body(pb, cx, cy + 1, r, r - 1, c);
      for (let k = 0; k < 6; k++) {
        const a = -Math.PI / 2 + (k - 2.5) * 0.55;
        const x0 = cx + Math.cos(a) * r * 0.85, y0 = cy + 1 + Math.sin(a) * r * 0.85;
        pb.line(x0, y0, x0 + Math.cos(a) * 3, y0 + Math.sin(a) * 4, c.leaf);
      }
      return { fy: cy + 1 };
    }
    case 'pomegranate': {
      body(pb, cx, cy + 1, r, r, c);
      for (let i = -2; i <= 2; i++) pb.rect(R(cx) + i, R(cy - r) - 2 + (Math.abs(i) === 2 ? 0 : -1), 1, 3, c.dark);
      return { fy: cy + 2 };
    }
    // ---------- Acts 4-6 ----------
    case 'plum':
      body(pb, cx, cy + 1, r, r - 0.5, c, (x, y, dx, dy, d, col) => (d > 0.75 && dy < 0 ? shade(c.light, -0.1) : null));
      pb.line(cx, cy - r + 1, cx + 1, cy - r - 2, '#5a3a1a');
      pb.rect(R(cx) + 1, R(cy - r) - 3, 3, 2, c.leaf);
      // frosty bloom on the skin
      for (let k = 0; k < 4; k++) pb.set(R(cx - r * 0.5 + k * 2), R(cy - r * 0.6 + (k % 2)), '#e8f0ff');
      return { fy: cy + 1 };
    case 'starfruit': {
      // a five-point star
      pb.ellipse(cx, cy + 1, r + 2, r + 2, (x, y, dx, dy) => {
        const a = Math.atan2(dy, dx) + Math.PI / 2;
        const k = Math.abs(Math.cos(a * 2.5)) ** 2;
        if (Math.hypot(dx, dy) > 0.5 + 0.5 * k) return null;
        return dx * 0.6 + dy * 0.8 > 0.35 ? c.dark : -dx * 0.6 - dy * 0.8 > 0.4 ? c.light : c.body;
      });
      pb.rect(R(cx - r * 0.7), R(cy - r * 0.25), R(r * 1.4), 2, '#1a1a22'); // ninja mask
      return { fy: cy + 1, fr: r * 0.85, ninja: true };
    }
    case 'pear': {
      // a big shaggy pear: small top, wide bottom, fur tufts
      body(pb, cx, cy + r * 0.35, r, r * 0.7, c, (x, y) => ((x * 3 + y * 5) % 9 === 0 ? c.dark : null));
      body(pb, cx, cy - r * 0.35, r * 0.65, r * 0.6, c);
      for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) pb.rect(R(cx + sd * (r - 1)), R(cy + k * 3), 2, 2, c.dark);
      pb.rect(R(cx) - 1, R(cy - r * 0.95) - 2, 2, 3, '#5a3a1a');
      return { fy: cy - r * 0.2, fr: r * 0.7 };
    }
    case 'mango':
      // a tilted oval with a sunset blush and a little lightning sprig
      body(pb, cx, cy + 1, r * 0.95, r, c, (x, y, dx, dy) => {
        const b = dx * 0.7 + dy * 0.5;
        return b > 0.55 || (b > 0.3 && (x + y) % 2 === 0) ? '#e8602a' : null;
      });
      pb.line(cx - 1, cy - r, cx + 2, cy - r - 3, '#ffe95c');
      pb.line(cx + 2, cy - r - 3, cx, cy - r - 5, '#ffe95c');
      return { fy: cy + 1 };
    case 'jackfruit': {
      body(pb, cx, cy + 1, r, r * 0.92, c, (x, y, dx, dy, d, col) => (((x + y * 2) % 4 === 0 && d < 0.9) ? shade(col, -0.25) : null));
      const n = Math.max(12, R(r * 1.4));
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        pb.set(R(cx + Math.cos(a) * (r + 1)), R(cy + 1 + Math.sin(a) * (r * 0.92 + 1)), c.dark);
      }
      return { fy: cy + 2 };
    }
    case 'passionfruit':
      // a floating wrinkled orb trailing a vine
      body(pb, cx, cy, r, r, c, (x, y, dx, dy, d, col) => (Math.abs(Math.sin(dx * 9 + dy * 4)) < 0.15 ? shade(col, -0.2) : null));
      pb.line(cx, cy + r, cx - 2, cy + r + 3, c.leaf);
      pb.line(cx - 2, cy + r + 3, cx + 1, cy + r + 5, c.leaf);
      return { fy: cy };
    case 'fig': {
      // a teardrop, rotting at the bottom
      body(pb, cx, cy + r * 0.2, r, r * 0.8, c);
      body(pb, cx, cy - r * 0.5, r * 0.5, r * 0.5, c);
      for (let k = 0; k < 5; k++) pb.set(R(cx - r * 0.6 + k * r * 0.3), R(cy + r * 0.75), c.leaf);
      pb.rect(R(cx) - 1, R(cy - r) - 2, 2, 2, '#3a2a1a');
      return { fy: cy + r * 0.15 };
    }
    case 'heart': {
      // the Rotten Heart: a huge veined lump with roots
      for (const sd of [-1, 1]) body(pb, cx + sd * r * 0.42, cy - r * 0.15, r * 0.62, r * 0.62, c);
      pb.ellipse(cx, cy + r * 0.25, r * 0.92, r * 0.78, (x, y, dx, dy) => {
        if (dy > 0.2 && Math.abs(dx) > 1 - dy * 0.9) return null;
        return dx * 0.6 + dy * 0.8 > 0.5 ? c.dark : c.body;
      });
      // veins
      for (let k = 0; k < 5; k++) {
        const a = -Math.PI / 2 + (k - 2) * 0.55;
        pb.line(cx, cy + r * 0.2, cx + Math.cos(a) * r * 0.75, cy + r * 0.2 + Math.sin(a) * r * 0.7, k % 2 ? c.light : c.flesh);
      }
      // roots into the ground
      for (let k = -3; k <= 3; k++) pb.line(cx + k * r * 0.22, cy + r * 0.7, cx + k * r * 0.32, cy + r + 1, '#3a2018');
      return { fy: cy, fr: r * 0.75 };
    }
    default:
      body(pb, cx, cy, r, r, c);
      return { fy: cy };
  }
}

function draw(type, frame) {
  const def = FRUITS[type];
  const c = def.colors;
  const r = def.r;
  const shape = def.shape || type;
  const big = r >= 14;
  const pad = shape === 'dragonfruit' && def.flying ? Math.ceil(r * 1.4 + 4) : big ? 12 : shape === 'blueberry' ? r + 6 : shape === 'durian' || shape === 'starfruit' || shape === 'passionfruit' ? 8 : 6;
  const S = Math.ceil(r * 2 + pad * 2);
  const pb = new PixelBuf(S, S);
  const cx = S / 2, cy = S / 2 + (big ? 4 : 0);
  const blink = frame === 'blink';
  const dizzy = frame === 'dizzy';
  const o = drawShape(pb, shape, def, cx, cy, r, c, frame);
  if (!o.tiny) face(pb, o.fx ?? cx, o.fy, o.fr ?? (o.small ? r * 0.9 : r), { blink, dizzy });
  else {
    pb.set(R(cx) - 1, R(cy) - 1, '#fff');
    pb.set(R(cx) + 1, R(cy) - 1, '#fff');
  }
  if (big && shape === 'watermelon') pb.rect(R(cx) - 3, R(cy + r * 0.45), 7, 2, OUT);
  if (def.acc) accessory(pb, def.acc, cx, cy, r);
  pb.outline(OUT);
  const canvas = pb.toCanvas();
  if (frame === 'flash') {
    const g = ctx2d(canvas);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, S, S);
  }
  return { canvas, w: S, h: S, ox: S / 2, oy: cy + r };
}

// Returns { canvas, w, h, ox, oy } where (ox, oy) is the feet anchor.
export function fruitSprite(type, frame = 'idle') {
  const key = type + ':' + frame;
  let s = cache.get(key);
  if (!s) {
    s = draw(type, frame);
    cache.set(key, s);
  }
  return s;
}

export function shieldSprite() {
  let s = cache.get('shield');
  if (s) return s;
  const pb = new PixelBuf(8, 16);
  pb.ellipse(4, 8, 3.5, 7.5, (x, y, dx) => (dx < -0.3 ? '#c9a26b' : dx > 0.4 ? '#5a3a1a' : '#8a6038'));
  pb.rect(3, 2, 2, 12, '#3a2414');
  pb.set(4, 8, '#e0c080');
  pb.outline(OUT);
  s = pb.toCanvas();
  cache.set('shield', s);
  return s;
}

export function fleshColor(type) {
  return FRUITS[type].colors.flesh;
}
export function juiceColor(type) {
  return FRUITS[type].colors.flesh;
}

// Pre-bake every fruit (called during load / per act).
export function bakeFruits(types = Object.keys(FRUITS).filter((k) => (FRUITS[k].act || 1) <= 1 || k === 'pineapple')) {
  for (const t of types) for (const f of ['idle', 'blink', 'flash', 'dizzy']) fruitSprite(t, f);
  shieldSprite();
}

export function spriteIcon(type, size = 32) {
  const s = fruitSprite(type);
  const c = makeCanvas(size, size);
  const g = ctx2d(c);
  const k = Math.max(1, Math.floor(size / s.w));
  g.drawImage(s.canvas, (size - s.w * k) / 2, (size - s.h * k) / 2, s.w * k, s.h * k);
  return c;
}
