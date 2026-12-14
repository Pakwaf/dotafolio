import {
  Activity,
  Clock,
  Flame,
  MessageSquareQuote,
  Radio,
  Skull,
  Sparkles,
} from 'lucide-react'
import { useMemo } from 'react'
import type { PlayerWordCloud, RecentMatch } from '../services/opendota'
import {
  analyzeSalt,
  type SaltTone,
  type WordCategory,
} from '../utils/saltAnalyzer'

export interface SelOMetreProps {
  wordcloud: PlayerWordCloud
  recentMatches: RecentMatch[]
}

const TONE_BADGE_STYLES: Record<SaltTone, string> = {
  zen: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
  courteous: 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200',
  spicy: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
  saltmine: 'border-rose-400/45 bg-rose-500/20 text-rose-200',
}

const WORD_CATEGORY_STYLES: Record<WordCategory, string> = {
  fairplay:
    'border-emerald-400/35 bg-emerald-500/15 text-emerald-200',
  salty: 'border-rose-400/35 bg-rose-500/15 text-rose-200',
  neutral: 'border-white/15 bg-white/[0.05] text-slate-200',
}

export function SelOMetre({ wordcloud, recentMatches }: SelOMetreProps) {
  const analysis = useMemo(
    () => analyzeSalt(wordcloud?.my_word_counts, recentMatches),
    [wordcloud, recentMatches],
  )

  return (
    <section aria-labelledby="sel-o-metre-heading">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <h3
          id="sel-o-metre-heading"
          className="flex items-center gap-2 font-display text-lg font-semibold text-white"
        >
          <Flame className="h-4 w-4 text-rose-300" aria-hidden="true" />
          <span>Sel-O-Mètre</span>
        </h3>
        <span className="text-xs text-slate-400">
          {analysis.hasEnoughWords
            ? 'Analyse all-chat (matchs parsés)'
            : 'Archétype calculé sur les matchs récents'}
        </span>
      </div>

      {!analysis.hasEnoughWords && analysis.fallbackArchetype ? (
        <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/15 text-cyan-200">
                <Radio className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="font-display text-sm font-semibold text-cyan-200">
                  Silence Radio (chat non parsé)
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Pas assez de messages all-chat parsés par OpenDota pour dresser le nuage de
                  mots. Voici ton archétype de jeu basé sur tes{' '}
                  {analysis.fallbackArchetype.matchesAnalyzed} derniers matchs :
                </p>
              </div>
            </div>

            <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 font-display text-xs font-bold text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {analysis.fallbackArchetype.title}
            </span>
          </div>

          <p className="mt-3.5 text-sm text-slate-200">
            {analysis.fallbackArchetype.tagline}
          </p>

          {analysis.fallbackArchetype.matchesAnalyzed > 0 && (
            <div className="mt-4 grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-white/10 bg-[#090d16]/60 px-3 py-2.5">
                <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Activity className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                  KDA moyen
                </p>
                <p className="mt-1 font-display text-lg font-bold text-white">
                  {analysis.fallbackArchetype.avgKda.toFixed(2)}
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#090d16]/60 px-3 py-2.5">
                <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Clock className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                  Durée moy.
                </p>
                <p className="mt-1 font-display text-lg font-bold text-white">
                  {Math.round(analysis.fallbackArchetype.avgDurationMin)} min
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#090d16]/60 px-3 py-2.5">
                <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Skull className="h-3.5 w-3.5 text-rose-300" aria-hidden="true" />
                  Morts / game
                </p>
                <p className="mt-1 font-display text-lg font-bold text-white">
                  {analysis.fallbackArchetype.avgDeaths.toFixed(1)}
                </p>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-5">
          {/* Fair-Play vs Salty Gauge */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/15 bg-white/[0.04] p-5 lg:col-span-2">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Indice de sel
                </span>
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-display text-xs font-semibold ${TONE_BADGE_STYLES[analysis.saltTone]}`}
                >
                  {analysis.saltTitle}
                </span>
              </div>

              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-display text-4xl font-bold text-white">
                  {analysis.saltScore}%
                </span>
                <span className="text-xs text-slate-400">sur l&apos;échelle du sel</span>
              </div>
            </div>

            {/* Graduated Gauge */}
            <div>
              <div
                className="relative h-3 w-full overflow-hidden rounded-full border border-white/15 bg-gradient-to-r from-emerald-400 via-cyan-400 via-45% to-rose-500"
                role="meter"
                aria-label="Jauge Fair-Play versus Salé"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={analysis.saltScore}
              >
                <div
                  className="absolute top-0 bottom-0 w-1.5 -translate-x-1/2 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.95)]"
                  style={{ left: `${Math.min(98, Math.max(2, analysis.saltScore))}%` }}
                />
              </div>

              <div className="mt-2 flex items-center justify-between text-[11px] font-medium">
                <span className="text-emerald-300">Fair-Play (0%)</span>
                <span className="text-slate-400">50%</span>
                <span className="text-rose-300">Salé (100%)</span>
              </div>
            </div>

            {/* Hit Counters */}
            <div className="grid grid-cols-2 gap-2 border-t border-white/10 pt-3 text-xs">
              <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/10 px-3 py-2">
                <p className="text-emerald-300/90">Mots Fair-Play</p>
                <p className="mt-0.5 font-display text-base font-bold text-emerald-200">
                  {analysis.fairPlayHits}
                </p>
              </div>
              <div className="rounded-xl border border-rose-400/20 bg-rose-500/10 px-3 py-2">
                <p className="text-rose-300/90">Mots Salés</p>
                <p className="mt-0.5 font-display text-base font-bold text-rose-200">
                  {analysis.saltyHits}
                </p>
              </div>
            </div>

            {!analysis.hasClassifiedHits && (
              <p className="text-[11px] text-slate-400">
                Vocabulaire neutre : aucun mot-clé fair-play ou salé standard détecté.
              </p>
            )}
          </div>

          {/* Word Cloud (12-15 top words) */}
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-white/15 bg-white/[0.04] p-5 lg:col-span-3">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 font-display text-sm font-semibold text-white">
                <MessageSquareQuote className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                <span>Nuage All-Chat ({analysis.cloudWords.length} mots clés)</span>
              </p>
              <div className="flex items-center gap-2 text-[10px] text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Fair-Play
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-rose-400" />
                  Salé
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 py-1">
              {analysis.cloudWords.map((item) => {
                const fontSizeRem = 0.78 + item.weight * 0.72
                return (
                  <span
                    key={item.word}
                    title={`"${item.word}" utilisé ${item.count} fois`}
                    style={{ fontSize: `${fontSizeRem.toFixed(2)}rem` }}
                    className={`inline-flex items-baseline gap-1.5 rounded-xl border px-3 py-1 font-display leading-tight font-semibold transition ${WORD_CATEGORY_STYLES[item.category]}`}
                  >
                    <span>{item.word}</span>
                    <span className="font-sans text-[10px] font-medium opacity-70">
                      ×{item.count}
                    </span>
                  </span>
                )
              })}
            </div>

            <p className="text-[11px] text-slate-400">
              Taille proportionnelle à la fréquence sur {analysis.totalUsableWords} mots distincts
              filtrés.
            </p>
          </div>
        </div>
      )}
    </section>
  )
}
