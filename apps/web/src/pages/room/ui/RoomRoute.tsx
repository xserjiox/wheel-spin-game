import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  getRoomMeta,
  type HomeNavigationState,
  type HomeNotice,
  joinRoom,
  restoreRoom,
  type RoomMeta,
  type RoomNavigationState,
  type RoomState,
} from "@/entities/room";
import { removeSavedRoom } from "@/entities/saved-room";
import { ApiRequestError } from "@/shared/api/http";
import { trackAnalyticsEvent } from "@/shared/lib/analytics";
import { homePathForLocale, useI18n } from "@/shared/lib/i18n";
import { roomPath } from "@/shared/lib/router";
import { LoadingScreen } from "@/shared/ui/loading-screen";
import { CreateOwnWheelLink } from "@/features/create-own-wheel";
import { UnavailableScreen } from "@/shared/ui/unavailable-screen";
import { JoinRoomPage } from "./JoinRoomPage";
import { RoomPage } from "./RoomPage";
import { roomDocumentTitle } from "./room-document-title";

type RoomView =
  | { kind: "loading" }
  | { kind: "join"; meta: RoomMeta }
  | { kind: "room"; state: RoomState }
  | { kind: "missing"; message: string };

function joinFailureReason(
  error: unknown,
):
  | "validation"
  | "unauthorized"
  | "unavailable"
  | "rate_limited"
  | "network"
  | "server"
  | "unknown" {
  if (error instanceof ApiRequestError) {
    if ([401, 403].includes(error.status)) return "unauthorized";
    if (error.status === 404) return "unavailable";
    if (error.status === 429) return "rate_limited";
    if (error.status >= 500) return "server";
    if (error.status >= 400) return "validation";
  }
  if (error instanceof TypeError) return "network";
  return "unknown";
}

export function RoomRoute() {
  const { code = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { locale, t } = useI18n();
  const navigationState = location.state as RoomNavigationState | null;
  const initialRoomState = navigationState?.initialRoomState;
  const joinEntryType =
    navigationState?.joinEntryType ??
    (new URLSearchParams(location.search).get("via") === "qr"
      ? "qr_code"
      : "shared_link");
  const showInvite = navigationState?.showInvite === true;
  const customizeWheel = navigationState?.customizeWheel !== false;
  const [view, setView] = useState<RoomView>(() =>
    initialRoomState?.code === code
      ? { kind: "room", state: initialRoomState }
      : { kind: "loading" },
  );

  useEffect(() => {
    if (!code) {
      setView({ kind: "missing", message: "" });
      return;
    }

    if (initialRoomState?.code === code) {
      setView({ kind: "room", state: initialRoomState });
      return;
    }

    let cancelled = false;
    setView({ kind: "loading" });

    void (async () => {
      try {
        const restored = await restoreRoom(code);
        if (!cancelled) setView({ kind: "room", state: restored.state });
      } catch (restoreError) {
        if (
          restoreError instanceof ApiRequestError &&
          [401, 403, 404].includes(restoreError.status)
        ) {
          removeSavedRoom(window.localStorage, code);
        }
        try {
          const meta = await getRoomMeta(code);
          if (!cancelled) setView({ kind: "join", meta });
        } catch (error) {
          if (!cancelled) {
            // A malformed code in the address simply names no room.
            const invalidCode =
              error instanceof ApiRequestError && error.status === 400;
            setView({
              kind: "missing",
              message: error instanceof Error && !invalidCode ? error.message : "",
            });
          }
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [code, initialRoomState]);

  // A code typed in another case still opens the room; the address then shows the stored code,
  // so saved rooms and later visits use one spelling.
  const canonicalCode =
    view.kind === "room"
      ? view.state.code
      : view.kind === "join"
        ? view.meta.code
        : null;
  useEffect(() => {
    if (!canonicalCode || canonicalCode === code) return;
    navigate(`${roomPath(canonicalCode)}${location.search}`, {
      replace: true,
      state:
        view.kind === "room"
          ? ({
              ...navigationState,
              initialRoomState: view.state,
            } satisfies RoomNavigationState)
          : navigationState,
    });
  }, [canonicalCode, code, location.search, navigate, navigationState, view]);

  // The localized home keeps the language: "/" is the English home, and going back to it
  // would switch the interface to English.
  const goHome = (notice?: HomeNotice) =>
    navigate(homePathForLocale(locale), {
      state: notice
        ? ({ homeNotice: notice } satisfies HomeNavigationState)
        : undefined,
    });
  // Clearing the flag keeps a page reload from opening the invitation again.
  const clearInviteFlag = useCallback(() => {
    navigate(`${location.pathname}${location.search}`, {
      replace: true,
      state: { ...navigationState, showInvite: false } satisfies RoomNavigationState,
    });
  }, [location.pathname, location.search, navigate, navigationState]);

  // The room itself titles the tab once joined; before that the join page uses the room title.
  useEffect(() => {
    if (view.kind !== "join" && view.kind !== "missing") return;
    document.title =
      view.kind === "join" ? roomDocumentTitle(view.meta.title) : t("metaTitle");
    return () => {
      document.title = t("metaTitle");
    };
  }, [t, view]);

  if (view.kind === "loading") return <LoadingScreen />;
  if (canonicalCode && canonicalCode !== code) return <LoadingScreen />;
  if (view.kind === "missing") {
    // Mostly guests with an old link: they can still start a wheel of their own.
    return (
      <UnavailableScreen
        message={view.message}
        action={<CreateOwnWheelLink newTab={false} />}
        onHome={() => goHome()}
      />
    );
  }

  if (view.kind === "join") {
    return (
      <JoinRoomPage
        meta={view.meta}
        onBack={() => goHome()}
        onJoin={async (input) => {
          const parameters = {
            entry_type: joinEntryType,
            has_password: view.meta.requiresPassword,
          } as const;
          trackAnalyticsEvent("room_join_start", parameters);
          try {
            const result = await joinRoom(code, input);
            trackAnalyticsEvent("room_join", parameters);
            setView({ kind: "room", state: result.state });
          } catch (error) {
            trackAnalyticsEvent("room_join_failed", {
              ...parameters,
              reason: joinFailureReason(error),
            });
            throw error;
          }
        }}
      />
    );
  }

  return (
    <RoomPage
      code={code}
      initialState={view.state}
      showInvite={showInvite}
      customizeWheel={customizeWheel}
      onInviteClosed={clearInviteFlag}
      onExit={goHome}
    />
  );
}
