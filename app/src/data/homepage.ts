// Publication decisions belong to reviewed content, never to decorative UI state.
export const privateReview = import.meta.env?.VITE_CLIENT_REVIEW === '1'
export const ingredientAssociationsApproved = false

const sensoryRights = 'Pexels License: Ron Lach 8131886; Kaboompics 6639735. See CREDITS.md.'

export const textureFilm = {
  approved: false,
  previewCleared: true,
  rightsRecord: sensoryRights,
  src: '/assets/sensory-loop-desktop.mp4',
  mobileSrc: '/assets/sensory-loop-mobile.mp4',
  poster: '/assets/sensory-poster-desktop.webp',
  mobilePoster: '/assets/sensory-poster-mobile.webp',
  description: 'A 3.6-second illustrative film of a glass pipette dispensing serum towards an open palm. Not footage of a SHENERIO formulation or customer result.',
}

export const detailFilm = {
  approved: false,
  previewCleared: true,
  rightsRecord: sensoryRights,
  src: '/assets/detail-loop-desktop.mp4',
  mobileSrc: '/assets/detail-loop-mobile.mp4',
  poster: '/assets/detail-poster-desktop.webp',
  mobilePoster: '/assets/detail-poster-mobile.webp',
  description: 'A 3.6-second illustrative film of moisturiser being spread gently over hands. Not footage of a SHENERIO formulation or customer result.',
}

export function filmIsPublishable(film: { approved: boolean; rightsRecord: string; src: string; poster: string }) {
  return film.approved && Boolean(film.rightsRecord.trim() && film.src.trim() && film.poster.trim())
}

export interface CustomerStory {
  id: string
  format: 'photo' | 'video' | 'written'
  approved: boolean
  permissionRecord: string
  attribution: string
  productId: string
  personalStory?: boolean
  image?: string
  video?: string
  words?: string
}
export interface CustomerComparison {
  id: string
  approved: boolean
  permissionRecord: string
  evidenceRecord: string
  claimsApproved: boolean
  productId: string
  before: string
  after: string
  caption: string
}
export const customerStories: CustomerStory[] = []
export const customerComparisons: CustomerComparison[] = []
export function storyIsPublishable(story: CustomerStory) {
  return story.approved && Boolean(story.permissionRecord.trim()) && Boolean(story.attribution.trim()) && (story.personalStory === true || ['serum','cream'].includes(story.productId)) && Boolean((story.format === 'photo' ? story.image : story.format === 'video' ? (story.personalStory || story.image?.trim()) && story.video : story.words)?.trim())
}
export function comparisonIsPublishable(item: CustomerComparison) {
  return item.approved && item.claimsApproved && Boolean(item.permissionRecord.trim() && item.evidenceRecord.trim() && item.before.trim() && item.after.trim() && item.caption.trim()) && ['serum','cream'].includes(item.productId)
}
export const offer = { approved: false, title: 'An invitation to your ritual.', copy: 'Sample offer: complimentary UK delivery on a qualifying order. Illustrative campaign wording only; no offer or discount is active.', terms: '' }

export const ingredients = [
  { name: 'Niacinamide', inci: 'Niacinamide', family: 'Skin conditioning', image: '/assets/ing-niacinamide.jpg', alt: 'A fine white cosmetic ingredient powder in a shallow dish.', copy: 'Also known as vitamin B3, niacinamide is a skin-conditioning ingredient used in contemporary cosmetic formulations.' },
  { name: 'Panthenol', inci: 'Panthenol', family: 'Moisture and care', image: '/assets/ing-ferment.jpg', alt: 'A transparent cosmetic serum suspended from a glass pipette.', copy: 'Pro-vitamin B5 is used as a humectant and skin-conditioning ingredient, helping a formulation retain moisture.' },
  { name: 'Sodium Hyaluronate', inci: 'Sodium Hyaluronate', family: 'Hydration', image: '/assets/ing-tranexamic.jpg', alt: 'Clear glass vessels and a pale cosmetic material on a mineral surface.', copy: 'A salt of hyaluronic acid, sodium hyaluronate is used in cosmetics for its water-binding properties.' },
  { name: 'Squalane', inci: 'Squalane', family: 'Emollient care', image: '/assets/ing-ceramide.jpg', alt: 'Soft folds of white moisturiser photographed in close-up.', copy: 'Squalane is an emollient used to soften the feel of a formulation and leave skin feeling supple.' },
] as const
