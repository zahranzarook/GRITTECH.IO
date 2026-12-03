/* ==========================================================================
   VELO DRIVE - FLEET DATA
   Edit this one file to change the whole fleet.
   - images: file names (no extension) inside /assets/img/cars/ (.webp)
   - side view is required; "34", "front", "rear" are optional (missing angles fall back to the nearest one)
   - wheels.geo: [x, y, radius] of each wheel as a fraction of the side image
     (x and radius relative to image width, y relative to image height). Used for the spinning wheel layers.
   - category: economy | suv | luxury | sports | electric
   ========================================================================== */
window.VELO_FLEET = [
 {
  "id": "executive",
  "name": "Velo Executive",
  "category": "luxury",
  "tagline": "Flagship sedan",
  "description": "Long-wheelbase comfort with a chauffeur-grade rear cabin. The one we hand to people who have somewhere to be.",
  "price": 189,
  "seats": 5,
  "bags": 3,
  "doors": 4,
  "transmission": "Automatic",
  "fuel": "Petrol",
  "power": "420 hp",
  "acceleration": "4.9 s",
  "topSpeed": "250 km/h",
  "rating": 4.9,
  "ratio": 3.1977,
  "wheels": {
   "src": "assets/img/wheels/exec",
   "geo": [
    [0.2119, 0.7587, 0.0432],
    [0.8395, 0.753, 0.0432]
   ]
  },
  "colours": [
   {
    "name": "Graphite",
    "hex": "#3a3d42",
    "images": {
     "side": "exec-side-graphite",
     "34": "exec-34-graphite",
     "front": "exec-front-graphite",
     "rear": "exec-rear-graphite"
    }
   },
   {
    "name": "Silver",
    "hex": "#b9bcc0",
    "images": {
     "side": "exec-side-silver",
     "34": "exec-34-silver"
    }
   },
   {
    "name": "Pearl White",
    "hex": "#e6e3dc",
    "images": {
     "side": "exec-side-white",
     "34": "exec-34-white",
     "front": "exec-front-white",
     "rear": "exec-rear-white"
    }
   },
   {
    "name": "Midnight Blue",
    "hex": "#1d2540",
    "images": {
     "side": "exec-side-blue",
     "34": "exec-34-blue",
     "front": "exec-front-blue",
     "rear": "exec-rear-blue"
    }
   }
  ],
  "features": [
   "Massage-ready rear seats",
   "Four-zone climate",
   "Adaptive air suspension",
   "Head-up display",
   "Premium audio, 20 speakers",
   "Rear sunblinds"
  ]
 },
 {
  "id": "city",
  "name": "Velo City",
  "category": "economy",
  "tagline": "Compact hatchback",
  "description": "Easy to park, cheap to run and quicker through traffic than it has any right to be.",
  "price": 39,
  "seats": 5,
  "bags": 2,
  "doors": 5,
  "transmission": "Manual",
  "fuel": "Petrol",
  "power": "78 hp",
  "acceleration": "12.4 s",
  "topSpeed": "170 km/h",
  "rating": 4.6,
  "ratio": 2.4499,
  "wheels": {
   "src": "assets/img/wheels/hatch",
   "geo": [
    [0.1463, 0.8069, 0.0448],
    [0.8216, 0.7711, 0.0448]
   ]
  },
  "colours": [
   {
    "name": "White",
    "hex": "#f2f2f0",
    "images": {
     "side": "hatch-side",
     "34": "hatch-34"
    }
   }
  ],
  "features": [
   "Bluetooth and USB-C",
   "Air conditioning",
   "Rear parking sensors",
   "Low fuel consumption",
   "Isofix points"
  ]
 },
 {
  "id": "city-plus",
  "name": "Velo City Plus",
  "category": "economy",
  "tagline": "Roomy hatchback",
  "description": "A little more space and an automatic gearbox for people who would rather not think about clutches.",
  "price": 46,
  "seats": 5,
  "bags": 3,
  "doors": 5,
  "transmission": "Automatic",
  "fuel": "Petrol",
  "power": "100 hp",
  "acceleration": "10.8 s",
  "topSpeed": "185 km/h",
  "rating": 4.7,
  "ratio": 2.4943,
  "wheels": {
   "src": "assets/img/wheels/xhatch",
   "geo": [
    [0.1562, 0.7743, 0.0479],
    [0.8251, 0.7773, 0.0479]
   ]
  },
  "colours": [
   {
    "name": "White",
    "hex": "#f2f2f0",
    "images": {
     "side": "xhatch-side"
    }
   }
  ],
  "features": [
   "Automatic gearbox",
   "Apple CarPlay and Android Auto",
   "Cruise control",
   "Rear camera",
   "Air conditioning"
  ]
 },
 {
  "id": "sedan",
  "name": "Velo Sedan",
  "category": "economy",
  "tagline": "Everyday sedan",
  "description": "A proper boot, a quiet cabin and no surprises. Our most-booked car for good reason.",
  "price": 44,
  "seats": 5,
  "bags": 3,
  "doors": 4,
  "transmission": "Automatic",
  "fuel": "Petrol",
  "power": "115 hp",
  "acceleration": "10.2 s",
  "topSpeed": "190 km/h",
  "rating": 4.7,
  "ratio": 2.799,
  "wheels": {
   "src": "assets/img/wheels/sedan",
   "geo": [
    [0.2089, 0.7761, 0.0674],
    [0.8246, 0.7793, 0.0674]
   ]
  },
  "colours": [
   {
    "name": "Silver",
    "hex": "#b9bcc0",
    "images": {
     "side": "sedan-side",
     "34": "sedan-34"
    }
   }
  ],
  "features": [
   "Large 480 L boot",
   "Cruise control",
   "Bluetooth hands-free",
   "Rear air vents",
   "Lane-keep assist"
  ]
 },
 {
  "id": "business",
  "name": "Velo Business",
  "category": "luxury",
  "tagline": "Executive sedan",
  "description": "Understated, fast enough and calm at any speed. Built for the airport run and the long way home.",
  "price": 129,
  "seats": 5,
  "bags": 3,
  "doors": 4,
  "transmission": "Automatic",
  "fuel": "Diesel",
  "power": "286 hp",
  "acceleration": "6.1 s",
  "topSpeed": "240 km/h",
  "rating": 4.8,
  "ratio": 3.2164,
  "wheels": {
   "src": "assets/img/wheels/xsedan",
   "geo": [
    [0.2152, 0.7571, 0.043],
    [0.8326, 0.7591, 0.043]
   ]
  },
  "colours": [
   {
    "name": "Graphite",
    "hex": "#3a3d42",
    "images": {
     "side": "xsedan-side"
    }
   }
  ],
  "features": [
   "Leather upholstery",
   "Adaptive cruise control",
   "Heated front seats",
   "Wireless charging",
   "Matrix LED headlights"
  ]
 },
 {
  "id": "crossover",
  "name": "Velo Crossover",
  "category": "suv",
  "tagline": "Mid-size SUV",
  "description": "Family-sized, fuel-sipping and happy on a motorway or a gravel track.",
  "price": 79,
  "seats": 5,
  "bags": 4,
  "doors": 5,
  "transmission": "Automatic",
  "fuel": "Hybrid",
  "power": "190 hp",
  "acceleration": "8.1 s",
  "topSpeed": "200 km/h",
  "rating": 4.8,
  "ratio": 2.5822,
  "wheels": {
   "src": "assets/img/wheels/suv",
   "geo": [
    [0.1958, 0.7368, 0.0693],
    [0.8113, 0.7372, 0.0693]
   ]
  },
  "colours": [
   {
    "name": "Slate",
    "hex": "#4b5360",
    "images": {
     "side": "suv-side",
     "34": "suv-34"
    }
   }
  ],
  "features": [
   "Hybrid drivetrain",
   "Roof rails",
   "Power tailgate",
   "360-degree camera",
   "Apple CarPlay and Android Auto"
  ]
 },
 {
  "id": "crossover-plus",
  "name": "Velo Crossover Plus",
  "category": "suv",
  "tagline": "Mid-size SUV",
  "description": "The crossover with a bigger screen, better seats and a smoother ride for the longer trips.",
  "price": 88,
  "seats": 5,
  "bags": 4,
  "doors": 5,
  "transmission": "Automatic",
  "fuel": "Hybrid",
  "power": "204 hp",
  "acceleration": "7.6 s",
  "topSpeed": "200 km/h",
  "rating": 4.7,
  "ratio": 2.5463,
  "wheels": {
   "src": "assets/img/wheels/xsuv",
   "geo": [
    [0.2135, 0.7428, 0.073],
    [0.8078, 0.7342, 0.073]
   ]
  },
  "colours": [
   {
    "name": "Slate",
    "hex": "#4b5360",
    "images": {
     "side": "xsuv-side"
    }
   }
  ],
  "features": [
   "Panoramic roof",
   "Heated seats",
   "Adaptive cruise control",
   "Blind-spot monitoring",
   "Wireless charging"
  ]
 },
 {
  "id": "summit",
  "name": "Velo Summit",
  "category": "suv",
  "tagline": "Large luxury SUV",
  "description": "Seven seats, a commanding view and the kind of presence that makes valets stand up straight.",
  "price": 149,
  "seats": 7,
  "bags": 5,
  "doors": 5,
  "transmission": "Automatic",
  "fuel": "Diesel",
  "power": "340 hp",
  "acceleration": "6.4 s",
  "topSpeed": "210 km/h",
  "rating": 4.9,
  "ratio": 2.4775,
  "wheels": {
   "src": "assets/img/wheels/suvl",
   "geo": [
    [0.2197, 0.7548, 0.0696],
    [0.8233, 0.7508, 0.0696]
   ]
  },
  "colours": [
   {
    "name": "Gloss Black",
    "hex": "#16171a",
    "images": {
     "side": "suvl-side",
     "34": "suvl-34"
    }
   }
  ],
  "features": [
   "Seven seats",
   "Air suspension",
   "Rear entertainment screens",
   "Tow bar prep",
   "Four-zone climate"
  ]
 },
 {
  "id": "executive-van",
  "name": "Velo Executive Van",
  "category": "luxury",
  "tagline": "Chauffeur van",
  "description": "A lounge on wheels. Sliding doors, individual captain seats and room for the whole delegation.",
  "price": 210,
  "seats": 7,
  "bags": 6,
  "doors": 5,
  "transmission": "Automatic",
  "fuel": "Hybrid",
  "power": "245 hp",
  "acceleration": "8.6 s",
  "topSpeed": "190 km/h",
  "rating": 4.9,
  "ratio": 2.4887,
  "wheels": {
   "src": "assets/img/wheels/van",
   "geo": [
    [0.2076, 0.8067, 0.0421],
    [0.8296, 0.8072, 0.0421]
   ]
  },
  "colours": [
   {
    "name": "Deep Black",
    "hex": "#111214",
    "images": {
     "side": "van-side",
     "34": "van-34"
    }
   }
  ],
  "features": [
   "Captain rear seats",
   "Power sliding doors",
   "Privacy glass",
   "Rear tables",
   "Wi-Fi hotspot"
  ]
 },
 {
  "id": "gt",
  "name": "Velo GT",
  "category": "sports",
  "tagline": "Grand tourer coupe",
  "description": "Long bonnet, low roof and a V8 note that carries across a valley.",
  "price": 219,
  "seats": 2,
  "bags": 1,
  "doors": 2,
  "transmission": "Automatic",
  "fuel": "Petrol",
  "power": "503 hp",
  "acceleration": "3.9 s",
  "topSpeed": "300 km/h",
  "rating": 4.9,
  "ratio": 3.1977,
  "wheels": {
   "src": "assets/img/wheels/coupe",
   "geo": [
    [0.1952, 0.7224, 0.0613],
    [0.822, 0.7229, 0.0613]
   ]
  },
  "colours": [
   {
    "name": "Cool Grey",
    "hex": "#8a9097",
    "images": {
     "side": "coupe-side",
     "34": "coupe-34"
    }
   }
  ],
  "features": [
   "Launch control",
   "Sports exhaust",
   "Carbon-ceramic brakes",
   "Premium audio",
   "Alcantara interior"
  ]
 },
 {
  "id": "gt-sport",
  "name": "Velo GT Sport",
  "category": "sports",
  "tagline": "Performance coupe",
  "description": "The GT with the volume turned up. Stiffer, louder and a little bit ridiculous.",
  "price": 249,
  "seats": 2,
  "bags": 1,
  "doors": 2,
  "transmission": "Automatic",
  "fuel": "Petrol",
  "power": "571 hp",
  "acceleration": "3.5 s",
  "topSpeed": "315 km/h",
  "rating": 4.9,
  "ratio": 3.207,
  "wheels": {
   "src": "assets/img/wheels/xcoupe",
   "geo": [
    [0.187, 0.6827, 0.0572],
    [0.8256, 0.6811, 0.0572]
   ]
  },
  "colours": [
   {
    "name": "Cool Grey",
    "hex": "#8a9097",
    "images": {
     "side": "xcoupe-side"
    }
   }
  ],
  "features": [
   "Track mode",
   "Adaptive dampers",
   "Forged wheels",
   "Bucket seats",
   "Rear-wheel steering"
  ]
 },
 {
  "id": "volt",
  "name": "Velo Volt",
  "category": "electric",
  "tagline": "All-electric fastback",
  "description": "Silent, instant and 480 km between charges. Charge cable and fast-charging card included.",
  "price": 99,
  "seats": 5,
  "bags": 3,
  "doors": 4,
  "transmission": "Automatic",
  "fuel": "Electric",
  "power": "283 hp",
  "acceleration": "5.6 s",
  "topSpeed": "225 km/h",
  "rating": 4.8,
  "ratio": 2.9412,
  "wheels": {
   "src": "assets/img/wheels/ev",
   "geo": [
    [0.1881, 0.7346, 0.0455],
    [0.8288, 0.7403, 0.0455]
   ]
  },
  "colours": [
   {
    "name": "Pearl White",
    "hex": "#e6e3dc",
    "images": {
     "side": "ev-side",
     "34": "ev-34"
    }
   }
  ],
  "features": [
   "480 km range",
   "Fast charging card included",
   "Autopilot-style driver assist",
   "Glass roof",
   "Over-the-air updates"
  ]
 }
];

window.VELO_CATEGORIES = [
  { id: 'economy', label: 'Economy' },
  { id: 'suv', label: 'SUV' },
  { id: 'luxury', label: 'Luxury' },
  { id: 'sports', label: 'Sports' },
  { id: 'electric', label: 'Electric' }
];

window.VELO_EXTRAS = [
  { id: 'insurance', name: 'Full insurance, zero excess', price: 14, per: 'day' },
  { id: 'gps', name: 'Satellite navigation', price: 5, per: 'day' },
  { id: 'child', name: 'Child seat', price: 6, per: 'day' },
  { id: 'driver', name: 'Additional driver', price: 8, per: 'day' },
  { id: 'wifi', name: 'Mobile Wi-Fi hotspot', price: 4, per: 'day' }
];

window.VELO_LOCATIONS = [
  { id: 'airport', name: 'City Airport', address: 'Arrivals Hall, Terminal 1', hours: '24 hours', x: 118, y: 92 },
  { id: 'central', name: 'Central Station', address: '4 Station Square', hours: '06:00 - 23:00', x: 330, y: 190 },
  { id: 'downtown', name: 'Downtown Hub', address: '28 Example Avenue', hours: '07:00 - 22:00', x: 470, y: 250 },
  { id: 'harbour', name: 'Harbour District', address: '9 Quay Road', hours: '08:00 - 20:00', x: 610, y: 120 },
  { id: 'business', name: 'Business Park', address: 'Block C, 15 Meridian Way', hours: '07:00 - 21:00', x: 250, y: 330 }
];
