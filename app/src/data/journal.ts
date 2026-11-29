// TIL 2.pdf pp.1–2 provides titles and a niacinamide introduction, not complete
// reviewed manuscripts. Atlas paragraphs are excerpts from TIL.pdf pp.15–17.
export const journalCopy = {
  heading: 'THE SHENERIO JOURNAL.', title: 'A CONSIDERED PERSPECTIVE ON SKINCARE.',
  introduction: [
    'The SHENERIO Journal is a destination for skincare knowledge, ingredient education and contemporary perspectives on beauty.',
    'Explore the ingredients behind modern skincare, discover the importance of daily skin care and learn more about the world of Korean formulation innovation.',
  ],
  proposedTitles: [
    'The Science of Niacinamide: Understanding Vitamin B3 in Skincare',
    'Hydration Explained: The Role of Glycerin and Hyaluronic Acid',
    'The Art of Moisturising: Understanding Moisturising Ingredients',
    'Inside Korean Skincare: Formulation and Innovation in South Korea',
    'Understanding Squalane: A Closer Look at This Emollient Ingredient',
    'The Role of Panthenol in Modern Skincare',
    'The Modern Skincare Ritual: Building a Consistent Skincare Routine',
    'The Importance of Sunscreen: Daily Protection and Skin Health',
    'Serum vs Moisturiser: Understanding Their Different Roles',
    'Understanding the Role of Shea Butter in Skincare',
  ],
} as const
export type JournalSection = { id: string; heading?: string; paragraphs: string[] }
export type JournalArticle = {
  slug: string; title: string; category: string; excerpt: string; image: string; imageSmall: string; imageAlt: string; imageNote: string
  source: string; draftNote: string; sections: JournalSection[]; related: string[]
  status: 'draft' | 'published'; complete: boolean
  approval: { manuscript: boolean; claims: boolean; imagery: boolean; record: string }
}
const pending = { manuscript: false, claims: false, imagery: false, record: '' }
export const journalArticles: readonly JournalArticle[] = [
  {
    slug: 'niacinamide', title: 'Niacinamide: an essential ingredient in modern skincare.', category: 'Ingredient knowledge',
    excerpt: 'Niacinamide, also known as vitamin B3, is one of the most widely recognised ingredients in contemporary skincare.',
    image: '/assets/journal-serum-1400.webp', imageSmall: '/assets/journal-serum-640.webp', imageAlt: 'A glass pipette holding a transparent cosmetic droplet above a warm ivory surface.',
    imageNote: 'Illustrative cosmetic serum photography. The image does not identify the liquid as niacinamide or depict a finished SHENERIO product.',
    source: 'Client TIL 2.pdf, pp.1–2',
    draftNote: 'Only the supplied introduction is available. This is an unfinished private editorial draft, not a complete reviewed article. A complete manuscript, editorial and cosmetic-claims review, final product associations and image selection approval are required before publication.',
    sections: [{ id: 'introduction', paragraphs: [
      'Niacinamide, also known as vitamin B3, is one of the most widely recognised ingredients in contemporary skincare.',
      'Its versatility makes it a popular inclusion in formulations designed to improve the appearance of uneven skin tone and support the skin’s moisture barrier.',
      'At SHENERIO, niacinamide features in both LUMICLEAR formulations, making it an important part of the collection’s ingredient story.',
      'Discover how thoughtful ingredient selection contributes to the modern skincare experience.',
    ] }], related: ['ingredient-atlas'], status: 'draft', complete: false, approval: { ...pending },
  },
  {
    slug: 'ingredient-atlas', title: 'Ingredient Atlas.', category: 'Formulation notes',
    excerpt: 'Our approach brings together established cosmetic ingredients, selected for their roles in hydration, moisturisation and skin conditioning.',
    image: '/assets/journal-atlas-1400.webp', imageSmall: '/assets/journal-atlas-640.webp', imageAlt: 'A clear glass cosmetic pipette on a softly lit ivory surface.',
    imageNote: 'Illustrative cosmetic material study; not a SHENERIO laboratory or evidence of a particular ingredient concentration.',
    source: 'Client TIL.pdf, pp.15–17 · excerpts from Formulation',
    draftNote: 'A private article-layout study using supplied formulation excerpts. No complete Ingredient Atlas manuscript exists in this application. The title and assembly require editorial approval; a complete reviewed article and image selection approval are required before publication.',
    sections: [
      { id: 'hydration', heading: 'Hydration', paragraphs: ['Hydration is an important part of maintaining skin that feels comfortable and supple.', 'Glycerin and sodium hyaluronate are widely used humectant ingredients that help attract and retain moisture.'] },
      { id: 'conditioning', heading: 'Skin conditioning', paragraphs: ['Panthenol and allantoin are recognised for their skin-conditioning properties.'] },
      { id: 'nourishment', heading: 'Nourishment and moisturisation', paragraphs: ['Squalane and shea butter are emollient ingredients used to soften and condition the skin.'] },
    ], related: ['niacinamide'], status: 'draft', complete: false, approval: { ...pending },
  },
]
export function isPublishedArticle(article: JournalArticle) {
  return article.status === 'published' && article.complete && article.approval.manuscript && article.approval.claims && article.approval.imagery && Boolean(article.approval.record.trim()) && article.sections.some(section => section.paragraphs.some(paragraph => paragraph.trim()))
}
export function visibleArticles(review: boolean) { return journalArticles.filter(article => review || isPublishedArticle(article)) }
export function accessibleArticle(slug: string | undefined, review: boolean) { return visibleArticles(review).find(article => article.slug === slug) }
