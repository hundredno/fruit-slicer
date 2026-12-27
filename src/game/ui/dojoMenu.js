// The dojo's list of games: what each is, your best and medal, and a way in.
import { h, btn, openOverlay } from './dom.js';
import { profile } from '../profile.js';
import { hasSecond } from '../../core/save.js';
import { scenes } from '../scenes/manager.js';
import { GAMES, medalText } from '../scenes/dojo/arena.js';
import { gameSave, MEDALS, MEDAL_COLORS } from '../scenes/dojo/common.js';
import { myLessons, lessonsDone, nextLesson, examOpen, LESSON_GOLD } from '../scenes/dojo/school.js';
import { COMBOS, comboInput } from '../../data/combos.js';

const go = (game, o = {}) => scenes.go('dojo', { game, ...o });

function card(game, best, medal, action) {
  return h('div', { class: 'dojogame' },
    h('div', { class: 'grow' },
      h('b', {}, game.title, medal ? h('span', { style: { color: MEDAL_COLORS[MEDALS[medal - 1]] } }, '  \u25C9 ' + MEDALS[medal - 1]) : null),
      h('div', { class: 'small' }, game.desc),
      h('div', { class: 'small hl' }, best + (game.goals && game.id !== 'school' ? ' \u00B7 ' + medalText(game.goals, game.unit) : ''))),
    action);
}

export function dojoGames(save) {
  const best = (id) => gameSave(save, id);
  const n = lessonsDone(save).length;
  return h('div', { class: 'dojolist' },
    card(GAMES.school, n + ' of ' + myLessons(save).length + ' lessons learned', best('school').medal, btn('Enter', () => openSchool(), 'sm')),
    card(GAMES.endless, 'Best: wave ' + best('endless').best, best('endless').medal, btn('Play', () => go('endless'), 'sm')),
    card(GAMES.parry, 'Best: ' + best('parry').best, best('parry').medal, btn('Play', () => go('parry'), 'sm')),
    card(GAMES.toss, 'Best: ' + best('toss').best, best('toss').medal, btn('Play', () => go('toss'), 'sm')),
    card(GAMES.trials, 'Best: wave ' + (save.dojo.best || 0), 0, btn('Play', () => go('trials'), 'sm')));
}

export function openSchool() {
  const save = profile.save;
  const done = lessonsDone(save), next = nextLesson(save), open = examOpen(save);
  const ov = openOverlay(h('div', { class: 'panel village' },
    h('h2', {}, 'Combo School'),
    h('p', { class: 'small' }, 'Land each combo three times to learn it (' + LESSON_GOLD + ' gold each, once). The exam opens when all are learned, and pays a dye.' + (hasSecond(save) ? '' : ' A second sword brings five more.')),
    h('div', { class: 'dojolist' }, myLessons(save).map((l) => {
      const c = COMBOS.find((x) => x.id === l.id), ok = done.includes(l.id);
      return h('div', { class: 'dojogame' + (l.id === next ? ' next' : '') },
        h('div', { class: 'grow' }, h('b', {}, (ok ? '\u2713 ' : '') + c.name), h('div', { class: 'small hl' }, comboInput(l.id))),
        btn(ok ? 'Again' : 'Learn', () => go('school', { lesson: l.id }), 'sm' + (l.id === next ? '' : ' alt')));
    })),
    h('div', { class: 'row-end' },
      h('button', { class: 'btn', type: 'button', disabled: !open, onclick: () => go('school', { exam: true }) }, open ? 'Take the exam' : 'Exam: ' + done.length + ' / ' + myLessons(save).length),
      btn('Back', () => ov.close(), 'alt'))));
}
