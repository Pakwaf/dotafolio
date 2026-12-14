import type { RecentMatch } from '../services/opendota'

export type WordCategory = 'fairplay' | 'salty' | 'neutral'

export interface CloudWord {
  word: string
  count: number
  category: WordCategory
  weight: number // 0..1 normalized for proportional font sizing
}

export type SaltTone = 'zen' | 'honorable' | 'spicy' | 'saltmine'

export interface SaltAnalysis {
  hasEnoughWords: boolean
  totalUsableWords: number
  cloudWords: CloudWord[]
  fairPlayHits: number
  saltyHits: number
  saltScore: number // 0..100
  saltTitle: string
  saltTone: SaltTone
  hasClassifiedHits: boolean
  fallbackArchetype: PlaystyleArchetype | null
}

export interface PlaystyleArchetype {
  title: string
  tagline: string
  avgKda: number
  avgDurationMin: number
  avgDeaths: number
  matchesAnalyzed: number
}

const SHORT_GAMING_WORDS = new Set([
  'gg',
  'wp',
  'ez',
  'ff',
  'ty',
  'gl',
  'hf',
  'bg',
  'mb',
])

const FAIR_PLAY_WORDS = new Set([
  'gg',
  'wp',
  'ggwp',
  'ty',
  'gl',
  'hf',
  'glhf',
  'nice',
  'sorry',
  'mb',
  'thanks',
  'commend',
  'bien',
  'merci',
])

const SALTY_WORDS = new Set([
  'ez',
  'noob',
  'report',
  'ff',
  'diff',
  'lag',
  'end',
  'trash',
  'afk',
  'wtf',
  'dog',
  'bot',
  'feeder',
  'uninstall',
  'idiots',
])

const STOP_WORDS = new Set([
  // Common English stopwords
  'the',
  'and',
  'you',
  'for',
  'are',
  'but',
  'not',
  'this',
  'that',
  'with',
  'have',
  'from',
  'your',
  'they',
  'was',
  'were',
  'can',
  'all',
  'just',
  'like',
  'what',
  'why',
  'who',
  'how',
  'its',
  'too',
  'out',
  'one',
  'our',
  'his',
  'her',
  'she',
  'him',
  'get',
  'got',
  'has',
  'had',
  'will',
  'would',
  'dont',
  'cant',
  'did',
  'does',
  'about',
  'then',
  'than',
  'them',
  'there',
  'here',
  'when',
  'where',
  'really',
  // Common French stopwords
  'les',
  'des',
  'que',
  'pas',
  'est',
  'une',
  'pour',
  'dans',
  'sur',
  'avec',
  'plus',
  'tout',
  'mais',
  'vous',
  'nous',
  'moi',
  'toi',
  'qui',
  'aux',
  'par',
  'son',
  'ses',
  'ces',
  'mes',
  'tes',
  'ont',
  'sont',
  'fait',
  'etre',
  'avoir',
  'cest',
  'sans',
  'comme',
])

function normalizeToken(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/^[^a-z0-9à-ÿ]+|[^a-z0-9à-ÿ]+$/gi, '')
}

function isUsableToken(token: string): boolean {
  if (!token || token.length <= 1) return false
  if (/^\d+$/.test(token)) return false
  if (SHORT_GAMING_WORDS.has(token)) return true
  if (token.length === 2) return false
  if (STOP_WORDS.has(token)) return false
  return true
}

function classifyWord(token: string): WordCategory {
  if (FAIR_PLAY_WORDS.has(token)) return 'fairplay'
  if (SALTY_WORDS.has(token)) return 'salty'
  return 'neutral'
}

function getSaltProfile(score: number): { title: string; tone: SaltTone } {
  if (score < 20) {
    return { title: 'Zen Monk', tone: 'zen' }
  }
  if (score <= 45) {
    return { title: 'Honorable Player', tone: 'honorable' }
  }
  if (score <= 70) {
    return { title: 'Getting Spicy', tone: 'spicy' }
  }
  return { title: 'Certified Salt Mine', tone: 'saltmine' }
}

export function computeFallbackArchetype(
  recentMatches: RecentMatch[],
): PlaystyleArchetype {
  if (recentMatches.length === 0) {
    return {
      title: 'Enigmatic Strategist',
      tagline:
        'Few public recent matches available, keeping an aura of mystery across the lanes.',
      avgKda: 0,
      avgDurationMin: 0,
      avgDeaths: 0,
      matchesAnalyzed: 0,
    }
  }

  let totalKda = 0
  let totalDurationSec = 0
  let totalDeaths = 0
  let totalKills = 0
  let totalAssists = 0

  for (const match of recentMatches) {
    const kills = match.kills ?? 0
    const deaths = match.deaths ?? 0
    const assists = match.assists ?? 0
    totalKills += kills
    totalDeaths += deaths
    totalAssists += assists
    totalKda += (kills + assists) / Math.max(1, deaths)
    totalDurationSec += match.duration ?? 0
  }

  const count = recentMatches.length
  const avgKda = totalKda / count
  const avgDurationMin = totalDurationSec / count / 60
  const avgDeaths = totalDeaths / count
  const avgKills = totalKills / count
  const avgAssists = totalAssists / count

  let title = 'Silent Tactician'
  let tagline =
    'Disciplined and composed — lets map movements and objectives speak louder than all-chat.'

  if (avgDurationMin >= 44) {
    title = 'Late-Game Grinder'
    tagline =
      'Thrives in marathon high-ground sieges where every buyback and Tier 5 neutral counts.'
  } else if (avgDeaths <= 4.5 && avgKda >= 4.0) {
    title = 'Ghost'
    tagline =
      'Untouchable positioning — surgical impact across the map while starving enemies of kills.'
  } else if (avgKills + avgAssists >= 21 || avgDeaths >= 8) {
    title = 'Brawler'
    tagline =
      'Lives for chaotic skirmishes and never turns down a teamfight, win or lose.'
  } else if (avgAssists >= avgKills * 1.6 && avgAssists >= 10) {
    title = 'Playmaker'
    tagline =
      'Relentless setup and kill participation — orchestrates fights so the squad shines.'
  } else if (avgDurationMin <= 33) {
    title = 'Tempo Crusher'
    tagline =
      'High-tempo snowballer who takes towers and closes out games before supports finish boots.'
  }

  return {
    title,
    tagline,
    avgKda,
    avgDurationMin,
    avgDeaths,
    matchesAnalyzed: count,
  }
}

export function analyzeSalt(
  myWordCounts: Record<string, number> | undefined,
  recentMatches: RecentMatch[],
): SaltAnalysis {
  const aggregated = new Map<string, number>()

  if (myWordCounts && typeof myWordCounts === 'object') {
    for (const [rawWord, rawCount] of Object.entries(myWordCounts)) {
      const count = Number(rawCount)
      if (!Number.isFinite(count) || count <= 0) continue
      const token = normalizeToken(rawWord)
      if (!isUsableToken(token)) continue
      aggregated.set(token, (aggregated.get(token) ?? 0) + count)
    }
  }

  const usableEntries = [...aggregated.entries()].sort((a, b) => b[1] - a[1])

  if (usableEntries.length < 3) {
    return {
      hasEnoughWords: false,
      totalUsableWords: usableEntries.length,
      cloudWords: [],
      fairPlayHits: 0,
      saltyHits: 0,
      saltScore: 0,
      saltTitle: 'Radio Silence',
      saltTone: 'zen',
      hasClassifiedHits: false,
      fallbackArchetype: computeFallbackArchetype(recentMatches),
    }
  }

  let fairPlayHits = 0
  let saltyHits = 0

  for (const [word, count] of usableEntries) {
    if (FAIR_PLAY_WORDS.has(word)) {
      fairPlayHits += count
    } else if (SALTY_WORDS.has(word)) {
      saltyHits += count
    }
  }

  const totalClassified = fairPlayHits + saltyHits
  const hasClassifiedHits = totalClassified > 0
  const saltScore = hasClassifiedHits
    ? Math.round((saltyHits / totalClassified) * 100)
    : 25

  const { title: saltTitle, tone: saltTone } = getSaltProfile(saltScore)

  const topEntries = usableEntries.slice(0, 15)
  const maxCount = topEntries[0][1]
  const minCount = topEntries[topEntries.length - 1][1]
  const spread = Math.max(1, maxCount - minCount)

  const cloudWords: CloudWord[] = topEntries.map(([word, count]) => ({
    word,
    count,
    category: classifyWord(word),
    weight: maxCount === minCount ? 0.5 : (count - minCount) / spread,
  }))

  return {
    hasEnoughWords: true,
    totalUsableWords: usableEntries.length,
    cloudWords,
    fairPlayHits,
    saltyHits,
    saltScore,
    saltTitle,
    saltTone,
    hasClassifiedHits,
    fallbackArchetype: null,
  }
}
