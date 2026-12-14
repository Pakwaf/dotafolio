import type {
  HeroInfo,
  PlayerBundle,
  PlayerHeroStat,
  PlayerPeer,
  PrimaryAttr,
} from '../services/opendota'
import type { SaltAnalysis } from './saltAnalyzer'

export type FactionTheme = 'dire' | 'radiant' | 'aegis'

export interface FactionThemeConfig {
  id: FactionTheme
  label: string
  exportBg: string
  cardBorder: string
  topBarGradient: string
  cardBackground: string
  watermarkColor: string
  accentText: string
  subtitleDividerColor: string
}

export const FACTION_THEMES: Record<FactionTheme, FactionThemeConfig> = {
  dire: {
    id: 'dire',
    label: 'Dire',
    exportBg: '#0b0d11',
    cardBorder: 'rgba(200, 164, 93, 0.34)',
    topBarGradient:
      'linear-gradient(90deg, rgba(194,60,42,0.88) 0%, rgba(229,197,127,0.75) 50%, rgba(194,60,42,0.88) 100%)',
    cardBackground:
      'radial-gradient(ellipse 68% 44% at 8% 0%, rgba(194, 60, 42, 0.22), transparent 60%), radial-gradient(ellipse 55% 42% at 92% 100%, rgba(200, 164, 93, 0.11), transparent 62%), linear-gradient(180deg, #161921 0%, #0d1016 100%)',
    watermarkColor: '#c8a45d',
    accentText: '#e34b35',
    subtitleDividerColor: 'rgba(227, 75, 53, 0.6)',
  },
  radiant: {
    id: 'radiant',
    label: 'Radiant',
    exportBg: '#090f0d',
    cardBorder: 'rgba(114, 199, 118, 0.36)',
    topBarGradient:
      'linear-gradient(90deg, rgba(88,168,92,0.85) 0%, rgba(222,235,194,0.8) 50%, rgba(88,168,92,0.85) 100%)',
    cardBackground:
      'radial-gradient(ellipse 68% 44% at 8% 0%, rgba(88, 168, 92, 0.22), transparent 60%), radial-gradient(ellipse 55% 42% at 92% 100%, rgba(200, 164, 93, 0.10), transparent 62%), linear-gradient(180deg, #131c18 0%, #0c1210 100%)',
    watermarkColor: '#72c776',
    accentText: '#72c776',
    subtitleDividerColor: 'rgba(114, 199, 118, 0.6)',
  },
  aegis: {
    id: 'aegis',
    label: 'Aegis',
    exportBg: '#0b0a0d',
    cardBorder: 'rgba(229, 197, 127, 0.48)',
    topBarGradient:
      'linear-gradient(90deg, rgba(168,132,64,0.85) 0%, rgba(250,226,160,0.95) 50%, rgba(168,132,64,0.85) 100%)',
    cardBackground:
      'radial-gradient(ellipse 68% 44% at 8% 0%, rgba(200, 164, 93, 0.22), transparent 60%), radial-gradient(ellipse 55% 42% at 92% 100%, rgba(229, 197, 127, 0.13), transparent 62%), linear-gradient(180deg, #191611 0%, #0e0d0b 100%)',
    watermarkColor: '#e5c57f',
    accentText: '#e5c57f',
    subtitleDividerColor: 'rgba(229, 197, 127, 0.65)',
  },
}

export interface HeroPoolDna {
  dominantAttr: PrimaryAttr
  attrCode: 'STR' | 'AGI' | 'INT' | 'UNI'
  attrName: string
  attrBadgeClass: string
  top1Share: number // 0..1
  top3Share: number // 0..1
  poolLabel: 'Hero Spammer' | 'Focused Pool' | 'Versatile Pool' | 'Oceanic Pool'
  heroesPlayedCount: number
}

const ATTR_META: Record<
  PrimaryAttr,
  {
    code: 'STR' | 'AGI' | 'INT' | 'UNI'
    name: string
    badgeClass: string
  }
> = {
  str: {
    code: 'STR',
    name: 'Strength',
    badgeClass: 'border-[#e34b35]/55 bg-[#c23c2a]/20 text-[#f38575]',
  },
  agi: {
    code: 'AGI',
    name: 'Agility',
    badgeClass: 'border-[#58a85c]/55 bg-[#58a85c]/20 text-[#86d98a]',
  },
  int: {
    code: 'INT',
    name: 'Intelligence',
    badgeClass: 'border-[#4ea8de]/55 bg-[#2563eb]/20 text-[#82cbf8]',
  },
  all: {
    code: 'UNI',
    name: 'Universal',
    badgeClass: 'border-[#c8a45d]/55 bg-[#c8a45d]/20 text-[#e5c57f]',
  },
}

export function computeHeroPoolDna(
  heroes: PlayerHeroStat[],
  totalMatches: number,
  heroesMap: Record<number, HeroInfo>,
): HeroPoolDna {
  const played = [...heroes]
    .filter((h) => h.games > 0)
    .sort((a, b) => b.games - a.games)

  const attrWeights: Record<PrimaryAttr, number> = {
    str: 0,
    agi: 0,
    int: 0,
    all: 0,
  }

  let sumHeroGames = 0
  for (const h of played) {
    sumHeroGames += h.games
    const info = heroesMap[Number(h.hero_id)]
    if (info) {
      attrWeights[info.primary_attr] += h.games
    }
  }

  let dominantAttr: PrimaryAttr = 'all'
  let maxWeight = -1
  for (const attr of ['str', 'agi', 'int', 'all'] as const) {
    if (attrWeights[attr] > maxWeight) {
      maxWeight = attrWeights[attr]
      dominantAttr = attr
    }
  }

  const denom = Math.max(totalMatches, sumHeroGames, 1)
  const top1Games = played[0]?.games ?? 0
  const top3Games = played.slice(0, 3).reduce((acc, h) => acc + h.games, 0)
  const top1Share = top1Games / denom
  const top3Share = top3Games / denom

  let poolLabel: HeroPoolDna['poolLabel'] = 'Oceanic Pool'
  if (top3Share > 0.45) {
    poolLabel = 'Hero Spammer'
  } else if (top3Share >= 0.25) {
    poolLabel = 'Focused Pool'
  } else if (top3Share >= 0.15) {
    poolLabel = 'Versatile Pool'
  }

  const meta = ATTR_META[dominantAttr]

  return {
    dominantAttr,
    attrCode: meta.code,
    attrName: meta.name,
    attrBadgeClass: meta.badgeClass,
    top1Share,
    top3Share,
    poolLabel,
    heroesPlayedCount: played.length,
  }
}

export function computeDotaArchetype(
  bundle: PlayerBundle,
  heroesMap: Record<number, HeroInfo>,
  dna: HeroPoolDna,
  saltAnalysis: SaltAnalysis,
): { left: string; right: string } {
  const totalMatches = bundle.wl.win + bundle.wl.lose
  const globalWr = totalMatches > 0 ? (bundle.wl.win / totalMatches) * 100 : 50

  // Part 1: Pool concentration + Match volume
  const volumeTier =
    totalMatches > 5000
      ? 'Veteran'
      : totalMatches > 1000
        ? 'Seasoned'
        : 'Rising'

  let left: string
  if (dna.top1Share > 0.2) {
    left =
      volumeTier === 'Veteran' && globalWr >= 51
        ? 'One-Trick Menace'
        : volumeTier === 'Veteran'
          ? 'One-Trick Veteran'
          : `${volumeTier} One-Trick`
  } else if (dna.top3Share > 0.35) {
    left =
      volumeTier === 'Veteran'
        ? 'Specialist Veteran'
        : `${volumeTier} Specialist`
  } else if (dna.top3Share < 0.15) {
    left =
      volumeTier === 'Veteran' ? 'Oceanic Veteran' : `${volumeTier} Oceanic`
  } else {
    left = volumeTier === 'Veteran' ? 'Flex Veteran' : `${volumeTier} Flex`
  }

  // Part 2: Top 3 dominant attribute/role + Salt-O-Meter temperament
  const top3 = [...bundle.heroes]
    .filter((h) => h.games > 0)
    .sort((a, b) => b.games - a.games)
    .slice(0, 3)

  const top3AttrCounts: Record<PrimaryAttr, number> = {
    str: 0,
    agi: 0,
    int: 0,
    all: 0,
  }
  let supportWeight = 0
  let carryWeight = 0
  let initiatorWeight = 0

  for (const hero of top3) {
    const info = heroesMap[Number(hero.hero_id)]
    if (!info) continue
    top3AttrCounts[info.primary_attr] += hero.games
    if (info.roles.includes('Support')) supportWeight += hero.games
    if (info.roles.includes('Carry')) carryWeight += hero.games
    if (info.roles.includes('Initiator')) initiatorWeight += hero.games
  }

  let top3DominantAttr: PrimaryAttr = dna.dominantAttr
  let bestAttrGames = -1
  for (const attr of ['str', 'agi', 'int', 'all'] as const) {
    if (top3AttrCounts[attr] > bestAttrGames) {
      bestAttrGames = top3AttrCounts[attr]
      top3DominantAttr = attr
    }
  }

  let roleNoun = 'Tactician'
  if (supportWeight > carryWeight && supportWeight > initiatorWeight && supportWeight > 0) {
    roleNoun = 'Support'
  } else if (top3DominantAttr === 'str') {
    roleNoun = 'Frontliner'
  } else if (top3DominantAttr === 'agi') {
    roleNoun = 'Carry'
  } else if (top3DominantAttr === 'int') {
    roleNoun = 'Playmaker'
  } else {
    roleNoun = 'All-Rounder'
  }

  let right: string
  if (!saltAnalysis.hasEnoughWords && saltAnalysis.fallbackArchetype) {
    right = `${saltAnalysis.fallbackArchetype.title} ${roleNoun}`.replace(
      /(\w+) \1/i,
      '$1',
    )
  } else if (saltAnalysis.saltTone === 'saltmine') {
    right = 'Certified Salt Mine'
  } else if (saltAnalysis.saltTone === 'tilted') {
    right = `Tilted ${roleNoun}`
  } else if (saltAnalysis.saltTone === 'spicy') {
    right = `Spicy ${roleNoun}`
  } else if (saltAnalysis.saltTone === 'silent_gg') {
    right = `Cold-Blooded ${roleNoun}`
  } else if (saltAnalysis.saltTone === 'zen') {
    right = globalWr >= 53 ? `Cold-Blooded ${roleNoun}` : `Zen ${roleNoun}`
  } else {
    right = globalWr >= 53 ? `Cold-Blooded ${roleNoun}` : `Honorable ${roleNoun}`
  }

  return { left, right }
}

export interface HeroTierStyle {
  label: string
  wrClass: string
  badgeClass: string
}

export function getHeroTierStyle(winrate: number): HeroTierStyle {
  if (winrate < 48.0) {
    return {
      label: 'Guilty Pleasure',
      wrClass: 'text-[#e34b35]',
      badgeClass: 'border-[#e34b35]/55 bg-[#c23c2a]/18 text-[#f38575]',
    }
  }
  if (winrate < 50.0) {
    return {
      label: 'Coinflip Pick',
      wrClass: 'text-[#d4a359]',
      badgeClass: 'border-[#b8925a]/45 bg-[#b8925a]/14 text-[#e0be86]',
    }
  }
  if (winrate < 54.0) {
    return {
      label: 'Battle-Tested',
      wrClass: 'text-[#c9c4b8]',
      badgeClass: 'border-[#c8a45d]/35 bg-white/[0.06] text-[#d6d0c4]',
    }
  }
  if (winrate < 58.0) {
    return {
      label: 'Pocket Weapon',
      wrClass: 'text-[#72c776]',
      badgeClass: 'border-[#58a85c]/55 bg-[#58a85c]/16 text-[#86d98a]',
    }
  }
  return {
    label: 'Signature Threat',
    wrClass: 'text-[#f2d084]',
    badgeClass: 'border-[#e5c57f]/65 bg-[#c8a45d]/22 text-[#fae1a4]',
  }
}

export interface SquadSelection {
  effectiveMin: number
  carrySecret: PlayerPeer | null
  cursedDuo: PlayerPeer | null
  eligibleCount: number
}

function bayesianWinrate(peer: PlayerPeer): number {
  return (peer.with_win + 2.5) / (peer.with_games + 5)
}

export function selectSquadPeers(
  peers: PlayerPeer[],
  totalMatches: number,
): SquadSelection {
  const validPeers = peers.filter(
    (peer) => typeof peer.account_id === 'number' && peer.with_games > 0,
  )

  const adaptiveMin = Math.max(5, Math.min(20, Math.floor(totalMatches * 0.005)))
  const thresholdLadder = Array.from(new Set([adaptiveMin, 5, 2])).sort(
    (a, b) => b - a,
  )

  let effectiveMin = adaptiveMin
  let eligible: PlayerPeer[] = []

  // Pick highest threshold yielding at least 2 distinct allies
  for (const minGames of thresholdLadder) {
    const candidates = validPeers.filter((p) => p.with_games >= minGames)
    if (candidates.length >= 2) {
      effectiveMin = minGames
      eligible = candidates
      break
    }
  }

  // Fallback to single eligible ally at >= 2 if fewer than 2 allies exist overall
  if (eligible.length === 0) {
    const fallbackOne = validPeers.filter((p) => p.with_games >= 2)
    if (fallbackOne.length > 0) {
      effectiveMin = 2
      eligible = fallbackOne
    }
  }

  if (eligible.length === 0) {
    return {
      effectiveMin,
      carrySecret: null,
      cursedDuo: null,
      eligibleCount: 0,
    }
  }

  if (eligible.length === 1) {
    const soloPeer = eligible[0]
    const rawWr = soloPeer.with_win / soloPeer.with_games
    return {
      effectiveMin,
      carrySecret: rawWr >= 0.5 ? soloPeer : null,
      cursedDuo: rawWr < 0.5 ? soloPeer : null,
      eligibleCount: 1,
    }
  }

  const byBestBayesian = [...eligible].sort((a, b) => {
    const diff = bayesianWinrate(b) - bayesianWinrate(a)
    if (Math.abs(diff) > 0.00001) return diff
    return b.with_games - a.with_games
  })

  const carrySecret = byBestBayesian[0]

  const remaining = eligible.filter(
    (p) => p.account_id !== carrySecret.account_id,
  )

  const byWorstBayesian = [...remaining].sort((a, b) => {
    const diff = bayesianWinrate(a) - bayesianWinrate(b)
    if (Math.abs(diff) > 0.00001) return diff
    return b.with_games - a.with_games
  })

  const cursedDuo = byWorstBayesian[0] ?? null

  return {
    effectiveMin,
    carrySecret,
    cursedDuo,
    eligibleCount: eligible.length,
  }
}
