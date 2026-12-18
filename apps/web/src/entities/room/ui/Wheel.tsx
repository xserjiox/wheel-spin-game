import {
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useHoliday } from "@/shared/lib/holiday";
import { useI18n } from "@/shared/lib/i18n";
import { useModalLayer } from "@/shared/lib/modal-layer";
import { Confetti } from "@/shared/ui/confetti";
import { SantaHat } from "@/shared/ui/holiday";
import type { ActiveSpin, Option } from "../model/types";
import { getWheelColorIndexes } from "../model/wheel-colors";
import {
  getOptionIndexAtAngle,
  getOptionProbability,
  getWheelSegments,
} from "../model/wheel-weights";
import { SPIN_SOUND_STORAGE_KEY } from "../model/spin-sound";

const COLORS = [
  "#ff7957",
  "#826ff2",
  "#f7c84b",
  "#63b9e8",
  "#68c99c",
  "#ef8eae",
  "#d7ff44",
];

type OptionTooltip = {
  label: string;
  probability: string;
  left: number;
  top: number;
};

function playWheelClick(context: AudioContext): void {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;
  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(210, now);
  oscillator.frequency.exponentialRampToValueAtTime(115, now + 0.035);
  gain.gain.setValueAtTime(0.025, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.045);
}

function playWheelStop(context: AudioContext): void {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(330, now);
  oscillator.frequency.exponentialRampToValueAtTime(520, now + 0.14);
  gain.gain.setValueAtTime(0.04, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.21);
}

export function Wheel({
  options,
  activeSpin,
  canceledSpinId,
  canSpin,
  isHost,
  canControlSpin = isHost,
  connected,
  onSpin,
  resultFooter,
  onResultClose,
  controls,
}: {
  options: Option[];
  activeSpin: ActiveSpin | null;
  canceledSpinId?: string | null;
  canSpin: boolean;
  canControlSpin?: boolean;
  isHost: boolean;
  connected: boolean;
  onSpin: () => void;
  // Extra content under the result, such as a hint for the host.
  resultFooter?: ReactNode;
  // Fires only when a person closes the result, not when a new spin replaces it.
  onResultClose?: () => void;
  // More switches shown next to "Spin sound", such as the holiday snow.
  controls?: ReactNode;
}) {
  const { localeTag, t } = useI18n();
  const { active: festive } = useHoliday();
  // One decimal, like the host's chance controls, so every view shows the same number.
  const formatChance = (value: number) =>
    value.toLocaleString(localeTag, { maximumFractionDigits: 1 });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const centerRef = useRef<HTMLElement | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const handledSpin = useRef<string | null>(null);
  const revealedSpin = useRef<string | null>(null);
  const currentSpin = useRef<ActiveSpin | null>(null);
  const beginTimer = useRef<number | null>(null);
  const finishTimer = useRef<number | null>(null);
  const animationFrame = useRef<number | null>(null);
  const soundFrame = useRef<number | null>(null);
  const audioContext = useRef<AudioContext | null>(null);
  const syncCurrentSpin = useRef<() => void>(() => {});
  const [rotation, setRotation] = useState(0);
  const [transition, setTransition] = useState("none");
  const [winner, setWinner] = useState("");
  // The wheel a result was spun on stays in place until the result is closed, so the
  // pointer still shows the winner after a no-repeat round sets it aside.
  const [resultOptions, setResultOptions] = useState<Option[] | null>(null);
  const onResultCloseRef = useRef(onResultClose);
  const latestActiveSpin = useRef(activeSpin);
  useEffect(() => {
    onResultCloseRef.current = onResultClose;
    latestActiveSpin.current = activeSpin;
  });
  const closeResult = useCallback(() => {
    setWinner("");
    setResultOptions(null);
    onResultCloseRef.current?.();
  }, []);
  const isTopResultLayer = useModalLayer(Boolean(winner));
  const [optionTooltip, setOptionTooltip] = useState<OptionTooltip | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(() => {
    try {
      return window.localStorage.getItem(SPIN_SOUND_STORAGE_KEY) !== "off";
    } catch {
      return true;
    }
  });
  const setCenterRef = useCallback((element: HTMLElement | null) => {
    centerRef.current = element;
  }, []);
  const visibleOptions = activeSpin?.optionsSnapshot ?? resultOptions ?? options;
  const colorIndexes = useMemo(
    () => getWheelColorIndexes(visibleOptions),
    [visibleOptions],
  );
  // The empty-wheel label is drawn on the turning canvas, so it is turned back upright.
  const emptyLabelRotation = visibleOptions.length ? 0 : rotation;
  const emptyLabel = t("addOptions");
  const centerStatusLabel = !connected
    ? t("loadingCenter")
    : activeSpin
      ? t("spinningCenter")
      : canControlSpin
        ? null
        : t("hostSpins");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const draw = () =>
      drawWheel(canvas, {
        options: visibleOptions,
        colorIndexes,
        emptyLabel,
        emptyLabelRotation,
        layoutWidth: canvas.clientWidth,
        centerSize: centerRef.current?.offsetWidth ?? 0,
      });
    draw();
    const observer = new ResizeObserver(() => {
      draw();
    });
    observer.observe(canvas);
    if (centerRef.current) observer.observe(centerRef.current);
    document.fonts?.ready.then(() => draw());
    return () => observer.disconnect();
  }, [colorIndexes, emptyLabel, emptyLabelRotation, visibleOptions]);

  const showOptionTooltip = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const stage = stageRef.current;
    if (!stage || !visibleOptions.length || activeSpin) {
      setOptionTooltip(null);
      return;
    }
    if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) {
      setOptionTooltip(null);
      return;
    }

    const bounds = stage.getBoundingClientRect();
    const centerX = bounds.left + bounds.width / 2;
    const centerY = bounds.top + bounds.height / 2;
    const x = event.clientX - centerX;
    const y = event.clientY - centerY;
    const radius = Math.min(bounds.width, bounds.height) / 2;
    if (Math.hypot(x, y) > radius) {
      setOptionTooltip(null);
      return;
    }

    const renderedRotation =
      (readRenderedRotation(wrapRef.current, rotation) * Math.PI) / 180;
    const unrotatedAngle = Math.atan2(y, x) - renderedRotation;
    const angleFromTop =
      (((unrotatedAngle + Math.PI / 2) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const optionIndex = getOptionIndexAtAngle(visibleOptions, angleFromTop);
    const hoveredOption = visibleOptions[optionIndex];
    if (!hoveredOption) {
      setOptionTooltip(null);
      return;
    }
    const tooltipHalfWidth = Math.min(120, bounds.width / 2 - 12);
    const localX = event.clientX - bounds.left;
    const localY = event.clientY - bounds.top;

    setOptionTooltip({
      label: hoveredOption.label,
      probability: `${formatChance(getOptionProbability(hoveredOption, visibleOptions))}%`,
      left: Math.max(
        tooltipHalfWidth,
        Math.min(bounds.width - tooltipHalfWidth, localX),
      ),
      top: Math.max(64, Math.min(bounds.height - 12, localY - 12)),
    });
  };

  const ensureAudioContext = useCallback(() => {
    if (!soundEnabled || typeof window.AudioContext === "undefined") return null;
    audioContext.current ??= new window.AudioContext();
    if (audioContext.current.state === "suspended") {
      void audioContext.current.resume();
    }
    return audioContext.current;
  }, [soundEnabled]);

  // Browsers start sound only after the person has interacted with the page. Guests never
  // press the wheel, and the host may start it from the panel, so the first tap or key
  // anywhere prepares the sound that the switch already shows as on.
  useEffect(() => {
    if (!soundEnabled) return;
    const prepareSound = () => {
      ensureAudioContext();
    };
    window.addEventListener("pointerdown", prepareSound, { capture: true });
    window.addEventListener("keydown", prepareSound, { capture: true });
    return () => {
      window.removeEventListener("pointerdown", prepareSound, { capture: true });
      window.removeEventListener("keydown", prepareSound, { capture: true });
    };
  }, [ensureAudioContext, soundEnabled]);

  const handleSoundChange = (enabled: boolean) => {
    setSoundEnabled(enabled);
    try {
      window.localStorage.setItem(SPIN_SOUND_STORAGE_KEY, enabled ? "on" : "off");
    } catch {
      // Sound still works for this session when storage is unavailable.
    }
    if (enabled && typeof window.AudioContext !== "undefined") {
      audioContext.current ??= new window.AudioContext();
      void audioContext.current.resume();
    }
  };

  const clearSpinSchedule = useCallback(() => {
    if (beginTimer.current !== null) clearTimeout(beginTimer.current);
    if (finishTimer.current !== null) clearTimeout(finishTimer.current);
    if (animationFrame.current !== null) {
      cancelAnimationFrame(animationFrame.current);
    }
    beginTimer.current = null;
    finishTimer.current = null;
    animationFrame.current = null;
  }, []);

  const revealSpinResult = useCallback(
    (spin: ActiveSpin) => {
      clearSpinSchedule();
      setTransition("none");
      setRotation(spin.finalRotation);
      if (revealedSpin.current === spin.id) return;
      revealedSpin.current = spin.id;
      if (soundEnabled && audioContext.current?.state === "running") {
        playWheelStop(audioContext.current);
      }
      setResultOptions(spin.optionsSnapshot);
      setWinner(spin.winnerLabel);
    },
    [clearSpinSchedule, soundEnabled],
  );

  const synchronizeSpin = useCallback(
    (spin: ActiveSpin) => {
      clearSpinSchedule();
      const startAt = new Date(spin.startedAt).getTime();
      const endAt = startAt + spin.durationMs;
      const now = Date.now();

      if (now < startAt) {
        beginTimer.current = window.setTimeout(
          () => syncCurrentSpin.current(),
          startAt - now,
        );
        return;
      }

      const remaining = endAt - now;
      if (remaining <= 0) {
        revealSpinResult(spin);
        return;
      }

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setTransition(
        reduced ? "none" : `transform ${remaining}ms cubic-bezier(0.12, 0.72, 0.08, 1)`,
      );
      animationFrame.current = window.requestAnimationFrame(() => {
        animationFrame.current = null;
        const latestSpin = currentSpin.current;
        if (!latestSpin || latestSpin.id !== spin.id) return;

        const frameRemaining = endAt - Date.now();
        if (frameRemaining <= 0) {
          revealSpinResult(latestSpin);
          return;
        }

        setTransition(
          reduced
            ? "none"
            : `transform ${frameRemaining}ms cubic-bezier(0.12, 0.72, 0.08, 1)`,
        );
        setRotation(latestSpin.finalRotation);
        finishTimer.current = window.setTimeout(() => {
          const finishedSpin = currentSpin.current;
          if (finishedSpin?.id === spin.id) revealSpinResult(finishedSpin);
        }, frameRemaining + 40);
      });
    },
    [clearSpinSchedule, revealSpinResult],
  );

  syncCurrentSpin.current = () => {
    const spin = currentSpin.current;
    if (spin) synchronizeSpin(spin);
  };

  // Keyed by the spin id alone: a newer copy of the same spin in a later room state
  // must not restart it or clear its result.
  const activeSpinId = activeSpin?.id ?? null;
  useEffect(() => {
    const spin = latestActiveSpin.current;
    if (!spin || spin.id !== activeSpinId) return;
    if (handledSpin.current !== spin.id) {
      clearSpinSchedule();
      currentSpin.current = spin;
      handledSpin.current = spin.id;
      setWinner("");
      setResultOptions(null);
    }
    // Scheduling again is harmless, and needed when the wheel mounts during a spin:
    // React's strict mode runs effect cleanups once, which clears the first schedule.
    syncCurrentSpin.current();
  }, [activeSpinId, clearSpinSchedule]);

  useEffect(() => {
    if (!activeSpin || !soundEnabled) return;
    // A page that was already used (joined, clicked) may start sound without a new tap.
    const context =
      audioContext.current ??
      (navigator.userActivation?.hasBeenActive ? ensureAudioContext() : null);
    if (!context) return;
    const startAt = new Date(activeSpin.startedAt).getTime();
    const endAt = startAt + activeSpin.durationMs;
    let previousOptionIndex = -1;

    const monitor = () => {
      const now = Date.now();
      if (now >= startAt && now <= endAt && context.state === "running") {
        const renderedRotation = readRenderedRotation(wrapRef.current, rotation);
        const optionIndex = getOptionIndexAtAngle(
          activeSpin.optionsSnapshot,
          (-renderedRotation * Math.PI) / 180,
        );
        if (previousOptionIndex >= 0 && optionIndex !== previousOptionIndex) {
          playWheelClick(context);
        }
        previousOptionIndex = optionIndex;
      }
      if (now < endAt) soundFrame.current = window.requestAnimationFrame(monitor);
    };

    soundFrame.current = window.requestAnimationFrame(monitor);
    return () => {
      if (soundFrame.current !== null) cancelAnimationFrame(soundFrame.current);
      soundFrame.current = null;
    };
  }, [activeSpin, ensureAudioContext, rotation, soundEnabled]);

  useEffect(() => {
    if (!canceledSpinId || handledSpin.current !== canceledSpinId) return;
    clearSpinSchedule();
    currentSpin.current = null;
    handledSpin.current = null;
    setWinner("");
    setResultOptions(null);
    setRotation((current) => readRenderedRotation(wrapRef.current, current));
    setTransition("none");
  }, [canceledSpinId, clearSpinSchedule]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") syncCurrentSpin.current();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      clearSpinSchedule();
    };
  }, [clearSpinSchedule]);

  useEffect(
    () => () => {
      if (soundFrame.current !== null) cancelAnimationFrame(soundFrame.current);
      void audioContext.current?.close();
    },
    [],
  );

  useEffect(() => {
    if (!winner) return;

    const modal = modalRef.current;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const focusFrame = window.requestAnimationFrame(() =>
      closeButtonRef.current?.focus(),
    );
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isTopResultLayer()) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeResult();
        return;
      }

      if (event.key !== "Tab" || !modal) return;

      const focusableElements = Array.from(
        modal.querySelectorAll<HTMLElement>(
          'button:not([disabled]):not([tabindex="-1"]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      const firstElement = focusableElements[0];
      const lastElement = focusableElements.at(-1);
      if (!firstElement || !lastElement) return;

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === lastElement ||
          !modal.contains(document.activeElement))
      ) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
    };
  }, [closeResult, isTopResultLayer, winner]);

  return (
    <>
      <div className={`wheel-stage ${festive ? "is-festive" : ""}`} ref={stageRef}>
        <div className="pointer" aria-hidden="true" />
        {festive && <SantaHat spinning={Boolean(activeSpin)} />}
        <div
          ref={wrapRef}
          className="wheel-wrap"
          style={{ transform: `rotate(${rotation}deg)`, transition }}
        >
          <canvas
            ref={canvasRef}
            aria-label={t("wheelAria")}
            onPointerMove={showOptionTooltip}
            onPointerLeave={() => setOptionTooltip(null)}
          />
        </div>
        {optionTooltip && (
          <div
            className="wheel-option-tooltip"
            role="tooltip"
            style={{ left: optionTooltip.left, top: optionTooltip.top }}
          >
            <span>{optionTooltip.label}</span>
            <strong>{optionTooltip.probability}</strong>
          </div>
        )}
        {centerStatusLabel ? (
          <div
            ref={setCenterRef}
            className={`spin-center wheel-center-status ${activeSpin ? "spinning" : ""} ${!connected ? "reconnecting" : ""}`}
            role="status"
            aria-live="polite"
            aria-label={centerStatusLabel}
          >
            <span className="wheel-center-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M19 8a8 8 0 1 0 1 7" />
                <path d="M19 3v5h-5" />
              </svg>
            </span>
            <span>{centerStatusLabel}</span>
          </div>
        ) : (
          <button
            ref={setCenterRef}
            className="spin-center"
            type="button"
            aria-label={t("startSpin")}
            disabled={!canSpin}
            onClick={() => {
              ensureAudioContext();
              onSpin();
            }}
          >
            <span>{t("spinAction")}</span>
          </button>
        )}
      </div>
      <div className="wheel-toggles">
        <label className="wheel-sound-toggle">
          <input
            type="checkbox"
            checked={soundEnabled}
            onChange={(event) => handleSoundChange(event.target.checked)}
          />
          <span className="sound-toggle-track" aria-hidden="true">
            <span />
          </span>
          <span>{t("spinSound")}</span>
        </label>
        {controls}
      </div>
      {!isHost && visibleOptions.length > 0 && (
        <div className="wheel-public-weights" aria-label={t("slotProbabilities")}>
          {visibleOptions.map((option) => (
            <span key={option.id}>
              {/* Only the chance: the stored weight is an internal number whose scale changes. */}
              {`${option.label} · ${formatChance(
                getOptionProbability(option, visibleOptions),
              )}%`}
            </span>
          ))}
        </div>
      )}
      {winner && (
        <div
          ref={modalRef}
          className="result-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="result-title"
        >
          <button
            className="modal-backdrop"
            aria-hidden="true"
            tabIndex={-1}
            onClick={closeResult}
          />
          <Confetti variant={festive ? "holiday" : "classic"} />
          <div className="result-card">
            <button
              ref={closeButtonRef}
              className="modal-close"
              type="button"
              aria-label={t("closeResult")}
              onClick={closeResult}
            >
              ×
            </button>
            <p className="eyebrow">{t("wheelPicked")}</p>
            <div className="result-spark" aria-hidden="true">
              ✦
            </div>
            <h2 id="result-title">{t("winner")}</h2>
            <p className="result-name">{winner}</p>
            <button className="secondary-button" onClick={closeResult}>
              {t("returnRoom")}
            </button>
            {resultFooter && <div className="result-footer">{resultFooter}</div>}
          </div>
        </div>
      )}
    </>
  );
}

function readRenderedRotation(element: HTMLElement | null, fallback: number): number {
  if (!element) return fallback % 360;
  const transform = window.getComputedStyle(element).transform;
  const match = transform.match(/^matrix(?:3d)?\(([^)]+)\)$/);
  if (!match) return fallback % 360;
  const values = match[1].split(",").map(Number);
  const a = values[0];
  const b = values[1];
  if (!Number.isFinite(a) || !Number.isFinite(b)) return fallback % 360;
  return (Math.atan2(b, a) * 180) / Math.PI;
}

function drawWheel(
  canvas: HTMLCanvasElement,
  {
    options,
    colorIndexes,
    emptyLabel,
    emptyLabelRotation,
    layoutWidth,
    centerSize,
  }: {
    options: Option[];
    colorIndexes: ReadonlyMap<string, number>;
    emptyLabel: string;
    emptyLabelRotation: number;
    layoutWidth: number;
    centerSize: number;
  },
): void {
  const size = Math.max(260, Math.round(layoutWidth || canvas.clientWidth || 570));
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const pixelSize = Math.round(size * ratio);
  if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
    canvas.width = pixelSize;
    canvas.height = pixelSize;
  }
  const context = canvas.getContext("2d");
  if (!context) return;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, size, size);
  const center = size / 2;
  const radius = center;

  if (!options.length) {
    context.beginPath();
    context.arc(center, center, radius, 0, Math.PI * 2);
    context.fillStyle = "#e5e1d8";
    context.fill();
    context.fillStyle = "#767970";
    context.font = `700 ${Math.max(13, size * 0.032)}px Manrope, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.save();
    context.translate(center, center);
    context.rotate((-emptyLabelRotation * Math.PI) / 180);
    context.fillText(emptyLabel, 0, -radius * 0.27);
    context.restore();
    return;
  }

  const outerLabelRadius = radius * 0.83;
  const fallbackCenterSize = size <= 470 ? 86 : 108;
  const centerRadius = (centerSize || fallbackCenterSize) / 2;
  const centerGap = Math.max(8, Math.min(12, size * 0.02));
  const maxLabelWidth = Math.max(24, outerLabelRadius - centerRadius - centerGap);
  getWheelSegments(options).forEach(({ option, index, start, end, arc }) => {
    context.beginPath();
    if (arc >= Math.PI * 2 - 1e-9) {
      // A single slot is a whole circle: a wedge outline would add a line to the centre.
      context.arc(center, center, radius, 0, Math.PI * 2);
    } else {
      context.moveTo(center, center);
      context.arc(center, center, radius, start, end);
      context.closePath();
    }
    context.fillStyle = COLORS[colorIndexes.get(option.id) ?? index % COLORS.length];
    context.fill();
    context.strokeStyle = "#1d211b";
    context.lineWidth = Math.max(1, size * 0.003);
    context.stroke();

    if (arc * outerLabelRadius < 18) return;

    const angle = start + arc / 2;
    const normalizedAngle = (angle + Math.PI * 2) % (Math.PI * 2);
    const flipLabel =
      normalizedAngle > Math.PI / 2 && normalizedAngle < (Math.PI * 3) / 2;
    const preferredFontSize = Math.max(
      8,
      Math.min(15, size * 0.035, arc * radius * 0.19),
    );
    const labelCharacters = Array.from(option.label);
    const maxLength = options.length > 12 ? 12 : 20;
    const shortenedLabel =
      labelCharacters.length > maxLength
        ? `${labelCharacters
            .slice(0, maxLength - 1)
            .join("")
            .trimEnd()}…`
        : option.label;
    context.save();
    context.translate(center, center);
    context.rotate(angle + (flipLabel ? Math.PI : 0));
    context.textAlign = flipLabel ? "left" : "right";
    context.textBaseline = "middle";
    context.fillStyle = "#1d211b";
    const fittedLabel = fitWheelLabel(
      context,
      shortenedLabel,
      preferredFontSize,
      maxLabelWidth,
    );
    context.font = wheelLabelFont(fittedLabel.fontSize);
    context.fillText(fittedLabel.text, (flipLabel ? -1 : 1) * outerLabelRadius, 0);
    context.restore();
  });
}

function fitWheelLabel(
  context: CanvasRenderingContext2D,
  label: string,
  preferredFontSize: number,
  maxWidth: number,
): { text: string; fontSize: number } {
  let fontSize = preferredFontSize;
  context.font = wheelLabelFont(fontSize);

  while (fontSize > 8 && context.measureText(label).width > maxWidth) {
    fontSize = Math.max(8, fontSize - 0.5);
    context.font = wheelLabelFont(fontSize);
  }

  if (context.measureText(label).width <= maxWidth) {
    return { text: label, fontSize };
  }

  const characters = Array.from(label);
  const ellipsis = "…";
  while (characters.length > 1) {
    characters.pop();
    const candidate = `${characters.join("").trimEnd()}${ellipsis}`;
    if (context.measureText(candidate).width <= maxWidth) {
      return { text: candidate, fontSize };
    }
  }

  return { text: ellipsis, fontSize };
}

function wheelLabelFont(size: number): string {
  return `800 ${size}px Manrope, sans-serif`;
}
