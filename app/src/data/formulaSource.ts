// Client source: TIL.pdf pp.12 and 15; TIL 2.pdf p.10 requires manufacturer sign-off.
// These source transcriptions deliberately do not inherit the conflicting legacy PDP lists.
export const sourceFormulas = {
  serum: ['Aqua (Water)', 'Glycerin', 'Niacinamide', 'Propanediol', 'Butylene Glycol', 'Panthenol', 'Sodium Hyaluronate', 'Allantoin', 'Carbomer', 'Arginine', 'Phenoxyethanol', 'Ethylhexylglycerin'],
  cream: ['Aqua', 'Glycerin', 'Caprylic/Capric Triglyceride', 'Niacinamide', 'Squalane', 'Panthenol', 'Butyrospermum Parkii Butter', 'Sodium Hyaluronate', 'Allantoin', 'Tocopherol', 'Carbomer', 'Phenoxyethanol', 'Ethylhexylglycerin', 'Aloe Barbadensis Flower Extract', 'Saccharomyces Ferment Filtrate', 'Centella Asiatica Extract'],
} as const

export function productIdsForIngredient(inci: string): ('serum' | 'cream')[] {
  return (Object.keys(sourceFormulas) as ('serum' | 'cream')[]).filter(id => sourceFormulas[id].some(name => name.toLowerCase() === inci.trim().toLowerCase()))
}
