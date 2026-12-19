import { type FormEvent, useCallback, useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  createRoom,
  type HomeNavigationState,
  type HomeNotice,
  restoreRoom,
  type RoomNavigationState,
  SPIN_SOUND_STORAGE_KEY,
} from "@/entities/room";
import { useSavedRooms, type SavedRoom } from "@/entities/saved-room";
import {
  clearWheelTemplates,
  type WheelSelectionMode,
  type WheelSetupSelection,
} from "@/entities/wheel-template";
import { LanguageSwitcher } from "@/features/change-language";
import { isGuestCtaSearch } from "@/features/create-own-wheel";
import { FEEDBACK_STORAGE_KEY } from "@/features/feature-interest";
import { SavedRoomList } from "@/features/manage-saved-rooms";
import { SnowToggleButton } from "@/features/toggle-snow";
import { WheelTemplatePicker } from "@/features/manage-wheel-templates";
import { ApiRequestError } from "@/shared/api/http";
import { trackAnalyticsEvent } from "@/shared/lib/analytics";
import { HOLIDAY_SNOW_STORAGE_KEY } from "@/shared/lib/holiday";
import {
  homePathForLocale,
  LOCALE_STORAGE_KEY,
  type Locale,
  SUPPORTED_LOCALES,
  translateError,
  useI18n,
} from "@/shared/lib/i18n";
import { roomCodeFromInput, roomPath } from "@/shared/lib/router";
import { isBlankText } from "@/shared/lib/text";
import { Brand } from "@/shared/ui/brand";
import { HolidayGarland } from "@/shared/ui/holiday";

type CreateInput = {
  hostName: string;
  title: string;
  password: string;
  options: string[];
  selectionMode: WheelSelectionMode;
  locale: Locale;
  origin?: "guest_cta";
};

const localeLabels: Record<Locale, string> = {
  en: "English",
  ru: "Русский",
  uk: "Українська",
  de: "Deutsch",
  zh: "简体中文",
  "zh-Hant": "繁體中文",
  es: "Español",
  pt: "Português",
  ja: "日本語",
  vi: "Tiếng Việt",
  ms: "Bahasa Melayu",
};

const homeNoticeKeys = {
  "room-deleted": "roomDeletedNotice",
  "own-data-deleted": "ownDataDeletedNotice",
} as const satisfies Record<HomeNotice, string>;

export function HomePage() {
  const navigate = useNavigate();
  const location = useLocation();
  // A deletion from a room ends here, so the home page confirms that it happened.
  const [homeNotice, setHomeNotice] = useState<HomeNotice | null>(
    () => (location.state as HomeNavigationState | null)?.homeNotice ?? null,
  );
  const { defaultRoomOptions, locale, setLocale, t } = useI18n();
  const localizedDefaultTitle = t("defaultTitle");
  const previousDefaultTitle = useRef(localizedDefaultTitle);
  const {
    rooms,
    save: saveRoom,
    remove: removeRoom,
    clear: clearRooms,
  } = useSavedRooms();
  const [mode, setMode] = useState<"create" | "join" | "rooms">("create");
  const [hostName, setHostName] = useState("");
  const [title, setTitle] = useState(localizedDefaultTitle);
  const [passwordEnabled, setPasswordEnabled] = useState(false);
  // On a phone the title, the wheel setup and the password wait behind "More settings";
  // on wider screens they are always shown and the toggle is hidden by CSS.
  const [moreSettingsOpen, setMoreSettingsOpen] = useState(false);
  const moreSettingsId = useId();
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [templateOptions, setTemplateOptions] = useState<string[] | null>(null);
  const [selectionMode, setSelectionMode] = useState<WheelSelectionMode>("REPEAT");
  const [busy, setBusy] = useState(false);
  const [openingCode, setOpeningCode] = useState<string | null>(null);
  const [error, setError] = useState("");
  // A guest who pressed "Create your own wheel" in someone's room lands here with a marker.
  // It is read once and only sent with the new room, never shown, so hydration is not affected.
  const [fromGuestCta] = useState(() => isGuestCtaSearch(location.search));

  // The title the setup filled in last; a refresh replaces it only while it is unchanged.
  const autoTitle = useRef(localizedDefaultTitle);
  const applyWheelSetup = useCallback(
    (selection: WheelSetupSelection | null) => {
      setTemplateOptions(selection?.options ?? null);
      setSelectionMode(selection?.selectionMode ?? "REPEAT");
      const nextTitle = selection?.roomTitle ?? localizedDefaultTitle;
      const previousAutoTitle = autoTitle.current;
      autoTitle.current = nextTitle;
      // A title the person typed stays when they pick a scenario, a template or the quick
      // wheel; only a title the setup filled in (or an empty field) follows the new choice.
      setTitle((current) =>
        current === previousAutoTitle || isBlankText(current) ? nextTitle : current,
      );
    },
    [localizedDefaultTitle],
  );

  useEffect(() => {
    if (!homeNotice) return;
    // A reload or Back must not repeat the message.
    navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
    const timer = window.setTimeout(() => setHomeNotice(null), 5_000);
    return () => window.clearTimeout(timer);
  }, [homeNotice, location.pathname, location.search, navigate]);

  useEffect(() => {
    const oldDefaultTitle = previousDefaultTitle.current;
    setTitle((current) =>
      current === oldDefaultTitle ? localizedDefaultTitle : current,
    );
    previousDefaultTitle.current = localizedDefaultTitle;
  }, [localizedDefaultTitle]);

  const submitCreate = async (event: FormEvent) => {
    event.preventDefault();
    // The browser accepts spaces in a required field, but the server trims them away.
    // A password of spaces would lock the room with something nobody sees as a password.
    if (
      isBlankText(hostName) ||
      isBlankText(title) ||
      (passwordEnabled && !password.trim())
    ) {
      setError(t("errorBlankField"));
      return;
    }
    setBusy(true);
    setError("");
    const roomPassword = passwordEnabled ? password : "";
    try {
      const result = await createRoom({
        hostName,
        title,
        password: roomPassword,
        options: templateOptions ?? defaultRoomOptions,
        selectionMode,
        locale,
        ...(fromGuestCta ? { origin: "guest_cta" as const } : {}),
      } satisfies CreateInput);
      trackAnalyticsEvent("room_create", {
        has_password: roomPassword !== "",
        origin: result.source ?? "unknown",
      });
      navigate(roomPath(result.code), {
        state: {
          initialRoomState: result.state,
          showInvite: true,
          // A chosen scenario or template already fills the wheel, so only a default one
          // starts by asking the host for their own options.
          customizeWheel: !templateOptions,
        } satisfies RoomNavigationState,
      });
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? translateError(submitError.message, t)
          : t("createFailed"),
      );
      setBusy(false);
    }
  };

  const openSavedRoom = async (room: SavedRoom) => {
    setOpeningCode(room.code);
    setError("");

    try {
      const result = await restoreRoom(room.code);
      if (result.state.role !== room.role) {
        removeRoom(room.code);
        setError(t("roomAccessExpired"));
        setOpeningCode(null);
        return;
      }

      saveRoom(result.state);
      navigate(roomPath(room.code), {
        state: {
          initialRoomState: result.state,
        } satisfies RoomNavigationState,
      });
    } catch (openError) {
      if (
        openError instanceof ApiRequestError &&
        [401, 403, 404].includes(openError.status)
      ) {
        removeRoom(room.code);
        setError(t("roomAccessExpired"));
      } else {
        setError(
          openError instanceof Error
            ? translateError(openError.message, t)
            : t("requestFailed"),
        );
      }
      setOpeningCode(null);
    }
  };

  const clearDeviceData = () => {
    if (!window.confirm(t("clearDeviceDataConfirm"))) return;
    clearRooms();
    clearWheelTemplates(window.localStorage);
    window.localStorage.removeItem(LOCALE_STORAGE_KEY);
    window.localStorage.removeItem(SPIN_SOUND_STORAGE_KEY);
    window.localStorage.removeItem(HOLIDAY_SNOW_STORAGE_KEY);
    window.localStorage.removeItem(FEEDBACK_STORAGE_KEY);
    window.location.assign("/");
  };

  return (
    <main className="landing-shell">
      <header className="topbar">
        <Brand />
        <div className="topbar-tools">
          <p className="tagline">{t("tagline")}</p>
          <SnowToggleButton />
          <LanguageSwitcher />
        </div>
        <HolidayGarland />
      </header>

      {homeNotice && (
        <div className="toast" role="status">
          <span>{t(homeNoticeKeys[homeNotice])}</span>
        </div>
      )}

      <section className="landing-grid">
        <div className="landing-copy">
          <p className="eyebrow">{t("landingEyebrow")}</p>
          <h1>
            {t("heroLine1")}
            <br />
            <span>{t("heroLine2")}</span>
          </h1>
          <p className="lead">{t("lead")}</p>
          <div className="feature-row" aria-label={t("features")}>
            <span>{t("featureGuests")}</span>
            <span>{t("featureAnonymous")}</span>
            <span>{t("featureResult")}</span>
          </div>
          <div className="preview-wheel" aria-hidden="true">
            <span>{t("spinAction")}</span>
          </div>
        </div>

        <section className="entry-card" aria-label={t("join")}>
          {/* Saved rooms are read after hydration, so this appears a moment after the form. */}
          {mode === "create" && rooms[0] && (
            <button
              className="continue-room"
              type="button"
              disabled={openingCode !== null}
              onClick={() => void openSavedRoom(rooms[0])}
            >
              <span className="continue-room-text">
                <span>{t("continueRoom")}</span>
                <strong>{rooms[0].title}</strong>
              </span>
              <svg
                className="continue-room-arrow"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M5 12h13M13 6l6 6-6 6" />
              </svg>
            </button>
          )}
          <div className="mode-switch">
            <button
              className={mode === "create" ? "active" : ""}
              type="button"
              onClick={() => {
                setMode("create");
                setError("");
              }}
            >
              {t("create")}
            </button>
            <button
              className={mode === "join" ? "active" : ""}
              type="button"
              onClick={() => {
                setMode("join");
                setError("");
              }}
            >
              {t("join")}
            </button>
            <button
              className={mode === "rooms" ? "active" : ""}
              type="button"
              onClick={() => {
                setMode("rooms");
                setError("");
              }}
            >
              {t("myRooms")}
              {rooms.length > 0 && <span className="mode-count">{rooms.length}</span>}
            </button>
          </div>

          {mode === "create" ? (
            <form
              className="entry-form"
              onSubmit={submitCreate}
              // A hidden field the browser refuses (a cleared title, an empty password) is
              // shown, so the person sees what to fix instead of a button that does nothing.
              onInvalidCapture={() => setMoreSettingsOpen(true)}
            >
              <div>
                <p className="step-label">{t("newRoom")}</p>
                <h2>{t("gatherFriends")}</h2>
              </div>
              <label>
                {t("yourName")}
                <input
                  value={hostName}
                  onChange={(event) => setHostName(event.target.value)}
                  maxLength={32}
                  placeholder={t("nameExample")}
                  autoComplete="nickname"
                  required
                />
              </label>
              <p className="form-hint privacy-input-hint">{t("privacyInputHint")}</p>
              <button
                className="entry-more-toggle"
                type="button"
                aria-expanded={moreSettingsOpen}
                aria-controls={moreSettingsId}
                onClick={() => setMoreSettingsOpen((open) => !open)}
              >
                <span>
                  <strong>{t("moreSettings")}</strong>
                  <span>{t("moreSettingsHint")}</span>
                </span>
                <span className="entry-more-chevron" aria-hidden="true" />
              </button>
              <div
                id={moreSettingsId}
                className={`entry-more ${moreSettingsOpen ? "open" : ""}`}
              >
                <label>
                  {t("wheelTitle")}
                  <input
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    maxLength={60}
                    required
                  />
                </label>
                <WheelTemplatePicker onTemplateChange={applyWheelSetup} />
                {/* Hidden by default so browser password managers cannot fill it unnoticed. */}
                <label className="password-toggle">
                  <input
                    type="checkbox"
                    checked={passwordEnabled}
                    onChange={(event) => setPasswordEnabled(event.target.checked)}
                  />
                  <span className="sound-toggle-track" aria-hidden="true">
                    <span />
                  </span>
                  <span>{t("passwordProtect")}</span>
                </label>
                {passwordEnabled && (
                  <label>
                    {t("password")}
                    <input
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      maxLength={72}
                      type="password"
                      autoComplete="off"
                      required
                    />
                  </label>
                )}
              </div>
              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}
              <button className="primary-button" disabled={busy}>
                <span>{busy ? t("creating") : t("createRoom")}</span>
                <span className="button-arrow" aria-hidden="true">
                  ↗
                </span>
              </button>
            </form>
          ) : mode === "join" ? (
            <form
              className="entry-form join-short"
              onSubmit={(event) => {
                event.preventDefault();
                const cleanCode = roomCodeFromInput(code);
                if (cleanCode) {
                  navigate(roomPath(cleanCode), {
                    state: {
                      joinEntryType: "manual_code",
                    } satisfies RoomNavigationState,
                  });
                }
              }}
            >
              <div>
                <p className="step-label">{t("haveInvite")}</p>
                <h2>{t("enterRoomCode")}</h2>
              </div>
              <label>
                {t("code")}
                <input
                  className="room-code-input"
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  // Long enough for a pasted invite link, which is reduced to its code.
                  maxLength={300}
                  placeholder={t("codeExample")}
                  autoCapitalize="none"
                  required
                />
              </label>
              <button className="primary-button">
                <span>{t("continue")}</span>
                <span className="button-arrow" aria-hidden="true">
                  ↗
                </span>
              </button>
              <p className="form-hint">{t("inviteHint")}</p>
            </form>
          ) : (
            <>
              <SavedRoomList
                rooms={rooms}
                openingCode={openingCode}
                onOpen={(room) => void openSavedRoom(room)}
                onRemove={removeRoom}
                onCreate={() => {
                  setMode("create");
                  setError("");
                }}
                onClearDeviceData={clearDeviceData}
              />
              {error && (
                <p className="form-error saved-room-error" role="alert">
                  {error}
                </p>
              )}
            </>
          )}
        </section>
      </section>

      <section className="seo-overview" aria-labelledby="how-it-works-title">
        <header className="seo-section-heading">
          <p className="eyebrow">{t("landingEyebrow")}</p>
          <h2 id="how-it-works-title">{t("howItWorks")}</h2>
          <p>{t("howItWorksCopy")}</p>
        </header>

        <div className="seo-step-grid">
          <article>
            <span aria-hidden="true">01</span>
            <h3>{t("createRoom")}</h3>
            <p>{t("lead")}</p>
          </article>
          <article>
            <span aria-hidden="true">02</span>
            <h3>{t("stepInviteTitle")}</h3>
            <p>{t("stepInviteCopy")}</p>
          </article>
          <article>
            <span aria-hidden="true">03</span>
            <h3>{t("stepSpinTitle")}</h3>
            <p>{t("stepSpinCopy")}</p>
          </article>
        </div>

        <div className="seo-benefit-grid">
          <article>
            <h2>{t("whySharedTitle")}</h2>
            <p>{t("whySharedCopy")}</p>
          </article>
          <article>
            <h2>{t("useCasesTitle")}</h2>
            <p>{t("useCasesCopy")}</p>
          </article>
        </div>

        {/* A self-contained summary that search engines and AI assistants can quote as is. */}
        <article className="seo-about" aria-labelledby="about-title">
          <h2 id="about-title">{t("aboutTitle")}</h2>
          <p>{t("aboutCopy")}</p>
        </article>
      </section>

      <section className="seo-faq" aria-labelledby="faq-title">
        <h2 id="faq-title">{t("faqTitle")}</h2>
        <div className="seo-faq-list">
          <details>
            <summary>{t("faqFreeQuestion")}</summary>
            <p>{t("faqFreeAnswer")}</p>
          </details>
          <details>
            <summary>{t("faqAccountQuestion")}</summary>
            <p>{t("faqAccountAnswer")}</p>
          </details>
          <details>
            <summary>{t("faqCompareQuestion")}</summary>
            <p>{t("faqCompareAnswer")}</p>
          </details>
          <details>
            <summary>{t("faqClassQuestion")}</summary>
            <p>{t("faqClassAnswer")}</p>
          </details>
          <details>
            <summary>{t("faqLifetimeQuestion")}</summary>
            <p>{t("faqLifetimeAnswer")}</p>
          </details>
        </div>
      </section>

      <footer className="landing-footer">
        <span>© {new Date().getFullYear()} GatherWheel</span>
        <nav aria-label={`${t("privacyPolicy")} / ${t("cookiePolicy")}`}>
          <Link to="/privacy">{t("privacyPolicy")}</Link>
          <Link to="/cookies">{t("cookiePolicy")}</Link>
        </nav>
        <nav aria-label={t("language")}>
          {SUPPORTED_LOCALES.map((option) => (
            <a
              key={option}
              href={homePathForLocale(option)}
              hrefLang={option === "zh" ? "zh-Hans" : option}
              aria-current={option === locale ? "page" : undefined}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                  return;
                }
                event.preventDefault();
                setLocale(option);
              }}
            >
              {localeLabels[option]}
            </a>
          ))}
        </nav>
      </footer>
    </main>
  );
}
