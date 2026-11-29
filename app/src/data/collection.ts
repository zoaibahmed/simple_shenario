// Client copy: TIL.pdf pp.8–9. TIL 2.pdf p.10 holds suitability and makeup claims for approval.
export const collectionCopy = {
  heading: 'THE COLLECTIONS.', title: 'DISCOVER THE WORLD OF SHENERIO.',
  introduction: [
    'Our inaugural collection brings together two complementary formulations, created to become part of a considered daily skincare ritual.',
    'Each product reflects our appreciation for thoughtful ingredient selection and the beauty of everyday skincare.',
  ],
  products: [
    { id: 'serum', step: 'Treat', character: 'Lightweight. Fluid. Precise.', tagline: 'Targeted Care. Everyday Radiance.',
      description: 'A lightweight serum featuring niacinamide, panthenol and sodium hyaluronate.',
      reviewCopy: [
        'Suitable for all skin types, this hydration-focused formulation helps maintain skin hydration and improve the appearance of uneven skin tone.',
        'Its lightweight texture makes it a considered addition to your everyday skincare and makeup preparation routine.',
      ], material: '/assets/ing-ferment.jpg' },
    { id: 'cream', step: 'Nourish', character: 'Nourishing. Tactile. Soft.', tagline: 'Nourishment. Hydration. Radiance.',
      description: 'A nourishing moisturiser featuring niacinamide, squalane and shea butter.',
      reviewCopy: [
        'Suitable for all skin types, this formulation helps maintain skin hydration and leaves the complexion feeling soft, supple and comfortably moisturised.',
        'Designed to complement your daily skincare and makeup routine.',
      ], material: '/assets/hero-still-2.jpg' },
  ],
  closing: [
    'The beginning of a considered approach to modern skincare.',
    'As SHENERIO evolves, our collection will continue to grow with thoughtfully developed skincare essentials.',
  ],
} as const
