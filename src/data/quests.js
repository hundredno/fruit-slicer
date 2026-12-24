// Village side quests (P10). kind: kill (fruit/element), eat, perfect
// (parries), nodamage (clears), secrets, combo. after: level that unlocks it.
export const QUESTS = [
  { id: 'smith_apples', npc: 'swordsmith', name: 'Test the Edge', desc: 'Slice 40 Apple Grunts.', kind: 'kill', fruit: 'apple', target: 40, reward: { gold: 120 } },
  { id: 'smith_frost', npc: 'swordsmith', name: 'Cold Steel', desc: 'Slice 30 Coconut Knights with a frost blade.', kind: 'kill', fruit: 'coconut', el: 'frost', target: 30, after: '1-5', reward: { item: 'tsuba_lotus' } },
  { id: 'chef_eat', npc: 'chef', name: 'Eat Well', desc: 'Eat 5 dishes during levels.', kind: 'eat', target: 5, reward: { food: { dragon_roll: 1, unagi: 2 } } },
  { id: 'chef_grapes', npc: 'chef', name: 'Grape Harvest', desc: 'Slice 60 Grape Swarms (the loose ones count).', kind: 'kill', fruit: 'grape_mini', target: 60, after: '1-3', reward: { food: { ramen: 1 }, gold: 80 } },
  { id: 'dojo_parry', npc: 'dojo', name: 'The Patient Blade', desc: 'Land 15 perfect parries.', kind: 'perfect', target: 15, reward: { item: 'tsuka_rayskin' } },
  { id: 'dojo_combo', npc: 'dojo', name: 'Flowing Water', desc: 'Reach a 20-hit combo.', kind: 'combo', target: 20, after: '1-4', reward: { gold: 200 } },
  { id: 'dojo_clean', npc: 'dojo', name: 'Untouched', desc: 'Clear a level without taking damage.', kind: 'nodamage', target: 1, after: '1-2', reward: { item: 'kashira_silver' } },
  { id: 'tailor_secrets', npc: 'tailor', name: 'Hidden Threads', desc: 'Find 5 secret chests.', kind: 'secrets', target: 5, reward: { dye: 'plum', gold: 60 } },
  { id: 'tailor_bananas', npc: 'tailor', name: 'Peel Collector', desc: 'Slice 25 Banana Boomerangers.', kind: 'kill', fruit: 'banana', target: 25, after: '1-4', reward: { item: 'happi' } },
  { id: 'merchant_melons', npc: 'merchant', name: 'Bulk Order', desc: 'Slice 12 Watermelon Brutes.', kind: 'kill', fruit: 'watermelon', target: 12, after: '1-6', reward: { gold: 300 } },
];
