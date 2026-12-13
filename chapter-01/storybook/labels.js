// Icon keys in the story data also determine the spoken description of
// non-textual puzzle cues. Keep complete words as selectable DOM labels.
const art = {
  '💧': 'water',
  '🎋': 'cane',
  '🥭': 'mango',
  '🐚': 'conch',
  '✨': 'stars',
  '🦇': 'face4',
  '🍃': 'leaf',
  '🐦': 'face12',
  '🔒': 'lock',
  '📖': 'book',
  '🌱': 'seed',
  '🪶': 'quill',
  '🌺': 'flower',
  '🎵': 'music',
  '🗺': 'map',
  '🌸': 'pink',
  '🌿': 'leaf',
  '♫': 'music',
  '🌼': 'daisy',
  '🪸': 'shellPink',
  '☀': 'shellGold',
  '🟣': 'shellViolet',
  '🐣': 'face0',
  '🌙': 'face15',
  '🦎': 'face5',
  '🪵': 'log',
  '🐢': 'face1',
  '🧺': 'basket',
  '🔎': 'search',
  '🦀': 'face8',
  '🪷': 'lily',
  '🐸': 'face6',
  '🪺': 'nest',
  '🔴': 'red',
  '🟡': 'yellow',
  '🔵': 'blue',
  '🍌': 'fruit',
  '🌾': 'reeds',
  '🌳': 'face13',
  '✓': 'check',
  '🔊': 'speaker',
};
const descriptions = {
  red: 'Red mushroom',
  yellow: 'Yellow mushroom',
  blue: 'Blue mushroom',
  lock: 'Locked',
  check: 'Complete',
};
export function icon(name) {
  const el = document.createElement('span');
  el.className = 'paint ' + name;
  el.style.background = 'var(--' + name + ')';
  if (descriptions[name]) {
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', descriptions[name]);
  } else el.setAttribute('aria-hidden', 'true');
  return el;
}
const previous = new WeakMap();
export function lettering(el, text) {
  // Only the two per-frame HUD nodes are exclusively owned here.
  if (el.id === 'task' || el.id === 'help') {
    if (previous.get(el) === text) return;
    previous.set(el, text);
  }
  const pieces = String(text).split(/([\p{Extended_Pictographic}♫✓])\uFE0F?/gu);
  el.replaceChildren(
    ...pieces.map((part) => {
      let name = art[part];
      if (part === '🐢' && /turtle|babies|wet/i.test(text)) name = 'face7';
      return name ? icon(name) : part;
    }),
  );
}
export function dialogue(el, row) {
  const [name, id] = {
    Narrator: ['Narrator', 13],
    'Smallest chick': ['Smallest chick', 0],
    'Toto the tortoise': ['Toto', 1],
    'Didi the dodo': ['Didi', 12],
    'Bubbles the frog': ['Bubbles', 6],
  }[row.Character] || [row.Character, 13];
  const speaker = document.createElement('b');
  speaker.textContent = name;
  el.replaceChildren(icon('face' + id), speaker, row['Spoken line']);
}
