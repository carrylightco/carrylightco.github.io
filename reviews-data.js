// Carry Light Co. — customer reviews.
//
// Add ONLY real reviews from real customers. Never write, edit the meaning of, or pay for reviews:
// the FTC's rule on fake reviews (16 CFR Part 465) allows large fines per fake review,
// and Meta can reject ads or restrict the account for it.
//
// One object per review. Fields:
//   productId  one of: packing-cubes, dopp-kit, door-lock, tech-pouch, silicone-bottles,
//              laundry-bag, luggage-scale, cup-holder, add-a-bag-strap, clothesline
//   rating     whole number 1-5
//   title      short headline in the customer's words (optional)
//   body       the review text, unedited apart from removing personal details
//   name       how the customer agreed to be shown, e.g. "Marcus T."
//   date       "YYYY-MM-DD" the review was submitted
//   verified   true only if you can match it to a real order
//   photo      optional path to a customer photo they gave you permission to use, e.g. "img/reviews/r1.webp"
//
// Example of the shape (keep it commented out):
// { productId: "packing-cubes", rating: 5, title: "...", body: "...", name: "First L.", date: "2027-01-15", verified: true },

window.REVIEWS = [
];
