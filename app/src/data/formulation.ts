// Verbatim educational copy from client TIL.pdf pp.15–17. Formula mappings live
// separately in formulaSource.ts and remain subject to TIL 2.pdf p.10 approval.
export const formulationCopy = {
  heading: 'THE FORMULATION.',
  title: 'UNDERSTANDING THE INGREDIENTS BEHIND YOUR SKINCARE.',
  introduction: [
    'At SHENERIO, we believe that understanding the formulation is an important part of the skincare experience.',
    'Our approach brings together established cosmetic ingredients, selected for their roles in hydration, moisturisation and skin conditioning.',
    'We believe in transparent communication and in helping our customers understand the ingredients they choose to incorporate into their daily routines.',
  ],
  chapters: [
    { id: 'hydration', title: 'Hydration', paragraphs: [
      'Hydration is an important part of maintaining skin that feels comfortable and supple.',
      'Glycerin and sodium hyaluronate are widely used humectant ingredients that help attract and retain moisture.',
      'These ingredients contribute to the hydration-focused character of our LUMICLEAR formulations.',
    ] },
    { id: 'conditioning', title: 'Skin Conditioning', paragraphs: [
      'Panthenol and allantoin are recognised for their skin-conditioning properties.',
      'They contribute to the moisturising and conditioning character of our formulations.',
    ] },
    { id: 'nourishment', title: 'Nourishment and Moisturisation', paragraphs: [
      'Squalane and shea butter are emollient ingredients used to soften and condition the skin.',
      'They contribute to the nourishing qualities of LUMICLEAR RADIANCE CREAM.',
    ] },
    { id: 'niacinamide', title: 'Niacinamide', paragraphs: [
      "Also known as vitamin B3, niacinamide is a multifunctional cosmetic ingredient valued for its role in improving the appearance of uneven skin tone and supporting the skin barrier.",
      'It features in both LUMICLEAR formulations.',
    ] },
    { id: 'botanicals', title: 'Botanical Ingredients', paragraphs: [
      'Selected botanical ingredients, including aloe-derived extract and Centella asiatica extract, contribute to the ingredient composition of our moisturiser.',
    ] },
    { id: 'commitment', title: 'Our Commitment', paragraphs: [
      'At SHENERIO, formulation is an important part of the experience.',
      'We believe in thoughtful ingredients, responsible communication and a considered approach to everyday skincare.',
    ] },
  ],
} as const

export interface AtlasIngredient {
  id: string
  name: string
  inci: string
  role: string
  copy: string
  image: string
  alt: string
  position?: string
}
export const formulationIngredients: readonly AtlasIngredient[] = [
  { id: 'niacinamide', name: 'Niacinamide', inci: 'Niacinamide', role: 'Vitamin B3', copy: 'A multifunctional cosmetic ingredient valued for skin conditioning. Also known as vitamin B3.', image: '/assets/ing-niacinamide-640.webp', alt: 'Illustrative fine white cosmetic powder in a shallow porcelain dish.' },
  { id: 'glycerin', name: 'Glycerin', inci: 'Glycerin', role: 'Humectant', copy: 'A humectant that attracts and retains moisture, helping the skin feel hydrated and comfortable.', image: '/assets/ing-ferment-640.webp', alt: 'A transparent cosmetic drop held on the tip of a glass pipette.' },
  { id: 'sodium-hyaluronate', name: 'Sodium Hyaluronate', inci: 'Sodium Hyaluronate', role: 'Moisture binding', copy: 'A form of hyaluronic acid widely used in skincare for its moisture-binding properties.', image: '/assets/journal-serum-1400.webp', alt: 'A glass pipette above a drop of clear liquid on a warm surface.', position: '50% 78%' },
  { id: 'panthenol', name: 'Panthenol', inci: 'Panthenol', role: 'Pro-vitamin B5', copy: 'Known for its moisturising and skin-conditioning properties, helping maintain soft, comfortable-feeling skin.', image: '/assets/house-serum-study-1400.webp', alt: 'A clear dropper and liquid reflected on a surface.' },
  { id: 'allantoin', name: 'Allantoin', inci: 'Allantoin', role: 'Skin conditioning', copy: 'A skin-conditioning ingredient valued for helping maintain a soft and comfortable skin feel.', image: '/assets/ing-ceramide-640.webp', alt: 'Illustrative soft white cosmetic cream folded into smooth peaks.' },
  { id: 'squalane', name: 'Squalane', inci: 'Squalane', role: 'Emollient', copy: 'An emollient ingredient used to soften and condition the skin, contributing to a nourishing formulation.', image: '/assets/hero-ritual.webp', alt: 'Illustrative moisturiser application, with cream gently smoothed over a cheek.', position: '50% 35%' },
  { id: 'shea-butter', name: 'Shea Butter', inci: 'Butyrospermum Parkii Butter', role: 'Nourishing emollient', copy: 'Shea butter is an emollient used to soften and condition the skin. Its source INCI name is Butyrospermum Parkii Butter.', image: '/assets/hero-still-2.jpg', alt: 'A rich pink cosmetic cream photographed in a sculptural swirl.' },
  { id: 'botanicals', name: 'Botanical extracts', inci: 'Aloe Barbadensis Flower Extract', role: 'Plant-derived ingredients', copy: 'Aloe flower extract and Centella asiatica extract are plant-derived ingredients. Their role depends on the extract and the wider formulation.', image: '/assets/formulation-aloe-flower-1400.webp', alt: 'An aloe flower in a natural garden setting.' },
]

const homeIngredientIds = ['niacinamide', 'panthenol', 'sodium-hyaluronate', 'squalane']
export const featuredIngredients = formulationIngredients.filter(ingredient => homeIngredientIds.includes(ingredient.id))
