// The spear half of the bot (M12): run at them with the spear levelled, keep
// running through, and let go for the last thrust. Mixed into BotPolicy.
export const spearBot = {
  // Flat, open floor for the whole charge?
  runway(tv, p, dir, len) {
    for (let d = 8; d <= len; d += 8) {
      const x = p.x + dir * d;
      if (!tv.standable(x, p.y + 2) || tv.solid(x, p.y - 6) || tv.solid(x, p.y - 20)) return false;
    }
    return true;
  },

  // Decides only whether slash is held (and when to let go); walking, jumping
  // and parrying stay with the rest of the bot.
  spearStep(out, p, obs, tv, fruits, target, td, threatened) {
    const c = p.charge || 0, reach = obs.reach || 60, dir = out.moveX || p.facing;
    // a jump with the spear up is a Vault: lower it first
    if (out.jump || p.state !== 'normal' || !p.grounded || out.parry || out.moveY > 0.5) return;
    const boss = fruits.find((f) => f.boss);
    if (obs.bossDir) return this.joust(out, p, obs, tv, boss, reach, threatened);
    let ahead = null, best = 1e9;
    for (const f of fruits) {
      const dx = (f.x - p.x) * dir;
      if (dx < -4 || dx > (f.boss ? 420 : 190) || Math.abs(f.y - p.y) > 34) continue;
      if (dx < best) { best = dx; ahead = f; }
    }
    if (!ahead) return;
    if (!this.runway(tv, p, dir, Math.min(best, 84) + 24)) return;
    const gap = best - ahead.r;
    const dangerous = threatened && gap < 46;
    const front = ahead.shield && Math.sign(p.x - ahead.x) === ahead.facing;
    if (c === 0) {
      // too close to begin: thrust instead
      if (gap < reach * 0.7 || dangerous) return;
    } else if (c > 14 && gap < 26 && (c >= 44 || dangerous)) return; // now: let go into it
    if (front && c < 44 && gap < 74) { out.moveX = 0; } // not yet strong enough for the shield
    else out.moveX = dir;
    out.slash = null;
    out.slashHeld = true;
  },

  // Bosses: away to take a run-up, back through it at full charge, and round.
  joust(out, p, obs, tv, f, reach, threatened) {
    this.bestXFrame = this.frame; // going back and forth is the point
    if (!f) { out.moveX = obs.bossDir; out.slash = null; out.slashHeld = this.runway(tv, p, obs.bossDir, 40); return; }
    const side = Math.sign(f.x - p.x) || 1, gap = Math.abs(f.x - p.x) - f.r, c = p.charge || 0;
    if (p.y - f.y > 24 || f.y - p.y > 60) { this.away = 0; return; } // hovering above the point: jump at it, like anyone
    const back = this.runway(tv, p, -side, 40);
    if (this.away && (gap > 105 || !back || this.frame - this.away > 70)) this.away = 0;
    if (!this.away && gap < 50 && c < 20 && back) this.away = this.frame;
    if (this.away) { out.moveX = -side; out.slash = null; out.slashHeld = true; return; }
    if (gap < reach * 0.8 && c < 14) return; // cornered: plain thrusts
    if (threatened && c < 20 && gap < 40) return;
    out.moveX = side;
    out.slash = null;
    out.slashHeld = !(c >= 40 && gap < 30);
  },
};
