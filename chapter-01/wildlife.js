// Same order as the turntable models in cast.js. The last six are general
// animal observations, not species identifications from stylised models.
export const animals = [
  {
    name: 'Little chick',
    kind: 'Dodo',
    home: 'Long ago in Mauritius',
    question: 'I flap my tiny wings. How can I get back to our nest?',
    choices: ['Fly up high', 'Walk with Didi'],
    answer: 1,
    clue: 'Look at my feet. Let’s leave two trails of footprints!',
    fact: 'Dodos walked and couldn’t fly. They lived only on Mauritius. Today they’re extinct. That means there are no living dodos left.',
  },
  {
    name: 'Toto',
    kind: 'Giant tortoise',
    home: 'From the Seychelles',
    question: 'A tortoise eats fruit here. What might it leave in its poo far away?',
    choices: ['Seeds', 'Feathers'],
    answer: 0,
    clue: 'Imagine opening a mango. What’s inside?',
    fact: 'Seeds can grow into trees! People brought Aldabra giant tortoises from the Seychelles to Île aux Aigrettes, near Mauritius. They help spread seeds.',
  },
  {
    name: 'Pip',
    kind: 'Pink pigeon',
    home: 'Endemic to Mauritius',
    question: 'I’ve been rolling mangoes all morning. What could a pink pigeon eat for lunch?',
    choices: ['A fish', 'A piece of fruit'],
    answer: 1,
    clue: 'My lunch grows on a tree. It might even be a leaf!',
    fact: 'Pink pigeons eat fruit, leaves and flowers. They’re endemic to Mauritius. That means this is the only place they live naturally.',
  },
  {
    name: 'Kiki',
    kind: 'Mauritius kestrel',
    home: 'Endemic to Mauritius',
    question: 'That lift was fun! Now I need a snug nest. Where shall I look?',
    choices: ['A hole in a tree', 'A rock pool'],
    answer: 0,
    clue: 'Think of a little room high above the ground.',
    fact: 'Mauritius kestrels nest in tree holes. People put up nest boxes when there aren’t enough holes. These little falcons live naturally only in Mauritius.',
  },
  {
    name: 'Lulu',
    kind: 'Fruit bat',
    home: 'Mauritius and nearby islands',
    question: 'The sun is down. I carry fruit across the forest. What could sprout where I drop a seed?',
    choices: ['A young tree', 'A baby bat'],
    answer: 0,
    clue: 'Look for a tiny green shoot pushing up through the soil.',
    fact: 'The Mauritius flying fox is a fruit bat. It carries seeds to new places. You can find these bats on Réunion too!',
  },
  {
    name: 'Ziggy',
    kind: 'Day gecko',
    home: 'Ornate day gecko • Mauritius',
    question: 'Achoo! I’ve got pollen on my nose. Where did I lick up sweet nectar?',
    choices: ['On a pebble', 'In a flower'],
    answer: 1,
    clue: 'Look for petals. A sweet drink is hiding inside.',
    fact: 'The ornate day gecko lives naturally only in Mauritius. As it licks nectar, it can carry pollen to the next flower and help it make seeds.',
  },
  {
    name: 'Bubbles',
    kind: 'Frog',
    home: 'By the falls',
    question: 'Before I could hop, I swam with a wriggly tail. What was I?',
    choices: ['A tadpole', 'A chick'],
    answer: 0,
    clue: 'I looked a little like a fish with a round head.',
    fact: 'Many frogs begin life in water as tadpoles. As they grow legs, their tails shrink away. Then it’s time to hop!',
  },
  {
    name: 'Sea turtle',
    kind: 'Hatchling',
    home: 'In the seas around Mauritius',
    question: 'I’m following the waves. Where did my mother hide my egg?',
    choices: ['In a tree', 'Under the sand'],
    answer: 1,
    clue: 'She dug a hole with her back flippers on the beach.',
    fact: 'Baby sea turtles dig up through the sand and head for the sea. Green and hawksbill turtles both swim in the waters of Mauritius.',
  },
  {
    name: 'Shore crab',
    kind: 'Crab',
    home: 'In the rock pools',
    question: 'Click, click! What can I use to pick up a bit of food?',
    choices: ['My claws', 'My eyes'],
    answer: 0,
    clue: 'Turn me around. Can you spot two little pincers?',
    fact: 'A crab uses its claws to grab food and tear it into smaller bites. Can you pinch your fingers together like a claw?',
  },
  {
    name: 'Blue butterfly',
    kind: 'Butterfly',
    home: 'Among the flowers',
    question: 'I used to crawl along a leaf. What was I before I grew wings?',
    choices: ['A tadpole', 'A caterpillar'],
    answer: 1,
    clue: 'I had lots of little legs and nibbled leaves.',
    fact: 'A caterpillar becomes a pupa. Inside, it changes into a butterfly. Look for matching patterns on my two sides.',
  },
  {
    name: 'Dragonfly',
    kind: 'Flying insect',
    home: 'Above the water',
    question: 'Turn me around and count my wings. How many help me fly over the water?',
    choices: ['Two', 'Four'],
    answer: 1,
    clue: 'Count two on one side. Now look on the other side.',
    fact: 'Dragonflies have four wings. Before they can fly, young dragonflies live underwater.',
  },
  {
    name: 'Firefly',
    kind: 'Glowing insect',
    home: 'After dark',
    question: 'My tiny light blinks in the dark. Am I really a fly or a beetle?',
    choices: ['A beetle', 'A fly'],
    answer: 0,
    clue: 'My name is a trick. I belong to the same group as ladybirds!',
    fact: 'A firefly is a beetle. Fireflies can send messages to one another with flashes of light. Can you blink back?',
  },
];

export function companion(step, S) {
  if (step < 3) return 0;
  if (step < 6) return 1;
  if (step < 9) return 9;
  if (step < 16) return step === 9 || step === 11 || step === 12 ? 10 : 6;
  const q = S.progress[S.zone];
  switch (S.zone) {
    case 1:
      return 6;
    case 2:
      return q === 3 ? 1 : 5;
    case 3:
      return q < 2 ? 2 : 3;
    case 4:
      return q < 2 ? 7 : 8;
    case 5:
      return q < 2 ? 4 : 11;
    default:
      return 0;
  }
}
