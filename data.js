// Carry Light Co. public store data (prices and copy only).
window.STORE_DATA = {
  "brand": {
    "name": "Carry Light Co.",
    "tagline": "Travel gear that fixes the annoying parts of every trip.",
    "heroHeadline": "Pack lighter. Travel easier.",
    "heroSub": "Small, specific fixes for the parts of a trip that go wrong."
  },
  "products": [
    {
      "id": "packing-cubes",
      "name": "Packing Cubes Set",
      "price": 26.99,
      "problem": "A suitcase that won't close and clothes you can't find.",
      "bullets": [
        "Zip cubes in large, medium and small",
        "Flat pouches and a shoe bag for the odd bits",
        "Mesh tops, so you can see what's inside",
        "Fits carry-on and checked bags"
      ]
    },
    {
      "id": "dopp-kit",
      "name": "Hanging Toiletry Bag",
      "price": 27.99,
      "problem": "Toiletries rolling around a tiny hotel sink.",
      "bullets": [
        "Hook hangs it on a door, rail or towel bar",
        "Mesh and clear pockets, so everything is in sight",
        "Water-resistant fabric that wipes clean",
        "Folds to about 24 × 15 × 10 cm"
      ]
    },
    {
      "id": "door-lock",
      "name": "Portable Travel Door Lock",
      "price": 17.99,
      "problem": "Feeling uneasy in hotels and short-term rentals.",
      "bullets": [
        "Slots into the door frame on doors that open inward",
        "Stainless steel, no tools or drilling",
        "Pocket size, about 8 × 3 cm",
        "Comes off in seconds from the inside"
      ]
    },
    {
      "id": "tech-pouch",
      "name": "Travel Tech Organizer Pouch",
      "price": 19.99,
      "problem": "Cables, chargers and earbuds in one tangle.",
      "bullets": [
        "Elastic loops and mesh pockets hold each cable",
        "Two layers: cables on one side, chargers on the other",
        "Padded case with a carry handle",
        "Water-resistant fabric"
      ]
    },
    {
      "id": "silicone-bottles",
      "name": "Silicone Travel Bottles (4-Pack)",
      "price": 16.99,
      "problem": "Shampoo leaking all over your bag.",
      "bullets": [
        "Four 60 ml (2 oz) squeeze bottles",
        "Each one is under the 3.4 oz carry-on limit",
        "Soft silicone with a flip-top cap",
        "Wide mouth for easy refills"
      ]
    },
    {
      "id": "laundry-bag",
      "name": "Waterproof Travel Laundry Bag",
      "price": 16.99,
      "problem": "Worn clothes mixed in with clean ones.",
      "bullets": [
        "Keeps dirty or damp clothes away from clean ones",
        "Water-resistant fabric with a zip top",
        "Strap to hang it on a hook or rail",
        "About 38 × 48 cm, folds flat"
      ]
    },
    {
      "id": "luggage-scale",
      "name": "Digital Luggage Scale",
      "price": 9.99,
      "problem": "Surprise overweight bag fees at the counter.",
      "bullets": [
        "Weighs bags up to 40 kg (88 lb)",
        "Reads in 100 g steps on an LCD screen",
        "Woven strap loops through any handle",
        "Fits in a pocket"
      ],
      "bundleOnly": true
    },
    {
      "id": "cup-holder",
      "name": "Luggage Handle Cup Holder",
      "price": 14.99,
      "problem": "Juggling coffee and a suitcase through the airport.",
      "bullets": [
        "Holds two drinks on your suitcase handle",
        "Fits most rolling-suitcase handles",
        "Folds flat when you don't need it",
        "Oxford cloth, about 16 × 8 × 11.5 cm"
      ],
      "bundleOnly": true
    },
    {
      "id": "add-a-bag-strap",
      "name": "Add-a-Bag Luggage Strap",
      "price": 11.99,
      "problem": "A second bag that keeps sliding off your suitcase.",
      "bullets": [
        "Holds a jacket or second bag on your suitcase handle",
        "Adjustable nylon strap with a quick-release buckle",
        "About 27 cm long",
        "Light enough to leave on the handle"
      ],
      "bundleOnly": true
    },
    {
      "id": "clothesline",
      "name": "Retractable Travel Clothesline (10 m)",
      "price": 11.99,
      "problem": "Nowhere to dry clothes in a hotel room.",
      "bullets": [
        "Pulls out to 10 m (32 ft) and winds back in",
        "Clips at both ends for a rail, door or tree",
        "Nylon line stays tight under wet clothes",
        "Palm-size case"
      ],
      "bundleOnly": true
    }
  ],
  "pairs": {
    "packing-cubes": "laundry-bag",
    "dopp-kit": "silicone-bottles",
    "door-lock": "luggage-scale",
    "tech-pouch": "cup-holder",
    "silicone-bottles": "dopp-kit",
    "laundry-bag": "clothesline",
    "luggage-scale": "add-a-bag-strap",
    "cup-holder": "add-a-bag-strap",
    "add-a-bag-strap": "cup-holder",
    "clothesline": "laundry-bag"
  },
  "freeShippingAt": 35,
  "trips": {
    "carry-on": ["packing-cubes", "silicone-bottles", "luggage-scale", "laundry-bag", "tech-pouch"],
    "hotel": ["door-lock", "dopp-kit", "clothesline", "laundry-bag", "tech-pouch"],
    "airport": ["cup-holder", "add-a-bag-strap", "luggage-scale", "silicone-bottles"]
  }
};
