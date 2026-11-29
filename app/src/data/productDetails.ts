// Client TIL.pdf pp.9–15. TIL 2.pdf p.10 requires final manufacturer sign-off.
// Names, prices and packaging assets remain in the existing product catalogue.
export const productDetails = {
  serum: {
    tagline: 'Targeted care. Everyday radiance.', size: '30 ml', character: 'A lightweight, hydration-focused serum.',
    description: ['Thoughtfully formulated with a selection of recognised skincare ingredients, this lightweight serum brings together niacinamide, panthenol, glycerin and sodium hyaluronate.', 'Its carefully considered composition makes it an essential step in a modern skincare routine.', 'Designed to become part of your daily skincare ritual, LUMICLEAR TARGET SERUM combines moisture-binding and skin-conditioning ingredients in one considered formulation.'],
    texture: 'A lightweight serum designed to integrate easily into your everyday skincare routine. Its formulation is intended to provide a comfortable application experience without adding unnecessary complexity to your routine.',
    directions: ['Begin with freshly cleansed skin.', 'Apply an appropriate amount of serum to the face and neck.', 'Gently distribute over the skin.', 'Allow the product to settle.', 'Follow with SHENERIO LUMICLEAR RADIANCE CREAM.'],
    ingredients: ['niacinamide','glycerin','panthenol','sodium-hyaluronate','allantoin','propanediol','butylene-glycol'],
    textureImage: '/assets/ing-ferment.jpg', textureAlt: 'A clear cosmetic droplet suspended from a glass pipette.',
    reviewCopy: ['Thoughtfully formulated to help maintain skin hydration, improve the appearance of uneven skin tone and leave the complexion feeling soft, smooth and refreshed.', 'Suitable for all skin types, subject to final suitability assessment.', 'Designed to complement makeup routines. Apply to clean skin and allow the serum to settle before following with moisturiser and your preferred makeup products.'],
  },
  cream: {
    tagline: 'Nourishment. Hydration. Radiance.', size: '50 g', character: 'A nourishing moisturising formulation.',
    description: ['Discover the considered formulation behind SHENERIO LUMICLEAR RADIANCE CREAM.', 'Bringing together a selection of moisturising and skin-conditioning ingredients, this formulation combines squalane, shea butter, glycerin, niacinamide and sodium hyaluronate.', 'Each ingredient contributes to the overall character of the formulation, creating a nourishing moisturising step for your daily skincare ritual.', 'Designed to complement your daily skincare routine, LUMICLEAR RADIANCE CREAM represents the SHENERIO approach to elevated everyday care.'],
    texture: 'A nourishing moisturising formulation designed to complement your daily skincare routine. Its carefully selected emollient and humectant ingredients contribute to a moisturised and comfortable skin feel.',
    directions: ['Cleanse your face.', 'Apply SHENERIO LUMICLEAR TARGET SERUM.', 'Follow with an appropriate amount of LUMICLEAR RADIANCE CREAM.', 'Gently massage over the face and neck until absorbed.', 'Allow the cream to settle before makeup application.'],
    ingredients: ['niacinamide','squalane','shea-butter','glycerin','panthenol','sodium-hyaluronate','allantoin','tocopherol','aloe','ferment','centella'],
    textureImage: '/assets/ing-ceramide.jpg', textureAlt: 'Soft folds of a white cosmetic cream.',
    reviewCopy: ['Thoughtfully developed to help maintain skin hydration and leave the complexion feeling soft, supple and comfortably moisturised.', 'Suitable for all skin types, subject to final suitability assessment.', 'Designed to complement makeup routines. Apply an appropriate amount to the face and neck, allowing the cream to settle before proceeding with your makeup routine.'],
  },
} as const
export type ProductId = keyof typeof productDetails
export const productPublication = { manufacturerInciApproved: false, claimsApproved: false, packagingApproved: false, commerceConnected: false }
// The supplied cream render says 50g; the older PDF says 50ml. Preserve the
// supplied packaging and disclose the discrepancy in private approval notes.
