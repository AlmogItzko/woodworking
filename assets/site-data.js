/* ------------------------------------------------------------------
   EDIT THIS FILE to change prices, checkout links and contact details.
   Everything marked TODO must be filled in before going live.
------------------------------------------------------------------- */
window.SITE = {
  brand: 'shoresh.plans',
  whatsapp: '9725XXXXXXXX',            // TODO: your number, international format, no + or spaces
  email: 'hello@example.com',          // TODO
  currency: '$',
  // Checkout: paste the product links from Payhip / Lemon Squeezy / Gumroad / Shopify.
  // A link left as '#' shows the button as "Coming soon".
  bundles: {
    outdoor: { price: 'TODO', url: '#' },
    allAccess: { price: 'TODO', url: '#' }
  }
};

window.PLANS = [
  {
    id: 'balcony-bench', model: 'bench', name: 'Balcony bench with storage',
    category: 'balcony', level: 'Beginner', time: 'weekend', tools: 'power',
    size: '1200 × 450 × 460 mm', sizeImperial: '47¼ × 17¾ × 18⅛ in', parts: 12,
    price: 'TODO', url: '#', featured: true,
    blurb: 'A lidded bench that hides cushions, tools or kids’ toys and seats two on the smallest balcony.'
  },
  {
    id: 'rail-table', model: 'table', name: 'Fold-down rail table',
    category: 'balcony', level: 'Beginner', time: 'afternoon', tools: 'drill',
    size: '900 × 400 mm top', sizeImperial: '35½ × 15¾ in top', parts: 7,
    price: 'TODO', url: '#', featured: true,
    blurb: 'Hangs on the balcony railing, folds flat when you need the space back.'
  },
  {
    id: 'raised-planter', model: 'planter', name: 'Raised planter, 3 sizes',
    category: 'garden', level: 'Beginner', time: 'afternoon', tools: 'power',
    size: '800 × 400 × 700 mm', sizeImperial: '31½ × 15¾ × 27½ in', parts: 9,
    price: 'TODO', url: '#', featured: true,
    blurb: 'Waist-height herb garden. One plan, three sizes, all from standard boards.'
  },
  {
    id: 'pergola-kit', model: 'pergola', name: 'Pergola, 3 × 3 m',
    category: 'garden', level: 'Intermediate', time: 'longer', tools: 'power',
    size: '3000 × 3000 × 2400 mm', sizeImperial: '9 10 × 9 10 × 7 10 ft', parts: 13,
    price: 'TODO', url: '#', featured: true,
    blurb: 'Freestanding shade for a yard or roof terrace, with an optional sukkah conversion.'
  },
  {
    id: 'step-stool', model: 'stool', name: 'Kitchen step stool',
    category: 'indoor', level: 'Beginner', time: 'afternoon', tools: 'drill',
    size: '420 × 300 × 450 mm', sizeImperial: '16½ × 11¾ × 17¾ in', parts: 9,
    price: 'TODO', url: '#', featured: false,
    blurb: 'Sturdy enough to stand on, good-looking enough to leave out.'
  },
  {
    id: 'wall-shelf', model: 'shelf', name: 'Floating wall shelf',
    category: 'indoor', level: 'Beginner', time: 'afternoon', tools: 'drill',
    size: '900 × 220 mm', sizeImperial: '35½ × 8¾ in', parts: 4,
    price: 'TODO', url: '#', featured: false,
    blurb: 'A hidden-bracket shelf for kitchens and living rooms.'
  }
];

window.PLAN_LABELS = {
  category: { balcony: 'Balcony', garden: 'Garden', indoor: 'Indoor' },
  time: { afternoon: 'One afternoon', weekend: 'A weekend', longer: 'Longer project' },
  tools: { drill: 'Drill only', power: 'Basic power tools', workshop: 'Full workshop' }
};

/* Finished pieces sold in Israel (shop by room).
   price: shekels, or 'TODO'. plan: id of the matching plan above, or null.
   photo: path to a real photo, e.g. 'photos/oak-bed.jpg' (leave '' to show the placeholder). */
window.SHOP = {
  currency: '₪',
  rooms: [
    { id: 'bedroom', name: 'Bedroom', line: 'Beds, nightstands, benches', note: 'Bedroom, oak bed and nightstand, morning light' },
    { id: 'outdoor', name: 'Balcony and garden', line: 'Benches, tables, planters, pergolas', note: 'Balcony at sunset, bench, planters, city view' },
    { id: 'kitchen', name: 'Kitchen', line: 'Boards, shelves, step stools', note: 'Kitchen counter with boards and a shelf' },
    { id: 'living', name: 'Living room', line: 'Coffee tables, shelving', note: 'Living room, coffee table and shelving' },
    { id: 'dining', name: 'Dining and Shabbat', line: 'Tables, challah boards, Judaica', note: 'Shabbat table, challah board and candles' },
    { id: 'gifts', name: 'Gifts', line: 'Engraved and personal', note: 'Gift-wrapped engraved board' }
  ]
};

window.PRODUCTS = [
  { id: 'oak-bed', name: 'Oak bed frame', room: 'bedroom', meta: 'Solid oak · double or queen', price: 'TODO', plan: null, isNew: true, photo: '' },
  { id: 'oak-nightstand', name: 'Oak nightstand', room: 'bedroom', meta: 'One drawer, open shelf', price: 'TODO', plan: null, isNew: true, photo: '' },
  { id: 'balcony-bench', name: 'Balcony bench with storage', room: 'outdoor', meta: 'Iroko · 120 cm', price: 'TODO', plan: 'balcony-bench', isNew: true, photo: '' },
  { id: 'rail-table', name: 'Fold-down rail table', room: 'outdoor', meta: 'Teak · hangs on any railing', price: 'TODO', plan: 'rail-table', isNew: false, photo: '' },
  { id: 'raised-planter', name: 'Raised planter', room: 'outdoor', meta: 'Cedar · 3 sizes', price: 'TODO', plan: 'raised-planter', isNew: false, photo: '' },
  { id: 'privacy-screen', name: 'Slatted privacy screen', room: 'outdoor', meta: 'Oiled pine · modular', price: 'TODO', plan: null, isNew: false, photo: '' },
  { id: 'pergola', name: 'Pergola, built and installed', room: 'outdoor', meta: '3 × 3 m · made to measure', price: 'TODO', plan: 'pergola-kit', isNew: false, photo: '' },
  { id: 'step-stool', name: 'Kitchen step stool', room: 'kitchen', meta: 'Oak · hard-wax oil', price: 'TODO', plan: 'step-stool', isNew: false, photo: '' },
  { id: 'wall-shelf', name: 'Floating wall shelf', room: 'kitchen', meta: '90 cm · hidden bracket', price: 'TODO', plan: 'wall-shelf', isNew: true, photo: '' },
  { id: 'olive-board', name: 'Olive wood serving board', room: 'kitchen', meta: 'Each one unique', price: 'TODO', plan: null, isNew: false, photo: '' },
  { id: 'coffee-table', name: 'Low coffee table', room: 'living', meta: 'Oak · 110 × 60 cm', price: 'TODO', plan: null, isNew: false, photo: '' },
  { id: 'dining-table', name: 'Dining table', room: 'dining', meta: 'Made to measure · 6 to 10 seats', price: 'TODO', plan: null, isNew: false, photo: '' },
  { id: 'challah-board', name: 'Challah board', room: 'dining', meta: 'Olive or oak · engraving', price: 'TODO', plan: null, isNew: false, photo: '' },
  { id: 'engraved-board', name: 'Engraved gift board', room: 'gifts', meta: 'Your names, laser engraved', price: 'TODO', plan: null, isNew: false, photo: '' }
];

/* Shop the room: points on the big photo (x, y in % of the photo). */
window.SHOP_THE_ROOM = {
  title: 'A balcony in Tel Aviv',
  note: 'Styled balcony, wide shot, golden hour',
  photo: '',
  spots: [
    { product: 'balcony-bench', x: 34, y: 66 },
    { product: 'rail-table', x: 66, y: 48 },
    { product: 'raised-planter', x: 82, y: 72 },
    { product: 'privacy-screen', x: 16, y: 34 }
  ]
};
