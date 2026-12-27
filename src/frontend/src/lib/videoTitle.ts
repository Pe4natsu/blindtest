const NOISE =
  /\b(official|officiel|oficial|video|audio|lyrics?|visualizer|mv|m\/v|hd|hq|uhd|4k|\d+p|\d+ ?fps|creditless|remaster(ed)?|full|clean|subbed|sub)\b|ノンクレジット/i
/** Openings and endings are named after their anime: "Naruto - Opening 2 | Haruka Kanata". */
const THEME = /\b(?:nc)?(?:openings?|endings?|op|ed)\s*\d*\b|オープニング|エンディング/i
const SEPARATOR = /\s+[-–—~/]+\s*|\s*[-–—~/]+\s+|\s*[|│]\s*/
const SEASON = /\s+(?:\(?season\s*\d+\)?|s\d+)$/i

function key(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
}

function segments(text: string): string[] {
  return text
    .split(SEPARATOR)
    .map((s) => s.trim())
    .filter((s) => key(s.replace(NOISE, '')))
}

/** "TVアニメ『呪術廻戦』第3期" -> "呪術廻戦" */
function unquote(text: string): string {
  return text.match(/[「『](.+?)[」』]/)?.[1] ?? text
}

/** The most likely answer in a video's title. Only a starting point: titles follow no rule. */
export function guessAnswer(title: string, channel = ''): string {
  const full = title.normalize('NFKC').replace(/\s+/g, ' ').trim()
  const text = full
    .replace(/\([^)]*\)|\[[^\]]*\]|【[^】]*】/g, ' ')
    .replace(/[「『][^」』]*[」』]/g, (quoted) => (NOISE.test(quoted) ? ' ' : quoted))
    .replace(/\s(?:feat|ft)\.?\s.*$/i, '')
    .replace(/\s+/g, ' ')

  const theme = text.match(THEME)
  if (theme) {
    const before = segments(text.slice(0, theme.index))[0]
    const name = before ?? segments(text.slice(theme.index! + theme[0].length))[0]
    return name ? unquote(name).replace(SEASON, '').trim() : full
  }

  const artist = key(channel.replace(/\s+- Topic$|VEVO$/i, ''))
  const parts = segments(text)
  const names = parts.filter((s) => !NOISE.test(s) && !(artist && key(s).includes(artist)))
  // "Artist - Title" is the usual order.
  return unquote(names[1] ?? names[0] ?? parts[0] ?? full)
}
