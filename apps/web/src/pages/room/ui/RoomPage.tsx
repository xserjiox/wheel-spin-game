import {
  type CSSProperties,
  type FormEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  type Ack,
  areChancesEven,
  getOptionChanceMaximum,
  getOptionProbability,
  getWheelColorIndexes,
  type HomeNotice,
  MIN_OPTION_CHANCE,
  type Option,
  type RoomState,
  useRoom,
  Wheel,
} from "@/entities/room";
import { type CustomizeQuickSet, trackAnalyticsEvent } from "@/shared/lib/analytics";
import { readSavedRooms, removeSavedRoom, saveRoom } from "@/entities/saved-room";
import { LanguageSwitcher } from "@/features/change-language";
import { isValidSpinDuration, SpinControls } from "@/features/control-spin";
import { CreateOwnWheelLink } from "@/features/create-own-wheel";
import {
  CustomizeWheelStep,
  type CustomizeWheelResult,
} from "@/features/customize-wheel";
import {
  ComingSoonFeatures,
  feedbackCardAfterResult,
  FeatureInterestButton,
  MissingFeatureSurvey,
} from "@/features/feature-interest";
import {
  type InviteCustomizeStep,
  type InviteDialogVariant,
  InviteRoomDialog,
  type InviteShareMethod,
} from "@/features/invite-room";
import {
  ParticipantsPanel,
  RemovedFromRoomScreen,
} from "@/features/manage-participants";
import { MyProposals } from "@/features/manage-proposals";
import { SaveRoomPrompt } from "@/features/manage-saved-rooms";
import { SaveWheelTemplate } from "@/features/manage-wheel-templates";
import { ShareRoomButton } from "@/features/share-room";
import { SupportProject } from "@/features/support-project";
import { SnowSwitch } from "@/features/toggle-snow";
import { useI18n } from "@/shared/lib/i18n";
import { isBlankText } from "@/shared/lib/text";
import { Brand } from "@/shared/ui/brand";
import { HolidayGarland } from "@/shared/ui/holiday";
import { EditableRoomTitle } from "./EditableRoomTitle";
import { roomDocumentTitle } from "./room-document-title";
import { RoomSettings } from "./RoomSettings";

type Tab = "options" | "proposals" | "participants" | "history" | "settings";

// Russian and Ukrainian use a separate form for 2–4 (and 22–24…): «2 участника».
function participantCountKey(
  count: number,
  localeTag: string,
): "participant" | "participantsFew" | "participants" {
  const form = new Intl.PluralRules(localeTag).select(count);
  if (form === "one") return "participant";
  return form === "few" ? "participantsFew" : "participants";
}

export function RoomPage({
  code,
  initialState,
  showInvite = false,
  customizeWheel = true,
  onInviteClosed,
  onExit,
}: {
  code: string;
  initialState: RoomState;
  showInvite?: boolean;
  customizeWheel?: boolean;
  onInviteClosed?: () => void;
  onExit: (notice?: HomeNotice) => void;
}) {
  const { localeTag, t } = useI18n();
  const { state, connected, error, clearError, canceledSpinId, exitReason, command } =
    useRoom(code, initialState);
  const [tab, setTab] = useState<Tab>("options");
  // The room keeps the host's spin time, so a reload, another tab or a leader uses the same one.
  const [duration, setDuration] = useState(() =>
    String(initialState.spinDurationMs / 1_000),
  );
  const durationTimer = useRef<number | null>(null);
  // A typed time not yet sent; it is sent on leaving or reloading so the choice is not lost.
  const pendingDuration = useRef<number | null>(null);
  const notifiedCancel = useRef<string | null>(null);
  const [notice, setNotice] = useState("");
  const [isSaved, setIsSaved] = useState(() =>
    readSavedRooms(window.localStorage).some((room) => room.code === code),
  );
  const [savePromptDismissed, setSavePromptDismissed] = useState(false);
  // Results this person closed during this visit. The save prompt waits for the first one:
  // by then the room proved useful. The support card waits for the third.
  const [closedResults, setClosedResults] = useState(0);
  const [supportOpen, setSupportOpen] = useState(false);
  const supportOffered = useRef(false);
  const closeSupport = useCallback(() => setSupportOpen(false), []);
  // The "Make the wheel yours" step reports once how it ended: applied, skipped or closed.
  const customizeReported = useRef(false);
  const [inviteVariant, setInviteVariant] = useState<InviteDialogVariant | null>(() =>
    showInvite && initialState.role === "HOST" ? "created" : null,
  );
  const [surveyOpen, setSurveyOpen] = useState(false);
  const surveyOffered = useRef(false);
  const closeSurvey = useCallback(() => setSurveyOpen(false), []);
  const isHost = state.role === "HOST";
  const guestCount = state.participants.filter(
    (participant) => participant.role === "GUEST",
  ).length;
  const customizeShown = inviteVariant === "created" && customizeWheel;
  const closeInvite = useCallback(() => {
    if (customizeShown && !customizeReported.current) {
      customizeReported.current = true;
      trackAnalyticsEvent("customize_step", { action: "close", quick_set: "none" });
    }
    if (inviteVariant === "created") onInviteClosed?.();
    setInviteVariant(null);
  }, [customizeShown, inviteVariant, onInviteClosed]);
  const isSpinning = state.status === "SPINNING";
  const availableOptions = useMemo(
    () => state.options.filter((option) => !option.excluded),
    [state.options],
  );
  const durationIsValid = isValidSpinDuration(duration);
  // In no-repeat mode the wheel can run out of choices while the list still has them.
  const roundFinished = state.options.length >= 2 && availableOptions.length < 2;

  useEffect(() => {
    setDuration(String(state.spinDurationMs / 1_000));
  }, [state.spinDurationMs]);
  const flushDuration = useCallback(() => {
    if (durationTimer.current !== null) window.clearTimeout(durationTimer.current);
    durationTimer.current = null;
    const durationMs = pendingDuration.current;
    pendingDuration.current = null;
    if (durationMs !== null) void command("room.updateSpinDuration", { durationMs });
  }, [command]);
  // The socket closes when the room unmounts, so the last typed time goes out before that:
  // when the page is hidden for a reload or a closed tab, and when the logo is pressed.
  useEffect(() => {
    window.addEventListener("pagehide", flushDuration);
    return () => {
      window.removeEventListener("pagehide", flushDuration);
      if (durationTimer.current !== null) window.clearTimeout(durationTimer.current);
    };
  }, [flushDuration]);
  // Guests see the wheel stop at once, so they are told the host called the spin off.
  useEffect(() => {
    if (!canceledSpinId || isHost || notifiedCancel.current === canceledSpinId) return;
    notifiedCancel.current = canceledSpinId;
    setNotice(t("spinCanceledNotice"));
  }, [canceledSpinId, isHost, t]);
  useEffect(() => {
    if (isSaved) saveRoom(window.localStorage, state);
  }, [isSaved, state.code, state.expiresAt, state.role, state.title]);
  useEffect(() => {
    if (exitReason) removeSavedRoom(window.localStorage, code);
  }, [code, exitReason]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 2_500);
    return () => clearTimeout(timer);
  }, [notice]);
  // An error stays a little longer than a notice, but does not cover the room for good.
  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(clearError, 6_000);
    return () => clearTimeout(timer);
  }, [clearError, error]);
  // The tab shows the room's own title, the same one the server puts in a shared link.
  useEffect(() => {
    document.title = roomDocumentTitle(state.title);
    return () => {
      document.title = t("metaTitle");
    };
  }, [state.title, t]);

  const statusText = useMemo(() => {
    if (!connected) return t("reconnecting");
    if (isSpinning) return t("wheelSpinning");
    if (availableOptions.length < 2) {
      if (!isHost) return roundFinished ? t("waitingNewRound") : t("waitingHost");
      return roundFinished ? t("errorNeedAvailableOptions") : t("addTwo");
    }
    if (!state.canSpin) return t("waitingHost");
    // The spin button is off until the custom time is valid, so the status says why.
    return durationIsValid ? t("ready") : t("durationRange");
  }, [
    availableOptions.length,
    connected,
    durationIsValid,
    isHost,
    isSpinning,
    roundFinished,
    state.canSpin,
    t,
  ]);

  if (exitReason) {
    return <RemovedFromRoomScreen reason={exitReason} onHome={() => onExit()} />;
  }

  const run = async () => {
    if (!durationIsValid) return;
    const result = await command("spin.start", {
      requestId: crypto.randomUUID(),
      // A leader spins for the time the host chose; the server keeps it for the room.
      ...(isHost ? { durationMs: Number(duration) * 1_000 } : {}),
    });
    if (result.ok) trackAnalyticsEvent("spin_start");
  };

  const changeDuration = (
    nextDuration: string,
    { immediate = false }: { immediate?: boolean } = {},
  ) => {
    setDuration(nextDuration);
    if (durationTimer.current !== null) window.clearTimeout(durationTimer.current);
    durationTimer.current = null;
    pendingDuration.current = null;
    if (!isHost || !isValidSpinDuration(nextDuration)) return;
    const durationMs = Number(nextDuration) * 1_000;
    if (durationMs === state.spinDurationMs) return;
    pendingDuration.current = durationMs;
    if (immediate) {
      flushDuration();
      return;
    }
    // Typing 120 passes through 1 and 12; only the time the host stops at is saved.
    durationTimer.current = window.setTimeout(flushDuration, 400);
  };

  const cancelSpin = async () => {
    await command("spin.cancel", {});
  };

  const updateSelectionMode = async (selectionMode: RoomState["selectionMode"]) => {
    const result = await command("room.updateSelectionMode", { selectionMode });
    if (result.ok && selectionMode === "ELIMINATION") {
      trackAnalyticsEvent("elimination_enable");
    }
  };

  const resetRound = async () => {
    const result = await command("round.reset", {});
    if (result.ok) trackAnalyticsEvent("round_reset");
  };

  // After each closed result: the save prompt (first result), then once per device the host's
  // survey or, for hosts and guests, the support card. Never two cards at once.
  const closeResult = () => {
    const closed = closedResults + 1;
    setClosedResults(closed);
    const card = feedbackCardAfterResult(window.localStorage, {
      isHost,
      spins: state.history.length,
      closedResults: closed,
      surveyOffered: surveyOffered.current,
      surveyVisible: surveyOpen,
      supportOffered: supportOffered.current,
    });
    if (card === "survey") {
      surveyOffered.current = true;
      setSurveyOpen(true);
    } else if (card === "support") {
      supportOffered.current = true;
      setSupportOpen(true);
      trackAnalyticsEvent("support_view", {
        role: isHost ? "host" : "guest",
        placement: "after_spin",
      });
    }
  };

  const trackInviteShared = (method: InviteShareMethod) => {
    trackAnalyticsEvent("share_room", { role: isHost ? "host" : "guest", method });
  };

  const trackInviteShareFailed = () => {
    trackAnalyticsEvent("share_room_failed", {
      role: isHost ? "host" : "guest",
      method: "copy_link",
    });
  };

  const applyCustomOptions = async (
    labels: string[],
    noRepeats: boolean,
  ): Promise<CustomizeWheelResult> => {
    const result = await command("options.replace", { labels });
    if (!result.ok) return result;
    if (noRepeats && state.selectionMode !== "ELIMINATION") {
      await updateSelectionMode("ELIMINATION");
    }
    return { ok: true };
  };

  // Only the dialog that opens right after creation starts with tailoring the wheel.
  const reportCustomizeStep = (
    action: "apply" | "skip",
    quickSet: CustomizeQuickSet,
  ) => {
    if (customizeReported.current) return;
    customizeReported.current = true;
    trackAnalyticsEvent("customize_step", { action, quick_set: quickSet });
  };

  const customizeStep: InviteCustomizeStep | undefined = customizeShown
    ? ({ next, titleId }) => (
        <CustomizeWheelStep
          titleId={titleId}
          onApply={async (labels, noRepeats, quickSet) => {
            const result = await applyCustomOptions(labels, noRepeats);
            if (result.ok) {
              reportCustomizeStep("apply", quickSet);
              next();
            }
            return result;
          }}
          onSkip={(quickSet) => {
            reportCustomizeStep("skip", quickSet);
            next();
          }}
        />
      )
    : undefined;

  return (
    <main className="room-shell">
      <header className="room-topbar">
        <Brand
          onClick={() => {
            flushDuration();
            onExit();
          }}
        />
        <div className="room-summary">
          <span className={`connection-dot ${connected ? "online" : ""}`} />
          <span className="participant-count">
            {t(participantCountKey(state.participantCount, localeTag), {
              count: state.participantCount,
            })}
          </span>
          <span className="room-code-pill">
            <span>{t("room")}</span>
            <strong>{state.code}</strong>
          </span>
        </div>
        <div className="room-actions">
          <LanguageSwitcher />
          <span className="identity-pill">
            <span className="identity-name" title={state.displayName}>
              {state.displayName}
            </span>
            {(isHost || state.canSpin) && (
              <b>{isHost ? t("hostBadge") : t("spinnerBadge")}</b>
            )}
          </span>
          <ShareRoomButton onOpen={() => setInviteVariant("share")} />
        </div>
        <HolidayGarland />
      </header>

      {(notice || error) && (
        <div className={`toast ${error ? "error" : ""}`} role="status">
          <span>{error || notice}</span>
          {error && <button onClick={clearError}>×</button>}
        </div>
      )}

      {inviteVariant && (
        <InviteRoomDialog
          code={state.code}
          title={state.title}
          variant={inviteVariant}
          guestCount={guestCount}
          onClose={closeInvite}
          onShared={trackInviteShared}
          onShareFailed={trackInviteShareFailed}
          customizeStep={customizeStep}
        />
      )}

      {!isSaved && !savePromptDismissed && closedResults > 0 && (
        <SaveRoomPrompt
          onSave={() => {
            saveRoom(window.localStorage, state);
            setIsSaved(true);
            setNotice(t("roomSaved"));
            trackAnalyticsEvent("room_save", { role: isHost ? "host" : "guest" });
          }}
          onDismiss={() => setSavePromptDismissed(true)}
        />
      )}

      <section className="room-workspace">
        <section className="wheel-section">
          <div className="section-heading room-heading">
            <p className="eyebrow">{isHost ? t("hostControls") : t("sharedWheel")}</p>
            {isHost ? (
              <EditableRoomTitle
                value={state.title}
                label={t("titleLabel")}
                editLabel={t("editTitle")}
                onSave={(title) => command("room.updateTitle", { title })}
              />
            ) : (
              <h1>{state.title}</h1>
            )}
            <p>{isHost ? t("hostLead") : t("guestLead")}</p>
          </div>

          <Wheel
            options={availableOptions}
            activeSpin={state.activeSpin}
            canceledSpinId={canceledSpinId}
            canSpin={
              state.canSpin &&
              connected &&
              !isSpinning &&
              availableOptions.length >= 2 &&
              durationIsValid
            }
            canControlSpin={state.canSpin}
            isHost={isHost}
            connected={connected}
            onSpin={run}
            resultFooter={
              isHost ? (
                <FeatureInterestButton feature="split_teams" placement="after_spin" />
              ) : (
                <CreateOwnWheelLink />
              )
            }
            onResultClose={closeResult}
            controls={<SnowSwitch />}
          />

          {state.selectionMode === "ELIMINATION" && (
            <div className="available-summary" aria-live="polite">
              <span aria-hidden="true">↻</span>
              {t("availableChoices", {
                available: availableOptions.length,
                total: state.options.length,
              })}
            </div>
          )}

          <div
            className={`spin-status ${isSpinning ? "spinning" : ""}`}
            aria-live="polite"
          >
            <span className="status-dot" aria-hidden="true" />
            <span>{statusText}</span>
          </div>

          {isHost && guestCount === 0 && (
            <div className="waiting-guests">
              <span className="status-dot" aria-hidden="true" />
              <span className="waiting-guests-text">
                <strong>{t("waitingGuestsTitle")}</strong>
                <span>{t("waitingGuestsCopy")}</span>
              </span>
              <button
                className="secondary-button waiting-guests-button"
                type="button"
                onClick={() => setInviteVariant("share")}
              >
                {t("inviteAction")}
              </button>
            </div>
          )}

          <SaveWheelTemplate
            title={state.title}
            options={state.options.map((option) => option.label)}
            selectionMode={state.selectionMode}
            onStatus={setNotice}
          />

          {surveyOpen && <MissingFeatureSurvey onClose={closeSurvey} />}
          {supportOpen && (
            <SupportProject
              role={isHost ? "host" : "guest"}
              placement="after_spin"
              onClose={closeSupport}
            />
          )}
        </section>

        <aside className="control-panel room-panel">
          <nav className="panel-tabs" aria-label={t("roomSections")}>
            <TabButton active={tab === "options"} onClick={() => setTab("options")}>
              {isHost ? t("slots") : t("propose")}
            </TabButton>
            {isHost && (
              <TabButton
                active={tab === "proposals"}
                onClick={() => setTab("proposals")}
              >
                {t("ideas")}{" "}
                {state.proposals.length > 0 && <i>{state.proposals.length}</i>}
              </TabButton>
            )}
            <TabButton
              active={tab === "participants"}
              onClick={() => setTab("participants")}
            >
              {t("people")}
            </TabButton>
            <TabButton active={tab === "history"} onClick={() => setTab("history")}>
              {t("history")}
            </TabButton>
            <TabButton active={tab === "settings"} onClick={() => setTab("settings")}>
              {t("settings")}
            </TabButton>
          </nav>

          {tab === "options" &&
            (isHost ? (
              <HostOptions
                state={state}
                disabled={isSpinning}
                connected={connected}
                duration={duration}
                setDuration={changeDuration}
                add={(label) => command("option.add", { label })}
                updateChance={(optionId, chance) =>
                  command("option.updateChance", { optionId, chance })
                }
                resetChance={(optionId) => command("option.resetChance", { optionId })}
                unlockChance={(optionId) =>
                  command("option.unlockChance", { optionId })
                }
                equalizeChances={() => command("options.equalize", {})}
                remove={(optionId) => command("option.remove", { optionId })}
                restore={(optionId) => command("option.restore", { optionId })}
                updateSelectionMode={updateSelectionMode}
                resetRound={resetRound}
                spin={run}
                cancelSpin={cancelSpin}
              />
            ) : (
              <GuestProposal
                connected={connected}
                proposals={state.myProposals}
                submit={(label) => command("proposal.create", { label })}
                update={(proposalId, label) =>
                  command("proposal.update", { proposalId, label })
                }
                remove={(proposalId) => command("proposal.remove", { proposalId })}
              />
            ))}

          {tab === "proposals" && isHost && (
            <ProposalList
              proposals={state.proposals}
              disabled={isSpinning}
              review={(proposalId, decision) =>
                command("proposal.review", { proposalId, decision })
              }
            />
          )}

          {tab === "participants" && (
            <ParticipantsPanel
              participants={state.participants}
              isHost={isHost}
              connected={connected}
              onKick={(participantId) => command("participant.kick", { participantId })}
              onSetSpinPermission={(participantId, canSpin) =>
                command("participant.spinPermission", {
                  participantId,
                  canSpin,
                })
              }
            />
          )}

          {tab === "history" && (
            <History
              state={state}
              footer={
                isHost && state.history.length > 0 ? (
                  <FeatureInterestButton feature="saved_group" placement="history" />
                ) : null
              }
            />
          )}

          {tab === "settings" && (
            <RoomSettings
              code={state.code}
              isHost={isHost}
              hasPassword={state.hasPassword}
              disabled={isSpinning}
              update={(password) => command("room.updatePassword", { password })}
              onExit={onExit}
            />
          )}
          {tab === "settings" && isHost && (
            <section className="panel-content coming-soon-panel">
              <ComingSoonFeatures
                features={["wheel_themes", "permanent_room", "projector_mode", "pro"]}
                placement="settings"
              />
            </section>
          )}
          {tab === "settings" && isHost && (
            <section className="panel-content support-panel">
              <SupportProject role="host" placement="settings" />
            </section>
          )}
        </aside>
      </section>
    </main>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button className={active ? "active" : ""} type="button" onClick={onClick}>
      {children}
    </button>
  );
}

function HostOptions({
  state,
  disabled,
  connected,
  duration,
  setDuration,
  add,
  updateChance,
  resetChance,
  unlockChance,
  equalizeChances,
  remove,
  restore,
  updateSelectionMode,
  resetRound,
  spin,
  cancelSpin,
}: {
  state: RoomState;
  disabled: boolean;
  connected: boolean;
  duration: string;
  setDuration: (duration: string, options?: { immediate?: boolean }) => void;
  add: (label: string) => Promise<unknown>;
  updateChance: (id: string, chance: number) => Promise<unknown>;
  resetChance: (id: string) => Promise<unknown>;
  unlockChance: (id: string) => Promise<unknown>;
  equalizeChances: () => Promise<unknown>;
  remove: (id: string) => Promise<unknown>;
  restore: (id: string) => Promise<unknown>;
  updateSelectionMode: (mode: RoomState["selectionMode"]) => Promise<void>;
  resetRound: () => Promise<void>;
  spin: () => Promise<void>;
  cancelSpin: () => Promise<void>;
}) {
  const { t } = useI18n();
  const [label, setLabel] = useState("");
  const [blankLabel, setBlankLabel] = useState(false);
  const availableOptions = state.options.filter((option) => !option.excluded);
  const excludedCount = state.options.length - availableOptions.length;
  // The same colours as the wheel; a slot set aside keeps the colour of its place.
  const wheelColors = getWheelColorIndexes(availableOptions);
  const colorOf = (option: Option) => wheelColors.get(option.id) ?? option.position % 7;
  // Set-aside slots count too, so a restored slot comes back with an equal share.
  // A visible lock alone is worth clearing as well, so the next edit spreads evenly again.
  const chancesAreEqual =
    areChancesEven(state.options) &&
    !availableOptions.some((option) => option.chanceLocked);
  const chanceOf = (option: Option) =>
    option.excluded ? 0 : getOptionProbability(option, availableOptions);
  // One string per state, so the effect below runs only when a shown chance moves.
  const chanceSignature = state.options
    .map((option) => `${option.id}:${chanceOf(option).toFixed(1)}`)
    .join("|");
  const previousChancesRef = useRef<Map<string, number> | null>(null);
  // The slot the host just edited is not highlighted: they already look at it.
  const editedOptionIdRef = useRef<string | null>(null);
  const [changedChanceIds, setChangedChanceIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );

  // Briefly marks the rows whose chance moved because another slot changed, so the
  // redistribution is visible where it happens.
  useEffect(() => {
    const current = new Map(
      chanceSignature
        .split("|")
        .filter(Boolean)
        .map((entry) => {
          const [id, value] = entry.split(":");
          return [id, Number(value)] as const;
        }),
    );
    const previous = previousChancesRef.current;
    previousChancesRef.current = current;
    if (!previous) return;
    // A spin in no-repeat mode, a restore or a new round moves every chance at once;
    // that is not a redistribution worth pointing at.
    const roundChanged = [...current].some(
      ([id, value]) => previous.has(id) && (previous.get(id) === 0) !== (value === 0),
    );
    const edited = editedOptionIdRef.current;
    const changed = new Set(
      roundChanged
        ? []
        : [...current]
            .filter(([id, value]) => {
              const before = previous.get(id) ?? 0;
              return id !== edited && before > 0 && value > 0 && before !== value;
            })
            .map(([id]) => id),
    );
    setChangedChanceIds(changed);
    if (changed.size === 0) return;
    const timer = window.setTimeout(() => setChangedChanceIds(new Set()), 1600);
    return () => window.clearTimeout(timer);
  }, [chanceSignature]);

  // The room state of an edit arrives before its reply, so the mark lasts until then.
  const markEdited = async (id: string, send: () => Promise<unknown>) => {
    editedOptionIdRef.current = id;
    try {
      return await send();
    } finally {
      if (editedOptionIdRef.current === id) editedOptionIdRef.current = null;
    }
  };
  const editChance = (id: string, chance: number) =>
    markEdited(id, () => updateChance(id, chance));
  const resetOptionChance = (id: string) => markEdited(id, () => resetChance(id));
  const choiceCountLabel =
    state.selectionMode === "ELIMINATION"
      ? t("availableChoices", {
          available: availableOptions.length,
          total: state.options.length,
        })
      : t("slotCount", { count: state.options.length });
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    // Spaces alone are not a slot; say so instead of ignoring the click.
    if (isBlankText(label)) {
      setBlankLabel(label.length > 0);
      return;
    }
    const result = await add(label);
    if ((result as { ok?: boolean }).ok) setLabel("");
  };
  return (
    <section className="panel-content">
      <div className="panel-title-row">
        <div>
          <p className="step-label">{t("wheelLabel")}</p>
          <h2>{t("choices")}</h2>
        </div>
        <span
          className="count-badge"
          aria-label={choiceCountLabel}
          title={choiceCountLabel}
        >
          {state.selectionMode === "ELIMINATION"
            ? `${availableOptions.length}/${state.options.length}`
            : state.options.length}
        </span>
      </div>
      <div className="selection-mode-control">
        <div className="selection-mode-heading">
          <strong>{t("selectionMode")}</strong>
          <span>
            {state.selectionMode === "ELIMINATION"
              ? t("noRepeatsDescription")
              : t("repeatsDescription")}
          </span>
        </div>
        <div
          className="selection-mode-buttons"
          role="group"
          aria-label={t("selectionMode")}
        >
          <button
            className={state.selectionMode === "REPEAT" ? "active" : ""}
            type="button"
            disabled={disabled || !connected}
            aria-pressed={state.selectionMode === "REPEAT"}
            onClick={() => {
              if (state.selectionMode !== "REPEAT") {
                void updateSelectionMode("REPEAT");
              }
            }}
          >
            {t("repeatsShort")}
          </button>
          <button
            className={state.selectionMode === "ELIMINATION" ? "active" : ""}
            type="button"
            disabled={disabled || !connected}
            aria-pressed={state.selectionMode === "ELIMINATION"}
            onClick={() => {
              if (state.selectionMode !== "ELIMINATION") {
                void updateSelectionMode("ELIMINATION");
              }
            }}
          >
            {t("noRepeatsShort")}
          </button>
        </div>
        {state.selectionMode === "ELIMINATION" && excludedCount > 0 && (
          <button
            className="round-reset-button"
            type="button"
            disabled={disabled || !connected}
            onClick={() => void resetRound()}
          >
            <span aria-hidden="true">↺</span>
            {t("startNewRound")}
          </button>
        )}
      </div>
      <form className="add-form" onSubmit={submit}>
        <input
          value={label}
          onChange={(event) => {
            setLabel(event.target.value);
            setBlankLabel(false);
          }}
          maxLength={80}
          placeholder={t("optionExample")}
          disabled={disabled}
          aria-label={t("newSlot")}
          aria-invalid={blankLabel || undefined}
        />
        <button className="add-button" disabled={disabled} aria-label={t("addSlot")}>
          +
        </button>
      </form>
      {blankLabel && (
        <p className="form-error" role="alert">
          {t("errorBlankField")}
        </p>
      )}
      <p className="weight-chance-hint">
        <span aria-hidden="true">i</span>
        {t("weightChanceHint")}
      </p>
      {state.options.length >= 2 && (
        <button
          className="equalize-chances-button"
          type="button"
          disabled={disabled || !connected || chancesAreEqual}
          onClick={() => void equalizeChances()}
        >
          <span aria-hidden="true">=</span>
          {t("equalizeAllChances")}
        </button>
      )}
      <div className="options-list">
        {state.options.map((option) => {
          const chance = chanceOf(option);
          const rowClasses = [
            "option-row",
            option.excluded ? "excluded" : "",
            changedChanceIds.has(option.id) ? "chance-changed" : "",
          ];

          return (
            <div className={rowClasses.filter(Boolean).join(" ")} key={option.id}>
              <span className={`option-color color-${colorOf(option)}`} />
              <div className="option-main">
                <div className="option-heading">
                  <span className="option-name">{option.label}</span>
                </div>
                <OptionChanceControl
                  option={option}
                  chance={chance}
                  maxChance={getOptionChanceMaximum(availableOptions)}
                  equalChance={
                    availableOptions.length > 0 ? 100 / availableOptions.length : 100
                  }
                  disabled={disabled || !connected || availableOptions.length < 2}
                  updateChance={editChance}
                  resetChance={resetOptionChance}
                  unlockChance={unlockChance}
                />
              </div>
              <div className="option-actions">
                {option.excluded && (
                  <button
                    className="restore-option"
                    type="button"
                    disabled={disabled || !connected}
                    onClick={() => void restore(option.id)}
                    aria-label={t("restoreNamed", { name: option.label })}
                    title={t("restoreChoice")}
                  >
                    ↺
                  </button>
                )}
                <button
                  className="remove-option"
                  type="button"
                  disabled={disabled}
                  onClick={() => void remove(option.id)}
                  aria-label={t("removeNamed", { name: option.label })}
                  title={t("removeNamed", { name: option.label })}
                >
                  ×
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {availableOptions.length < 2 && (
        <p className="probability">
          {state.options.length >= 2 ? t("errorNeedAvailableOptions") : t("addTwo")}
        </p>
      )}
      <div className="panel-divider" />
      <SpinControls
        duration={duration}
        isSpinning={disabled}
        connected={connected}
        hasEnoughOptions={availableOptions.length >= 2}
        setDuration={setDuration}
        onSpin={() => void spin()}
        onCancel={() => void cancelSpin()}
      />
    </section>
  );
}

export function OptionChanceControl({
  option,
  chance,
  maxChance,
  equalChance,
  disabled,
  updateChance,
  resetChance,
  unlockChance,
}: {
  option: Option;
  chance: number;
  maxChance: number;
  equalChance: number;
  disabled: boolean;
  updateChance: (id: string, chance: number) => Promise<unknown>;
  resetChance: (id: string) => Promise<unknown>;
  unlockChance: (id: string) => Promise<unknown>;
}) {
  const { localeTag, t } = useI18n();
  const formatChance = (value: number) =>
    value.toLocaleString(localeTag, { maximumFractionDigits: 1 });
  const roundChance = (value: number) => Math.round(value * 10) / 10;
  const controlsId = useId();
  const [expanded, setExpanded] = useState(false);
  const [draft, setDraft] = useState(() => formatChance(chance));
  // Shown after a typed chance outside the range was put back, so the reset is explained.
  const [rangeHint, setRangeHint] = useState(false);
  const timerRef = useRef<number | null>(null);
  const cancelEditRef = useRef(false);
  // Set once the host typed or dragged: confirming the same value then locks the slot.
  const touchedRef = useRef(false);
  // While the thumb is held, a pause does not send a passing value: only letting go does,
  // so overshooting on the way does not push locked slots down.
  const draggingRef = useRef(false);
  const chanceDisabled =
    disabled || option.excluded === true || maxChance <= MIN_OPTION_CHANCE;

  useEffect(() => {
    setDraft(formatChance(chance));
  }, [chance, localeTag]);

  useEffect(() => {
    if (option.excluded) setExpanded(false);
  }, [option.excluded]);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  // Chances are kept to one decimal, so 12,55 becomes 12,6 instead of being refused.
  const parseChance = (value: string) => {
    const normalized = value.trim().replace(",", ".");
    if (!/^\d+(?:\.\d*)?$/.test(normalized)) return null;
    const rounded = roundChance(Number(normalized));
    return rounded >= MIN_OPTION_CHANCE && rounded <= maxChance ? rounded : null;
  };

  const commit = async (nextChance: number) => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = null;
    setDraft(formatChance(nextChance));
    const touched = touchedRef.current;
    touchedRef.current = false;
    // An unchanged value is sent only to lock a slot the host deliberately confirmed.
    if (Math.abs(nextChance - chance) < 0.05 && (!touched || option.chanceLocked))
      return;
    const result = (await updateChance(option.id, nextChance)) as { ok?: boolean };
    if (result.ok === false) setDraft(formatChance(chance));
  };

  const scheduleCommit = (nextChance: number) => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    // A long hold still saves, in case the release happens outside the page.
    const delay = draggingRef.current ? 1500 : 180;
    timerRef.current = window.setTimeout(() => void commit(nextChance), delay);
  };

  const finishDrag = () => {
    draggingRef.current = false;
    const value = parseChance(draft);
    if (value !== null) void commit(value);
  };

  // The slider moves in whole percents; tenths are for typing.
  const applySliderChance = (nextChance: number) => {
    const clamped = Math.min(
      maxChance,
      Math.max(MIN_OPTION_CHANCE, Math.round(nextChance)),
    );
    setDraft(formatChance(clamped));
    touchedRef.current = true;
    scheduleCommit(clamped);
  };

  const parsedDraft = parseChance(draft);
  const sliderValue = parsedDraft ?? chance;
  const sliderProgress =
    maxChance === MIN_OPTION_CHANCE
      ? 100
      : ((sliderValue - MIN_OPTION_CHANCE) / (maxChance - MIN_OPTION_CHANCE)) * 100;
  const label = t("chanceFor", {
    name: option.label,
    value: formatChance(chance),
  });
  const isEqualChance = Math.abs(chance - equalChance) < 0.05;
  const locked = option.chanceLocked === true && option.excluded !== true;

  const chanceInput = (
    <span className="option-chance-value">
      <input
        type="text"
        inputMode="decimal"
        value={draft}
        disabled={chanceDisabled}
        aria-label={label}
        onChange={(event) => {
          setDraft(event.target.value);
          setRangeHint(false);
          touchedRef.current = true;
        }}
        onBlur={() => {
          // Escape blurs the field too; the draft in this render is still the typed one.
          if (cancelEditRef.current) {
            cancelEditRef.current = false;
            touchedRef.current = false;
            setDraft(formatChance(chance));
            return;
          }
          const nextChance = parseChance(draft);
          if (nextChance === null) {
            touchedRef.current = false;
            setRangeHint(draft.trim() !== "" && draft !== formatChance(chance));
            setDraft(formatChance(chance));
          } else void commit(nextChance);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
          if (event.key === "Escape") {
            cancelEditRef.current = true;
            setRangeHint(false);
            event.currentTarget.blur();
          }
        }}
      />
      <span aria-hidden="true">%</span>
    </span>
  );

  const lockButton = locked && (
    <button
      className="option-chance-lock"
      type="button"
      disabled={chanceDisabled}
      aria-label={t("unlockChanceFor", { name: option.label })}
      title={t("chanceLockedHint")}
      onClick={() => void unlockChance(option.id)}
    >
      <svg viewBox="0 0 12 14" width="11" height="13" aria-hidden="true">
        <path
          d="M3 6V4a3 3 0 0 1 6 0v2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <rect x="1" y="6" width="10" height="7" rx="1" fill="currentColor" />
      </svg>
    </button>
  );

  return (
    <div className={`option-chance-editor ${expanded ? "expanded" : ""}`}>
      <div className="option-chance-head">
        {lockButton}
        {expanded ? (
          <div className="option-chance-direct-editor">
            <label className="option-chance-input">
              <span>{t("chanceShort")}</span>
              {chanceInput}
            </label>
            <button
              className="option-chance-collapse"
              type="button"
              disabled={chanceDisabled}
              aria-expanded="true"
              aria-controls={controlsId}
              aria-label={t("hideWeightEditorFor", { name: option.label })}
              onClick={() => setExpanded(false)}
            >
              <span className="option-chance-chevron" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <button
            className="option-chance-toggle"
            type="button"
            disabled={chanceDisabled}
            aria-expanded="false"
            aria-controls={controlsId}
            aria-label={t("showWeightEditorFor", { name: option.label })}
            onClick={() => setExpanded(true)}
          >
            <span>{t("chanceShort")}</span>
            <strong>{formatChance(chance)}%</strong>
            <span className="option-chance-chevron" aria-hidden="true" />
          </button>
        )}
      </div>
      {expanded && (
        <div className="option-chance-control" id={controlsId}>
          <input
            className="option-chance-slider"
            type="range"
            min={MIN_OPTION_CHANCE}
            max={maxChance}
            step="1"
            value={sliderValue}
            style={
              {
                "--chance-progress": `${sliderProgress}%`,
              } as CSSProperties
            }
            disabled={chanceDisabled}
            aria-label={label}
            onChange={(event) => applySliderChance(Number(event.target.value))}
            onPointerDown={() => {
              draggingRef.current = true;
            }}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            onKeyDown={(event) => {
              if (
                !["ArrowLeft", "ArrowDown", "ArrowRight", "ArrowUp"].includes(event.key)
              ) {
                return;
              }
              event.preventDefault();
              const direction = ["ArrowRight", "ArrowUp"].includes(event.key) ? 1 : -1;
              const step = event.shiftKey ? 10 : 1;
              // From 33.3 the first step lands on 34 or 33, the next whole percent.
              const start =
                direction > 0 ? Math.floor(sliderValue) : Math.ceil(sliderValue);
              applySliderChance(start + direction * step);
            }}
          />
          <div className="option-chance-scale">
            <span>
              {t("chanceMinimum", { value: formatChance(MIN_OPTION_CHANCE) })}
            </span>
            <button
              className="reset-option-chance"
              type="button"
              disabled={chanceDisabled || (isEqualChance && !locked)}
              aria-label={t("resetWeightFor", { name: option.label })}
              title={t("resetWeight")}
              onClick={() => {
                if (timerRef.current !== null) window.clearTimeout(timerRef.current);
                timerRef.current = null;
                touchedRef.current = false;
                setDraft(formatChance(chance));
                void resetChance(option.id);
              }}
            >
              {t("equalChanceShort")}
            </button>
            <span>{t("chanceMaximum", { value: formatChance(maxChance) })}</span>
          </div>
          {rangeHint && (
            <p className="form-error option-chance-error" role="alert">
              {`${t("chanceMinimum", { value: formatChance(MIN_OPTION_CHANCE) })} · ${t(
                "chanceMaximum",
                { value: formatChance(maxChance) },
              )}`}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function GuestProposal({
  connected,
  proposals,
  submit,
  update,
  remove,
}: {
  connected: boolean;
  proposals: RoomState["myProposals"];
  submit: (label: string) => Promise<Ack>;
  update: (proposalId: string, label: string) => Promise<Ack>;
  remove: (proposalId: string) => Promise<Ack>;
}) {
  const { t } = useI18n();
  const [label, setLabel] = useState("");
  const [sent, setSent] = useState(false);
  const [blankLabel, setBlankLabel] = useState(false);
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    // The browser accepts spaces in a required field; tell the guest instead of doing nothing.
    if (isBlankText(label)) {
      setBlankLabel(true);
      return;
    }
    const result = await submit(label);
    if (result.ok) {
      setLabel("");
      setSent(true);
      setTimeout(() => setSent(false), 2_000);
    }
  };
  return (
    <section className="panel-content guest-proposal">
      <p className="step-label">{t("anonymousProposal")}</p>
      <h2>{t("addIdea")}</h2>
      <p className="panel-copy">{t("privacyIntro")}</p>
      <form className="proposal-form" onSubmit={handleSubmit}>
        <label>
          {t("newOption")}
          <input
            value={label}
            onChange={(event) => {
              setLabel(event.target.value);
              setBlankLabel(false);
            }}
            maxLength={80}
            placeholder={t("proposalExample")}
            disabled={!connected}
            aria-invalid={blankLabel || undefined}
            required
          />
        </label>
        <p className="form-hint privacy-input-hint">{t("privacyInputHint")}</p>
        {blankLabel && (
          <p className="form-error" role="alert">
            {t("errorBlankField")}
          </p>
        )}
        <button className="primary-button" disabled={!connected}>
          <span>
            {sent ? t("sent") : connected ? t("proposeSlot") : t("reconnecting")}
          </span>
          <span className="button-arrow" aria-hidden="true">
            ↗
          </span>
        </button>
      </form>
      <CreateOwnWheelLink />
      <div className="panel-divider" />
      <MyProposals
        proposals={proposals}
        connected={connected}
        onUpdate={update}
        onRemove={remove}
      />
      <div className="anonymous-note">
        <span aria-hidden="true">✦</span>
        <p>
          <b>{t("anonymous")}</b>
          <br />
          {t("anonymousCopy")}
        </p>
      </div>
    </section>
  );
}

function ProposalList({
  proposals,
  disabled,
  review,
}: {
  proposals: RoomState["proposals"];
  disabled: boolean;
  review: (id: string, decision: "accept" | "reject") => Promise<unknown>;
}) {
  const { t } = useI18n();
  return (
    <section className="panel-content">
      <div className="panel-title-row">
        <div>
          <p className="step-label">{t("anonymous")}</p>
          <h2>{t("suggestions")}</h2>
        </div>
        <span className="count-badge">{proposals.length}</span>
      </div>
      {proposals.length === 0 ? (
        <div className="panel-empty">
          <span>✦</span>
          <p>{t("noIdeas")}</p>
        </div>
      ) : (
        <div className="proposal-list">
          {proposals.map((proposal) => (
            <article className="proposal-card" key={proposal.id}>
              <p>{proposal.label}</p>
              <div>
                <button
                  className="accept-button"
                  disabled={disabled}
                  onClick={() => void review(proposal.id, "accept")}
                  aria-label={t("acceptIdeaNamed", { idea: proposal.label })}
                >
                  {t("add")}
                </button>
                <button
                  className="reject-button"
                  disabled={disabled}
                  onClick={() => void review(proposal.id, "reject")}
                  aria-label={t("rejectIdeaNamed", { idea: proposal.label })}
                  title={t("reject")}
                >
                  ×
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function History({ state, footer }: { state: RoomState; footer: ReactNode }) {
  const { localeTag, t } = useI18n();
  return (
    <section className="panel-content">
      <div className="panel-title-row">
        <div>
          <p className="step-label">{t("lastTen")}</p>
          <h2>{t("history")}</h2>
        </div>
        <span className="count-badge">{state.history.length}</span>
      </div>
      {state.history.length === 0 ? (
        <div className="panel-empty">
          <span>↗</span>
          <p>{t("firstSpin")}</p>
        </div>
      ) : (
        <ol className="history-list">
          {state.history.map((spin, index) => (
            <li key={spin.id}>
              <span className="history-number">
                {String(index + 1).padStart(2, "0")}
              </span>
              <b>{spin.winnerLabel}</b>
              <time>
                {new Date(spin.createdAt).toLocaleTimeString(localeTag, {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </time>
            </li>
          ))}
        </ol>
      )}
      {footer && <div className="history-footer">{footer}</div>}
    </section>
  );
}
