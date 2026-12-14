import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Info,
  Lock,
  RefreshCw,
  Search,
  Sparkles,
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
import { exportCardToPng } from './utils/exportCard'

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
  if (!isoDate) return 'Dernier match inconnu'
  const timestamp = Date.parse(isoDate)
  if (Number.isNaN(timestamp)) return 'Dernier match inconnu'
  const diffDays = Math.floor((Date.now() - timestamp) / (1000 * 60 * 60 * 24))
  if (diffDays <= 0) return "Actif aujourd'hui"
  if (diffDays === 1) return 'Actif hier'
  if (diffDays < 30) return `Il y a ${diffDays} j`
  const diffMonths = Math.floor(diffDays / 30)
  if (diffMonths < 12) return `Il y a ${diffMonths} mois`
  return `Il y a ${Math.floor(diffMonths / 12)} an(s)`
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
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-cyan-500/15 text-xs font-semibold text-cyan-200">
        {getInitials(name)}
      </span>
    )
  }

  return (
    <img
      src={src}
      alt=""
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      className="h-9 w-9 shrink-0 rounded-full border border-white/15 object-cover"
    />
  )
}

function BundleSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-4xl animate-pulse rounded-3xl border border-white/15 bg-white/[0.04] p-6 sm:p-8"
      aria-busy="true"
      aria-label="Chargement du profil DotaFolio"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-2xl bg-white/10" />
          <div className="space-y-2.5">
            <div className="h-6 w-44 rounded-lg bg-white/10" />
            <div className="h-4 w-28 rounded-md bg-white/10" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:w-64">
          <div className="h-16 rounded-2xl bg-white/10" />
          <div className="h-16 rounded-2xl bg-white/10" />
        </div>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <div className="h-32 rounded-2xl bg-white/10" />
        <div className="h-32 rounded-2xl bg-white/10" />
        <div className="h-32 rounded-2xl bg-white/10" />
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="h-40 rounded-2xl bg-white/10" />
        <div className="h-40 rounded-2xl bg-white/10" />
      </div>
    </div>
  )
}

function App() {
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState<SearchPlayerResult[]>([])
  const [searchLoading, setSearchLoading] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)

  const [demoPros, setDemoPros] = useState<DemoProPlayer[]>([])
  const [heroesMap, setHeroesMap] = useState<Record<number, HeroInfo>>({})
  const [bundle, setBundle] = useState<PlayerBundle | null>(null)
  const [activeAccountId, setActiveAccountId] = useState<number | null>(null)

  const [loadingProfile, setLoadingProfile] = useState(false)
  const [error, setError] = useState<OpenDotaError | null>(null)
  const [exportingPng, setExportingPng] = useState(false)
  const [exportNotice, setExportNotice] = useState<{
    type: 'success' | 'info' | 'error'
    message: string
  } | null>(null)

  const searchContainerRef = useRef<HTMLDivElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const cardRef = useRef<HTMLElement>(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      getHeroStats().catch(() => ({} as Record<number, HeroInfo>)),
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
      setLoadingProfile(true)
      setActiveAccountId(accountId)

      try {
        const [playerBundle, freshHeroes] = await Promise.all([
          getPlayerBundle(accountId, forceRefresh),
          Object.keys(heroesMap).length === 0
            ? getHeroStats(forceRefresh).catch(() => ({} as Record<number, HeroInfo>))
            : Promise.resolve(heroesMap),
        ])
        if (Object.keys(freshHeroes).length > 0 && Object.keys(heroesMap).length === 0) {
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
              'Une erreur inattendue est survenue lors du chargement du profil.',
            ),
          )
        }
      } finally {
        setLoadingProfile(false)
      }
    },
    [heroesMap],
  )

  const handleSearchSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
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

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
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
    if (!cardRef.current || !bundle || exportingPng) return
    setExportingPng(true)
    setExportNotice(null)

    try {
      const playerName =
        bundle.player.profile?.personaname || `player-${bundle.accountId}`
      const result = await exportCardToPng(cardRef.current, playerName)

      if (result.usedCorsFallback) {
        setExportNotice({
          type: 'info',
          message: `Image enregistrée (${result.filename}). Certaines images Steam protégées par CORS ont été remplacées automatiquement par leurs badges d'initiales.`,
        })
      } else {
        setExportNotice({
          type: 'success',
          message: `DotaFolio téléchargé (${result.filename}).`,
        })
      }
    } catch {
      setExportNotice({
        type: 'error',
        message:
          "Impossible de générer l'image PNG sur ce navigateur. Réessaie dans un instant.",
      })
    } finally {
      setExportingPng(false)
    }
  }

  return (
    <div className="min-h-screen text-slate-100">
      <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12">
        {/* Header */}
        <header className="flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3.5 py-1 font-display text-xs font-medium text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Squad Wrapped &amp; Sel-O-Mètre • API OpenDota</span>
          </div>
          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Dota<span className="text-emerald-400">Folio</span>
          </h1>
          <p className="mt-2 max-w-xl text-sm text-slate-400 sm:text-base">
            Analyse instantanée de tes héros fétiches, de ton escouade et de ton niveau de sel en
            all-chat — sans compte ni clé API.
          </p>
        </header>

        {/* Search & Demo Controls */}
        <section className="mx-auto w-full max-w-3xl rounded-2xl border border-white/15 bg-white/[0.04] p-4 backdrop-blur-md sm:p-5">
          <div ref={searchContainerRef} className="relative">
            <form
              ref={formRef}
              onSubmit={handleSearchSubmit}
              className="flex flex-col gap-2.5 sm:flex-row"
              role="search"
            >
              <label htmlFor="player-search" className="sr-only">
                Pseudo Dota 2 ou Steam ID32
              </label>
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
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
                  placeholder="Pseudo Steam ou ID32 numérique (ex: 94054712)..."
                  autoComplete="off"
                  className="w-full rounded-xl border border-white/15 bg-[#0d1322] py-3 pr-4 pl-10 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/20"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={loadingProfile || !query.trim()}
                  className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  <span>Analyser</span>
                </button>

                {activeAccountId !== null && (
                  <button
                    type="button"
                    onClick={() => loadPlayer(activeAccountId, true)}
                    disabled={loadingProfile}
                    title="Forcer le rafraîchissement depuis OpenDota (contourne le cache 15 min)"
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-3 text-sm font-medium text-slate-200 transition hover:border-cyan-400/40 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${loadingProfile ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span className="hidden sm:inline">Rafraîchir</span>
                  </button>
                )}
              </div>
            </form>

            {/* Suggestions Dropdown */}
            {dropdownOpen && (searchLoading || suggestions.length > 0) && (
              <div
                className="absolute right-0 left-0 z-30 mt-2 overflow-hidden rounded-xl border border-white/15 bg-[#0e1526]/95 shadow-2xl backdrop-blur-xl"
                role="listbox"
                aria-label="Suggestions de joueurs"
              >
                {searchLoading ? (
                  <div className="flex items-center gap-2 px-4 py-3 text-xs text-slate-400">
                    <RefreshCw className="h-3.5 w-3.5 animate-spin text-cyan-400" />
                    <span>Recherche sur OpenDota...</span>
                  </div>
                ) : (
                  <ul className="divide-y divide-white/10">
                    {suggestions.map((player) => (
                      <li key={player.account_id}>
                        <button
                          type="button"
                          onClick={() => {
                            setQuery(player.personaname)
                            void loadPlayer(player.account_id)
                          }}
                          className="flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left transition hover:bg-white/10"
                        >
                          <SuggestionAvatar
                            src={player.avatarfull}
                            name={player.personaname}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-white">
                              {player.personaname}
                            </p>
                            <p className="text-xs text-slate-400">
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

          {/* Demo Pro Players */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-400">
              Profil démo (Pro) :
            </span>
            {demoPros.length === 0 ? (
              <div className="flex gap-2">
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className="h-7 w-24 animate-pulse rounded-lg bg-white/10"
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
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition disabled:opacity-50 ${
                      isSelected
                        ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                        : 'border-white/10 bg-white/5 text-slate-200 hover:border-cyan-400/40 hover:bg-white/10'
                    }`}
                  >
                    <span>{pro.name}</span>
                    {pro.team_name && (
                      <span className="text-[10px] text-slate-400">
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
            className={`mx-auto w-full max-w-3xl rounded-2xl border p-4 sm:p-5 ${
              error.code === 'RATE_LIMIT'
                ? 'border-amber-400/40 bg-amber-500/10 text-amber-100'
                : error.code === 'PRIVATE_OR_EMPTY'
                  ? 'border-rose-400/40 bg-rose-500/10 text-rose-100'
                  : 'border-rose-400/30 bg-rose-500/10 text-rose-100'
            }`}
          >
            <div className="flex items-start gap-3">
              {error.code === 'RATE_LIMIT' ? (
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
              ) : error.code === 'PRIVATE_OR_EMPTY' ? (
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" />
              ) : (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" />
              )}
              <div className="space-y-1 text-sm">
                <p className="font-semibold">
                  {error.code === 'RATE_LIMIT'
                    ? 'Limite de requêtes OpenDota atteinte (HTTP 429)'
                    : error.code === 'PRIVATE_OR_EMPTY'
                      ? 'Profil privé ou aucune partie publique détectée'
                      : 'Erreur de chargement'}
                </p>
                {error.code === 'PRIVATE_OR_EMPTY' ? (
                  <p className="text-rose-200/90">
                    OpenDota ne peut pas lire l&apos;historique de ce compte. Dans Dota 2, ouvre{' '}
                    <strong>Paramètres → Social</strong> puis coche{' '}
                    <strong>&laquo; Expose Public Match Data &raquo;</strong> (Exposer les données
                    publiques de match), puis joue une partie ou rafraîchis sur OpenDota.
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

        {/* DotaFolio Card & Export Actions */}
        {!loadingProfile && bundle && (
          <div className="flex flex-col items-center gap-4">
            <DotaFolioCard ref={cardRef} bundle={bundle} heroesMap={heroesMap} />

            <div className="flex w-full max-w-4xl flex-col items-center gap-3 sm:flex-row sm:justify-between">
              <div className="min-h-6 flex-1" role="status" aria-live="polite">
                {exportNotice && (
                  <p
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs ${
                      exportNotice.type === 'success'
                        ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
                        : exportNotice.type === 'info'
                          ? 'border-cyan-400/35 bg-cyan-500/10 text-cyan-200'
                          : 'border-rose-400/35 bg-rose-500/10 text-rose-200'
                    }`}
                  >
                    {exportNotice.type === 'success' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : exportNotice.type === 'info' ? (
                      <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>{exportNotice.message}</span>
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleExportPng}
                disabled={exportingPng}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-5 py-3 font-display text-sm font-semibold text-emerald-200 shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download
                  className={`h-4 w-4 ${exportingPng ? 'animate-bounce' : ''}`}
                  aria-hidden="true"
                />
                <span>
                  {exportingPng
                    ? 'Génération PNG...'
                    : 'Télécharger mon DotaFolio (PNG)'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loadingProfile && !bundle && !error && (
          <div className="mx-auto w-full max-w-2xl rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-8 text-center">
            <p className="text-sm text-slate-300">
              Recherche ton pseudo Steam, colle ton ID32 ou clique sur un{' '}
              <span className="font-medium text-emerald-300">Profil démo (Pro)</span> ci-dessus
              pour générer ton DotaFolio.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default App
