import {
  Flame,
  ShieldAlert,
  Sparkles,
  Swords,
  Trophy,
  UserX,
  Users,
} from 'lucide-react'
import { forwardRef, useMemo, useState } from 'react'
import {
  buildCorsMirrorUrl,
  type HeroInfo,
  type PlayerBundle,
  type PlayerPeer,
  type RecentMatch,
} from '../services/opendota'
import {
  computeDotaArchetype,
  computeHeroPoolDna,
  FACTION_THEMES,
  getHeroTierStyle,
  selectSquadPeers,
  type FactionTheme,
} from '../utils/playerProfile'
import { analyzeSalt } from '../utils/saltAnalyzer'
import { SelOMetre } from './SelOMetre'

export interface DotaFolioCardProps {
  bundle: PlayerBundle
  heroesMap: Record<number, HeroInfo>
  factionTheme?: FactionTheme
}

const RANK_MEDALS: Record<number, string> = {
  1: 'Herald',
  2: 'Guardian',
  3: 'Crusader',
  4: 'Archon',
  5: 'Legend',
  6: 'Ancient',
  7: 'Divine',
  8: 'Immortal',
}

const ROMAN_STARS = ['', 'I', 'II', 'III', 'IV', 'V'] as const

function formatRankTier(
  rankTier: number | null,
  leaderboardRank?: number | null,
): string {
  if (rankTier === null || !Number.isFinite(rankTier) || rankTier < 10) {
    return 'Unranked'
  }
  const tier = Math.floor(rankTier / 10)
  const stars = rankTier % 10
  const medal = RANK_MEDALS[tier]
  if (!medal) return 'Unranked'
  if (tier === 8) {
    return leaderboardRank ? `Immortal #${leaderboardRank}` : 'Immortal'
  }
  const roman = stars >= 1 && stars <= 5 ? ROMAN_STARS[stars] : ''
  return roman ? `${medal} ${roman}` : medal
}

function getRankTierGroup(rankTier: number | null): number {
  if (rankTier === null || !Number.isFinite(rankTier) || rankTier < 10) return 0
  const tier = Math.floor(rankTier / 10)
  return tier >= 1 && tier <= 8 ? tier : 0
}

function RankMedalIcon({ rankTier }: { rankTier: number | null }) {
  const tier = getRankTierGroup(rankTier)

  const palette: Record<
    number,
    { outer: string; inner: string; core: string; accent: string }
  > = {
    0: { outer: '#6b7280', inner: '#272b34', core: '#9ca3af', accent: '#4b5563' }, // Unranked
    1: { outer: '#7c9a6d', inner: '#243022', core: '#b6d1a7', accent: '#526847' }, // Herald
    2: { outer: '#a8875a', inner: '#2f2519', core: '#ddc092', accent: '#6d5536' }, // Guardian
    3: { outer: '#b95343', inner: '#331917', core: '#f0b69d', accent: '#7c3329' }, // Crusader
    4: { outer: '#5897b8', inner: '#172936', core: '#b2def5', accent: '#36657d' }, // Archon
    5: { outer: '#c94c5c', inner: '#36151c', core: '#f2c179', accent: '#8e2d3b' }, // Legend
    6: { outer: '#9b72cf', inner: '#251a38', core: '#e5c57f', accent: '#664896' }, // Ancient
    7: { outer: '#e2bd6b', inner: '#332914', core: '#fff1c4', accent: '#a88332' }, // Divine
    8: { outer: '#e34b35', inner: '#38120e', core: '#fae19c', accent: '#c8a45d' }, // Immortal
  }

  const c = palette[tier] ?? palette[0]

  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0"
      fill="none"
      aria-hidden="true"
    >
      {/* Shield crest */}
      <path
        d="M12 2L20 5.5V12.2C20 17 16.5 20.5 12 22C7.5 20.5 4 17 4 12.2V5.5L12 2Z"
        fill={c.inner}
        stroke={c.outer}
        strokeWidth="1.6"
      />
      {tier === 8 ? (
        <>
          {/* Immortal fiery crown & core */}
          <path
            d="M7.5 9.5L10 6.5L12 9L14 6.5L16.5 9.5L15 15.5L12 17.5L9 15.5L7.5 9.5Z"
            fill={c.core}
            stroke={c.accent}
            strokeWidth="0.9"
          />
          <circle cx="12" cy="12.2" r="2" fill={c.outer} />
        </>
      ) : tier >= 6 ? (
        <>
          {/* Ancient / Divine winged star */}
          <path
            d="M12 5.8L14.1 10L18.2 11.2L14.8 14L15.6 18L12 15.9L8.4 18L9.2 14L5.8 11.2L9.9 10L12 5.8Z"
            fill={c.core}
            stroke={c.accent}
            strokeWidth="0.8"
          />
        </>
      ) : tier >= 3 ? (
        <>
          {/* Crusader / Archon / Legend crossed diamond */}
          <path
            d="M12 6.2L16.5 12L12 17.8L7.5 12L12 6.2Z"
            fill={c.core}
            stroke={c.accent}
            strokeWidth="1"
          />
          <circle cx="12" cy="12" r="1.8" fill={c.inner} />
        </>
      ) : (
        <>
          {/* Unranked / Herald / Guardian inner emblem */}
          <path
            d="M12 7L15.5 12L12 17L8.5 12L12 7Z"
            stroke={c.core}
            strokeWidth="1.4"
            fill={c.accent}
            fillOpacity="0.45"
          />
        </>
      )}
    </svg>
  )
}

function AegisWatermark({ color }: { color: string }) {
  return (
    <svg
      viewBox="0 0 320 320"
      aria-hidden="true"
      className="pointer-events-none absolute top-1/2 left-1/2 h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 opacity-[0.04] select-none sm:h-[360px] sm:w-[360px]"
      fill="none"
    >
      <circle cx="160" cy="160" r="144" stroke={color} strokeWidth="2.5" />
      <circle
        cx="160"
        cy="160"
        r="128"
        stroke={color}
        strokeWidth="1.5"
        strokeDasharray="8 6"
      />
      <path
        d="M160 28L252 68V158C252 222 211 268 160 292C109 268 68 222 68 158V68L160 28Z"
        stroke={color}
        strokeWidth="4"
      />
      <path
        d="M160 56L228 86V154C228 202 197 238 160 258C123 238 92 202 92 154V86L160 56Z"
        stroke={color}
        strokeWidth="2"
      />
      <path
        d="M160 88L178 142L232 160L178 178L160 232L142 178L88 160L142 142L160 88Z"
        fill={color}
        fillOpacity="0.45"
      />
      <circle cx="160" cy="160" r="24" stroke={color} strokeWidth="3" />
    </svg>
  )
}

function isMatchWin(match: RecentMatch): boolean {
  return (match.player_slot < 128) === match.radiant_win
}

function getInitials(label: string): string {
  const cleaned = label.trim()
  if (!cleaned) return 'D2'
  const words = cleaned.split(/[\s_-]+/).filter(Boolean)
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase()
  }
  return cleaned.slice(0, 2).toUpperCase()
}

interface MediaCandidate {
  src: string
  useCors: boolean
}

function SafeMediaImage({
  primarySrc,
  fallbackSrc,
  corsMirrorSrc,
  alt,
  fallbackText,
  className,
  fallbackClassName,
}: {
  primarySrc?: string | null
  fallbackSrc?: string | null
  corsMirrorSrc?: string | null
  alt: string
  fallbackText: string
  className: string
  fallbackClassName: string
}) {
  const candidates = useMemo<MediaCandidate[]>(() => {
    const list: MediaCandidate[] = []
    if (primarySrc) {
      list.push({ src: primarySrc, useCors: true })
    }
    if (fallbackSrc && fallbackSrc !== primarySrc) {
      list.push({ src: fallbackSrc, useCors: true })
    }
    if (corsMirrorSrc) {
      list.push({ src: corsMirrorSrc, useCors: true })
    }
    if (primarySrc) {
      list.push({ src: primarySrc, useCors: false })
    }
    return list
  }, [primarySrc, fallbackSrc, corsMirrorSrc])

  const candidateKey = candidates.map((c) => `${c.src}|${c.useCors}`).join('||')
  const [attemptState, setAttemptState] = useState<{
    key: string
    index: number
  }>({ key: candidateKey, index: 0 })

  const activeIndex =
    attemptState.key === candidateKey ? attemptState.index : 0
  const current = candidates[activeIndex]
  const initials = getInitials(fallbackText)

  if (!current) {
    return (
      <div
        aria-label={alt}
        className={`flex shrink-0 items-center justify-center font-display font-bold select-none ${fallbackClassName}`}
      >
        {initials}
      </div>
    )
  }

  return (
    <img
      src={current.src}
      alt={alt}
      crossOrigin={current.useCors ? 'anonymous' : undefined}
      referrerPolicy="no-referrer"
      data-export-fallback={initials}
      data-export-cors-src={
        corsMirrorSrc || (primarySrc ? buildCorsMirrorUrl(primarySrc) : '')
      }
      onError={() =>
        setAttemptState({
          key: candidateKey,
          index: activeIndex + 1,
        })
      }
      className={className}
    />
  )
}

function computeStreak(matches: RecentMatch[]): {
  type: 'win' | 'loss' | 'none'
  count: number
} {
  if (matches.length === 0) {
    return { type: 'none', count: 0 }
  }
  const firstResult = isMatchWin(matches[0])
  let count = 0
  for (const match of matches) {
    if (isMatchWin(match) === firstResult) {
      count += 1
    } else {
      break
    }
  }
  return { type: firstResult ? 'win' : 'loss', count }
}

export const DotaFolioCard = forwardRef<HTMLDivElement, DotaFolioCardProps>(
  function DotaFolioCard({ bundle, heroesMap, factionTheme = 'dire' }, ref) {
    const theme = FACTION_THEMES[factionTheme]
    const profile = bundle.player.profile
    const displayName = profile?.personaname || `Player #${bundle.accountId}`
    const rankLabel = formatRankTier(
      bundle.player.rank_tier,
      bundle.player.leaderboard_rank,
    )

    const totalGames = bundle.wl.win + bundle.wl.lose
    const winrateNum = totalGames > 0 ? (bundle.wl.win / totalGames) * 100 : 0
    const winrateFormatted = winrateNum.toFixed(1)

    const last10Matches = useMemo(
      () =>
        [...bundle.recentMatches]
          .sort((a, b) => b.start_time - a.start_time)
          .slice(0, 10),
      [bundle.recentMatches],
    )
    const streak = useMemo(() => computeStreak(last10Matches), [last10Matches])

    const topHeroes = useMemo(
      () =>
        [...bundle.heroes]
          .filter((h) => h.games > 0)
          .sort((a, b) => {
            if (b.games !== a.games) return b.games - a.games
            return b.win / b.games - a.win / a.games
          })
          .slice(0, 3),
      [bundle.heroes],
    )

    const saltAnalysis = useMemo(
      () => analyzeSalt(bundle.wordcloud?.my_word_counts, bundle.recentMatches),
      [bundle.wordcloud, bundle.recentMatches],
    )

    const heroPoolDna = useMemo(
      () => computeHeroPoolDna(bundle.heroes, totalGames, heroesMap),
      [bundle.heroes, totalGames, heroesMap],
    )

    const archetype = useMemo(
      () => computeDotaArchetype(bundle, heroesMap, heroPoolDna, saltAnalysis),
      [bundle, heroesMap, heroPoolDna, saltAnalysis],
    )

    const squad = useMemo(
      () => selectSquadPeers(bundle.peers, totalGames),
      [bundle.peers, totalGames],
    )

    const generatedDate = new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(bundle.fetchedAt))

    return (
      /* Outer centering shell: NEVER attach export ref here (avoids mx-auto shift) */
      <div className="mx-auto w-full max-w-[1040px]">
        {/* Dedicated zero-margin export canvas with generous 32px internal framing */}
        <div
          ref={ref}
          style={{ backgroundColor: theme.exportBg }}
          className="box-border m-0 w-full p-6 sm:p-8"
        >
          <article
            style={{
              background: theme.cardBackground,
              borderColor: theme.cardBorder,
              boxShadow:
                'inset 0 1px 0 rgba(229, 197, 127, 0.25), 0 24px 64px -20px rgba(0, 0, 0, 0.9)',
            }}
            className="relative w-full overflow-visible rounded-md border p-6 sm:p-8"
          >
            {/* Subtle faction-tinted top forged accent bar */}
            <div
              aria-hidden="true"
              style={{ background: theme.topBarGradient }}
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
            />

            {/* Subtle decorative Aegis vector watermark */}
            <AegisWatermark color={theme.watermarkColor} />

            <div className="relative flex flex-col gap-7 overflow-visible">
              {/* 1. Profile Header */}
              <header className="flex flex-col gap-6 overflow-visible lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-4 sm:items-center">
                  <SafeMediaImage
                    primarySrc={profile?.avatarfull}
                    corsMirrorSrc={
                      profile?.avatarfull
                        ? buildCorsMirrorUrl(profile.avatarfull)
                        : null
                    }
                    alt={`${displayName}'s Steam avatar`}
                    fallbackText={displayName}
                    className="h-20 w-20 shrink-0 rounded-sm border border-[#c8a45d]/45 object-cover shadow-lg sm:h-[84px] sm:w-[84px]"
                    fallbackClassName="h-20 w-20 rounded-sm border border-[#c8a45d]/45 bg-[#171b22] text-xl text-[#e5c57f] sm:h-[84px] sm:w-[84px]"
                  />
                  <div className="min-w-0 overflow-visible">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-display text-2xl font-bold tracking-wide text-[#f4ede0] sm:text-3xl">
                        {displayName}
                      </h2>
                      <span className="inline-flex items-center gap-1.5 rounded-sm border border-[#c8a45d]/50 bg-[#c8a45d]/15 px-2.5 py-0.5 font-display text-xs font-bold tracking-wider text-[#e5c57f] uppercase">
                        <RankMedalIcon rankTier={bundle.player.rank_tier} />
                        <span>{rankLabel}</span>
                      </span>
                    </div>

                    {/* Engraved Dota Archetype identity stamp */}
                    <p className="mt-1 flex flex-wrap items-center gap-1.5 font-display text-xs font-semibold tracking-[0.09em] text-[#e5c57f] uppercase">
                      <span>{archetype.left}</span>
                      <span
                        aria-hidden="true"
                        style={{ color: theme.accentText }}
                      >
                        •
                      </span>
                      <span className="text-[#d6d0c4]">{archetype.right}</span>
                    </p>

                    <p className="mt-1 text-xs text-[#9a968c]">
                      Steam ID32:{' '}
                      <span className="font-mono tabular-nums text-[#d6d2c7]">
                        {bundle.accountId}
                      </span>
                      {' • '}
                      <span>
                        {bundle.fromCache
                          ? 'Cached OpenDota Data (15m)'
                          : 'Live OpenDota Data'}
                      </span>
                    </p>

                    {/* Last 10 matches with explicit Latest chronological indicator + streak */}
                    {last10Matches.length > 0 && (
                      <div className="mt-3 flex flex-wrap items-end gap-2">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center justify-between text-[9px] font-semibold tracking-[0.14em] text-[#9a968c] uppercase">
                            <span className="text-[#e5c57f]">Latest</span>
                            <span className="opacity-70">Oldest →</span>
                          </div>
                          <div
                            className="flex items-center gap-1"
                            aria-label={`Results of the last ${last10Matches.length} matches, newest on the left`}
                          >
                            {last10Matches.map((match, idx) => {
                              const win = isMatchWin(match)
                              const isLatest = idx === 0
                              const heroName =
                                heroesMap[Number(match.hero_id)]
                                  ?.localized_name ?? `Hero #${match.hero_id}`
                              return (
                                <span
                                  key={match.match_id}
                                  title={`${isLatest ? 'Latest • ' : ''}${win ? 'Win' : 'Loss'} • ${heroName} (${match.kills}/${match.deaths}/${match.assists})`}
                                  className={`flex h-6 w-6 items-center justify-center rounded-[2px] border text-xs font-bold tabular-nums ${
                                    win
                                      ? 'border-[#58a85c]/55 bg-[#58a85c]/20 text-[#86d98a]'
                                      : 'border-[#e34b35]/55 bg-[#c23c2a]/22 text-[#f38575]'
                                  } ${
                                    isLatest
                                      ? 'ring-1 ring-[#e5c57f]/85 ring-offset-1 ring-offset-[#0d1016]'
                                      : ''
                                  }`}
                                >
                                  {win ? 'W' : 'L'}
                                </span>
                              )
                            })}
                          </div>
                        </div>

                        {streak.count > 0 && (
                          <span
                            className={`inline-flex h-6 items-center gap-1 rounded-sm border px-2.5 text-xs font-bold tabular-nums ${
                              streak.type === 'win'
                                ? 'border-[#58a85c]/50 bg-[#58a85c]/15 text-[#86d98a]'
                                : 'border-[#e34b35]/50 bg-[#c23c2a]/20 text-[#f38575]'
                            }`}
                          >
                            <Flame className="h-3 w-3" aria-hidden="true" />
                            Streak: {streak.count}
                            {streak.type === 'win' ? 'W' : 'L'}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Key KPIs (GLOBAL WINRATE + TOTAL MATCHES with Hero Pool DNA) */}
                <div className="grid shrink-0 grid-cols-2 gap-3 sm:min-w-[310px]">
                  <div className="dota-panel flex flex-col justify-between overflow-visible rounded-md border border-white/10 px-4 py-3">
                    <p className="text-[11px] font-semibold tracking-[0.14em] text-[#9a968c] uppercase">
                      GLOBAL WINRATE
                    </p>
                    <p
                      className={`mt-1 text-3xl font-bold tabular-nums ${
                        winrateNum >= 50 ? 'text-[#72c776]' : 'text-[#e34b35]'
                      }`}
                    >
                      {winrateFormatted}%
                    </p>
                    <p className="mt-1 text-xs font-medium tabular-nums text-[#9a968c]">
                      <span className="text-[#86d98a]">
                        {bundle.wl.win.toLocaleString('en-US')}W
                      </span>
                      {' / '}
                      <span className="text-[#f38575]">
                        {bundle.wl.lose.toLocaleString('en-US')}L
                      </span>
                    </p>
                  </div>

                  <div className="dota-panel flex flex-col justify-between overflow-visible rounded-md border border-white/10 px-4 py-3">
                    <p className="text-[11px] font-semibold tracking-[0.14em] text-[#9a968c] uppercase">
                      TOTAL MATCHES
                    </p>
                    <p className="mt-1 text-3xl font-bold tabular-nums text-[#f4ede0]">
                      {totalGames.toLocaleString('en-US')}
                    </p>
                    <div className="mt-1 flex flex-col gap-1">
                      <p className="text-xs font-medium tabular-nums text-[#c8a45d]">
                        {heroPoolDna.heroesPlayedCount} heroes played
                      </p>
                      {/* Compact Hero Pool DNA row */}
                      <div
                        className="flex flex-wrap items-center gap-1.5"
                        title={`Dominant attribute: ${heroPoolDna.attrName} • Top 3 heroes represent ${(heroPoolDna.top3Share * 100).toFixed(1)}% of total matches`}
                      >
                        <span
                          className={`inline-flex items-center rounded-[2px] border px-1.5 py-[1px] text-[10px] leading-tight font-bold tracking-wider ${heroPoolDna.attrBadgeClass}`}
                        >
                          {heroPoolDna.attrCode}
                        </span>
                        <span className="text-[11px] font-medium text-[#b8b3a8]">
                          {heroPoolDna.poolLabel}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </header>

              <div className="dota-divider" aria-hidden="true" />

              {/* 2. Top 3 Signature Heroes */}
              <section
                aria-labelledby="top-heroes-heading"
                className="overflow-visible"
              >
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                  <h3
                    id="top-heroes-heading"
                    className="flex items-center gap-2 font-display text-lg font-bold tracking-wide text-[#f0e6d2] uppercase"
                  >
                    <Swords
                      className="h-4 w-4 text-[#c8a45d]"
                      aria-hidden="true"
                    />
                    <span>Top 3 Signature Heroes</span>
                  </h3>
                  <span className="text-xs font-medium tabular-nums text-[#9a968c]">
                    By matches played • {(heroPoolDna.top3Share * 100).toFixed(0)}
                    % of pool
                  </span>
                </div>

                {topHeroes.length === 0 ? (
                  <div className="dota-panel rounded-md border border-white/10 p-5 text-sm text-[#9a968c]">
                    No hero statistics found for this account.
                  </div>
                ) : (
                  <div className="grid gap-3.5 md:grid-cols-3">
                    {topHeroes.map((hero, index) => {
                      const heroId = Number(hero.hero_id)
                      const info = heroesMap[heroId]
                      const heroName = info?.localized_name ?? `Hero #${heroId}`
                      const heroWr =
                        hero.games > 0 ? (hero.win / hero.games) * 100 : 0
                      const tier = getHeroTierStyle(heroWr)

                      return (
                        <div
                          key={heroId}
                          className="dota-panel flex flex-col justify-between gap-3.5 overflow-visible rounded-md border border-white/10 p-4"
                        >
                          <div className="flex items-center gap-3 overflow-visible">
                            <div className="relative shrink-0">
                              <SafeMediaImage
                                primarySrc={info?.imgUrl}
                                fallbackSrc={info?.fallbackImgUrl}
                                corsMirrorSrc={info?.corsImgUrl}
                                alt={heroName}
                                fallbackText={heroName}
                                className="h-[44px] w-[78px] shrink-0 rounded-[3px] border border-[#c8a45d]/40 bg-[#0b0d11] object-cover"
                                fallbackClassName="h-[44px] w-[78px] rounded-[3px] border border-[#c8a45d]/40 bg-[#12161f] text-xs text-[#e5c57f]"
                              />
                              <span className="absolute -top-2 -left-2 flex h-5 w-5 items-center justify-center rounded-sm border border-[#c8a45d]/60 bg-[#0b0d11] font-display text-[11px] font-bold tabular-nums text-[#e5c57f]">
                                {index + 1}
                              </span>
                            </div>
                            <div className="min-w-0 flex-1 overflow-visible">
                              <p className="font-display text-sm leading-snug font-bold tracking-wide text-[#f4ede0]">
                                {heroName}
                              </p>
                              <p className="mt-0.5 text-xs font-medium tabular-nums text-[#9a968c]">
                                {hero.games.toLocaleString('en-US')} matches
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                            <div className="tabular-nums">
                              <span
                                className={`text-xl font-bold ${tier.wrClass}`}
                              >
                                {heroWr.toFixed(1)}%
                              </span>
                              <span className="ml-1 text-[11px] font-semibold tracking-wider text-[#8e8a80] uppercase">
                                WR
                              </span>
                            </div>
                            <span
                              className={`inline-flex shrink-0 items-center rounded-sm border px-2 py-0.5 text-[11px] font-bold tracking-wide ${tier.badgeClass}`}
                            >
                              {tier.label}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </section>

              <div className="dota-divider" aria-hidden="true" />

              {/* 3. Squad Radar (Adaptive Threshold + Bayesian Ranking) */}
              <section
                aria-labelledby="squad-radar-heading"
                className="overflow-visible"
              >
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                  <h3
                    id="squad-radar-heading"
                    className="flex items-center gap-2 font-display text-lg font-bold tracking-wide text-[#f0e6d2] uppercase"
                  >
                    <Users
                      className="h-4 w-4 text-[#72c776]"
                      aria-hidden="true"
                    />
                    <span>Squad Radar</span>
                  </h3>
                  {squad.eligibleCount > 0 && (
                    <span className="text-xs font-medium tabular-nums text-[#9a968c]">
                      Allies with {squad.effectiveMin}+ matches together (
                      {squad.eligibleCount} eligible)
                    </span>
                  )}
                </div>

                {squad.eligibleCount === 0 ? (
                  <div className="dota-panel flex flex-col items-start gap-3 rounded-md border border-[#c8a45d]/30 p-5 sm:flex-row sm:items-center">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm border border-[#c8a45d]/40 bg-[#c8a45d]/12 text-[#e5c57f]">
                      <UserX className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <div>
                      <h4 className="font-display text-base font-bold tracking-wide text-[#f4ede0]">
                        Lone Wolf
                      </h4>
                      <p className="mt-0.5 text-sm text-[#a8a49a]">
                        No regular squadmates detected (minimum 2 party matches
                        together). A true solo queue warrior.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-3.5 md:grid-cols-2">
                    {squad.carrySecret ? (
                      <PeerHighlightCard
                        peer={squad.carrySecret}
                        variant="carry"
                      />
                    ) : (
                      <div className="dota-panel flex items-center gap-3 rounded-md border border-white/10 p-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#c8a45d]/30 bg-[#c8a45d]/10 text-[#e5c57f]">
                          <Sparkles className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div>
                          <p className="font-display text-sm font-bold text-[#f0e6d2]">
                            No Secret Carry Detected
                          </p>
                          <p className="mt-0.5 text-xs text-[#9a968c]">
                            Only one regular squadmate found in public match
                            history.
                          </p>
                        </div>
                      </div>
                    )}

                    {squad.cursedDuo ? (
                      <PeerHighlightCard
                        peer={squad.cursedDuo}
                        variant="curse"
                      />
                    ) : (
                      <div className="dota-panel flex items-center gap-3 rounded-md border border-white/10 p-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#c8a45d]/30 bg-[#c8a45d]/10 text-[#e5c57f]">
                          <Sparkles className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div>
                          <p className="font-display text-sm font-bold text-[#f0e6d2]">
                            No Cursed Duo Detected
                          </p>
                          <p className="mt-0.5 text-xs text-[#9a968c]">
                            Only one regular squadmate found in public match
                            history.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </section>

              <div className="dota-divider" aria-hidden="true" />

              {/* 4. Salt-O-Meter V2 */}
              <SelOMetre analysis={saltAnalysis} />

              {/* Card Footer */}
              <footer className="flex flex-wrap items-center justify-between gap-2 overflow-visible border-t border-[#c8a45d]/20 pt-4 text-xs text-[#8e8a80]">
                <span className="font-display font-semibold tracking-wider text-[#c8a45d]">
                  DotaFolio • Powered by OpenDota API
                </span>
                <span className="tabular-nums text-[#9a968c]">
                  Generated {generatedDate}
                </span>
              </footer>
            </div>
          </article>
        </div>
      </div>
    )
  },
)

function PeerHighlightCard({
  peer,
  variant,
}: {
  peer: PlayerPeer
  variant: 'carry' | 'curse'
}) {
  const isCarry = variant === 'carry'
  const peerName = peer.personaname || peer.name || `Player #${peer.account_id}`
  const duoWr = peer.with_games > 0 ? (peer.with_win / peer.with_games) * 100 : 0
  const duoLosses = Math.max(0, peer.with_games - peer.with_win)
  const avatarSrc = peer.avatarfull ?? peer.avatar

  return (
    <div
      className={`dota-panel overflow-visible rounded-md border p-4 ${
        isCarry ? 'border-[#58a85c]/40' : 'border-[#c23c2a]/45'
      }`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-0.5 font-display text-[11px] font-bold tracking-wider uppercase ${
            isCarry
              ? 'border-[#58a85c]/50 bg-[#58a85c]/15 text-[#86d98a]'
              : 'border-[#e34b35]/50 bg-[#c23c2a]/18 text-[#f38575]'
          }`}
        >
          {isCarry ? (
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {isCarry ? 'Secret Carry' : 'Cursed Duo'}
        </span>
        <span className="text-xs font-medium tabular-nums text-[#9a968c]">
          {peer.with_games.toLocaleString('en-US')} duo matches
        </span>
      </div>

      <div className="flex items-center justify-between gap-3 overflow-visible">
        <div className="flex min-w-0 items-center gap-3">
          <SafeMediaImage
            primarySrc={avatarSrc}
            corsMirrorSrc={avatarSrc ? buildCorsMirrorUrl(avatarSrc) : null}
            alt={`${peerName}'s avatar`}
            fallbackText={peerName}
            className="h-12 w-12 shrink-0 rounded-sm border border-[#c8a45d]/35 object-cover"
            fallbackClassName={`h-12 w-12 rounded-sm border text-sm ${
              isCarry
                ? 'border-[#58a85c]/45 bg-[#58a85c]/15 text-[#86d98a]'
                : 'border-[#e34b35]/45 bg-[#c23c2a]/18 text-[#f38575]'
            }`}
          />
          <div className="min-w-0">
            <p className="font-display text-base leading-snug font-bold text-[#f4ede0]">
              {peerName}
            </p>
            <p className="mt-0.5 text-xs font-medium tabular-nums text-[#a8a49a]">
              {peer.with_win}W - {duoLosses}L together
            </p>
          </div>
        </div>

        <div className="shrink-0 text-right tabular-nums">
          <p
            className={`text-2xl font-bold ${
              isCarry ? 'text-[#72c776]' : 'text-[#e34b35]'
            }`}
          >
            {duoWr.toFixed(1)}%
          </p>
          <p className="text-[10px] font-semibold tracking-[0.14em] text-[#8e8a80] uppercase">
            DUO WR
          </p>
        </div>
      </div>
    </div>
  )
}
