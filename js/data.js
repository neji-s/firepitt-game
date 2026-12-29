// ============================================================
//  FIREPITT GAME DATA: edit menu, prices, cook times and levels here.
//  Prices are in pounds. Times are in seconds. See README.md.
// ============================================================

// IN-STORE REWARDS (only on play.firepitt.co.uk). The server reads this too, so a change here changes both.
// target     points needed in one game
// fromShift  the first shift that counts. Endless always counts. Earlier shifts can be farmed by cooking ahead
// days       how long a code lasts
// options    name and text on the card, `staff` is the instruction staff see. Keep the ids (meal, drink, side)
export const REWARDS = {
  target: 5000, fromShift: 6, days: 14,
  options: {
    meal: { name: 'Free meal upgrade', text: 'Feed the flame: a can or water and a regular side, free when you buy any main', staff: 'Free can or water and a £3.49 side. They must buy a main.', icon: 'burger' },
    drink: { name: 'Free drink', text: 'Any canned soft drink or a water', staff: 'One can or water. No purchase needed.', icon: 'can' },
    side: { name: 'Free side', text: 'House Fries, Seasoned Rice, Burnt Slaw, Magic Corn or Fresh Salad', staff: 'One £3.49 side. No purchase needed.', icon: 'fries' },
  },
};

// Where the results screen sends hungry players. `menu` is used for dishes, `feasts` for feasts.
const ORDER = 'https://firepitt.flipdish.menu/order';
export const LINKS = { site: ORDER, menu: ORDER, feasts: ORDER };

// cook   = seconds until the food turns perfect
// window = seconds it stays perfect before it chars
// After charring it burns `CHAR_TIME` seconds later.
export const CHAR_TIME = 3.5;

// GRILLED ITEMS: cook, then glaze. glazes: [fewest, most]
export const GRILL = {
  quarter: { name: 'Quarter Bird', many: 'Quarter Birds', short: 'Quarter', price: 6.99, cook: 8, window: 4.5, glazes: [1, 1] },
  half: { name: 'Half Bird', many: 'Half Birds', short: 'Half Bird', price: 9.49, cook: 10, window: 4.5, glazes: [1, 1] },
  whole: { name: 'Whole Bird', many: 'Whole Birds', short: 'Whole Bird', price: 16.99, cook: 13, window: 5, glazes: [1, 2] },
  thigh: { name: 'Thunder Thigh', many: 'Thunder Thighs', short: 'Thigh', price: 8.49, cook: 7, window: 4, glazes: [1, 1] },
  wings: { name: 'Jumbo Wings', many: 'Jumbo Wings', short: 'Wings', price: 6.99, cook: 6, window: 4.5, glazes: [1, 1] },
  tilapia: { name: 'Torched Tilapia', many: 'Torched Tilapias', short: 'Tilapia', price: 6.99, cook: 5, window: 3.5, glazes: [1, 1] },
};

// FILLINGS for the built dishes
export const FILLINGS = {
  f_chicken: { name: 'Chicken', short: 'Chicken', cook: 5, window: 4 },
  f_tilapia: { name: 'Tilapia', short: 'Tilapia fillet', cook: 4.5, window: 3.5 },
  f_mushroom: { name: 'Mushroom', short: 'Mushroom', cook: 4, window: 4 },
};

// SPECIALS: rare, served with house fries. `coins` is a game value, not a real price.
export const SPECIALS = {
  lamb: { name: 'Lamb Chops', short: 'Lamb', coins: 180, cook: 7, window: 3 },
  sirloin: { name: 'Sirloin Steak', short: 'Sirloin', coins: 200, cook: 8, window: 2.8 },
  wagyu: { name: 'Wagyu Steak', short: 'Wagyu', coins: 260, cook: 6, window: 2.4 },
};

// BUILT DISHES: tap the base, add every part, add a cooked filling.
export const BUILT = {
  firerice: { name: 'Fire & Rice', many: 'bowls of Fire & Rice', short: 'Fire & Rice', price: 8.99, base: 'Seasoned rice', parts: ['onionsalad'] },
  burger: { name: 'Bonfire Burger', many: 'Bonfire Burgers', short: 'Burger', price: 8.99, base: 'Toasted bun', parts: ['gem', 'onion', 'mayo'] },
  green: { name: 'Going Green', many: 'Going Greens', short: 'Going Green', price: 8.49, base: 'Mixed leaf', parts: ['tomato', 'cucumber', 'onion', 'dressing'] },
  pocket: { name: 'Pocket Rocket', many: 'Pocket Rockets', short: 'Pocket', price: 10.99, base: 'Flaky roti', parts: ['gem', 'onion', 'mayo'] },
  blanket: { name: 'Fire Blanket', many: 'Fire Blankets', short: 'Blanket', price: 7.99, base: 'Flatbread', parts: ['gem', 'onion', 'mayo'] },
};
export const PARTS = {
  onionsalad: 'Onion salad', gem: 'Gem lettuce', onion: 'Sliced onion', mayo: 'Firepitt mayo',
  tomato: 'Cherry tomato', cucumber: 'Cucumber', dressing: 'House dressing',
};

export const GLAZES = {
  chermoula: { name: 'Chermoula', short: 'Chermoula', bg: '#2E5A34', hi: '#4F8A45', notes: 'Herby, fresh, zesty' },
  coconut: { name: 'Coconut Curry', short: 'Coconut', bg: '#E8994D', hi: '#F4B872', notes: 'Creamy, umami, warm' },
  huli: { name: 'Huli Huli', short: 'Huli Huli', bg: '#51203B', hi: '#7B3358', notes: 'Sticky, sweet, smoky pineapple BBQ' },
  carolina: { name: 'Carolina Gold', short: 'Carolina', bg: '#D6A13A', hi: '#EDC261', notes: 'Tangy, sweet, mustardy' },
  peri: { name: 'Peri Chooza', short: 'Peri Chooza', bg: '#D9442A', hi: '#F2663F', notes: 'Bold, spicy, tangy' },
  jerk: { name: 'Kingston Jerk', short: 'Jerk', bg: '#24130E', hi: '#4A2217', notes: 'Fiery scotch bonnet and pimento' },
};

export const SIDES = {
  fries: { name: 'House Fries', short: 'Fries', price: 3.49 },
  rice: { name: 'Seasoned Rice', short: 'Rice', price: 3.49 },
  slaw: { name: 'Burnt Slaw', short: 'Slaw', price: 3.49 },
  corn: { name: 'Magic Corn', short: 'Corn', price: 3.49 },
  salad: { name: 'Fresh Salad', short: 'Salad', price: 3.49 },
  mac: { name: 'Mac & Cheese', short: 'Mac', price: 4.49 },
  hasselback: { name: 'Hasselback Potatoes', short: 'Hasselback', price: 4.49 },
};
export const DIPS = {
  d_mayo: { name: 'Firepitt Mayo', short: 'Pitt Mayo', price: 1 },
  d_garlic: { name: 'OG Garlic', short: 'OG Garlic', price: 1 },
  d_ketchup: { name: 'Smoked Ketchup', short: 'Ketchup', price: 1 },
  d_gravy: { name: 'Roast Garlic Gravy', short: 'Gravy', price: 1 },
};
export const DESSERTS = {
  smores: { name: "S'mores Pudding", short: "S'mores", price: 4.99 },
  cheesecake: { name: 'Burnt Cheesecake', short: 'Cheesecake', price: 4.99 },
};
export const DRINKS = {
  bottle: { name: 'Bottled Soft Drink', short: 'Bottle', price: 1.99 },
  can: { name: 'Canned Soft Drink', short: 'Can', price: 1.49 },
  water: { name: 'Water', short: 'Water', price: 1.49 },
};

// "Feed the flame": adds a can or water and one regular (£3.49) side.
export const MEAL = { name: 'Feed the flame', price: 3.49, drinks: ['can', 'water'], sides: ['fries', 'rice', 'slaw', 'corn', 'salad'] };

// FEASTS. In `grill`, wings are listed per grill portion: wingsEach is how many wings a portion holds.
export const FEASTS = {
  campfire: { name: 'The Campfire', price: 13.99, grill: ['quarter', 'wings'], wingsEach: 2, sides: 1, dips: 1, patience: 55 },
  firepitt: { name: 'The Firepitt', price: 29.99, grill: ['whole', 'wings', 'wings'], wingsEach: 2, sides: 2, dips: 2, patience: 70 },
  bonfire: { name: 'The Bonfire', price: 54.49, grill: ['whole', 'whole', 'thigh', 'wings', 'wings'], wingsEach: 3, sides: 4, dips: 4, patience: 100 },
};

// ---------------- SCORING ----------------
export const SCORING = {
  pointsPerPound: 10,
  // Tips are a share of the order value. The Heat combo multiplies the whole tip.
  tipPerfect: 0.25, tipSpeed: 0.2, tipAccuracy: 0.1,
  maxHeat: 5, heatLostOnMistake: 2,
  coinsPerPoint: 0.08, coinsPerStar: 15,
};

// ---------------- REGULARS ----------------
// Named customers with habits. Each shift lists its regulars in LEVELS (`regulars`), and each visits once.
// patience  multiplies how long they wait. tip multiplies their tip
// big       always a huge order: [mains, extras], and takes up two seats
// more      adds one more thing to the order after this many seconds
// fussy     sends back anything charred
// changes   swaps one extra for another after this many seconds
export const REGULARS = {
  gary: { name: 'Gary', about: 'Table for one. Order for six. Then he adds more.', big: [3, 4], more: 12, patience: 0.85, tip: 1.5,
    hello: ['Table for one, please', 'Just a light lunch today', 'I skipped breakfast', 'I\'m not even that hungry'], bye: ['Lovely. What\'s for main?', 'That\'ll do till dinner', 'See you in an hour'], huff: ['I\'m wasting away here'] },
  joan: { name: 'Joan', about: 'Lovely manners. Triple tips.', patience: 1.15, tip: 3,
    hello: ['Take your time, love', 'Smells gorgeous in here'], bye: ['Keep the change, love', 'Best in town, that'], huff: ['I did wait, love'] },
  rita: { name: 'Rita', about: 'Always in a rush. Double tips if you keep up.', patience: 0.62, tip: 2,
    hello: ['I\'m parked on a double yellow', 'Quick as you can', 'Is it ready yet?'], bye: ['Finally. Gorgeous. Bye!', 'Got to run!'], huff: ['I\'ve got a meeting'] },
  pete: { name: 'Pete', about: 'Fussy. Sends back anything charred.', fussy: true, patience: 1.05, tip: 2,
    hello: ['Not one black bit, please', 'I\'ll be inspecting it'], bye: ['Hmm. Acceptable. Very.', 'I have no notes'], huff: ['I shall be writing in'] },
  mabel: { name: 'Mabel', about: 'Changes the order halfway through.', changes: 7, patience: 1.2, tip: 2,
    hello: ['I know exactly what I want', 'The usual. I think'], bye: ['Just what I wanted. I think', 'Ooh, should\'ve had the...'], huff: ['I\'ve changed my mind'] },
};

// Everyone else who drops in. Add or remove names freely (keep them short, and not the same as a regular).
// Looks for these names are in PEOPLE in js/art.js. A new name gets a look of its own automatically.
export const CUSTOMERS = ['Zack', 'Jacob', 'Daniel', 'Dipak', 'Lina', 'Dilara', 'Starzi', 'Moses', 'Ricky', 'Jake', 'Jonah', 'Maxime', 'Griff', 'Zola', 'Anaya'];

// A few guests say hello in their own way when they arrive.
export const HELLOS = { Griff: ['Woof!', 'Sniff sniff... chicken?'], Zola: ['Woof woof!', 'Is that a bone?'], Anaya: ['Goo goo!', 'Ga ga... chippies!'] };

// ---------------- LEVELS ----------------
// time      seconds the doors stay open. Customers inside at the end still get served.
// gap       seconds between arrivals (the next one also comes early if the counter is empty)
// patience  base seconds a customer waits. Bigger orders get extra automatically.
// goals     points needed for 1, 2 and 3 stars. Each mistake also costs one star.
// mix       how likely each order type is
// regulars  who drops in, see REGULARS above
// extras    chance of a side, dip, drink, dessert on a normal order
const ALL_G = ['peri', 'chermoula', 'carolina', 'huli', 'coconut', 'jerk'];
export const LEVELS = [
  { name: 'Light the coals', idea: 'Grill, glaze, serve', blurb: 'Jumbo Wings in one glaze. Learn the ropes.', show: ['wings'],
    tutorial: true, plates: 1, time: 60, gap: 9, maxCustomers: 2, patience: 60, goals: [500, 1000, 1400],
    grill: ['wings'], glazes: ['peri'], mix: { grill: 1 }, extras: {} },
  { name: 'True colours', idea: 'More glazes', blurb: 'Three glazes and the Quarter Bird. Match the name and symbol.', show: ['g:chermoula', 'g:carolina', 'quarter'],
    time: 100, gap: 11, patience: 42, goals: [800, 1600, 2250], regulars: ['joan'],
    grill: ['wings', 'quarter'], glazes: ['peri', 'chermoula', 'carolina'], mix: { grill: 1 }, extras: {} },
  { name: 'Side hustle', idea: 'Sides', blurb: 'Tap a side to add it to the plate. Thunder Thigh joins the grill.', show: ['fries', 'corn', 'thigh'],
    time: 110, gap: 10.5, patience: 40, goals: [900, 2000, 3200], regulars: ['gary'],
    grill: ['wings', 'quarter', 'thigh'], glazes: ['peri', 'chermoula', 'carolina', 'huli'], sides: ['fries', 'rice', 'corn'], mix: { grill: 1 }, extras: { side: 0.8 } },
  { name: 'Take a dip', idea: 'Dips', blurb: 'Four dips, and Torched Tilapia, which cooks fast.', show: ['d_mayo', 'd_gravy', 'tilapia'],
    time: 115, gap: 10, patience: 38, goals: [1000, 2100, 3250], regulars: ['rita'],
    grill: ['wings', 'quarter', 'thigh', 'tilapia'], glazes: ['peri', 'chermoula', 'carolina', 'huli', 'coconut'], sides: ['fries', 'rice', 'corn', 'slaw'], dips: ['d_mayo', 'd_garlic', 'd_ketchup', 'd_gravy'], mix: { grill: 1 }, extras: { side: 0.55, dip: 0.6 } },
  { name: 'Built different', idea: 'Built dishes', blurb: 'Grill a filling, tap the base, add the parts.', show: ['burger', 'firerice', 'f_chicken'],
    time: 115, gap: 11, patience: 45, goals: [1000, 2100, 3250], regulars: ['pete'],
    grill: ['wings', 'thigh'], glazes: ['peri', 'chermoula', 'huli'], fillings: ['f_chicken', 'f_mushroom'], built: ['burger', 'firerice'], sides: ['fries', 'corn'], dips: ['d_mayo', 'd_ketchup'], mix: { grill: 0.35, built: 0.65 }, extras: { side: 0.35, dip: 0.25 } },
  { name: 'Wrap it up', idea: 'Every built dish', blurb: 'Pocket Rocket, Fire Blanket and Going Green.', show: ['pocket', 'blanket', 'green'],
    time: 120, gap: 11, patience: 47, goals: [1050, 2300, 3600], regulars: ['gary', 'joan'],
    grill: ['wings', 'quarter'], glazes: ['peri', 'carolina', 'coconut', 'jerk'], fillings: ['f_chicken', 'f_tilapia', 'f_mushroom'], built: ['burger', 'firerice', 'green', 'pocket', 'blanket'], sides: ['fries', 'slaw', 'salad'], dips: ['d_mayo', 'd_garlic'], mix: { grill: 0.35, built: 0.65 }, extras: { side: 0.35, dip: 0.3 } },
  { name: 'Feed the flame', idea: 'Meals', blurb: 'A meal adds a can or water and a regular side.', show: ['can', 'water', 'fries'],
    time: 120, gap: 10.5, patience: 45, goals: [1050, 2250, 3450], regulars: ['mabel'],
    grill: ['wings', 'quarter', 'thigh', 'tilapia'], glazes: ['peri', 'chermoula', 'carolina', 'huli', 'jerk'], fillings: ['f_chicken', 'f_mushroom'], built: ['burger', 'pocket'], sides: ['fries', 'rice', 'slaw', 'corn', 'salad'], dips: ['d_mayo', 'd_ketchup'], drinks: ['can', 'water'], mix: { grill: 0.6, built: 0.4 }, meal: 0.6, extras: { side: 0.2, dip: 0.3, drink: 0.2 } },
  { name: 'Sweet smoke', idea: 'Desserts', blurb: 'Save room for pudding. Half Bird is on too.', show: ['smores', 'cheesecake', 'half'],
    time: 120, gap: 9.5, patience: 39, goals: [1350, 2900, 4500], regulars: ['rita', 'pete'],
    grill: ['wings', 'half', 'thigh', 'tilapia'], glazes: ALL_G, fillings: ['f_chicken', 'f_tilapia'], built: ['firerice', 'blanket'], sides: ['fries', 'corn', 'mac', 'hasselback', 'salad'], dips: ['d_mayo', 'd_garlic', 'd_gravy'], desserts: ['smores', 'cheesecake'], drinks: ['bottle', 'can', 'water'], mix: { grill: 0.65, built: 0.35 }, meal: 0.3, extras: { side: 0.35, dip: 0.3, drink: 0.2, dessert: 0.5 } },
  { name: 'Two-tone', idea: 'Two-glaze Whole Birds', blurb: 'Whole Birds can wear two glazes. Brush on both.', show: ['whole'],
    time: 120, gap: 10.5, patience: 41, goals: [1450, 3200, 5000], regulars: ['gary', 'mabel'],
    grill: ['whole', 'half', 'wings', 'thigh'], glazes: ALL_G, fillings: ['f_chicken', 'f_mushroom'], built: ['burger', 'green'], sides: ['fries', 'rice', 'mac', 'slaw'], dips: ['d_mayo', 'd_garlic', 'd_ketchup', 'd_gravy'], desserts: ['cheesecake'], drinks: ['can', 'water'], mix: { grill: 0.75, built: 0.25 }, boost: { whole: 3 }, meal: 0.25, extras: { side: 0.35, dip: 0.35, drink: 0.1, dessert: 0.15 } },
  { name: 'Prime time', idea: 'Specials', blurb: 'Lamb, Sirloin and Wagyu. No glaze, always with fries, tiny perfect window.', show: ['lamb', 'sirloin', 'wagyu'],
    time: 120, gap: 9.5, patience: 38, goals: [1650, 3700, 5700], regulars: ['pete', 'rita', 'joan'],
    grill: ['whole', 'wings', 'tilapia'], glazes: ALL_G, specials: ['lamb', 'sirloin', 'wagyu'], fillings: ['f_chicken', 'f_tilapia'], built: ['pocket', 'burger'], sides: ['fries', 'mac', 'corn', 'hasselback'], dips: ['d_mayo', 'd_garlic', 'd_gravy'], desserts: ['smores'], drinks: ['bottle', 'can', 'water'], mix: { grill: 0.45, built: 0.25, special: 0.3 }, meal: 0.25, extras: { side: 0.35, dip: 0.35, drink: 0.15, dessert: 0.15 } },
  { name: 'Feast mode', idea: 'Feasts', blurb: 'Big platters for big tables. The Campfire, then The Firepitt.', show: ['quarter', 'whole', 'wings'],
    time: 85, gap: 9.5, patience: 38, goals: [1400, 3000, 4600], regulars: ['gary', 'rita'], feasts: ['campfire', 'firepitt'],
    grill: ['quarter', 'whole', 'wings', 'thigh'], glazes: ALL_G, fillings: ['f_chicken', 'f_mushroom'], built: ['firerice', 'blanket'], sides: ['fries', 'rice', 'slaw', 'corn', 'mac'], dips: ['d_mayo', 'd_garlic', 'd_ketchup', 'd_gravy'], drinks: ['can', 'water'], mix: { grill: 0.7, built: 0.3 }, meal: 0.3, extras: { side: 0.35, dip: 0.35 } },
  { name: 'The Bonfire', idea: 'The final feast', blurb: 'Full menu, full house. Then The Bonfire walks in.', show: ['whole', 'thigh', 'wings'],
    time: 90, gap: 9, patience: 37, goals: [1550, 3500, 5400], regulars: ['gary', 'mabel', 'rita'], feasts: ['bonfire'],
    grill: ['quarter', 'half', 'whole', 'thigh', 'wings', 'tilapia'], glazes: ALL_G, specials: ['sirloin'], fillings: ['f_chicken', 'f_tilapia', 'f_mushroom'], built: ['burger', 'green', 'pocket'], sides: ['fries', 'rice', 'slaw', 'corn', 'salad', 'mac', 'hasselback'], dips: ['d_mayo', 'd_garlic', 'd_ketchup', 'd_gravy'], desserts: ['smores', 'cheesecake'], drinks: ['bottle', 'can', 'water'], mix: { grill: 0.6, built: 0.3, special: 0.1 }, meal: 0.3, extras: { side: 0.3, dip: 0.3, drink: 0.1, dessert: 0.2 } },
];

// ENDLESS: starts gentle and speeds up. Every `feastEvery` orders a feast arrives.
export const ENDLESS = {
  name: 'Endless', endless: true, time: Infinity, gap: 11, gapMin: 2.6, patience: 42, patienceMin: 13, rampOrders: 45, feastEvery: 12, goals: [0, 0, 0],
  grill: Object.keys(GRILL), glazes: ALL_G, specials: Object.keys(SPECIALS), fillings: Object.keys(FILLINGS), built: Object.keys(BUILT),
  sides: Object.keys(SIDES), dips: Object.keys(DIPS), desserts: Object.keys(DESSERTS), drinks: Object.keys(DRINKS),
  mix: { grill: 0.55, built: 0.33, special: 0.12 }, meal: 0.25, extras: { side: 0.35, dip: 0.3, drink: 0.12, dessert: 0.15 }, feasts: ['campfire', 'firepitt', 'bonfire'],
  regulars: Object.keys(REGULARS), regularEvery: 4,
};

// ---------------- UPGRADES ---------------- (cost and value per step)
export const BASE_GRILL_SLOTS = 4;
export const UPGRADES = {
  grill: { name: 'Bigger grill', text: 'One extra space on the grill', costs: [150, 400], values: [1, 2] },
  window: { name: 'Steady coals', text: 'Food stays perfect for longer', costs: [120, 260, 450], values: [0.15, 0.3, 0.5] },
  patience: { name: 'Comfy seats', text: 'Customers wait longer', costs: [120, 260, 450], values: [0.1, 0.2, 0.3] },
  prep: { name: 'Prep station', text: 'Each tap adds more parts to built dishes', costs: [200, 380], values: [2, 9] },
};
