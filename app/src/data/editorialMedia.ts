export type EditorialFilmData = {
  id: string; title: string; description: string; poster: string; posterAlt: string
  src: string; mobileSrc?: string; approved: boolean; rightsRecord: string; requirements: string
}
export const editorialFilms: Record<'house' | 'ritual', EditorialFilmData> = {
  house: {
    id: 'house-film', title: 'A study in considered care.', description: 'The SHENERIO house film',
    poster: '/assets/ing-ferment.jpg', posterAlt: 'A glass pipette and a transparent cosmetic droplet in soft pink light.',
    src: '', approved: false, rightsRecord: '',
    requirements: 'A genuine 10–15 second brand film: daylight on materials, transparent serum, cream preparation and intimate application, with authentic Korean context where licensed. Supply silent MP4/WebM, landscape and portrait crops, matching posters, commercial rights and model permissions. No approved film has been supplied.',
  },
  ritual: {
    id: 'ritual-film', title: 'Application, in motion.', description: 'The LUMICLEAR application film',
    poster: '/assets/ritual-serum-1000.webp', posterAlt: 'A woman gently applying serum with a glass pipette.',
    src: '', approved: false, rightsRecord: '',
    requirements: 'Two genuine 6–10 second application sequences: serum distributed over face and neck, then cream gently massaged into skin. Supply silent MP4/WebM, landscape and portrait crops, matching posters, commercial rights and model permissions. Final application directions must match approved packaging. No approved application footage has been supplied.',
  },
}
export function canPublishEditorialFilm(film: EditorialFilmData) {
  return film.approved && Boolean(film.rightsRecord.trim() && film.src.trim() && film.poster.trim())
}
