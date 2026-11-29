export const announcements = [
  { category: 'Delivery', text: 'Free UK delivery on orders over £50', to: '/faq#shipping', approved: true },
  { category: 'Special offers', text: 'Special offers — discover LUMICLEAR', to: '/shop', approved: true },
  { category: 'Upcoming launches', text: 'Launches & updates — join our community', to: '/#newsletter', approved: true },
  { category: 'Seasonal announcements', text: 'Seasonal edits & announcements', to: '/#newsletter', approved: true },
] as const

// Publication requires confirmed operational terms or reviewed campaign content.
export function activeAnnouncements(review: boolean) {
  const active = announcements.filter(item => review || item.approved)
  return active.length ? active : [{ category: 'Collection', text: 'Discover the LUMICLEAR collection', to: '/shop', approved: true }]
}
