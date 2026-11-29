import { useEffect } from 'react'

// Route-local metadata; restore the existing site's values on departure.
export function useEditorialMetadata(title: string, noIndex = false) {
  useEffect(() => {
    const previousTitle = document.title
    document.title = `${title} | SHENERIO LONDON`
    const existing = document.querySelector<HTMLMetaElement>('meta[name="robots"]')
    const previousRobots = existing?.content
    let created: HTMLMetaElement | undefined
    if (noIndex) {
      const robots = existing ?? Object.assign(document.createElement('meta'), { name: 'robots' })
      robots.content = 'noindex, nofollow'
      if (!existing) { document.head.append(robots); created = robots }
    }
    return () => { document.title = previousTitle; if (created) created.remove(); else if (existing && previousRobots !== undefined) existing.content = previousRobots }
  }, [title, noIndex])
}
