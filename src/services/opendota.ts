const BASE_URL = 'https://api.opendota.com/api'
const STEAM_CLOUDFLARE_CDN = 'https://cdn.cloudflare.steamstatic.com'
const STEAM_AKAMAI_CDN = 'https://cdn.akamai.steamstatic.com'

const CACHE_PREFIX = 'dotafolio_cache_v3:'
const STATIC_TTL_MS = 24 * 60 * 60 * 1000 // 24 hours
const PLAYER_TTL_MS = 15 * 60 * 1000 // 15 minutes

export type OpenDotaErrorCode = 'RATE_LIMIT' | 'PRIVATE_OR_EMPTY' | 'NOT_FOUND' | 'NETWORK'

export class OpenDotaError extends Error {
  public readonly code: OpenDotaErrorCode
  public readonly status?: number

  constructor(code: OpenDotaErrorCode, message: string, status?: number) {
    super(message)
    this.name = 'OpenDotaError'
    this.code = code
    this.status = status
  }
}

export interface HeroStatRaw {
  id: number | string
  name: string
  localized_name: string
  primary_attr?: string
  attack_type?: string
  roles?: string[]
  img: string
  icon?: string
}

export type PrimaryAttr = 'str' | 'agi' | 'int' | 'all'

export interface HeroInfo {
  hero_id: number
  name: string
  localized_name: string
  primary_attr: PrimaryAttr
  imgPath: string
  imgUrl: string
  fallbackImgUrl: string
  corsImgUrl: string
  iconUrl: string
  roles: string[]
}

export interface ProPlayerRaw {
  account_id: number
  name?: string | null
  personaname?: string | null
  avatarfull?: string | null
  team_name?: string | null
  last_match_time?: string | null
  is_pro?: boolean
}

export interface DemoProPlayer {
  account_id: number
  name: string
  team_name?: string | null
  avatarfull?: string | null
}

export interface SearchPlayerResult {
  account_id: number
  personaname: string
  avatarfull: string | null
  last_match_time: string | null
  similarity?: number
}

export interface PlayerProfile {
  account_id: number
  personaname: string
  name?: string | null
  avatar?: string | null
  avatarmedium?: string | null
  avatarfull?: string | null
  profileurl?: string | null
  loccountrycode?: string | null
  plus?: boolean
}

export interface PlayerData {
  rank_tier: number | null
  leaderboard_rank?: number | null
  profile?: PlayerProfile | null
}

export interface PlayerWinLoss {
  win: number
  lose: number
}

export interface PlayerHeroStat {
  hero_id: number | string
  last_played: number
  games: number
  win: number
  with_games?: number
  with_win?: number
}

export interface PlayerPeer {
  account_id: number
  last_played: number
  win: number
  games: number
  with_win: number
  with_games: number
  against_win: number
  against_games: number
  personaname?: string | null
  name?: string | null
  avatarfull?: string | null
  avatar?: string | null
}

export interface RecentMatch {
  match_id: number
  player_slot: number
  radiant_win: boolean
  duration: number
  game_mode: number
  lobby_type: number
  hero_id: number
  start_time: number
  kills: number
  deaths: number
  assists: number
  xp_per_min?: number
  gold_per_min?: number
  hero_damage?: number
  tower_damage?: number
  last_hits?: number
  party_size?: number | null
}

export interface PlayerWordCloud {
  my_word_counts: Record<string, number>
  all_word_counts: Record<string, number>
}

export interface PlayerBundle {
  accountId: number
  player: PlayerData
  wl: PlayerWinLoss
  heroes: PlayerHeroStat[]
  peers: PlayerPeer[]
  recentMatches: RecentMatch[]
  wordcloud: PlayerWordCloud
  fetchedAt: number
  fromCache: boolean
}

interface CacheEntry<T> {
  data: T
  expiresAt: number
  savedAt: number
}

const FALLBACK_PRO_PLAYERS: DemoProPlayer[] = [
  { account_id: 94054712, name: 'Topson', team_name: 'Tundra' },
  { account_id: 70388657, name: 'Dendi', team_name: 'B8' },
  { account_id: 105248644, name: 'Miracle-', team_name: 'Nigma Galaxy' },
  { account_id: 87278757, name: 'Puppey', team_name: 'Team Secret' },
]

const PREFERRED_PRO_NAMES = [
  'Topson',
  'Dendi',
  'Miracle-',
  'Yatoro',
  'Collapse',
  'Puppey',
  'N0tail',
  'Arteezy',
  'Ceb',
  'SumaiL',
]

function readCache<T>(key: string): CacheEntry<T> | null {
  try {
    const raw = window.localStorage.getItem(`${CACHE_PREFIX}${key}`)
    if (!raw) return null
    const parsed = JSON.parse(raw) as CacheEntry<T>
    if (typeof parsed.expiresAt !== 'number' || Date.now() > parsed.expiresAt) {
      window.localStorage.removeItem(`${CACHE_PREFIX}${key}`)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

function writeCache<T>(key: string, data: T, ttlMs: number): number {
  const savedAt = Date.now()
  const entry: CacheEntry<T> = {
    data,
    savedAt,
    expiresAt: savedAt + ttlMs,
  }
  try {
    window.localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(entry))
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
  return savedAt
}

async function fetchOpenDota<T>(path: string, signal?: AbortSignal): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      referrerPolicy: 'no-referrer',
      signal,
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err
    }
    throw new OpenDotaError(
      'NETWORK',
      'Unable to reach the OpenDota API. Check your internet connection and try again.',
    )
  }

  if (response.status === 429) {
    throw new OpenDotaError(
      'RATE_LIMIT',
      'Public OpenDota API rate limit reached (HTTP 429). Please wait a moment before trying again.',
      429,
    )
  }

  if (response.status === 404) {
    throw new OpenDotaError(
      'NOT_FOUND',
      'Resource not found on OpenDota.',
      404,
    )
  }

  if (!response.ok) {
    throw new OpenDotaError(
      'NETWORK',
      `OpenDota API returned an error (HTTP ${response.status}). Please try again shortly.`,
      response.status,
    )
  }

  return (await response.json()) as T
}

function normalizeAssetPath(path?: string): string {
  if (!path) return ''
  // OpenDota /heroStats often appends a trailing "?" to hero.img (e.g. ".../invoker.png?")
  const trimmed = path.trim().replace(/\?+$/, '')
  if (!trimmed) return ''
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed
  }
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`
}

function buildSteamAssetUrl(path: string, cdnBase: string): string {
  if (!path) return ''
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path
  }
  return `${cdnBase}${path}`
}

export function buildCorsMirrorUrl(url: string): string {
  if (!url || url.startsWith('data:') || url.startsWith('blob:')) return url
  const stripped = url.replace(/^https?:\/\//, '')
  return `https://wsrv.nl/?url=${encodeURIComponent(stripped)}`
}

export async function getHeroStats(
  forceRefresh = false,
): Promise<Record<number, HeroInfo>> {
  const cacheKey = 'heroStats'
  if (!forceRefresh) {
    const cached = readCache<Record<number, HeroInfo>>(cacheKey)
    if (cached) {
      return cached.data
    }
  }

  const rawList = await fetchOpenDota<HeroStatRaw[]>('/heroStats')
  const heroMap: Record<number, HeroInfo> = {}

  for (const hero of rawList) {
    const heroId = Number(hero.id)
    if (!Number.isFinite(heroId)) continue
    const cleanImgPath = normalizeAssetPath(hero.img)
    const cleanIconPath = normalizeAssetPath(hero.icon)
    const primaryImgUrl = buildSteamAssetUrl(cleanImgPath, STEAM_CLOUDFLARE_CDN)
    const fallbackImgUrl = buildSteamAssetUrl(cleanImgPath, STEAM_AKAMAI_CDN)

    const rawAttr = (hero.primary_attr ?? '').toLowerCase()
    const primaryAttr: PrimaryAttr =
      rawAttr === 'str' || rawAttr === 'agi' || rawAttr === 'int' || rawAttr === 'all'
        ? rawAttr
        : 'all'

    heroMap[heroId] = {
      hero_id: heroId,
      name: hero.name,
      localized_name: hero.localized_name,
      primary_attr: primaryAttr,
      imgPath: cleanImgPath,
      imgUrl: primaryImgUrl,
      fallbackImgUrl,
      corsImgUrl: buildCorsMirrorUrl(primaryImgUrl),
      iconUrl: buildSteamAssetUrl(cleanIconPath, STEAM_CLOUDFLARE_CDN),
      roles: Array.isArray(hero.roles) ? hero.roles : [],
    }
  }

  writeCache(cacheKey, heroMap, STATIC_TTL_MS)
  return heroMap
}

export async function getDemoProPlayers(
  forceRefresh = false,
): Promise<DemoProPlayer[]> {
  const cacheKey = 'proPlayers'
  if (!forceRefresh) {
    const cached = readCache<DemoProPlayer[]>(cacheKey)
    if (cached && cached.data.length >= 4) {
      return cached.data.slice(0, 4)
    }
  }

  try {
    const rawPros = await fetchOpenDota<ProPlayerRaw[]>('/proPlayers')
    const validPros = rawPros.filter(
      (pro) =>
        typeof pro.account_id === 'number' &&
        pro.account_id > 0 &&
        Boolean((pro.name ?? pro.personaname ?? '').trim()),
    )

    const picked: DemoProPlayer[] = []
    const seenIds = new Set<number>()

    for (const preferred of PREFERRED_PRO_NAMES) {
      if (picked.length >= 4) break
      const match = validPros.find(
        (pro) =>
          !seenIds.has(pro.account_id) &&
          (pro.name ?? '').trim().toLowerCase() === preferred.toLowerCase(),
      )
      if (match) {
        seenIds.add(match.account_id)
        picked.push({
          account_id: match.account_id,
          name: (match.name ?? match.personaname ?? '').trim(),
          team_name: match.team_name ?? null,
          avatarfull: match.avatarfull ?? null,
        })
      }
    }

    if (picked.length < 4) {
      const sortedRecent = [...validPros].sort((a, b) => {
        const tA = a.last_match_time ? Date.parse(a.last_match_time) : 0
        const tB = b.last_match_time ? Date.parse(b.last_match_time) : 0
        return tB - tA
      })

      for (const pro of sortedRecent) {
        if (picked.length >= 4) break
        if (seenIds.has(pro.account_id)) continue
        seenIds.add(pro.account_id)
        picked.push({
          account_id: pro.account_id,
          name: (pro.name ?? pro.personaname ?? `Pro #${pro.account_id}`).trim(),
          team_name: pro.team_name ?? null,
          avatarfull: pro.avatarfull ?? null,
        })
      }
    }

    const result = picked.length >= 4 ? picked.slice(0, 4) : FALLBACK_PRO_PLAYERS
    writeCache(cacheKey, result, STATIC_TTL_MS)
    return result
  } catch (err) {
    if (err instanceof OpenDotaError && err.code === 'RATE_LIMIT') {
      throw err
    }
    return FALLBACK_PRO_PLAYERS
  }
}

export async function searchPlayers(
  query: string,
  signal?: AbortSignal,
): Promise<SearchPlayerResult[]> {
  const trimmed = query.trim()
  if (!trimmed) return []

  if (/^\d{4,12}$/.test(trimmed)) {
    const accountId = Number(trimmed)
    if (!Number.isSafeInteger(accountId) || accountId <= 0) return []

    try {
      const directPlayer = await fetchOpenDota<PlayerData>(
        `/players/${accountId}`,
        signal,
      )
      if (directPlayer.profile) {
        return [
          {
            account_id: directPlayer.profile.account_id ?? accountId,
            personaname:
              directPlayer.profile.personaname || `Player #${accountId}`,
            avatarfull: directPlayer.profile.avatarfull ?? null,
            last_match_time: null,
          },
        ]
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err
      }
      if (err instanceof OpenDotaError && err.code === 'RATE_LIMIT') {
        throw err
      }
    }

    return [
      {
        account_id: accountId,
        personaname: `Steam ID32 #${accountId}`,
        avatarfull: null,
        last_match_time: null,
      },
    ]
  }

  const results = await fetchOpenDota<SearchPlayerResult[]>(
    `/search?q=${encodeURIComponent(trimmed)}`,
    signal,
  )

  return results
    .filter((item) => typeof item.account_id === 'number' && item.account_id > 0)
    .slice(0, 8)
    .map((item) => ({
      account_id: item.account_id,
      personaname: item.personaname || `Player #${item.account_id}`,
      avatarfull: item.avatarfull ?? null,
      last_match_time: item.last_match_time ?? null,
      similarity: item.similarity,
    }))
}

interface CachedPlayerPayload {
  accountId: number
  player: PlayerData
  wl: PlayerWinLoss
  heroes: PlayerHeroStat[]
  peers: PlayerPeer[]
  recentMatches: RecentMatch[]
  wordcloud: PlayerWordCloud
}

export async function getPlayerBundle(
  accountId: number,
  forceRefresh = false,
): Promise<PlayerBundle> {
  const normalizedId = Number(accountId)
  if (!Number.isSafeInteger(normalizedId) || normalizedId <= 0) {
    throw new OpenDotaError('NOT_FOUND', 'Invalid Steam ID32.')
  }

  const cacheKey = `player:${normalizedId}`
  if (!forceRefresh) {
    const cached = readCache<CachedPlayerPayload>(cacheKey)
    if (cached) {
      return {
        ...cached.data,
        fetchedAt: cached.savedAt,
        fromCache: true,
      }
    }
  }

  const [player, wl, heroes, peers, recentMatches, wordcloud] =
    await Promise.all([
      fetchOpenDota<PlayerData>(`/players/${normalizedId}`),
      fetchOpenDota<PlayerWinLoss>(`/players/${normalizedId}/wl`),
      fetchOpenDota<PlayerHeroStat[]>(`/players/${normalizedId}/heroes`),
      fetchOpenDota<PlayerPeer[]>(`/players/${normalizedId}/peers`),
      fetchOpenDota<RecentMatch[]>(`/players/${normalizedId}/recentMatches`),
      fetchOpenDota<PlayerWordCloud>(`/players/${normalizedId}/wordcloud`).catch(
        (err: unknown) => {
          if (err instanceof OpenDotaError && err.code === 'RATE_LIMIT') {
            throw err
          }
          return { my_word_counts: {}, all_word_counts: {} }
        },
      ),
    ])

  const totalGames = (wl?.win ?? 0) + (wl?.lose ?? 0)
  if (!player?.profile || totalGames === 0) {
    throw new OpenDotaError(
      'PRIVATE_OR_EMPTY',
      'Private profile or no public matches found.',
    )
  }

  const normalizedHeroes = Array.isArray(heroes)
    ? heroes.map((h) => ({
        ...h,
        hero_id: Number(h.hero_id),
      }))
    : []

  const payload: CachedPlayerPayload = {
    accountId: normalizedId,
    player,
    wl: {
      win: wl.win ?? 0,
      lose: wl.lose ?? 0,
    },
    heroes: normalizedHeroes,
    peers: Array.isArray(peers) ? peers : [],
    recentMatches: Array.isArray(recentMatches) ? recentMatches : [],
    wordcloud: {
      my_word_counts: wordcloud?.my_word_counts ?? {},
      all_word_counts: wordcloud?.all_word_counts ?? {},
    },
  }

  const savedAt = writeCache(cacheKey, payload, PLAYER_TTL_MS)

  return {
    ...payload,
    fetchedAt: savedAt,
    fromCache: false,
  }
}
