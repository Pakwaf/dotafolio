import {
  Activity,
  Clock,
  Flame,
  MessageSquareQuote,
  Radio,
  Skull,
  Sparkles,
} from 'lucide-react'
import type {
  SaltAnalysis,
  SaltTone,
  WordCategory,
} from '../utils/saltAnalyzer'

export interface SelOMetreProps {
  analysis: SaltAnalysis
}

const TONE_BADGE_STYLES: Record<SaltTone, string> = {
  silent_gg: 'border-[#c8a45d]/45 bg-[#c8a45d]/12 text-[#e0cca0]',
  zen: 'border-[#58a85c]/50 bg-[#58a85c]/15 text-[#86d98a]',
  honorable: 'border-[#c8a45d]/50 bg-[#c8a45d]/15 text-[#e5c57f]',
  spicy: 'border-[#d97736]/55 bg-[#d97736]/15 text-[#f4ad72]',
  tilted: 'border-[#e05a36]/55 bg-[#c84326]/18 text-[#f59c7e]',
  saltmine: 'border-[#e34b35]/60 bg-[#c23c2a]/22 text-[#f78a7a]',
}

const WORD_CATEGORY_STYLES: Record<WordCategory, string> = {
  fairplay: 'border-[#58a85c]/45 bg-[#58a85c]/15 text-[#8fd993]',
  salty: 'border-[#e34b35]/45 bg-[#c23c2a]/18 text-[#f38878]',
  neutral: 'border-white/12 bg-[#161a22] text-[#d6d2c7]',
}

export function SelOMetre({ analysis }: SelOMetreProps) {
  return (
    <section aria-labelledby="salt-o-meter-heading" className="overflow-visible">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h3
          id="salt-o-meter-heading"
          className="flex items-center gap-2 font-display text-lg font-bold tracking-wide text-[#f0e6d2] uppercase"
        >
          <Flame className="h-4 w-4 text-[#e34b35]" aria-hidden="true" />
          <span>Salt-O-Meter</span>
        </h3>
        <span className="text-xs font-medium tracking-wide text-[#9a968c]">
          {analysis.hasEnoughWords
            ? 'True All-Chat Analysis (reflexive GG excluded)'
            : 'Playstyle Archetype (recent matches)'}
        </span>
      </div>

      {!analysis.hasEnoughWords && analysis.fallbackArchetype ? (
        <div className="dota-panel overflow-visible rounded-md border border-white/10 p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#c8a45d]/40 bg-[#c8a45d]/12 text-[#e5c57f]">
                <Radio className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="font-display text-sm font-bold tracking-wide text-[#e5c57f]">
                  Radio Silence (No Parsed All-Chat)
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#a8a49a]">
                  Not enough parsed all-chat messages were found on OpenDota to
                  build a word cloud. Playstyle archetype computed from the last{' '}
                  <span className="tabular-nums text-[#e6e2d8]">
                    {analysis.fallbackArchetype.matchesAnalyzed}
                  </span>{' '}
                  matches:
                </p>
              </div>
            </div>

            <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-sm border border-[#c8a45d]/50 bg-[#c8a45d]/15 px-3 py-1 font-display text-xs font-bold tracking-wide text-[#e5c57f]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {analysis.fallbackArchetype.title}
            </span>
          </div>

          <p className="mt-3.5 text-sm text-[#e6e2d8]">
            {analysis.fallbackArchetype.tagline}
          </p>

          {analysis.fallbackArchetype.matchesAnalyzed > 0 && (
            <div className="mt-4 grid grid-cols-3 gap-3">
              <div className="rounded-sm border border-white/10 bg-[#0b0e14] px-3.5 py-2.5">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#8e8a80] uppercase">
                  <Activity
                    className="h-3.5 w-3.5 text-[#72c776]"
                    aria-hidden="true"
                  />
                  Avg KDA
                </p>
                <p className="mt-1 text-lg font-bold tabular-nums text-[#f0e6d2]">
                  {analysis.fallbackArchetype.avgKda.toFixed(2)}
                </p>
              </div>

              <div className="rounded-sm border border-white/10 bg-[#0b0e14] px-3.5 py-2.5">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#8e8a80] uppercase">
                  <Clock
                    className="h-3.5 w-3.5 text-[#c8a45d]"
                    aria-hidden="true"
                  />
                  Avg Duration
                </p>
                <p className="mt-1 text-lg font-bold tabular-nums text-[#f0e6d2]">
                  {Math.round(analysis.fallbackArchetype.avgDurationMin)} min
                </p>
              </div>

              <div className="rounded-sm border border-white/10 bg-[#0b0e14] px-3.5 py-2.5">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#8e8a80] uppercase">
                  <Skull
                    className="h-3.5 w-3.5 text-[#e34b35]"
                    aria-hidden="true"
                  />
                  Avg Deaths
                </p>
                <p className="mt-1 text-lg font-bold tabular-nums text-[#f0e6d2]">
                  {analysis.fallbackArchetype.avgDeaths.toFixed(1)}
                </p>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-5">
          {/* Fair-Play vs Salty Gauge */}
          <div className="dota-panel flex flex-col justify-between gap-4 overflow-visible rounded-md border border-white/10 p-5 lg:col-span-2">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold tracking-[0.14em] text-[#9a968c] uppercase">
                  SALT INDEX
                </span>
                <span
                  className={`inline-flex items-center rounded-sm border px-2.5 py-0.5 font-display text-[11px] font-bold tracking-wide ${TONE_BADGE_STYLES[analysis.saltTone]}`}
                >
                  {analysis.saltTitle}
                </span>
              </div>

              <div className="mt-2.5 flex items-baseline gap-2">
                <span className="text-4xl font-bold tabular-nums text-[#f4ede0]">
                  {analysis.saltScore}%
                </span>
                <span className="text-xs text-[#9a968c]">
                  {analysis.isSilentGgOnly
                    ? 'no tilt or banter detected'
                    : 'true tilt ratio'}
                </span>
              </div>

              {analysis.reflexiveGgHits > 0 && (
                <p className="mt-1 text-[11px] font-medium tabular-nums text-[#c8a45d]/90">
                  {analysis.reflexiveGgHits.toLocaleString('en-US')} reflexive GG
                  excluded
                </p>
              )}
            </div>

            {/* Dota 2 Energy/Health Bar Styled Gauge */}
            <div>
              <div className="rounded-sm border border-[#c8a45d]/30 bg-[#080a0e] p-1 shadow-inner">
                <div
                  className="relative h-3.5 w-full overflow-visible rounded-[2px]"
                  style={{
                    background:
                      'linear-gradient(90deg, #58a85c 0%, #c8a45d 50%, #e34b35 100%)',
                  }}
                  role="meter"
                  aria-label="Fair-Play versus Salty gauge"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={analysis.saltScore}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(90deg, transparent 0%, transparent calc(25% - 1px), rgba(8,10,14,0.45) calc(25% - 1px), rgba(8,10,14,0.45) 25%)',
                    }}
                  />
                  <div
                    className="absolute -top-1 -bottom-1 w-1.5 -translate-x-1/2 rounded-[1px] border border-[#0b0d11] bg-[#f4ede0] shadow-[0_0_8px_rgba(229,197,127,0.9)]"
                    style={{
                      left: `${Math.min(98, Math.max(2, analysis.saltScore))}%`,
                    }}
                  />
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between text-[11px] font-semibold tabular-nums">
                <span className="text-[#72c776]">Fair-Play (0%)</span>
                <span className="text-[#c8a45d]">50%</span>
                <span className="text-[#e34b35]">Salty (100%)</span>
              </div>
            </div>

            {/* Word Counters */}
            <div className="grid grid-cols-2 gap-2.5 border-t border-white/10 pt-3.5 text-xs">
              <div className="rounded-sm border border-[#58a85c]/30 bg-[#58a85c]/10 px-3 py-2">
                <p className="text-[11px] font-medium text-[#8fd993]">
                  Fair-Play Words
                </p>
                <p className="mt-0.5 text-lg font-bold tabular-nums text-[#b5ebb8]">
                  {analysis.fairPlayHits.toLocaleString('en-US')}
                </p>
              </div>
              <div className="rounded-sm border border-[#e34b35]/30 bg-[#c23c2a]/12 px-3 py-2">
                <p className="text-[11px] font-medium text-[#f18f81]">
                  Salty Words
                </p>
                <p className="mt-0.5 text-lg font-bold tabular-nums text-[#f7b1a7]">
                  {analysis.saltyHits.toLocaleString('en-US')}
                </p>
              </div>
            </div>

            {!analysis.hasClassifiedHits && !analysis.isSilentGgOnly && (
              <p className="text-[11px] text-[#9a968c]">
                Neutral vocabulary: no standard fair-play or salty keywords
                detected.
              </p>
            )}
          </div>

          {/* All-Chat Word Cloud or Silent GG-Only Compact Note */}
          <div className="dota-panel flex flex-col justify-between gap-3.5 overflow-visible rounded-md border border-white/10 p-5 lg:col-span-3">
            {analysis.cloudWords.length === 0 ? (
              <div className="flex h-full flex-col justify-center gap-2.5 py-2">
                <p className="flex items-center gap-2 font-display text-sm font-bold tracking-wide text-[#e5c57f]">
                  <Radio className="h-4 w-4" aria-hidden="true" />
                  <span>All-Business Communicator</span>
                </p>
                <p className="text-sm leading-relaxed text-[#b8b3a8]">
                  Only end-of-game{' '}
                  <span className="font-semibold text-[#f0e6d2]">GG</span> calls
                  appeared in parsed all-chat — zero banter, zero flame.
                </p>
                {analysis.fallbackArchetype &&
                  analysis.fallbackArchetype.matchesAnalyzed > 0 && (
                    <p className="text-xs tabular-nums text-[#9a968c]">
                      Recent form:{' '}
                      <span className="font-semibold text-[#e6e2d8]">
                        {analysis.fallbackArchetype.title}
                      </span>{' '}
                      • {analysis.fallbackArchetype.avgKda.toFixed(2)} Avg KDA •{' '}
                      {Math.round(analysis.fallbackArchetype.avgDurationMin)}{' '}
                      min avg match
                    </p>
                  )}
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 font-display text-sm font-bold tracking-wide text-[#f0e6d2]">
                    <MessageSquareQuote
                      className="h-4 w-4 text-[#c8a45d]"
                      aria-hidden="true"
                    />
                    <span>
                      All-Chat Word Cloud ({analysis.cloudWords.length} keywords)
                    </span>
                  </p>
                  <div className="flex items-center gap-3 text-[11px] font-medium text-[#9a968c]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-[1px] bg-[#58a85c]" />
                      Fair-Play
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-[1px] bg-[#e34b35]" />
                      Salty
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 py-1">
                  {analysis.cloudWords.map((item) => {
                    const fontSizeRem = 0.8 + item.weight * 0.65
                    return (
                      <span
                        key={item.word}
                        title={`"${item.word}" typed ${item.count} times`}
                        style={{ fontSize: `${fontSizeRem.toFixed(2)}rem` }}
                        className={`inline-flex items-baseline gap-1.5 rounded-sm border px-2.5 py-1 leading-tight font-semibold ${WORD_CATEGORY_STYLES[item.category]}`}
                      >
                        <span>{item.word}</span>
                        <span className="text-[10px] font-medium tabular-nums opacity-70">
                          ×{item.count}
                        </span>
                      </span>
                    )
                  })}
                </div>

                <p className="text-[11px] text-[#8e8a80]">
                  Filtered for player personality across{' '}
                  <span className="tabular-nums text-[#c9c4b8]">
                    {analysis.totalUsableWords.toLocaleString('en-US')}
                  </span>{' '}
                  unique words (generic Dota chatter &amp; GG excluded).
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
