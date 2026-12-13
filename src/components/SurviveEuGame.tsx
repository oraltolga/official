import { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  ArrowCounterClockwise,
  Check,
  Copy,
  DownloadSimple,
  Play,
  ShieldCheck,
  WarningOctagon,
} from '@phosphor-icons/react';
import {
  INITIAL_GAME_STATE,
  SURVIVE_SCENARIOS,
  applyChoice,
  evaluateSurvivalRank,
  type GameState,
} from '../lib/survive-eu-engine';
import { exportCardToPng } from '../lib/export-png';

export function SurviveEuGame() {
  const reduceMotion = useReducedMotion();
  const [state, setState] = useState<GameState>(INITIAL_GAME_STATE);
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);

  const currentScenario = SURVIVE_SCENARIOS[state.scenarioIndex];
  const rank = state.phase === 'finished' ? evaluateSurvivalRank(state) : null;

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (state.phase === 'intro' && e.key === 'Enter') {
        setState({ ...INITIAL_GAME_STATE, phase: 'playing' });
        return;
      }
      if (state.phase !== 'playing') return;
      if (e.key === '1' || e.key.toLowerCase() === 'a') setState((s) => applyChoice(s, 'A'));
      if (e.key === '2' || e.key.toLowerCase() === 'b') setState((s) => applyChoice(s, 'B'));
      if (e.key === '3' || e.key.toLowerCase() === 'c') setState((s) => applyChoice(s, 'C'));
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.phase]);

  async function handleDownloadPng() {
    if (!rank) return;
    setExporting(true);
    try {
      await exportCardToPng(
        {
          kicker: 'CAN YOUR OUTBOUND SURVIVE EUROPE?',
          title: rank.title,
          subtitle: rank.verdict.slice(0, 88),
          badgeText: rank.badgeTone === 'positive' ? 'CLEARED 6/6 TRAPS' : 'EU GTM TELEMETRY',
          badgeTone: rank.badgeTone,
          metrics: [
            { label: 'BUDGET LEFT', value: `EUR ${(state.budgetEur / 1000).toFixed(1)}k`, tone: state.budgetEur > 15000 ? 'amber' : 'warn' },
            { label: 'DOMAIN HEALTH', value: `${state.domainHealth}%`, tone: state.domainHealth >= 80 ? 'cyan' : 'warn' },
            { label: 'LEGAL SHIELD', value: `${state.legalShield}%`, tone: state.legalShield >= 80 ? 'positive' : 'warn' },
            { label: 'PIPELINE', value: `EUR ${Math.round(state.pipelineEur / 1000)}k`, tone: 'neutral' },
          ],
          footerLeft: 'Deterministic EU GTM Survival Test',
          footerRight: 'verluna.de/survive-eu',
        },
        `verluna-survive-eu-${rank.title.toLowerCase().replaceAll(' ', '-')}.png`
      );
    } finally {
      setExporting(false);
    }
  }

  async function handleCopyBlurb() {
    if (!rank) return;
    try {
      await navigator.clipboard.writeText(rank.shareBlurb);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="surface-cockpit overflow-hidden min-h-[600px] flex flex-col">
        {/* Pinned 4-Meter HUD */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[rgba(226,236,248,0.09)] border-b border-[rgba(226,236,248,0.09)]">
          <div className="bg-[#070a0f] px-4 py-3.5">
            <div className="mono text-[10px] uppercase tracking-[0.14em] text-[#71839a]">Budget</div>
            <div className={`mt-1 mono text-[20px] font-semibold ${state.budgetEur <= 10000 ? 'text-[#e57373]' : 'text-[#f59e2d]'}`}>
              EUR {state.budgetEur.toLocaleString('en-US')}
            </div>
          </div>
          <div className="bg-[#070a0f] px-4 py-3.5">
            <div className="mono text-[10px] uppercase tracking-[0.14em] text-[#71839a]">Domain Health</div>
            <div className={`mt-1 mono text-[20px] font-semibold ${state.domainHealth <= 45 ? 'text-[#e57373]' : 'text-[#4cd4ff]'}`}>
              {state.domainHealth}%
            </div>
          </div>
          <div className="bg-[#070a0f] px-4 py-3.5">
            <div className="mono text-[10px] uppercase tracking-[0.14em] text-[#71839a]">Legal Shield</div>
            <div className={`mt-1 mono text-[20px] font-semibold ${state.legalShield <= 45 ? 'text-[#e57373]' : 'text-[#4cc38a]'}`}>
              {state.legalShield}%
            </div>
          </div>
          <div className="bg-[#070a0f] px-4 py-3.5">
            <div className="mono text-[10px] uppercase tracking-[0.14em] text-[#71839a]">Pipeline Built</div>
            <div className="mt-1 mono text-[20px] font-semibold text-[#edf2f8]">
              EUR {state.pipelineEur.toLocaleString('en-US')}
            </div>
          </div>
        </div>

        {/* Main Game Stage */}
        <div className="flex-1 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <AnimatePresence mode="wait">
            {state.phase === 'intro' && (
              <motion.div
                key="intro"
                initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="flex-1 flex flex-col items-start justify-center max-w-2xl py-6"
              >
                <span className="mono text-[11px] uppercase tracking-[0.16em] text-[#f59e2d]">
                  60-SECOND EU GTM SURVIVAL SIMULATOR
                </span>
                <h1 className="mt-3 text-[34px] sm:text-[44px] font-bold leading-[1.06] text-[#edf2f8]">
                  Can Your Outbound Survive Europe?
                </h1>
                <p className="mt-4 text-[16px] leading-relaxed text-[#a5b5c9] max-w-[54ch]">
                  You start with EUR 50,000, a fresh Series A quota, and six real European GTM traps compressed into 60 seconds. Hit zero on Budget, Domain Health, or Legal Shield and the program dies instantly.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setState({ ...INITIAL_GAME_STATE, phase: 'playing' })}
                    className="btn-amber px-6 py-3 text-[15px] cursor-pointer"
                  >
                    <Play size={18} weight="fill" />
                    Start Simulation
                  </button>
                  <span className="mono text-[12px] text-[#71839a]">
                    100% ungated · Keyboard shortcuts 1, 2, 3 supported
                  </span>
                </div>
              </motion.div>
            )}

            {state.phase === 'playing' && currentScenario && (
              <motion.div
                key={`scenario-${currentScenario.id}`}
                initial={reduceMotion ? false : { opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, x: -10 }}
                transition={{ duration: 0.16 }}
                className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6"
              >
                <div className="lg:col-span-7 flex flex-col justify-between gap-5">
                  <div>
                    <div className="mono text-[11px] uppercase tracking-[0.16em] text-[#f59e2d]">
                      {currentScenario.code}
                    </div>
                    <h2 className="mt-2 text-[24px] sm:text-[28px] font-bold text-[#edf2f8]">
                      {currentScenario.title}
                    </h2>
                    <p className="mt-3 text-[15.5px] leading-relaxed text-[#a5b5c9]">
                      {currentScenario.prompt}
                    </p>
                  </div>

                  <div className="space-y-3">
                    {currentScenario.choices.map((choice, idx) => (
                      <button
                        key={`${currentScenario.id}-${choice.id}`}
                        type="button"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          setState((s) => applyChoice(s, choice.id));
                        }}
                        className="w-full text-left rounded-xl border border-[rgba(226,236,248,0.14)] bg-[#070a0f] p-4 hover:border-[#f59e2d] hover:bg-[rgba(245,158,45,0.08)] active:scale-[0.99] transition-all cursor-pointer flex items-start gap-3.5"
                      >
                        <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[rgba(226,236,248,0.18)] bg-[#0b0f16] mono text-[12px] font-semibold text-[#f59e2d]">
                          {idx + 1}
                        </span>
                        <span className="text-[14.5px] leading-snug text-[#edf2f8]">
                          {choice.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Telemetry Log */}
                <div className="lg:col-span-5 surface-well p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between border-b border-[rgba(226,236,248,0.08)] pb-2.5">
                    <span className="mono text-[11px] uppercase tracking-[0.12em] text-[#71839a]">
                      Obsidian Telemetry Log
                    </span>
                    <span className="mono text-[11px] text-[#4cd4ff]">
                      {state.logs.length} / 6 logged
                    </span>
                  </div>
                  <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[340px]">
                    {state.logs.length === 0 ? (
                      <p className="mono text-[12px] text-[#71839a] py-4">
                        Awaiting decision 01... Choose carefully.
                      </p>
                    ) : (
                      state.logs.map((entry, idx) => (
                        <div
                          key={idx}
                          className={`rounded-lg border p-3 text-[12.5px] ${
                            entry.severity === 'critical'
                              ? 'border-[rgba(229,115,115,0.34)] bg-[rgba(229,115,115,0.08)]'
                              : entry.severity === 'warn'
                              ? 'border-[rgba(245,158,45,0.30)] bg-[rgba(245,158,45,0.07)]'
                              : 'border-[rgba(76,195,138,0.34)] bg-[rgba(76,195,138,0.08)]'
                          }`}
                        >
                          <div className="mono text-[10px] flex items-center justify-between">
                            <span className="text-[#71839a]">{entry.scenarioCode}</span>
                            <span
                              className={
                                entry.severity === 'critical'
                                  ? 'text-[#e57373] font-semibold'
                                  : entry.severity === 'warn'
                                  ? 'text-[#f59e2d] font-semibold'
                                  : 'text-[#4cc38a] font-semibold'
                              }
                            >
                              [{entry.tag}]
                            </span>
                          </div>
                          <p className="mt-1 text-[#edf2f8] leading-snug">{entry.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {state.phase === 'finished' && rank && (
              <motion.div
                key="finished"
                initial={reduceMotion ? false : { opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2 }}
                className="flex-1 flex flex-col justify-between gap-6"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-7 space-y-4">
                    <div
                      className={`inline-flex items-center gap-2 rounded-md border px-3 py-1 mono text-[12px] font-semibold ${
                        rank.badgeTone === 'positive'
                          ? 'border-[rgba(76,195,138,0.45)] bg-[rgba(76,195,138,0.12)] text-[#4cc38a]'
                          : rank.badgeTone === 'amber'
                          ? 'border-[rgba(245,158,45,0.45)] bg-[rgba(245,158,45,0.12)] text-[#f59e2d]'
                          : 'border-[rgba(229,115,115,0.45)] bg-[rgba(229,115,115,0.12)] text-[#e57373]'
                      }`}
                    >
                      {rank.badgeTone === 'positive' ? <ShieldCheck size={16} /> : <WarningOctagon size={16} />}
                      FINAL SURVIVAL RANK
                    </div>

                    <h2 className="text-[32px] sm:text-[40px] font-bold leading-[1.06] text-[#edf2f8]">
                      {rank.title}
                    </h2>
                    <p className="text-[15.5px] leading-relaxed text-[#a5b5c9] max-w-[54ch]">
                      {rank.verdict}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={handleDownloadPng}
                        disabled={exporting}
                        className="btn-amber px-4 py-2.5 text-[14px] cursor-pointer"
                      >
                        <DownloadSimple size={17} />
                        {exporting ? 'Rendering PNG...' : 'Download Share Card (PNG)'}
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyBlurb}
                        className="btn-ghost px-4 py-2.5 text-[14px] cursor-pointer"
                      >
                        {copied ? <Check size={16} className="text-[#4cc38a]" /> : <Copy size={16} />}
                        {copied ? 'Copied for LinkedIn / Slack' : 'Copy LinkedIn / Slack Blurb'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setState({ ...INITIAL_GAME_STATE, phase: 'playing' })}
                        className="btn-ghost px-4 py-2.5 text-[14px] cursor-pointer"
                      >
                        <ArrowCounterClockwise size={16} />
                        Replay
                      </button>
                    </div>
                  </div>

                  {/* Run Log Recap */}
                  <div className="lg:col-span-5 surface-well p-4 space-y-2.5">
                    <div className="mono text-[11px] uppercase tracking-[0.12em] text-[#71839a]">
                      Run Post-Mortem ({state.logs.length} decisions)
                    </div>
                    {state.logs.map((entry, idx) => (
                      <div key={idx} className="border-t border-[rgba(226,236,248,0.07)] pt-2 text-[12px]">
                        <span
                          className={`mono text-[10px] mr-2 ${
                            entry.severity === 'critical'
                              ? 'text-[#e57373]'
                              : entry.severity === 'warn'
                              ? 'text-[#f59e2d]'
                              : 'text-[#4cc38a]'
                          }`}
                        >
                          [{entry.tag}]
                        </span>
                        <span className="text-[#a5b5c9]">{entry.message}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Contextual Bridge Card */}
                <div className="rounded-xl border border-[rgba(226,236,248,0.12)] bg-[#070a0f] p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-[16px] font-semibold text-[#edf2f8]">
                      Want to test your actual domain instead of a game?
                    </div>
                    <p className="mt-1 text-[13.5px] text-[#a5b5c9]">
                      Run a live RFC 7208 SPF/DMARC/DKIM preflight or configure a fixed-fee Sprint 1 build.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <a href="/tools/preflight" className="btn-ghost px-4 py-2 text-[13.5px]">
                      Run Live Domain Preflight
                    </a>
                    <a href="/tools/sprint-builder" className="btn-amber px-4 py-2 text-[13.5px]">
                      Configure Sprint 1
                    </a>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="border-t border-[rgba(226,236,248,0.08)] pt-3 flex flex-wrap items-center justify-between gap-2 mono text-[11px] text-[#71839a]">
            <span>Educational GTM engineering simulation. Not individualized legal advice.</span>
            <span>0 bytes uploaded · Instant local PNG export</span>
          </div>
        </div>
      </div>
    </div>
  );
}
