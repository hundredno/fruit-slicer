// The "multiplayer: coming soon" page (title screen and the Travellers' Gate).
import { h, btn, openOverlay } from './dom.js';

export function openComingSoon() {
  const ov = openOverlay(h('div', { class: 'panel narrow' },
    h('h2', {}, 'Multiplayer: coming soon'),
    h('p', {}, 'The Travellers\u2019 Gate is boarded up for now. When it opens, this is the plan:'),
    h('ul', { class: 'soon' },
      h('li', {}, 'Walk the road together: two samurai in the same level.'),
      h('li', {}, 'Invite a friend with a link. No account needed.'),
      h('li', {}, 'Dojo games side by side: who parries longer, who tosses better?')),
    h('p', { class: 'small' }, 'There is no date yet, and nothing here goes online today. Your save stays on this device.'),
    h('div', { class: 'row-end' }, btn('Back', () => ov.close()))));
  return ov;
}
