import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ListChecks,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Timer,
  X,
} from 'lucide-react';
import type { Recipe } from '../types/recipe';
import { scaleAmount } from '../lib/scaling';

interface CookingModeModalProps {
  recipe: Recipe;
  targetServings: number;
  initialStepIndex?: number;
  onClose: () => void;
  onComplete: () => void;
}

function detectStepMinutes(stepText: string): number | null {
  const match = stepText.match(/(\d{1,3})\s*(?:[-–]\s*\d{1,3}\s*)?(?:min|mins|minute|minutes)\b/i);
  if (!match) return null;
  const value = Number(match[1]);
  if (!Number.isFinite(value) || value < 1 || value > 240) return null;
  return value;
}

function playGentleChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.75);
  } catch {
    // Optional audio
  }
}

export function CookingModeModal({
  recipe,
  targetServings,
  initialStepIndex = 0,
  onClose,
  onComplete,
}: CookingModeModalProps) {
  const steps = recipe.steps.length > 0 ? recipe.steps : ['Enjoy your dish!'];
  const [stepIndex, setStepIndex] = useState(
    Math.min(Math.max(0, initialStepIndex), steps.length - 1)
  );
  const [showIngredients, setShowIngredients] = useState(false);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<number, boolean>>({});

  const [timerSecondsLeft, setTimerSecondsLeft] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerFinished, setTimerFinished] = useState(false);
  const [customMinutes, setCustomMinutes] = useState('');
  const [wakeLockSupported, setWakeLockSupported] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  const factor = recipe.servings > 0 ? targetServings / recipe.servings : 1;
  const currentStep = steps[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;
  const progressPct = Math.round(((stepIndex + 1) / steps.length) * 100);
  const suggestedMinutes = useMemo(() => detectStepMinutes(currentStep), [currentStep]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    setWakeLockSupported(
      typeof navigator !== 'undefined' &&
        'wakeLock' in navigator &&
        typeof (navigator as unknown as { wakeLock?: { request?: unknown } }).wakeLock?.request ===
          'function'
    );
    return () => {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, []);

  const toggleWakeLock = async () => {
    if (wakeLockActive && wakeLockRef.current) {
      await wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
      setWakeLockActive(false);
      return;
    }
    try {
      const nav = navigator as unknown as {
        wakeLock: { request: (type: 'screen') => Promise<{ release: () => Promise<void>; addEventListener?: (evt: string, cb: () => void) => void }> };
      };
      const sentinel = await nav.wakeLock.request('screen');
      wakeLockRef.current = sentinel;
      setWakeLockActive(true);
      sentinel.addEventListener?.('release', () => {
        setWakeLockActive(false);
        wakeLockRef.current = null;
      });
    } catch {
      setWakeLockActive(false);
    }
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const inEditable = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (e.key === 'Escape') {
        onClose();
      } else if (!inEditable && e.key === 'ArrowRight' && stepIndex < steps.length - 1) {
        setStepIndex((i) => Math.min(steps.length - 1, i + 1));
      } else if (!inEditable && e.key === 'ArrowLeft' && stepIndex > 0) {
        setStepIndex((i) => Math.max(0, i - 1));
      } else if (
        !inEditable &&
        tag !== 'BUTTON' &&
        e.key === ' ' &&
        timerSecondsLeft > 0 &&
        !timerFinished
      ) {
        e.preventDefault();
        setTimerRunning((r) => !r);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, stepIndex, steps.length, timerSecondsLeft, timerFinished]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          setTimerFinished(true);
          playGentleChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const startTimer = (minutes: number) => {
    setTimerFinished(false);
    setTimerSecondsLeft(Math.max(1, Math.round(minutes)) * 60);
    setTimerRunning(true);
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-espresso/55 backdrop-blur-sm flex items-center justify-center sm:p-5 animate-soft-fade"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cooking-mode-title"
      onClick={onClose}
    >
      <div
        className="w-full h-full sm:h-auto sm:max-w-5xl sm:max-h-[92vh] bg-cream sm:border border-walnut-line rounded-none sm:rounded-3xl shadow-[0_24px_60px_-24px_rgba(42,30,22,0.34)] flex flex-col overflow-hidden animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <header className="px-4 sm:px-7 py-3.5 sm:py-4 bg-milk border-b border-walnut-line flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-roast uppercase tracking-wide">
              Distraction-free Cooking Mode
            </div>
            <h2
              id="cooking-mode-title"
              className="font-display text-lg sm:text-xl font-semibold text-espresso truncate"
            >
              {recipe.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {wakeLockSupported && (
              <button
                type="button"
                onClick={() => void toggleWakeLock()}
                aria-pressed={wakeLockActive}
                title={wakeLockActive ? 'Screen will stay awake while cooking' : 'Keep screen awake while cooking'}
                className={`inline-flex items-center gap-1.5 min-h-[38px] px-2.5 sm:px-3 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  wakeLockActive
                    ? 'bg-sage-soft text-sage border border-sage/30'
                    : 'bg-oat text-espresso hover:bg-beige'
                }`}
              >
                <Sun className="w-4 h-4 shrink-0" />
                <span className="hidden md:inline">{wakeLockActive ? 'Screen on' : 'Keep awake'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowIngredients((v) => !v)}
              aria-expanded={showIngredients}
              className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                showIngredients
                  ? 'bg-espresso-btn text-milk'
                  : 'bg-oat text-espresso hover:bg-beige'
              }`}
            >
              <ListChecks className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Ingredients</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Exit cooking mode"
              className="min-h-[38px] min-w-[38px] rounded-xl bg-oat hover:bg-beige text-espresso flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Progress Bar */}
        <div className="h-1.5 w-full bg-oat shrink-0">
          <div
            className="h-full bg-sage transition-[width] duration-200 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          <div
            className={`p-6 sm:p-10 flex flex-col justify-between gap-8 ${
              showIngredients ? 'lg:col-span-7' : 'lg:col-span-12'
            }`}
          >
            <div className="space-y-5 max-w-2xl">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-muted">
                <span className="font-display-soft text-base text-espresso">
                  Step {stepIndex + 1} of {steps.length}
                </span>
                <span className="tabular-nums">For {targetServings} servings</span>
              </div>

              <p className="text-xl sm:text-2xl lg:text-[26px] leading-[1.45] text-espresso font-medium">
                {currentStep}
              </p>

              {/* Inline Step Timer */}
              <div className="pt-2 space-y-2.5">
                {timerSecondsLeft > 0 || timerFinished ? (
                  <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-2.5 rounded-xl bg-milk border border-walnut-line">
                    <Timer className={`w-4 h-4 ${timerFinished ? 'text-sage' : 'text-roast'}`} />
                    <span
                      role="status"
                      aria-live="polite"
                      className={`text-sm font-semibold tabular-nums ${
                        timerFinished ? 'text-sage' : 'text-espresso'
                      }`}
                    >
                      {timerFinished ? 'Timer done!' : formatTimer(timerSecondsLeft)}
                    </span>
                    {!timerFinished && (
                      <>
                        <button
                          type="button"
                          onClick={() => setTimerRunning((r) => !r)}
                          aria-label={timerRunning ? 'Pause timer' : 'Resume timer'}
                          className="p-1.5 rounded-lg bg-oat hover:bg-beige text-espresso cursor-pointer"
                        >
                          {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setTimerSecondsLeft((prev) => prev + 60)}
                          aria-label="Add one minute to timer"
                          className="min-h-[30px] px-2 rounded-lg bg-oat hover:bg-beige text-xs font-medium text-espresso tabular-nums cursor-pointer"
                        >
                          +1m
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setTimerRunning(false);
                        setTimerSecondsLeft(0);
                        setTimerFinished(false);
                      }}
                      aria-label="Reset timer"
                      className="p-1.5 rounded-lg bg-oat hover:bg-beige text-espresso cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    {suggestedMinutes && (
                      <button
                        type="button"
                        onClick={() => startTimer(suggestedMinutes)}
                        className="inline-flex items-center gap-2 min-h-[38px] px-4 rounded-xl bg-roast-soft text-roast hover:bg-beige text-sm font-medium transition-colors cursor-pointer"
                      >
                        <Timer className="w-4 h-4" />
                        <span>Start {suggestedMinutes} min timer</span>
                      </button>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {!suggestedMinutes && (
                        <span className="inline-flex items-center gap-1.5 text-xs text-muted mr-1">
                          <Timer className="w-3.5 h-3.5" />
                          Timer:
                        </span>
                      )}
                      {[5, 10, 15, 20].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => startTimer(m)}
                          className="min-h-[34px] px-3 rounded-lg bg-oat hover:bg-beige text-xs font-medium text-espresso tabular-nums cursor-pointer"
                        >
                          {m}m
                        </button>
                      ))}
                    </div>
                    <form
                      className="inline-flex items-center gap-1.5"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const val = Number(customMinutes);
                        if (Number.isFinite(val) && val >= 1 && val <= 240) {
                          startTimer(val);
                          setCustomMinutes('');
                        }
                      }}
                    >
                      <input
                        type="number"
                        min={1}
                        max={240}
                        value={customMinutes}
                        onChange={(e) => setCustomMinutes(e.target.value)}
                        placeholder="Custom"
                        aria-label="Custom timer minutes"
                        className="w-20 min-h-[34px] px-2.5 rounded-lg bg-milk border border-walnut-line text-xs text-espresso placeholder:text-muted tabular-nums"
                      />
                      <button
                        type="submit"
                        disabled={!customMinutes}
                        className="min-h-[34px] px-3 rounded-lg bg-espresso-btn hover:bg-espresso-hover text-milk text-xs font-medium cursor-pointer disabled:opacity-45"
                      >
                        Start
                      </button>
                    </form>
                  </div>
                )}
                <p className="text-[11px] text-muted hidden sm:block">
                  Use Left / Right arrows to change steps, Space to pause the timer, Esc to exit.
                </p>
              </div>
            </div>

            {/* Step Dots Navigator */}
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {steps.map((_, idx) => {
                const active = idx === stepIndex;
                const done = idx < stepIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setStepIndex(idx)}
                    aria-label={`Go to step ${idx + 1}`}
                    aria-current={active ? 'step' : undefined}
                    className={`min-w-[32px] h-8 px-2 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      active
                        ? 'bg-espresso-btn text-milk'
                        : done
                          ? 'bg-sage-soft text-sage'
                          : 'bg-oat text-umber hover:bg-beige hover:text-espresso'
                    }`}
                  >
                    {done ? <Check className="w-3.5 h-3.5 mx-auto" strokeWidth={2.5} /> : idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Toggleable Ingredients Reference Panel */}
          {showIngredients && (
            <aside className="lg:col-span-5 bg-milk border-t lg:border-t-0 lg:border-l border-walnut-line p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="font-display text-lg font-semibold text-espresso">
                  Ingredients
                </h3>
                <span className="text-xs text-muted tabular-nums">
                  {recipe.ingredients.length} items
                </span>
              </div>
              <ul className="divide-y divide-walnut-line/70">
                {recipe.ingredients.map((ing, idx) => {
                  const checked = Boolean(checkedIngredients[idx]);
                  const amt = scaleAmount(ing.amount, factor);
                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() =>
                          setCheckedIngredients((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                        aria-pressed={checked}
                        className="w-full py-2.5 flex items-start gap-2.5 text-left cursor-pointer"
                      >
                        <span
                          className={`mt-0.5 w-4 h-4 shrink-0 rounded border flex items-center justify-center ${
                            checked ? 'bg-sage border-sage text-milk' : 'border-muted/50 bg-cream'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3" strokeWidth={2.5} />}
                        </span>
                        <span
                          className={`text-sm leading-snug ${
                            checked ? 'line-through text-muted' : 'text-espresso'
                          }`}
                        >
                          {(amt || ing.unit) && (
                            <span className="font-semibold tabular-nums mr-1">
                              {[amt, ing.unit].filter(Boolean).join(' ')}
                            </span>
                          )}
                          {ing.name}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </aside>
          )}
        </div>

        {/* Footer Controls */}
        <footer className="px-4 sm:px-7 py-4 bg-milk border-t border-walnut-line flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={isFirst}
            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-oat hover:bg-beige text-espresso text-sm font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          {isLast ? (
            <button
              type="button"
              onClick={onComplete}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-sage hover:opacity-92 text-milk text-sm font-medium transition-opacity cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Finish &amp; mark as made</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStepIndex((i) => Math.min(steps.length - 1, i + 1))}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-5 rounded-xl bg-espresso-btn hover:bg-espresso-hover text-milk text-sm font-medium transition-colors cursor-pointer"
            >
              <span>Next step</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </footer>
      </div>
    </div>,
    document.body
  );
}
