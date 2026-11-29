export type Invitation='offer'|'newsletter'
export function inviteToHouse(kind:Invitation){window.dispatchEvent(new CustomEvent('shenerio:invitation',{detail:kind}))}
