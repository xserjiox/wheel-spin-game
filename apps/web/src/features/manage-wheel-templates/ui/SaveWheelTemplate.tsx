import { type FormEvent, useEffect, useState } from "react";
import {
  type WheelSelectionMode,
  useWheelTemplates,
  WheelTemplateError,
} from "@/entities/wheel-template";
import { trackAnalyticsEvent } from "@/shared/lib/analytics";
import { useI18n } from "@/shared/lib/i18n";
import { isBlankText } from "@/shared/lib/text";

export function SaveWheelTemplate({
  title,
  options,
  selectionMode = "REPEAT",
  onStatus,
}: {
  title: string;
  options: string[];
  selectionMode?: WheelSelectionMode;
  onStatus: (message: string) => void;
}) {
  const { create } = useWheelTemplates();
  const { t } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const [name, setName] = useState(title);
  const [saving, setSaving] = useState(false);
  const [nameError, setNameError] = useState("");

  useEffect(() => {
    if (!expanded) setName(title);
  }, [expanded, title]);

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    // An empty name used to be ignored without a word; now the form says what is wrong.
    if (isBlankText(name)) {
      setNameError(t("errorBlankField"));
      return;
    }
    setSaving(true);

    try {
      const template = create(name, options, title, selectionMode);
      onStatus(t("templateSaved", { name: template.name }));
      trackAnalyticsEvent("template_save");
      setExpanded(false);
    } catch (error) {
      if (error instanceof WheelTemplateError && error.code === "TEMPLATE_NAME_TAKEN") {
        setNameError(t("errorTemplateNameTaken"));
        return;
      }
      onStatus(
        error instanceof WheelTemplateError && error.code === "TEMPLATE_LIMIT"
          ? t("templateLimitReached")
          : t("templateSaveFailed"),
      );
    } finally {
      setSaving(false);
    }
  };

  if (!expanded) {
    return (
      <button
        className="template-save-trigger"
        type="button"
        disabled={options.length < 2}
        onClick={() => setExpanded(true)}
      >
        <span aria-hidden="true">＋</span>
        {t("saveSlots")}
      </button>
    );
  }

  return (
    <form className="template-save-form" onSubmit={save}>
      <label>
        <span>{t("templateName")}</span>
        <input
          value={name}
          maxLength={60}
          onChange={(event) => {
            setName(event.target.value);
            setNameError("");
          }}
          aria-invalid={nameError ? true : undefined}
          autoFocus
          required
        />
      </label>
      {nameError && (
        <p className="form-error" role="alert">
          {nameError}
        </p>
      )}
      <div>
        <button className="template-confirm-button" disabled={saving}>
          {saving ? t("saving") : t("saveTemplate")}
        </button>
        <button
          className="template-cancel-button"
          type="button"
          onClick={() => {
            setExpanded(false);
            setNameError("");
          }}
        >
          {t("cancel")}
        </button>
      </div>
    </form>
  );
}
