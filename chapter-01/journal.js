// Every region has three wildlife sightings, three sounds and three keepsakes.
export const places = [
  'Singing Tree Forest',
  'Whispering Falls',
  'Bamboo Valley',
  'Mango Grove',
  'Coral Lagoon',
  'Moonlight Mountain',
];
export const icons = ['🌳', '💧', '🎋', '🥭', '🐚', '🌙'];
export const discoveries = [
  'Bark Moth|Button Snail|Leaf Beetle|Root Drum|Hollow Whistle|Rain Bell|Twin Seed|Gold Petal|Curled Reed',
  'Blue Skimmer|Pebble Frog|Glass Shrimp|Plink Cave|Splash Scale|Hiccup Spring|Water Pearl|Silver Thread|Round Stone',
  'Speckled Gecko|Lantern Bug|Stripe Snail|Pipe Trio|Bamboo Clock|Soft Sneeze|Leaf Fan|Tiny Bobbin|Wind Seed',
  'Velvet Moth|Honey Bee|Leaf Cricket|Bark Bass|Pip Patter|Rumble Run|Heart Stone|Orange Tassel|Star Leaf',
  'Fan Crab|Needle Fish|Sand Hopper|Reef Rattle|Low Sigh|Wet Chime|Sea Glass|Driftwood Moon|Empty Bonnet',
  'Dusk Moth|Cave Cricket|Golden Bat|Double Knock|Stone Choir|Faraway Peep|Moon Pebble|Light Husk|Silver Curl',
].map((str, j) =>
  str.split('|').map((name, i) => [
    name,
    ...(j === 1
      ? [
          [16, 1],
          [18.1, 3.92],
          [31.42, 4],
          [29.52, 0.23],
          [32.31, 1.88],
          [15.85, 4.26],
          [30.21, 3.93],
          [12.94, 1.22],
          [13.5, 4.34],
        ]
      : j === 0
        ? [
            [-2, -0.91],
            [9.9, -0.73],
            [-9.28, 0.63],
            [1.24, 3.84],
            [-5.61, 3.72],
            [5.11, -0.55],
            [-3.24, 4.26],
            [-9.68, 4.46],
            [7.84, 4.68],
          ]
        : j === 2
          ? [
              [-9.24, 0.87],
              [6.34, 3.66],
              [-3.67, 4.32],
              [-6.67, 1.16],
              [8.82, -0.4],
              [3.89, 1.74],
              [-8, 4.23],
              [0.03, 1.78],
              [9.36, 4.14],
            ]
          : [
              [-9.29, -0.57],
              [-4.46, 4.34],
              [1.84, 4.28],
              [4.22, 0.34],
              [8.58, 4.07],
              [-1.84, 0.09],
              [9.48, 0.11],
              [-7.21, 3.81],
              [0.17, 2.51],
            ])[i],
  ]),
);
// Each short walk uses named destinations, with a separate save for every leg.
const routes = [
  [
    [-8, 2],
    [-2, 1],
    [0, -0.4],
    [4.31, 3.8],
    [8, 0],
    [1, 3.94],
    [-6, 4.21],
    [5.35, 0.31],
    [-2.93, -1.27],
  ],
  [
    [16, 1.68],
    [18.23, 3.79],
    [31.5, 1.17],
    [29.49, 3.69],
    [17.77, 1.56],
    [14, 3.44],
  ],
  [
    [-8, 3.51],
    [-4.24, 2.43],
    [-2.61, 1.76],
    [0.14, 1.74],
    [2.71, 1.74],
    [5.47, 0.71],
    [8.69, 3.4],
    [-4.42, 0.32],
  ],
  [
    [-7, 2],
    [0.41, 1.44],
    [3.7, 0.23],
    [6.8, 1],
    [8.35, 3.9],
    [-3.86, 3.62],
  ],
  [
    [-7, 3.55],
    [-5.82, 0.39],
    [1, 0.26],
    [4.61, -1],
    [7.21, 2.15],
    [-0.84, 3.75],
  ],
  [
    [-5.46, 0.41],
    [-2.42, 3.38],
    [0.2, 0.12],
    [3.07, 3.33],
    [5.53, 0.19],
    [7.97, 1.88],
  ],
];
const jobs = [
  [
    'Pillow talk|0 Pick a soft leaf|2 Tuck it beside the chick|Toto has a new pillow.',
    'A picnic for three|0 Gather bananas|5 Lay three leaf plates|2 Share breakfast|Three very full tummies!',
    'A patch of sun|4 Borrow a leaf cup|3 Water the garden|A butterfly comes to visit.',
    'Hide and peep|6 Find the first prints|7 Listen for a peep|2 Peek behind the nest|All three chicks peep together.',
    'A rainy roof|0 Gather a frond|1 Weave the edges|8 Tuck it over a root|A dry spot for a rainy day.',
  ],
  [
    'Diving judges|0 Gather a lily seat|1 Put it beside the pool|4 Invite the judges|Bubbles wins three perfect tens!',
    'A thirsty fern|2 Fill a hollow pipe|3 Water the fern|The fern unfolds in the sun.',
    'Nursery rounds|1 Steady the near pad|3 Check the far bank|Two blue wings shimmer.',
    'A dry seat|5 Find a sunny stone|4 Call Toto|Toto slept through the storm.',
    'Bubble post|3 Fold a leaf letter|0 Catch it downstream|5 Read the reply|The chicks send two little taps.',
  ],
  [
    'Lunch in transit|0 Fetch a leaf|1 Feed the last snail|Lunch takes a whole afternoon.',
    'Five whistles|2 Start a tune|3 Play the middle rail|4 Whistle for Ziggy|The bridge plays five notes.',
    'Knot school|7 Lower the vine|1 Tie one end|2 Loop the other|Ziggy swings above the water.',
    'A floating bed|6 Pick soft leaves|5 Pack the raft|4 Set the beetle afloat|The beetle lies back and waves.',
    'Green wind|0 Catch a ribbon|7 Check the breeze|3 Tie it on the bridge|The chime hums under your feet.',
  ],
  [
    'Fruit mail|1 Choose a mango|4 Add a lychee|0 Send it with Pip|A picnic parcel for home.',
    'A better view|2 Call the basket|4 Turn the lookout|Kiki spots the beach.',
    'Roll with it|1 Send a fruit downhill|3 Try the second track|Two notes roll back up.',
    'Pink footprints|0 Follow the footprints|5 Pick up a bow|0 Return it to Pip|Pip bows to say thank you.',
    'An upside-down feast|3 Pick a ripe fruit|1 Hang it for Lulu|Lulu prefers dinner upside down.',
  ],
  [
    'On the guest list|4 Gather a shell|5 Find another seat|2 Invite the band|The crab’s cousin taps along.',
    'Little lighthouse|0 Lift a pale stone|1 Stack another|3 Top the tower|One firefly lights the pier.',
    'Sandy detour|1 Find the hatchlings|0 Go round the castle|5 Follow their tracks|A heart drawn in the sand.',
    'Raft supper|4 Pick a coconut|3 Deliver it to Toto|A sea shanty for supper.',
    'The quietest band|0 Pick two leaves|2 Soften the shells|1 Check the babies|The turtles are fast asleep.',
  ],
  [
    'The little guide|1 Call a lost glow|2 Carry it to the ledge|A nightlight for the cave.',
    'Long ears|0 Trace the bat|1 Add a leaf shadow|0 Look for the rabbit|Two long ears wiggle.',
    'High tea|2 Find a lychee|0 Take it to Lulu|Lulu shares her perch.',
    'A sky flower|1 Start a spiral|3 Draw a petal|2 Join the lights|A flower blooms overhead.',
    'Goodnight, island|0 Hum the chick’s reply|5 Listen to the mountain|The whole island answers.',
  ],
];
export const favours = jobs.flatMap((list, j) =>
  list.map((text) => {
    const [name, ...parts] = text.split('|'),
      end = parts.pop();
    return { name, end, j, legs: parts.map((part) => [...routes[j][Number(part[0])], part.slice(2)]) };
  }),
);

// Signposts along the trail. The forest and falls also share a continuous path.
export const exits = [
  [[-9.87, 1.95, 2, -1]],
  [[32.33, 2.22, 4, 1]],
  [
    [-9.96, 2.08, 3, -1],
    [9.96, 2.08, 0, 1],
  ],
  [
    [-9.96, 2.08, 2, -1],
    [9.96, 2.08, 4, 1],
  ],
  [
    [-9.96, 2.08, 3, -1],
    [9.96, 2.08, 1, 1],
    [4.57, -1.12, 5, 1],
  ],
  [
    [-9.96, 2.08, 4, -1],
    [9.96, 2.08, 0, 1],
  ],
];
