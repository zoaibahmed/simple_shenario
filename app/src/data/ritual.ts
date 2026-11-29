// TIL.pdf pp.11,14,17–18. No invented quantities; final packaging directions prevail.
export const ritualCopy = {
  heading: 'THE RITUAL.',
  title: 'A MORE CONSIDERED APPROACH TO EVERYDAY SKINCARE.',
  introduction: [
    'A skincare routine should be easy to understand and enjoyable to maintain.',
    'The SHENERIO LUMICLEAR collection introduces two complementary formulations designed to work together within your daily skincare routine.',
  ],
  suitabilityReview: 'Suitable for all skin types, the collection brings together hydration-focused and nourishing skincare essentials.',
  philosophy: 'Two carefully selected essentials can form the foundation of a considered daily skincare routine.',
  closing: 'SHENERIO. The art of everyday care.',
} as const
export const applicationSteps = [
  { id: 'treat', name: 'Treat', number: '01', product: 'LUMICLEAR TARGET SERUM', slug: 'lumiclear-target-serum', price: 26,
    image: '/assets/ritual-serum-1000.webp', alt: 'A glass pipette applying transparent serum to a woman’s cheek.', texture: '/assets/ing-ferment.jpg', textureAlt: 'A transparent cosmetic droplet suspended from a glass pipette.',
    introduction: 'The lightweight first step.',
    instructions: ['Begin with freshly cleansed skin.', 'Apply an appropriate amount to the face and neck, gently distributing the serum over the skin.', 'Allow the serum to settle before following with LUMICLEAR RADIANCE CREAM.'],
  },
  { id: 'nourish', name: 'Nourish', number: '02', product: 'LUMICLEAR RADIANCE CREAM', slug: 'lumiclear-radiance-cream', price: 36,
    image: '/assets/ritual-cream-1000.webp', alt: 'A woman gently massaging cream into her cheek in warm natural light.', texture: '/assets/ing-ceramide.jpg', textureAlt: 'Soft folds of white cosmetic cream.',
    introduction: 'A nourishing finishing touch.',
    instructions: ['Follow your serum with LUMICLEAR RADIANCE CREAM.', 'Apply an appropriate amount to the face and neck.', 'Gently massage into the skin.'],
  },
] as const
export type RoutineStep = { title: string; text: string; context?: string; optional?: boolean; image?: string; symbol?: 'water' | 'sun'; alt: string }
const cleanse: RoutineStep = { title: 'Cleanse', text: 'Begin with a suitable facial cleanser to prepare your skin.', context: 'Use your own suitable cleanser; not a SHENERIO product.', symbol: 'water', alt: 'Cleansing step' }
const serum: RoutineStep = { title: 'Treat', text: 'Apply LUMICLEAR TARGET SERUM to clean skin. Featuring niacinamide, panthenol and sodium hyaluronate, it provides a lightweight hydration-focused step.', image: '/assets/ing-ferment.jpg', alt: 'A clear cosmetic serum droplet.' }
const cream: RoutineStep = { title: 'Moisturise', text: 'Follow with LUMICLEAR RADIANCE CREAM to help maintain skin hydration and leave the skin feeling soft and comfortable.', image: '/assets/ing-ceramide.jpg', alt: 'A soft white moisturising cream texture.' }
export const routines: { id: string; name: string; note: string; steps: RoutineStep[] }[] = [
  { id: 'morning', name: 'Morning', note: 'Prepare. Treat. Moisturise. Protect.', steps: [cleanse, serum, cream,
    { title: 'Protect', text: 'Complete your morning routine with a suitable broad-spectrum sunscreen.', context: 'Use your own suitable sunscreen; not a SHENERIO product.', symbol: 'sun', alt: 'Morning sun protection step' },
    { title: 'Your makeup routine', text: 'Allow your skincare to settle before applying your preferred makeup products.', context: 'Optional. Product-specific makeup compatibility awaits approval; no universal compatibility is claimed.', optional: true, image: '/assets/ritual-cream-640.webp', alt: 'A woman gently finishing her skincare application.' },
  ] },
  { id: 'evening', name: 'Evening', note: 'Cleanse. Treat. Nourish.', steps: [
    { ...cleanse, text: 'Remove daily impurities and prepare your skin.' },
    { ...serum, text: 'Apply LUMICLEAR TARGET SERUM.' },
    { ...cream, title: 'Nourish', text: 'Follow with LUMICLEAR RADIANCE CREAM.' },
  ] },
]
