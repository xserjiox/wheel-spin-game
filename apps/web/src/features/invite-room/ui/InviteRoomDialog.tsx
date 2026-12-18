import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import type { ShareMethod } from "@/shared/lib/analytics";
import { copyToClipboard } from "@/shared/lib/clipboard";
import { useI18n } from "@/shared/lib/i18n";
import { useModalLayer } from "@/shared/lib/modal-layer";
import { roomPath } from "@/shared/lib/router";
import { QrCode } from "@/shared/ui/qr-code";

export type InviteShareMethod = ShareMethod;
export type InviteDialogVariant = "created" | "share";
export type InviteCustomizeStep = (controls: {
  next: () => void;
  titleId: string;
}) => ReactNode;

export function InviteRoomDialog({
  code,
  title,
  variant,
  guestCount,
  onClose,
  onShared,
  onShareFailed,
  customizeStep,
}: {
  code: string;
  // The room title goes into the message a host sends, next to the link.
  title: string;
  variant: InviteDialogVariant;
  guestCount: number;
  onClose: () => void;
  onShared: (method: InviteShareMethod) => void;
  onShareFailed: () => void;
  // When present, the host first tailors the wheel and only then sees the invitation.
  customizeStep?: InviteCustomizeStep;
}) {
  const { t } = useI18n();
  const modalRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const copyButtonRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const linkLabelId = useId();
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [step, setStep] = useState<"customize" | "invite">(() =>
    customizeStep ? "customize" : "invite",
  );
  const roomUrl = new URL(roomPath(code), window.location.origin).toString();
  // The marker lets join analytics tell QR scans apart from shared links.
  const qrUrl = `${roomUrl}?via=qr`;
  const canShare = typeof navigator.share === "function";
  // A message in the sender's language, so a friend sees what the link is before opening it.
  const shareText = t("inviteShareText", { title });
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${roomUrl}`)}`;
  // Until someone joins, sending the link is the main thing to do here.
  const waitingForGuests = guestCount === 0;

  const isTopLayer = useModalLayer();

  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isTopLayer()) return;
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !modalRef.current) return;

      const controls = Array.from(
        modalRef.current.querySelectorAll<HTMLElement>(
          "button:not([disabled]):not([tabindex='-1']), a[href], input, textarea",
        ),
      );
      const first = controls[0];
      const last = controls.at(-1);
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last ||
          !modalRef.current.contains(document.activeElement))
      ) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus();
    };
  }, [isTopLayer, onClose]);

  useEffect(() => {
    if (cardRef.current) cardRef.current.scrollTop = 0;
    const focusFrame = window.requestAnimationFrame(() => {
      if (step === "invite") copyButtonRef.current?.focus();
      else cardRef.current?.querySelector<HTMLElement>(".quick-sets button")?.focus();
    });
    return () => window.cancelAnimationFrame(focusFrame);
  }, [step]);

  useEffect(() => {
    if (copyStatus === "idle") return;
    const timer = setTimeout(() => setCopyStatus("idle"), 2_000);
    return () => clearTimeout(timer);
  }, [copyStatus]);

  const copyLink = async () => {
    try {
      await copyToClipboard(roomUrl);
      setCopyStatus("copied");
      onShared("copy_link");
    } catch {
      setCopyStatus("failed");
      onShareFailed();
    }
  };

  const eyebrow = customizeStep
    ? step === "customize"
      ? `${t("roomReady")} · ${t("stepOf", { current: 1, total: 2 })}`
      : t("stepOf", { current: 2, total: 2 })
    : variant === "created"
      ? t("roomReady")
      : `${t("room")} ${code}`;

  const shareLink = async () => {
    try {
      await navigator.share({ text: shareText, url: roomUrl });
      onShared("system_share");
    } catch {
      // Closing the system share sheet also rejects; nothing to report.
    }
  };

  return (
    <div
      ref={modalRef}
      className="result-modal invite-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={step === "invite" ? descriptionId : undefined}
    >
      <button
        className="modal-backdrop"
        type="button"
        aria-hidden="true"
        tabIndex={-1}
        onClick={onClose}
      />
      <div ref={cardRef} className="result-card invite-card">
        <button
          className="modal-close"
          type="button"
          aria-label={t("closeInvite")}
          onClick={onClose}
        >
          ×
        </button>
        <p className="eyebrow">{eyebrow}</p>
        {step === "customize" && customizeStep ? (
          customizeStep({ next: () => setStep("invite"), titleId })
        ) : (
          <>
            <h2 id={titleId}>{t("inviteTitle")}</h2>
            <p id={descriptionId} className="invite-description">
              {t("inviteCopy")}
            </p>

            <figure className="invite-qr">
              <QrCode value={qrUrl} label={t("scanToJoin")} />
              <figcaption>{t("scanToJoin")}</figcaption>
            </figure>

            <div className="invite-link">
              <span id={linkLabelId}>{t("roomLinkLabel")}</span>
              <div className="invite-link-row">
                <input
                  value={roomUrl.replace(/^https?:\/\//, "")}
                  readOnly
                  aria-labelledby={linkLabelId}
                  onFocus={(event) => event.currentTarget.select()}
                />
                <button
                  ref={copyButtonRef}
                  className="invite-copy-button"
                  type="button"
                  onClick={() => void copyLink()}
                >
                  {copyStatus === "copied"
                    ? t("copied")
                    : copyStatus === "failed"
                      ? t("copyFailed")
                      : t("copyLink")}
                </button>
              </div>
            </div>

            <div className="invite-share-actions">
              {canShare && (
                <button
                  className={`${waitingForGuests ? "primary-button" : "secondary-button"} invite-share-button`}
                  type="button"
                  onClick={() => void shareLink()}
                >
                  {t("share")}
                </button>
              )}
              <a
                className="secondary-button invite-whatsapp-button"
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onShared("whatsapp")}
              >
                <WhatsAppIcon />
                <span>WhatsApp</span>
              </a>
            </div>

            <p
              className={`invite-joined ${guestCount > 0 ? "active" : ""}`}
              aria-live="polite"
            >
              <span className="status-dot" aria-hidden="true" />
              {t("guestsJoined", { count: guestCount })}
            </p>

            {waitingForGuests ? (
              <button
                className="text-button invite-solo-button"
                type="button"
                onClick={onClose}
              >
                {t("spinSolo")}
              </button>
            ) : (
              <button className="primary-button" type="button" onClick={onClose}>
                <span>{t("goToWheel")}</span>
                <span className="button-arrow" aria-hidden="true">
                  ↗
                </span>
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// A plain chat bubble: the button names WhatsApp, the icon only marks it as a messenger.
function WhatsAppIcon() {
  return (
    <svg className="invite-whatsapp-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3.2a8.8 8.8 0 0 0-7.6 13.2L3.2 20.8l4.5-1.2A8.8 8.8 0 1 0 12 3.2Z" />
      <path d="M9.1 7.9c.3-.3.7-.3.9 0l1 1.6c.2.3.1.7-.1.9l-.6.6c.6 1.3 1.6 2.3 2.9 2.9l.6-.6c.2-.2.6-.3.9-.1l1.6 1c.3.2.3.6 0 .9l-.8.8c-.6.6-1.6.7-2.4.3a10 10 0 0 1-4.9-4.9c-.4-.8-.3-1.8.3-2.4Z" />
    </svg>
  );
}
