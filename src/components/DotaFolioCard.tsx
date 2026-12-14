import {
  Award,
  Flame,
  ShieldAlert,
  Sparkles,
  Swords,
  Trophy,
  UserX,
  Users,
} from 'lucide-react'
import { forwardRef, useState } from 'react'
import type {
  HeroInfo,
  PlayerBundle,
  PlayerPeer,
  RecentMatch,
} from '../services/opendota'
import { SelOMetre } from './SelOMetre'

export interface DotaFolioCardProps {
  bundle: PlayerBundle
  heroesMap: Record<number, HeroInfo>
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
    return 'Non classé'
  }
  const tier = Math.floor(rankTier / 10)
  const stars = rankTier % 10
  const medal = RANK_MEDALS[tier]
  if (!medal) return 'Non classé'
  if (tier === 8) {
    return leaderboardRank ? `Immortal #${leaderboardRank}` : 'Immortal'
  }
  const roman = stars >= 1 && stars <= 5 ? ROMAN_STARS[stars] : ''
  return roman ? `${medal} ${roman}` : medal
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

function getHeroBadge(winrate: number): {
  label: string
  className: string
} {
  if (winrate > 58) {
    return {
      label: 'Arme secrète',
      className:
        'border-emerald-400/35 bg-emerald-500/15 text-emerald-300',
    }
  }
  if (winrate >= 48) {
    return {
      label: 'Valeur sûre',
      className: 'border-cyan-400/35 bg-cyan-500/15 text-cyan-200',
    }
  }
  return {
    label: 'Plaisir coupable',
    className: 'border-rose-400/35 bg-rose-500/15 text-rose-300',
  }
}

function SafeMediaImage({
  src,
  alt,
  fallbackText,
  className,
  fallbackClassName,
}: {
  src?: string | null
  alt: string
  fallbackText: string
  className: string
  fallbackClassName: string
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const initials = getInitials(fallbackText)
  const isBroken = !src || failedSrc === src

  if (isBroken) {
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
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      data-export-fallback={initials}
      onError={() => setFailedSrc(src)}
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

interface SquadSelection {
  threshold: number
  carrySecret: PlayerPeer | null
  chatNoir: PlayerPeer | null
  eligibleCount: number
}

function selectSquadPeers(peers: PlayerPeer[]): SquadSelection {
  const validPeers = peers.filter(
    (peer) => typeof peer.account_id === 'number' && peer.with_games > 0,
  )

  let threshold = 5
  let eligible = validPeers.filter((peer) => peer.with_games >= 5)

  if (eligible.length === 0) {
    threshold = 2
    eligible = validPeers.filter((peer) => peer.with_games >= 2)
  }

  if (eligible.length === 0) {
    return {
      threshold,
      carrySecret: null,
      chatNoir: null,
      eligibleCount: 0,
    }
  }

  const byBestWr = [...eligible].sort((a, b) => {
    const wrDiff = b.with_win / b.with_games - a.with_win / a.with_games
    if (Math.abs(wrDiff) > 0.0001) return wrDiff
    return b.with_games - a.with_games
  })

  const carrySecret = byBestWr[0]

  const remaining =
    eligible.length >= 2
      ? eligible.filter((p) => p.account_id !== carrySecret.account_id)
      : []

  const byWorstWr = [...remaining].sort((a, b) => {
    const wrDiff = a.with_win / a.with_games - b.with_win / b.with_games
    if (Math.abs(wrDiff) > 0.0001) return wrDiff
    return b.with_games - a.with_games
  })

  const chatNoir = byWorstWr[0] ?? null

  return {
    threshold,
    carrySecret,
    chatNoir,
    eligibleCount: eligible.length,
  }
}

export const DotaFolioCard = forwardRef<HTMLElement, DotaFolioCardProps>(
  function DotaFolioCard({ bundle, heroesMap }, ref) {
    const profile = bundle.player.profile
    const displayName = profile?.personaname || `Joueur #${bundle.accountId}`
    const rankLabel = formatRankTier(
      bundle.player.rank_tier,
      bundle.player.leaderboard_rank,
    )

    const totalGames = bundle.wl.win + bundle.wl.lose
    const winrateNum = totalGames > 0 ? (bundle.wl.win / totalGames) * 100 : 0
    const winrateFormatted = winrateNum.toFixed(1)

    const last10Matches = [...bundle.recentMatches]
      .sort((a, b) => b.start_time - a.start_time)
      .slice(0, 10)
    const streak = computeStreak(last10Matches)

    const topHeroes = [...bundle.heroes]
      .filter((h) => h.games > 0)
      .sort((a, b) => {
        if (b.games !== a.games) return b.games - a.games
        return b.win / b.games - a.win / a.games
      })
      .slice(0, 3)

    const squad = selectSquadPeers(bundle.peers)

    return (
      <article
        ref={ref}
        className="relative mx-auto w-full max-w-4xl overflow-hidden rounded-3xl border border-white/15 bg-[#0c1220]/90 p-5 shadow-[0_24px_80px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:p-8"
      >
        {/* Ambient card highlights */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-cyan-400/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl"
        />

        <div className="relative flex flex-col gap-7">
          {/* 1. Profile Header */}
          <header className="flex flex-col gap-6 border-b border-white/10 pb-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4">
              <SafeMediaImage
                src={profile?.avatarfull}
                alt={`Avatar de ${displayName}`}
                fallbackText={displayName}
                className="h-18 w-18 shrink-0 rounded-2xl border border-white/20 object-cover shadow-lg sm:h-20 sm:w-20"
                fallbackClassName="h-18 w-18 rounded-2xl border border-cyan-400/35 bg-gradient-to-br from-cyan-500/25 to-emerald-500/20 text-xl text-cyan-100 sm:h-20 sm:w-20"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="truncate font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                    {displayName}
                  </h2>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/15 px-3 py-0.5 font-display text-xs font-semibold text-cyan-200">
                    <Award className="h-3.5 w-3.5" aria-hidden="true" />
                    {rankLabel}
                  </span>
                </div>

                <p className="mt-1 text-xs text-slate-400">
                  Steam ID32 : <span className="font-mono text-slate-300">{bundle.accountId}</span>
                  {' • '}
                  {bundle.fromCache ? 'Cache local (15 min)' : 'Données OpenDota à jour'}
                </p>

                {/* Last 10 matches + current streak */}
                {last10Matches.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <div
                      className="flex items-center gap-1.5"
                      aria-label={`Résultats des ${last10Matches.length} derniers matchs`}
                    >
                      {last10Matches.map((match) => {
                        const win = isMatchWin(match)
                        const heroName =
                          heroesMap[Number(match.hero_id)]?.localized_name ??
                          `Héros #${match.hero_id}`
                        return (
                          <span
                            key={match.match_id}
                            title={`${win ? 'Victoire' : 'Défaite'} • ${heroName} (${match.kills}/${match.deaths}/${match.assists})`}
                            className={`flex h-6 w-6 items-center justify-center rounded-md border font-display text-[11px] font-bold ${
                              win
                                ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                                : 'border-rose-400/40 bg-rose-500/20 text-rose-300'
                            }`}
                          >
                            {win ? 'V' : 'D'}
                          </span>
                        )
                      })}
                    </div>

                    {streak.count > 0 && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-display text-xs font-semibold ${
                          streak.type === 'win'
                            ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                            : 'border-rose-400/35 bg-rose-500/15 text-rose-300'
                        }`}
                      >
                        <Flame className="h-3 w-3" aria-hidden="true" />
                        Série : {streak.count}
                        {streak.type === 'win' ? 'V' : 'D'}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Key KPIs */}
            <div className="grid grid-cols-2 gap-3 sm:min-w-[260px]">
              <div className="rounded-2xl border border-white/15 bg-white/[0.04] px-4 py-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Winrate global
                </p>
                <p
                  className={`mt-1 font-display text-2xl font-bold sm:text-3xl ${
                    winrateNum >= 50 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {winrateFormatted}%
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  <span className="text-emerald-300">{bundle.wl.win.toLocaleString('fr-FR')}V</span>
                  {' / '}
                  <span className="text-rose-300">{bundle.wl.lose.toLocaleString('fr-FR')}D</span>
                </p>
              </div>

              <div className="rounded-2xl border border-white/15 bg-white/[0.04] px-4 py-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Total parties
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                  {totalGames.toLocaleString('fr-FR')}
                </p>
                <p className="mt-0.5 text-xs text-cyan-300/90">
                  {bundle.heroes.filter((h) => h.games > 0).length} héros joués
                </p>
              </div>
            </div>
          </header>

          {/* 2. Top 3 Heroes */}
          <section aria-labelledby="top-heroes-heading">
            <div className="mb-3.5 flex items-center justify-between">
              <h3
                id="top-heroes-heading"
                className="flex items-center gap-2 font-display text-lg font-semibold text-white"
              >
                <Swords className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                <span>Top 3 Héros</span>
              </h3>
              <span className="text-xs text-slate-400">Par nombre de parties jouées</span>
            </div>

            {topHeroes.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-sm text-slate-400">
                Aucune statistique de héros disponible pour ce compte.
              </div>
            ) : (
              <div className="grid gap-3.5 md:grid-cols-3">
                {topHeroes.map((hero, index) => {
                  const heroId = Number(hero.hero_id)
                  const info = heroesMap[heroId]
                  const heroName = info?.localized_name ?? `Héros #${heroId}`
                  const heroWr = hero.games > 0 ? (hero.win / hero.games) * 100 : 0
                  const badge = getHeroBadge(heroWr)

                  return (
                    <div
                      key={heroId}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-white/15 bg-white/[0.04] p-4 transition hover:border-white/25"
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <SafeMediaImage
                            src={info?.imgUrl}
                            alt={heroName}
                            fallbackText={heroName}
                            className="h-12 w-20 shrink-0 rounded-xl border border-white/15 object-cover"
                            fallbackClassName="h-12 w-20 rounded-xl border border-white/15 bg-slate-800/90 text-sm text-slate-200"
                          />
                          <span className="absolute -top-2 -left-2 flex h-5 w-5 items-center justify-center rounded-full border border-white/20 bg-[#090d16] font-display text-[11px] font-bold text-cyan-300">
                            {index + 1}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-display text-base font-bold text-white">
                            {heroName}
                          </p>
                          <p className="text-xs text-slate-400">
                            {hero.games.toLocaleString('fr-FR')} parties
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                        <div>
                          <span
                            className={`font-display text-xl font-bold ${
                              heroWr >= 50 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {heroWr.toFixed(1)}%
                          </span>
                          <span className="ml-1.5 text-xs text-slate-400">WR</span>
                        </div>
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-display text-[11px] font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {/* 3. Squad Radar (Peers) */}
          <section aria-labelledby="squad-radar-heading">
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
              <h3
                id="squad-radar-heading"
                className="flex items-center gap-2 font-display text-lg font-semibold text-white"
              >
                <Users className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                <span>Radar d&apos;Escouade</span>
              </h3>
              {squad.eligibleCount > 0 && (
                <span className="text-xs text-slate-400">
                  Coéquipiers avec {squad.threshold}+ parties ensemble ({squad.eligibleCount}{' '}
                  éligibles)
                </span>
              )}
            </div>

            {squad.eligibleCount === 0 ? (
              <div className="flex flex-col items-start gap-3 rounded-2xl border border-cyan-400/25 bg-cyan-500/[0.06] p-5 sm:flex-row sm:items-center">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/15 text-cyan-200">
                  <UserX className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <h4 className="font-display text-base font-bold text-white">
                    Loup Solitaire
                  </h4>
                  <p className="mt-0.5 text-sm text-slate-300">
                    Aucun coéquipier régulier détecté (minimum 2 parties en escouade). Un vrai
                    combattant de la solo queue.
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid gap-3.5 md:grid-cols-2">
                {/* Carry Secret */}
                {squad.carrySecret && (
                  <PeerHighlightCard
                    peer={squad.carrySecret}
                    variant="carry"
                  />
                )}

                {/* Chat Noir */}
                {squad.chatNoir ? (
                  <PeerHighlightCard
                    peer={squad.chatNoir}
                    variant="curse"
                  />
                ) : (
                  <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-300">
                      <Sparkles className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-display text-sm font-semibold text-white">
                        Pas de Chat Noir identifié
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        Un seul partenaire régulier détecté dans l&apos;historique public.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 4. Sel-O-Mètre */}
          <SelOMetre
            wordcloud={bundle.wordcloud}
            recentMatches={bundle.recentMatches}
          />

          {/* Discreet Card Footer */}
          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-[11px] text-slate-400">
            <span className="font-display font-medium text-slate-300/90">
              DotaFolio • Données OpenDota API
            </span>
            <span>
              Généré le{' '}
              {new Intl.DateTimeFormat('fr-FR', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              }).format(new Date(bundle.fetchedAt))}
            </span>
          </footer>
        </div>
      </article>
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
  const peerName = peer.personaname || peer.name || `Joueur #${peer.account_id}`
  const duoWr = peer.with_games > 0 ? (peer.with_win / peer.with_games) * 100 : 0
  const duoLosses = Math.max(0, peer.with_games - peer.with_win)

  return (
    <div
      className={`rounded-2xl border p-4 backdrop-blur-md ${
        isCarry
          ? 'border-emerald-400/30 bg-emerald-500/[0.07]'
          : 'border-rose-400/30 bg-rose-500/[0.07]'
      }`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-display text-xs font-semibold ${
            isCarry
              ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
              : 'border-rose-400/40 bg-rose-500/20 text-rose-200'
          }`}
        >
          {isCarry ? (
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {isCarry ? 'Le Carry Secret' : 'Le Chat Noir'}
        </span>
        <span className="text-xs text-slate-400">
          {peer.with_games} parties en duo
        </span>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <SafeMediaImage
            src={peer.avatarfull ?? peer.avatar}
            alt={`Avatar de ${peerName}`}
            fallbackText={peerName}
            className="h-12 w-12 shrink-0 rounded-xl border border-white/15 object-cover"
            fallbackClassName={`h-12 w-12 rounded-xl border text-sm ${
              isCarry
                ? 'border-emerald-400/35 bg-emerald-500/20 text-emerald-100'
                : 'border-rose-400/35 bg-rose-500/20 text-rose-100'
            }`}
          />
          <div className="min-w-0">
            <p className="truncate font-display text-base font-bold text-white">
              {peerName}
            </p>
            <p className="text-xs text-slate-300/90">
              {peer.with_win}V - {duoLosses}D ensemble
            </p>
          </div>
        </div>

        <div className="text-right">
          <p
            className={`font-display text-2xl font-bold ${
              isCarry ? 'text-emerald-300' : 'text-rose-300'
            }`}
          >
            {duoWr.toFixed(1)}%
          </p>
          <p className="text-[11px] uppercase tracking-wide text-slate-400">
            WR duo
          </p>
        </div>
      </div>
    </div>
  )
}
