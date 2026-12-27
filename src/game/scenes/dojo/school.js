// Combo School: one lesson for every cutting combo. A ghost samurai shows it,
// the buttons are drawn for your device, and you land it three times. When all
// are learned, a mixed exam. (The second sword and the new weapons add lessons.)
import { LevelBuilder } from '../../sim/level.js';
import { audio } from '../../../core/audio.js';
import { font } from '../../../gfx/font.js';
import { COMBOS, comboInput } from '../../../data/combos.js';
import { DYES, DYE_IDS } from '../../../data/dyes.js';
import { Stage } from '../../ui/preview.js';
import { profile } from '../../profile.js';
import { LESSONS, lessonsFor, ComboTracker, addDummy, holdDummies, trainingShot, plainStats, PLAIN_SECOND } from './lessons.js';
import { hasSecond } from '../../../core/save.js';
import { bankScore, gameSave } from './common.js';

export const GOALS = [7, 9, 10]; // exam answers out of 10
export const NEED = 3, EXAM_LEN = 10, EXAM_FRAMES = 60 * 9, LESSON_GOLD = 40;
const nameOf = (id) => COMBOS.find((c) => c.id === id).name;

export function schoolLevel() {
  const b = new LevelBuilder(27, 16);
  b.ground(0, 27, 12, 2);
  b.bark(0, 0, 12);
  b.bark(26, 0, 12);
  b.spawn('player', 13, 11);
  b.meta = { name: 'Combo School', id: 'dojo', biome: 'orchard', music: 'dojo', secrets: 0 };
  return b.build();
}
export const lessonsDone = (save) => gameSave(save, 'school').done || (gameSave(save, 'school').done = []);
export const myLessons = (save) => lessonsFor(hasSecond(save), save.weapon);
export const nextLesson = (save) => (myLessons(save).find((l) => !lessonsDone(save).includes(l.id)) || {}).id || null;
export const examOpen = (save) => myLessons(save).every((l) => lessonsDone(save).includes(l.id));

export function examList(rng, lessons = LESSONS) {
  const out = [];
  while (out.length < EXAM_LEN) {
    const id = rng.pick(lessons).id;
    if (!out.slice(-4).includes(id)) out.push(id);
  }
  return out;
}

// Break button text into lines the screen can hold.
function wrap(text, max) {
  const out = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? line + ' ' + word : word;
    if (line && font.measure(next) > max) { out.push(line); line = word; } else line = next;
  }
  return line ? [...out, line] : out;
}

export const school = {
  id: 'school', title: 'Combo School', gear: false, stats: (save) => plainStats(hasSecond(save), save.weapon), loot: 'none', goals: GOALS, unit: 'of 10 in the exam',
  desc: 'A ghost shows each cutting combo; land it three times to learn it. A mixed exam at the end.',
  level: schoolLevel,
  start(s, { lesson, exam }) {
    const w = s.world;
    for (const dx of [-130, -82, -34, 34, 82, 130]) addDummy(w, w.player.x + dx, 12 * 16);
    if (exam || (lesson || nextLesson(profile.save)) === 'wall') for (const [x, up] of [[86, 40], [94, 72], [86, 104]]) for (const hx of [x, 27 * 16 - x]) addDummy(w, hx, 12 * 16 - up, true);
    const q = { exam: !!exam, tracker: new ComboTracker(), landed: 0, list: [], i: 0, right: 0, left: EXAM_FRAMES, t: 0, doneT: 0 };
    if (exam) q.list = examList(s.rng, myLessons(profile.save));
    q.id = exam ? q.list[0] : lesson || nextLesson(profile.save) || LESSONS[0].id;
    if (!exam && !s.headless) {
      const l = LESSONS.find((x) => x.id === q.id);
      const portrait = s.vw < 300;
      const gear = profile.gear();
      q.stage = new Stage({ equipped: gear.equipped, dyes: gear.dyes, second: l.two ? gear.second || PLAIN_SECOND : null, dyes2: gear.dyes2, weapon: gear.weapon, stats: plainStats(l.two, gear.weapon), script: l.script, fruit: l.fruit, wall: l.wall, ghost: true, w: portrait ? 170 : 150, h: 76 });
    }
    return q;
  },
  update(s, w, ev) {
    const q = s.st, p = w.player;
    q.t++;
    holdDummies(w);
    w.combo.n = 0; // no combo counter over the lesson
    p.hp = p.maxHp;
    p.inv = Math.max(p.inv, 2); // nothing hurts in class
    if (q.stage) q.stage.step();
    const landed = q.tracker.feed(ev);
    // Riposte needs something to parry
    if ((q.id === 'riposte' || q.id === 'twincounter') && q.t % 110 === 50 && !q.doneT) trainingShot(w, p.facing, Math.min(130, s.vw / 2), 2.4);
    if (q.doneT) {
      if (--q.doneT === 0) s.end();
      return;
    }
    const ok = landed.includes(q.id);
    if (q.exam) {
      if (!ok && --q.left > 0) return;
      if (ok) { q.right++; s.say('GOOD!', '#7dff8a'); audio.play('fanfare'); } else { s.say('TOO SLOW', '#ff7a7a'); audio.play('denied'); }
      q.i++;
      q.left = EXAM_FRAMES;
      q.t = 0;
      if (q.i >= q.list.length) q.doneT = 60;
      else q.id = q.list[q.i];
    } else if (ok) {
      q.landed++;
      audio.play('uiOk');
      s.float(p.x, p.y - 40, q.landed + ' / ' + NEED, '#7dff8a');
      if (q.landed >= NEED) { q.doneT = 70; s.say('LEARNED: ' + nameOf(q.id).toUpperCase(), '#7dff8a'); audio.play('unlock'); }
    }
  },
  label: (s) => (s.st.exam ? 'EXAM ' + Math.min(EXAM_LEN, s.st.i + 1) + ' / ' + EXAM_LEN : 'LANDED ' + s.st.landed + ' / ' + NEED),
  draw(s, g, vw) {
    const q = s.st;
    let y = 30;
    // on a wide screen the words go beside the ghost, clear of your samurai
    const wide = q.stage && vw >= 360;
    const cx = Math.round(vw / 2) + (wide ? 82 : 0), room = wide ? 158 : vw - 16, cam = s.world.camera;
    // the ropes the hanging apples dangle from
    g.fillStyle = '#b08a5a';
    for (const f of s.world.fruits) if (f.dummyY != null) g.fillRect(Math.round(f.x - cam.x), 0, 1, Math.max(0, Math.round(f.y - f.r * 2 - cam.y)));
    if (q.stage) {
      const c = q.stage.canvas, x = wide ? cx - 82 - 6 - c.width : cx - (c.width >> 1);
      q.stage.draw();
      g.fillStyle = '#000';
      g.fillRect(x - 3, y - 3, c.width + 6, c.height + 6);
      g.fillStyle = '#9fd0ff';
      g.fillRect(x - 2, y - 2, c.width + 4, c.height + 4);
      g.drawImage(c, x, y);
      font.draw(g, 'WATCH', x + 3, y + 2, '#9fd0ff');
      y += wide ? 2 : c.height + 7;
    }
    font.draw(g, nameOf(q.id).toUpperCase(), cx, y, '#ffcf4a', { align: 'center', scale: font.measure(nameOf(q.id)) * 2 > room ? 1 : 2 });
    y += 19;
    for (const line of wrap(comboInput(q.id), room)) { font.draw(g, line, cx, y, '#ffffff', { align: 'center' }); y += 11; }
    if (q.exam) {
      const bw = Math.min(140, vw - 40), k = Math.max(0, q.left / EXAM_FRAMES);
      g.fillStyle = '#000';
      g.fillRect(cx - (bw >> 1) - 1, y, bw + 2, 5);
      g.fillStyle = k < 0.3 ? '#ff5b5b' : '#7dff8a';
      g.fillRect(cx - (bw >> 1), y + 1, Math.round(bw * k), 3);
    } else {
      const tip = LESSONS.find((l) => l.id === q.id).tip;
      for (const line of wrap(tip, Math.min(300, room))) { font.draw(g, line, cx, y, '#cbb8e0', { align: 'center' }); y += 10; }
    }
  },
  finish(s, w, save) {
    const q = s.st, g = gameSave(save, 'school');
    if (q.exam) {
      const first = g.medal === 0;
      const r = bankScore(save, 'school', GOALS, q.right);
      if (first && r.medal > 0) {
        const id = s.rng.pick(DYE_IDS);
        save.dyes[id] = (save.dyes[id] || 0) + 1;
        r.paid.push(DYES[id].name + ' dye');
      }
      return { ...r, heading: r.medal ? 'Exam passed' : 'Not yet', score: q.right, rows: [['Right answers', q.right + ' of ' + EXAM_LEN], ['Best ever', r.best]], note: 'Pass with ' + GOALS[0] + ' for a dye.', again: [['Sit it again', { exam: true }]] };
    }
    const learned = q.landed >= NEED;
    const paid = [];
    if (learned && !lessonsDone(save).includes(q.id)) {
      g.done.push(q.id);
      save.gold += LESSON_GOLD;
      paid.push(LESSON_GOLD + ' gold');
    }
    const next = nextLesson(save);
    const again = [];
    if (next && learned) again.push(['Next: ' + nameOf(next), { lesson: next }]);
    else if (!next) again.push(['Take the exam', { exam: true }]);
    again.push(['Practise again', { lesson: q.id }]);
    return { heading: learned ? 'Lesson learned' : 'Lesson stopped', paid, rows: [[nameOf(q.id), q.landed + ' / ' + NEED], ['Lessons learned', g.done.length + ' of ' + myLessons(save).length]], again };
  },
};
