import type { RecentMatch } from '../services/opendota'

export type WordCategory = 'fairplay' | 'salty' | 'neutral'

export interface CloudWord {
  word: string
  count: number
  category: WordCategory
  weight: number // 0..1 normalized for proportional font sizing
}

export type SaltTone =
  | 'silent_gg'
  | 'zen'
  | 'honorable'
  | 'spicy'
  | 'tilted'
  | 'saltmine'

export interface SaltAnalysis {
  hasEnoughWords: boolean
  isSilentGgOnly: boolean
  totalUsableWords: number
  cloudWords: CloudWord[]
  fairPlayHits: number
  saltyHits: number
  reflexiveGgHits: number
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

const REFLEXIVE_GG_WORDS = new Set(['gg', 'ggwp'])

const SHORT_GAMING_WORDS = new Set([
  'wp',
  'gl',
  'hf',
  'ty',
  'mb',
  'gj',
  'ez',
  'ff',
  'bg',
])

const FAIR_PLAY_WORDS = new Set([
  'wp',
  'gl',
  'hf',
  'glhf',
  'ty',
  'thanks',
  'thx',
  'nice',
  'mb',
  'sorry',
  'sry',
  'commend',
  'wpall',
  'gj',
  'well',
  'respect',
])

const SALTY_WORDS = new Set([
  'ez',
  'end',
  'next',
  'afk',
  'report',
  'rep',
  'diff',
  'pause',
  'ff',
  'noob',
  'trash',
  'lag',
  'dog',
  'bot',
  'feeder',
  'feed',
  'uninstall',
  'wtf',
  'idiot',
  'idiots',
  'clown',
  'avoid',
  'grief',
  'troll',
  'cry',
  'mad',
])

const STOP_WORDS = new Set([
  // Generic Dota & conversational noise
  'game',
  'games',
  'guys',
  'dota',
  'good',
  'play',
  'playing',
  'played',
  'team',
  'bro',
  'man',
  'just',
  'like',
  'one',
  'all',
  'get',
  'win',
  'lose',
  'time',
  'now',
  'dont',
  'cant',
  'you',
  'your',
  'this',
  'that',
  'what',
  'with',
  'for',
  'are',
  'not',
  'have',
  'but',
  'lol',
  'haha',
  'hahaha',
  'lmao',
  'yes',
  'yeah',
  'yep',
  'nah',
  'ok',
  'okay',
  // Common English stopwords
  'the',
  'and',
  'from',
  'they',
  'was',
  'were',
  'can',
  'why',
  'who',
  'how',
  'its',
  'too',
  'out',
  'our',
  'his',
  'her',
  'she',
  'him',
  'got',
  'has',
  'had',
  'will',
  'would',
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
  'very',
  'more',
  'only',
  'still',
  'even',
  'back',
  'know',
  'think',
  'going',
  'want',
  'need',
  'make',
  'come',
  'please',
  'pls',
  'plz',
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

function isUsableCloudToken(token: string): boolean {
  if (!token || token.length <= 1) return false
  if (/^\d+$/.test(token)) return false
  if (REFLEXIVE_GG_WORDS.has(token)) return false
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
  if (score < 15) {
    return { title: 'Zen Monk', tone: 'zen' }
  }
  if (score < 35) {
    return { title: 'Honorable Player', tone: 'honorable' }
  }
  if (score < 55) {
    return { title: 'Getting Spicy', tone: 'spicy' }
  }
  if (score < 75) {
    return { title: 'Tilted Veteran', tone: 'tilted' }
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
  const cloudAggregated = new Map<string, number>()
  let reflexiveGgHits = 0
  let fairPlayHits = 0
  let saltyHits = 0

  if (myWordCounts && typeof myWordCounts === 'object') {
    for (const [rawWord, rawCount] of Object.entries(myWordCounts)) {
      const count = Number(rawCount)
      if (!Number.isFinite(count) || count <= 0) continue
      const token = normalizeToken(rawWord)
      if (!token) continue

      if (REFLEXIVE_GG_WORDS.has(token)) {
        reflexiveGgHits += count
        continue
      }

      if (FAIR_PLAY_WORDS.has(token)) {
        fairPlayHits += count
      } else if (SALTY_WORDS.has(token)) {
        saltyHits += count
      }

      if (isUsableCloudToken(token)) {
        cloudAggregated.set(token, (cloudAggregated.get(token) ?? 0) + count)
      }
    }
  }

  const usableEntries = [...cloudAggregated.entries()].sort((a, b) => b[1] - a[1])
  const totalClassified = fairPlayHits + saltyHits
  const hasClassifiedHits = totalClassified > 0

  // Purely silent / unparsed chat (no reflexive GGs and fewer than 3 meaningful words)
  if (usableEntries.length < 3 && reflexiveGgHits === 0) {
    return {
      hasEnoughWords: false,
      isSilentGgOnly: false,
      totalUsableWords: usableEntries.length,
      cloudWords: [],
      fairPlayHits: 0,
      saltyHits: 0,
      reflexiveGgHits: 0,
      saltScore: 0,
      saltTitle: 'Radio Silence',
      saltTone: 'zen',
      hasClassifiedHits: false,
      fallbackArchetype: computeFallbackArchetype(recentMatches),
    }
  }

  // Only reflexive GG / GGWP without any sincere fair-play or salty signals
  const isSilentGgOnly = !hasClassifiedHits && reflexiveGgHits > 0

  const topEntries = usableEntries.slice(0, 15)
  const maxCount = topEntries.length > 0 ? topEntries[0][1] : 1
  const minCount =
    topEntries.length > 0 ? topEntries[topEntries.length - 1][1] : 1
  const spread = Math.max(1, maxCount - minCount)

  const cloudWords: CloudWord[] = topEntries.map(([word, count]) => ({
    word,
    count,
    category: classifyWord(word),
    weight: maxCount === minCount ? 0.5 : (count - minCount) / spread,
  }))

  if (isSilentGgOnly) {
    return {
      hasEnoughWords: true,
      isSilentGgOnly: true,
      totalUsableWords: usableEntries.length,
      cloudWords,
      fairPlayHits: 0,
      saltyHits: 0,
      reflexiveGgHits,
      saltScore: 0,
      saltTitle: 'Silent GG-Only',
      saltTone: 'silent_gg',
      hasClassifiedHits: false,
      fallbackArchetype:
        cloudWords.length < 3 ? computeFallbackArchetype(recentMatches) : null,
    }
  }

  const saltScore = hasClassifiedHits
    ? Math.round((saltyHits / totalClassified) * 100)
    : 20

  const { title: saltTitle, tone: saltTone } = getSaltProfile(saltScore)

  return {
    hasEnoughWords: true,
    isSilentGgOnly: false,
    totalUsableWords: usableEntries.length,
    cloudWords,
    fairPlayHits,
    saltyHits,
    reflexiveGgHits,
    saltScore,
    saltTitle,
    saltTone,
    hasClassifiedHits,
    fallbackArchetype: null,
  }
}
