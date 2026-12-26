/**
 * Room links look like `<site>/<ROOM>`, e.g. https://user.github.io/blindtest/K7M2Q.
 * On GitHub Pages such a path is served by 404.html, a copy of index.html (see vite.config.ts).
 */

/** Site root path, always ending with "/": "/" locally, "/<repo>/" on GitHub Pages. */
export const BASE_PATH = import.meta.env.BASE_URL

const ROOM_SEGMENT = /^[A-Za-z0-9]{4,8}$/

/** The room code in a URL path (anything after it is ignored), or "" when there is none. */
export function roomFromPath(pathname: string, search = '', base = BASE_PATH): string {
  // Old invite links used ?room=CODE.
  const legacy = new URLSearchParams(search).get('room')
  if (legacy) return legacy.toUpperCase().replace(/[^A-Z0-9]/g, '')

  if (!pathname.startsWith(base)) return ''
  let segment = pathname.slice(base.length).split('/')[0] ?? ''
  try {
    segment = decodeURIComponent(segment)
  } catch {
    return ''
  }
  return ROOM_SEGMENT.test(segment) ? segment.toUpperCase() : ''
}

export function roomPath(code: string, base = BASE_PATH): string {
  return base + code
}

export function roomUrl(code: string): string {
  return location.origin + roomPath(code)
}

/** Shows the room in the address bar (so it can be copied as an invite), or the home page. */
export function showRoomInAddressBar(code: string | null): void {
  const path = code ? roomPath(code) : BASE_PATH
  if (location.pathname !== path || location.search) history.replaceState(null, '', path)
}
