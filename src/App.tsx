import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Flame,
  Info,
  Lock,
  RefreshCw,
  Search,
  Shield,
  Sparkles,
  Trophy,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { DotaFolioCard } from './components/DotaFolioCard'
import {
  getDemoProPlayers,
  getHeroStats,
  getPlayerBundle,
  OpenDotaError,
  searchPlayers,
  type DemoProPlayer,
  type HeroInfo,
  type PlayerBundle,
  type SearchPlayerResult,
} from './services/opendota'
import {
  ClipboardCopyError,
  copyCardImageToClipboard,
  exportCardToPng,
} from './utils/exportCard'
import { FACTION_THEMES, type FactionTheme } from './utils/playerProfile'

function getInitials(name: string): string {
  const cleaned = name.trim()
  if (!cleaned) return 'D2'
  const parts = cleaned.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return cleaned.slice(0, 2).toUpperCase()
}

function formatRelativeDate(isoDate: string | null): string {
  if (!isoDate) return 'Last match unknown'
  const timestamp = Date.parse(isoDate)
  if (Number.isNaN(timestamp)) return 'Last match unknown'
  const diffDays = Math.floor((Date.now() - timestamp) / (1000 * 60 * 60 * 24))
  if (diffDays <= 0) return 'Active today'
  if (diffDays === 1) return 'Active yesterday'
  if (diffDays < 30) return `${diffDays}d ago`
  const diffMonths = Math.floor(diffDays / 30)
  if (diffMonths < 12) return `${diffMonths}mo ago`
  return `${Math.floor(diffMonths / 12)}y ago`
}

function SuggestionAvatar({
  src,
  name,
}: {
  src: string | null
  name: string
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const isBroken = !src || failedSrc === src

  if (isBroken) {
    return (
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-[#c8a45d]/40 bg-[#171b22] font-display text-xs font-bold text-[#e5c57f]">
        {getInitials(name)}
      </span>
    )
  }

  return (
    <img
      src={src}
      alt=""
      crossOrigin="anonymous"
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      className="h-9 w-9 shrink-0 rounded-sm border border-[#c8a45d]/35 object-cover"
    />
  )
}

function BundleSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-[1040px] animate-pulse rounded-md border border-[#c8a45d]/20 bg-[#12151c] p-6 sm:p-8"
      aria-busy="true"
      aria-label="Loading DotaFolio profile"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="h-20 w-20 rounded-sm bg-white/8" />
          <div className="space-y-2.5">
            <div className="h-6 w-48 rounded-sm bg-white/8" />
            <div className="h-4 w-36 rounded-sm bg-white/8" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:w-72">
          <div className="h-20 rounded-md bg-white/8" />
          <div className="h-20 rounded-md bg-white/8" />
        </div>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <div className="h-32 rounded-md bg-white/8" />
        <div className="h-32 rounded-md bg-white/8" />
        <div className="h-32 rounded-md bg-white/8" />
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="h-36 rounded-md bg-white/8" />
        <div className="h-36 rounded-md bg-white/8" />
      </div>
    </div>
  )
}

const FACTION_OPTIONS: Array<{
  id: FactionTheme
  label: string
  activeClass: string
}> = [
  {
    id: 'dire',
    label: 'Dire',
    activeClass: 'border-[#e34b35]/70 bg-[#c23c2a]/22 text-[#f6a59a]',
  },
  {
    id: 'radiant',
    label: 'Radiant',
    activeClass: 'border-[#58a85c]/70 bg-[#58a85c]/20 text-[#97e29b]',
  },
  {
    id: 'aegis',
    label: 'Aegis',
    activeClass: 'border-[#e5c57f]/70 bg-[#c8a45d]/22 text-[#f6dfa2]',
  },
]

function App() {
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState<SearchPlayerResult[]>([])
  const [searchLoading, setSearchLoading] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)

  const [demoPros, setDemoPros] = useState<DemoProPlayer[]>([])
  const [heroesMap, setHeroesMap] = useState<Record<number, HeroInfo>>({})
  const [bundle, setBundle] = useState<PlayerBundle | null>(null)
  const [activeAccountId, setActiveAccountId] = useState<number | null>(null)
  const [factionTheme, setFactionTheme] = useState<FactionTheme>('dire')

  const [loadingProfile, setLoadingProfile] = useState(false)
  const [error, setError] = useState<OpenDotaError | null>(null)
  const [exportingPng, setExportingPng] = useState(false)
  const [copyingImage, setCopyingImage] = useState(false)
  const [copiedRecently, setCopiedRecently] = useState(false)
  const [exportNotice, setExportNotice] = useState<{
    type: 'success' | 'info' | 'error'
    message: string
  } | null>(null)

  const searchContainerRef = useRef<HTMLDivElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const copyFeedbackTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (copyFeedbackTimerRef.current !== null) {
        window.clearTimeout(copyFeedbackTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    Promise.all([
      getHeroStats().catch(() => ({}) as Record<number, HeroInfo>),
      getDemoProPlayers().catch((err: unknown) => {
        if (!cancelled && err instanceof OpenDotaError && err.code === 'RATE_LIMIT') {
          setError(err)
        }
        return [] as DemoProPlayer[]
      }),
    ]).then(([heroes, pros]) => {
      if (cancelled) return
      setHeroesMap(heroes)
      setDemoPros(pros)
    })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < 2) {
      return
    }

    const controller = new AbortController()
    const timeoutId = window.setTimeout(async () => {
      setSearchLoading(true)
      try {
        const results = await searchPlayers(trimmed, controller.signal)
        setSuggestions(results)
        setDropdownOpen(true)
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        if (err instanceof OpenDotaError && err.code === 'RATE_LIMIT') {
          setError(err)
        }
        setSuggestions([])
      } finally {
        setSearchLoading(false)
      }
    }, 350)

    return () => {
      window.clearTimeout(timeoutId)
      controller.abort()
    }
  }, [query])

  const loadPlayer = useCallback(
    async (accountId: number, forceRefresh = false) => {
      setDropdownOpen(false)
      setError(null)
      setExportNotice(null)
      setCopiedRecently(false)
      setLoadingProfile(true)
      setActiveAccountId(accountId)

      try {
        const [playerBundle, freshHeroes] = await Promise.all([
          getPlayerBundle(accountId, forceRefresh),
          Object.keys(heroesMap).length === 0
            ? getHeroStats(forceRefresh).catch(
                () => ({}) as Record<number, HeroInfo>,
              )
            : Promise.resolve(heroesMap),
        ])
        if (
          Object.keys(freshHeroes).length > 0 &&
          Object.keys(heroesMap).length === 0
        ) {
          setHeroesMap(freshHeroes)
        }
        setBundle(playerBundle)
      } catch (err) {
        setBundle(null)
        if (err instanceof OpenDotaError) {
          setError(err)
        } else {
          setError(
            new OpenDotaError(
              'NETWORK',
              'An unexpected error occurred while loading the player profile.',
            ),
          )
        }
      } finally {
        setLoadingProfile(false)
      }
    },
    [heroesMap],
  )

  const handleSearchSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()
    const trimmed = query.trim()
    if (!trimmed) return

    if (/^\d{4,12}$/.test(trimmed)) {
      await loadPlayer(Number(trimmed))
      return
    }

    if (suggestions.length > 0) {
      await loadPlayer(suggestions[0].account_id)
      return
    }

    setSearchLoading(true)
    setError(null)
    try {
      const results = await searchPlayers(trimmed)
      setSuggestions(results)
      if (results.length === 1) {
        await loadPlayer(results[0].account_id)
      } else {
        setDropdownOpen(true)
      }
    } catch (err) {
      if (err instanceof OpenDotaError) {
        setError(err)
      }
    } finally {
      setSearchLoading(false)
    }
  }

  const handleSearchKeyDown = (
    event: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      if (event.nativeEvent.isComposing || event.keyCode === 229) {
        return
      }
      formRef.current?.requestSubmit()
    } else if (event.key === 'Escape') {
      setDropdownOpen(false)
    }
  }

  const handleExportPng = async () => {
    if (!cardRef.current || !bundle || exportingPng || copyingImage) return
    setExportingPng(true)
    setExportNotice(null)

    try {
      const playerName =
        bundle.player.profile?.personaname || `player-${bundle.accountId}`
      const bgColor = FACTION_THEMES[factionTheme].exportBg
      const result = await exportCardToPng(cardRef.current, playerName, bgColor)

      if (result.usedCorsFallback) {
        setExportNotice({
          type: 'info',
          message: `Saved ${result.filename}. ${result.replacedImagesCount} CORS-restricted image(s) were replaced with forged badges.`,
        })
      } else {
        setExportNotice({
          type: 'success',
          message: `DotaFolio downloaded (${result.filename}).`,
        })
      }
    } catch {
      setExportNotice({
        type: 'error',
        message:
          'Unable to generate the PNG image in this browser. Please try again.',
      })
    } finally {
      setExportingPng(false)
    }
  }

  const handleCopyImage = async () => {
    if (!cardRef.current || !bundle || copyingImage || exportingPng) return
    setCopyingImage(true)
    setExportNotice(null)

    try {
      const bgColor = FACTION_THEMES[factionTheme].exportBg
      await copyCardImageToClipboard(cardRef.current, bgColor)
      setCopiedRecently(true)
      setExportNotice({
        type: 'success',
        message: 'Copied for Discord! Paste directly with Ctrl+V.',
      })

      if (copyFeedbackTimerRef.current !== null) {
        window.clearTimeout(copyFeedbackTimerRef.current)
      }
      copyFeedbackTimerRef.current = window.setTimeout(() => {
        setCopiedRecently(false)
      }, 2500)
    } catch (err) {
      setCopiedRecently(false)
      const message =
        err instanceof ClipboardCopyError
          ? err.message
          : 'Clipboard copy failed in this browser. Please use Download DotaFolio (PNG) instead.'
      setExportNotice({
        type: 'info',
        message,
      })
    } finally {
      setCopyingImage(false)
    }
  }

  return (
    <div className="min-h-screen text-[#e6e2d8]">
      <div className="mx-auto flex max-w-6xl flex-col gap-7 px-4 py-8 sm:px-6 sm:py-11">
        {/* Header */}
        <header className="flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 rounded-sm border border-[#c8a45d]/35 bg-[#171b22]/90 px-3.5 py-1 font-display text-[11px] font-bold tracking-[0.16em] text-[#e5c57f] uppercase">
            <Shield className="h-3.5 w-3.5 text-[#c23c2a]" aria-hidden="true" />
            <span>Squad Wrapped &amp; Salt-O-Meter • OpenDota API</span>
          </div>
          <h1 className="mt-4 font-display text-4xl font-extrabold tracking-[0.12em] text-[#f4ede0] uppercase sm:text-5xl">
            Dota<span className="text-[#c23c2a]">Folio</span>
          </h1>
          <div
            className="mt-3 h-px w-44 bg-gradient-to-r from-transparent via-[#c8a45d]/60 to-transparent"
            aria-hidden="true"
          />
          <p className="mt-3 max-w-xl text-sm text-[#a8a49a] sm:text-base">
            Instant Dota 2 profile breakdown: signature heroes, Hero Pool DNA,
            squad synergy, and true all-chat tilt index — no login or API key
            required.
          </p>
        </header>

        {/* Search & Demo Controls */}
        <section className="dota-panel mx-auto w-full max-w-3xl rounded-md border border-[#c8a45d]/25 p-4 sm:p-5">
          <div ref={searchContainerRef} className="relative">
            <form
              ref={formRef}
              onSubmit={handleSearchSubmit}
              className="flex flex-col gap-2.5 sm:flex-row"
              role="search"
            >
              <label htmlFor="player-search" className="sr-only">
                Search by player name or Steam ID32
              </label>
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9a968c]"
                  aria-hidden="true"
                />
                <input
                  id="player-search"
                  type="search"
                  value={query}
                  onChange={(e) => {
                    const nextValue = e.target.value
                    setQuery(nextValue)
                    if (nextValue.trim().length < 2) {
                      setSuggestions([])
                      setSearchLoading(false)
                      setDropdownOpen(false)
                    }
                  }}
                  onFocus={() => {
                    if (suggestions.length > 0) setDropdownOpen(true)
                  }}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Search by player name or Steam ID32..."
                  autoComplete="off"
                  className="w-full rounded-sm border border-white/15 bg-[#0b0d11] py-3 pr-4 pl-10 text-sm text-[#f4ede0] placeholder-[#6e6b63] outline-none transition focus:border-[#c8a45d]/70 focus:ring-2 focus:ring-[#c8a45d]/20"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={loadingProfile || !query.trim()}
                  className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-sm border border-[#e34b35]/60 bg-gradient-to-b from-[#d1432e] to-[#a82f1f] px-5 py-3 font-display text-xs font-bold tracking-[0.12em] text-[#fdf7f0] uppercase shadow-md transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45 sm:flex-none"
                >
                  <Search className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Analyze</span>
                </button>

                {activeAccountId !== null && (
                  <button
                    type="button"
                    onClick={() => loadPlayer(activeAccountId, true)}
                    disabled={loadingProfile}
                    title="Bypass the 15-minute local cache and fetch live OpenDota data"
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-sm border border-[#c8a45d]/35 bg-[#181c24] px-3.5 py-3 text-xs font-semibold tracking-wide text-[#e5c57f] transition hover:border-[#c8a45d]/70 hover:bg-[#1f2430] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${loadingProfile ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span className="hidden sm:inline">Refresh Data</span>
                  </button>
                )}
              </div>
            </form>

            {/* Suggestions Dropdown */}
            {dropdownOpen && (searchLoading || suggestions.length > 0) && (
              <div
                className="absolute right-0 left-0 z-30 mt-2 overflow-hidden rounded-sm border border-[#c8a45d]/35 bg-[#11151d] shadow-2xl"
                role="listbox"
                aria-label="Player search suggestions"
              >
                {searchLoading ? (
                  <div className="flex items-center gap-2 px-4 py-3 text-xs text-[#9a968c]">
                    <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#c8a45d]" />
                    <span>Searching OpenDota...</span>
                  </div>
                ) : (
                  <ul className="divide-y divide-white/8">
                    {suggestions.map((player) => (
                      <li key={player.account_id}>
                        <button
                          type="button"
                          onClick={() => {
                            setQuery(player.personaname)
                            void loadPlayer(player.account_id)
                          }}
                          className="flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left transition hover:bg-[#1a1f2a]"
                        >
                          <SuggestionAvatar
                            src={player.avatarfull}
                            name={player.personaname}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-[#f4ede0]">
                              {player.personaname}
                            </p>
                            <p className="text-xs tabular-nums text-[#8e8a80]">
                              ID {player.account_id} •{' '}
                              {formatRelativeDate(player.last_match_time)}
                            </p>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Demo Pro Profiles */}
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/8 pt-3.5">
            <span className="text-xs font-semibold tracking-wide text-[#9a968c]">
              Try a Pro Profile:
            </span>
            {demoPros.length === 0 ? (
              <div className="flex gap-2">
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className="h-7 w-24 animate-pulse rounded-sm bg-white/8"
                  />
                ))}
              </div>
            ) : (
              demoPros.map((pro) => {
                const isSelected = activeAccountId === pro.account_id
                return (
                  <button
                    key={pro.account_id}
                    type="button"
                    onClick={() => {
                      setQuery(pro.name)
                      void loadPlayer(pro.account_id)
                    }}
                    disabled={loadingProfile}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-sm border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                      isSelected
                        ? 'border-[#c8a45d]/70 bg-[#c8a45d]/18 text-[#f0d599]'
                        : 'border-white/12 bg-[#141821] text-[#d6d2c7] hover:border-[#c8a45d]/45 hover:bg-[#1b202c]'
                    }`}
                  >
                    <span>{pro.name}</span>
                    {pro.team_name && (
                      <span className="text-[10px] font-medium text-[#8e8a80]">
                        {pro.team_name}
                      </span>
                    )}
                  </button>
                )
              })
            )}
          </div>
        </section>

        {/* Error Banners */}
        {error && (
          <div
            role="alert"
            className={`mx-auto w-full max-w-3xl rounded-md border p-4 sm:p-5 ${
              error.code === 'RATE_LIMIT'
                ? 'border-[#c8a45d]/50 bg-[#c8a45d]/10 text-[#f2dfb3]'
                : 'border-[#e34b35]/50 bg-[#c23c2a]/14 text-[#f7c5be]'
            }`}
          >
            <div className="flex items-start gap-3">
              {error.code === 'RATE_LIMIT' ? (
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#e5c57f]" />
              ) : error.code === 'PRIVATE_OR_EMPTY' ? (
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#e34b35]" />
              ) : (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#e34b35]" />
              )}
              <div className="space-y-1 text-sm">
                <p className="font-display font-bold tracking-wide">
                  {error.code === 'RATE_LIMIT'
                    ? 'OpenDota Rate Limit Reached (HTTP 429)'
                    : error.code === 'PRIVATE_OR_EMPTY'
                      ? 'Private Profile or No Public Matches Found'
                      : 'Failed to Load Profile'}
                </p>
                {error.code === 'PRIVATE_OR_EMPTY' ? (
                  <p className="text-[#f0cfc9]">
                    OpenDota cannot read this account&apos;s match history. In
                    Dota 2, open <strong>Settings → Social</strong> and enable{' '}
                    <strong>&ldquo;Expose Public Match Data&rdquo;</strong>,
                    then play a match or refresh your profile on OpenDota.
                  </p>
                ) : (
                  <p className="opacity-90">{error.message}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Loading Skeleton */}
        {loadingProfile && <BundleSkeleton />}

        {/* Faction Switcher + DotaFolio Card + Share/Export Bar (controls outside export ref) */}
        {!loadingProfile && bundle && (
          <div className="flex flex-col items-center gap-3">
            {/* Compact Faction Theme Switcher (outside cardRef) */}
            <div className="mx-auto flex w-full max-w-[1040px] flex-wrap items-center justify-between gap-2 px-6 sm:px-8">
              <span className="text-[11px] font-semibold tracking-[0.14em] text-[#8e8a80] uppercase">
                Card Faction Theme
              </span>
              <div
                className="inline-flex items-center gap-1.5 rounded-sm border border-white/10 bg-[#12151c] p-1"
                role="radiogroup"
                aria-label="Choose card faction theme"
              >
                {FACTION_OPTIONS.map((option) => {
                  const isActive = factionTheme === option.id
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      onClick={() => setFactionTheme(option.id)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[3px] border px-3 py-1 font-display text-[11px] font-bold tracking-wider uppercase transition ${
                        isActive
                          ? option.activeClass
                          : 'border-transparent text-[#9a968c] hover:bg-white/5 hover:text-[#e6e2d8]'
                      }`}
                    >
                      {option.id === 'dire' ? (
                        <Flame className="h-3 w-3" aria-hidden="true" />
                      ) : option.id === 'radiant' ? (
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <Trophy className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>{option.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Exportable DotaFolio Card */}
            <DotaFolioCard
              ref={cardRef}
              bundle={bundle}
              heroesMap={heroesMap}
              factionTheme={factionTheme}
            />

            {/* Export & 1-Click Copy Actions (outside cardRef) */}
            <div className="mx-auto flex w-full max-w-[1040px] flex-col items-center gap-3 px-6 sm:flex-row sm:justify-between sm:px-8">
              <div className="min-h-6 flex-1" role="status" aria-live="polite">
                {exportNotice && (
                  <p
                    className={`inline-flex items-center gap-2 rounded-sm border px-3.5 py-2 text-xs font-medium ${
                      exportNotice.type === 'success'
                        ? 'border-[#58a85c]/45 bg-[#58a85c]/14 text-[#9ae09e]'
                        : exportNotice.type === 'info'
                          ? 'border-[#c8a45d]/45 bg-[#c8a45d]/14 text-[#ebd29a]'
                          : 'border-[#e34b35]/45 bg-[#c23c2a]/16 text-[#f5a195]'
                    }`}
                  >
                    {exportNotice.type === 'success' ? (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                    ) : exportNotice.type === 'info' ? (
                      <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <AlertTriangle
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <span>{exportNotice.message}</span>
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyImage}
                  disabled={copyingImage || exportingPng}
                  className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-sm border px-4 py-3 font-display text-xs font-bold tracking-[0.12em] uppercase shadow-lg transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    copiedRecently
                      ? 'border-[#58a85c]/70 bg-[#58a85c]/20 text-[#9ae09e]'
                      : 'border-white/20 bg-[#171b22] text-[#e6e2d8] hover:border-[#c8a45d]/60 hover:bg-[#1e232d]'
                  }`}
                >
                  {copiedRecently ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Copy
                      className={`h-4 w-4 ${copyingImage ? 'animate-pulse' : ''}`}
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    {copyingImage
                      ? 'Copying...'
                      : copiedRecently
                        ? 'Copied for Discord!'
                        : 'Copy Image'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleExportPng}
                  disabled={exportingPng || copyingImage}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-sm border border-[#c8a45d]/60 bg-gradient-to-b from-[#2a2419] to-[#1a1610] px-5 py-3 font-display text-xs font-bold tracking-[0.12em] text-[#e5c57f] uppercase shadow-lg transition hover:border-[#e5c57f] hover:brightness-115 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Download
                    className={`h-4 w-4 ${exportingPng ? 'animate-bounce' : ''}`}
                    aria-hidden="true"
                  />
                  <span>
                    {exportingPng
                      ? 'Generating PNG...'
                      : 'Download DotaFolio (PNG)'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loadingProfile && !bundle && !error && (
          <div className="mx-auto w-full max-w-2xl rounded-md border border-dashed border-[#c8a45d]/25 bg-[#12151c]/70 p-8 text-center">
            <p className="text-sm text-[#a8a49a]">
              Search by player name, paste a numeric Steam ID32, or click{' '}
              <span className="font-semibold text-[#e5c57f]">
                Try a Pro Profile
              </span>{' '}
              above to forge your DotaFolio.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default App
