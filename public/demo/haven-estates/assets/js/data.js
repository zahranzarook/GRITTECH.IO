/* Haven Estates: demo content. Edit this file to change listings, areas, agents and reviews.
   Images live in /assets/img (WebP). Prices are placeholders. */
window.HavenData = {
  brand: { name: 'Haven Estates' },

  /* Map coordinates use a 900 x 560 canvas (see map.js). */
  areas: [
    { id: 'hillcrest',  name: 'Hillcrest',   avg: '$1.85M', count: 24, cx: 180, cy: 150, pts: '70,80 290,55 310,150 295,245 120,250 55,170' },
    { id: 'midtown',    name: 'Midtown',     avg: '$1.12M', count: 61, cx: 430, cy: 145, pts: '290,55 540,45 575,140 560,240 295,245 310,150' },
    { id: 'greenfield', name: 'Greenfield',  avg: '$860K',  count: 47, cx: 700, cy: 150, pts: '540,45 820,70 845,190 790,250 560,240 575,140' },
    { id: 'harbour',    name: 'Harbour',     avg: '$1.46M', count: 33, cx: 185, cy: 375, pts: '120,250 295,245 305,360 280,480 130,500 60,400' },
    { id: 'oldquarter', name: 'Old Quarter', avg: '$1.03M', count: 52, cx: 430, cy: 365, pts: '295,245 560,240 575,350 540,490 280,480 305,360' },
    { id: 'riverside',  name: 'Riverside',   avg: '$940K',  count: 41, cx: 690, cy: 370, pts: '560,240 790,250 840,360 800,480 540,490 575,350' }
  ],

  listings: [
    { id: 1,  title: 'Concrete House with Pool',   area: 'hillcrest',  address: '14 Ashgrove Lane',     mode: 'buy',     type: 'Villa',     price: 2450000, beds: 5, baths: 4, sqft: 5200, img: 'listing-01', alt: 'Two-storey concrete and timber house with a slim pool at golden hour', x: 170, y: 120, featured: true,
      gallery: ['listing-01', 'compare-day', 'compare-night', 'listing-06', 'hero', 'listing-04'] },
    { id: 2,  title: 'Skyline Penthouse',          area: 'midtown',    address: '88 Meridian Row',      mode: 'buy',     type: 'Apartment', price: 1890000, beds: 3, baths: 3, sqft: 2480, img: 'listing-02', alt: 'Penthouse living room with floor-to-ceiling windows and a soft skyline', x: 430, y: 130, featured: true,
      gallery: ['listing-02', 'gallery-01', 'gallery-02', 'gallery-03', 'gallery-04', 'gallery-05'] },
    { id: 3,  title: 'Brick Townhouse',            area: 'oldquarter', address: '7 Cooper Street',      mode: 'buy',     type: 'Townhouse', price: 1150000, beds: 4, baths: 3, sqft: 2350, img: 'listing-03', alt: 'Dark brick townhouse with a black steel door on a quiet street', x: 400, y: 340,
      gallery: ['listing-03', 'blog-02', 'gallery-02', 'gallery-03', 'gallery-04', 'office'] },
    { id: 4,  title: 'Timber Gable House',         area: 'greenfield', address: '31 Birchwood Drive',   mode: 'buy',     type: 'House',     price: 985000,  beds: 4, baths: 3, sqft: 2900, img: 'listing-04', alt: 'Dark timber-clad family home with warm lights at dusk', x: 690, y: 140,
      gallery: ['listing-04', 'blog-03', 'gallery-01', 'gallery-02', 'gallery-03', 'gallery-04'] },
    { id: 5,  title: 'Warehouse Loft',             area: 'oldquarter', address: '2 Foundry Yard',       mode: 'rent',    type: 'Apartment', price: 5800,    beds: 2, baths: 2, sqft: 1950, img: 'listing-05', alt: 'Loft interior with exposed concrete ceiling and steel-framed windows', x: 500, y: 410,
      gallery: ['listing-05', 'gallery-02', 'gallery-03', 'gallery-04', 'blog-02', 'blog-01'] },
    { id: 6,  title: 'Lakeside Retreat',           area: 'riverside',  address: '5 Waterline Close',    mode: 'buy',     type: 'Villa',     price: 3200000, beds: 4, baths: 4, sqft: 4100, img: 'listing-06', alt: 'Waterside house with a timber deck facing a calm misty lake', x: 700, y: 400, featured: true,
      gallery: ['listing-06', 'gallery-05', 'gallery-03', 'gallery-04', 'listing-01', 'blog-03'] },
    { id: 7,  title: 'Pool Villa',                 area: 'harbour',    address: '21 Saltmarsh Road',    mode: 'rent',    type: 'Villa',     price: 14500,   beds: 6, baths: 6, sqft: 6800, img: 'compare-day', alt: 'Modern villa with a long pool and a flat roof overhang', x: 170, y: 350, compare: true,
      gallery: ['compare-day', 'compare-night', 'listing-01', 'gallery-01', 'gallery-03', 'gallery-04'] },
    { id: 8,  title: 'Haven Tower, Residence 12A', area: 'midtown',    address: '1 Haven Square',       mode: 'offplan', type: 'Apartment', price: 695000,  beds: 2, baths: 2, sqft: 1180, img: 'tower', alt: 'Slender residential tower with stepped balconies seen from below', x: 470, y: 180, from: true,
      gallery: ['tower', 'gallery-01', 'gallery-02', 'gallery-03', 'gallery-04', 'gallery-05'] },
    { id: 9,  title: 'Terrace Residence',          area: 'harbour',    address: '40 Quay Walk',         mode: 'buy',     type: 'Apartment', price: 1320000, beds: 2, baths: 2, sqft: 1640, img: 'gallery-05', alt: 'Apartment terrace with lounge seating over the skyline at dusk', x: 230, y: 420,
      gallery: ['gallery-05', 'gallery-01', 'gallery-02', 'gallery-03', 'gallery-04', 'gallery-06'] },
    { id: 10, title: 'Glass Courtyard House',      area: 'hillcrest',  address: '9 Larch Rise',         mode: 'offplan', type: 'House',     price: 1740000, beds: 4, baths: 4, sqft: 3800, img: 'hero', alt: 'Concrete and glass house with a reflective pool at blue hour', x: 120, y: 190, from: true,
      gallery: ['hero', 'listing-01', 'compare-night', 'gallery-01', 'gallery-03', 'gallery-04'] },
    { id: 11, title: 'Garden Apartment',           area: 'greenfield', address: '16 Linden Court',      mode: 'rent',    type: 'Apartment', price: 3900,    beds: 2, baths: 2, sqft: 1300, img: 'gallery-02', alt: 'Apartment kitchen with a stone island and handleless cabinetry', x: 760, y: 200,
      gallery: ['gallery-02', 'gallery-01', 'gallery-03', 'gallery-04', 'gallery-05', 'blog-02'] },
    { id: 12, title: 'Sky Residence',              area: 'midtown',    address: '1 Haven Square',       mode: 'offplan', type: 'Apartment', price: 2150000, beds: 3, baths: 3, sqft: 2700, img: 'gallery-01', alt: 'Open-plan living and dining area with oak herringbone floors', x: 380, y: 200, from: true,
      gallery: ['gallery-01', 'gallery-05', 'gallery-02', 'gallery-03', 'gallery-04', 'gallery-06'] },
    { id: 13, title: 'Glass Pavilion',             area: 'harbour',    address: '3 Tidewater Mews',     mode: 'buy',     type: 'Villa',     price: 2780000, beds: 4, baths: 4, sqft: 4300, img: 'hero', alt: 'Concrete and glass pavilion house reflected in a still pool at dusk', x: 120, y: 420,
      gallery: ['hero', 'listing-01', 'compare-night', 'gallery-01', 'gallery-03', 'gallery-04'] },
    { id: 14, title: 'Open-plan Penthouse',        area: 'midtown',    address: '60 Meridian Row',      mode: 'buy',     type: 'Apartment', price: 1560000, beds: 3, baths: 2, sqft: 2150, img: 'gallery-01', alt: 'Open-plan living and dining area with oak herringbone floors', x: 480, y: 110,
      gallery: ['gallery-01', 'gallery-05', 'gallery-02', 'gallery-03', 'gallery-04', 'gallery-06'] },
    { id: 15, title: 'Evening Pool House',         area: 'riverside',  address: '18 Reedbank Road',     mode: 'buy',     type: 'Villa',     price: 3650000, beds: 5, baths: 5, sqft: 5600, img: 'compare-night', alt: 'Modern villa at night with warm interior lights and a glowing pool', x: 640, y: 330,
      gallery: ['compare-night', 'compare-day', 'listing-01', 'gallery-01', 'gallery-03', 'gallery-04'] }
  ],

  agents: [
    { name: 'Elena Marsh',   role: 'Head of Sales',        img: 'agent-01', phone: '+1 555 010 2301', email: 'elena@haven.example' },
    { name: 'Marcus Vale',   role: 'Senior Agent, Buy',    img: 'agent-02', phone: '+1 555 010 2302', email: 'marcus@haven.example' },
    { name: 'Ingrid Sol',    role: 'Lettings Director',    img: 'agent-03', phone: '+1 555 010 2303', email: 'ingrid@haven.example' },
    { name: 'Theo Ramsay',   role: 'Off-plan Specialist',  img: 'agent-04', phone: '+1 555 010 2304', email: 'theo@haven.example' }
  ],

  reviews: [
    { q: 'They found us a home we hadn\u2019t even thought to look at. It was exactly right.', n: 'Hannah Pryce', r: 'Bought in Hillcrest', img: 'client-01' },
    { q: 'Honest numbers, no pressure. We sold in nine days above asking.', n: 'Daniel Ortega', r: 'Sold in Midtown', img: 'client-02' },
    { q: 'Our first rental through Haven. Smooth from viewing to key handover.', n: 'Sam and Priya Nair', r: 'Rented in Old Quarter', img: 'client-03' },
    { q: 'Clear advice on an off-plan purchase, and every update arrived on time.', n: 'Hannah Pryce', r: 'Reserved at Haven Tower', img: 'client-01' },
    { q: 'The valuation was spot on. We never second-guessed the price.', n: 'Daniel Ortega', r: 'Sold in Harbour', img: 'client-02' },
    { q: 'They manage our two rentals and we haven\u2019t thought about them since.', n: 'Sam and Priya Nair', r: 'Property management', img: 'client-03' }
  ],

  amenities: [
    ['lift', 'Private lift'], ['pool', 'Pool and spa'], ['gym', 'Fitness studio'], ['car', 'Secure parking'],
    ['shield', '24-hour security'], ['snow', 'Climate control'], ['sun', 'Terrace'], ['concierge', 'Concierge']
  ]
};
