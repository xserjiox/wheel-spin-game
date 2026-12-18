import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  getWheelPresetCategoryLabel,
  getWheelPresets,
  type WheelPreset,
  type WheelSetupSelection,
  type WheelTemplate,
  useWheelTemplates,
  WheelTemplateError,
} from "@/entities/wheel-template";
import { trackAnalyticsEvent } from "@/shared/lib/analytics";
import { useI18n } from "@/shared/lib/i18n";
import { isBlankText } from "@/shared/lib/text";

type SetupView = "quick" | "scenarios" | "templates";

export function WheelTemplatePicker({
  onTemplateChange,
}: {
  // refresh: the same choice again, for a new language or a renamed template.
  onTemplateChange: (
    selection: WheelSetupSelection | null,
    options?: { refresh?: boolean },
  ) => void;
}) {
  const { templates, rename, remove } = useWheelTemplates();
  const { locale, t } = useI18n();
  const presets = useMemo(() => getWheelPresets(locale), [locale]);
  const headingId = useId();
  const [view, setView] = useState<SetupView>("quick");
  const [selected, setSelected] = useState<{
    source: "preset" | "template";
    id: string;
  } | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [renameError, setRenameError] = useState("");
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);
  // The choice applied last, to tell a new pick from a refresh of the same choice
  // after the language or the saved templates change.
  const appliedSelection = useRef<string | null>(null);

  useEffect(() => {
    if (!selected) {
      appliedSelection.current = null;
      return;
    }
    const key = `${selected.source}:${selected.id}`;
    const refresh = appliedSelection.current === key;
    appliedSelection.current = key;

    if (selected.source === "preset") {
      const preset = presets.find((candidate) => candidate.id === selected.id);
      if (preset) onTemplateChange(toPresetSelection(preset), { refresh });
      return;
    }

    const template = templates.find((candidate) => candidate.id === selected.id);
    if (template) {
      onTemplateChange(toTemplateSelection(template), { refresh });
    } else {
      setSelected(null);
      setRenamingId(null);
      onTemplateChange(null, { refresh: true });
    }
  }, [onTemplateChange, presets, selected, templates]);

  const chooseDefault = () => {
    setSelected(null);
    setRenamingId(null);
    onTemplateChange(null);
  };

  const choosePreset = (preset: WheelPreset) => {
    setSelected({ source: "preset", id: preset.id });
    setRenamingId(null);
    trackAnalyticsEvent("preset_select");
  };

  const chooseTemplate = (template: WheelTemplate) => {
    setSelected({ source: "template", id: template.id });
    setRenamingId(null);
    trackAnalyticsEvent("template_select");
  };

  const startRename = (template: WheelTemplate) => {
    setName(template.name);
    setRenameError("");
    setConfirmingDeleteId(null);
    setRenamingId(template.id);
  };

  const submitRename = (template: WheelTemplate) => {
    if (isBlankText(name)) {
      setRenameError(t("errorBlankField"));
      return;
    }
    try {
      rename(template.id, name);
      setRenamingId(null);
    } catch (error) {
      setRenameError(
        error instanceof WheelTemplateError && error.code === "TEMPLATE_NAME_TAKEN"
          ? t("errorTemplateNameTaken")
          : t("templateSaveFailed"),
      );
    }
  };

  // The quick tab offers only the default wheel, so opening it drops a scenario or template
  // chosen on another tab; otherwise the room would silently start from that choice.
  const openQuickSetup = () => {
    setView("quick");
    if (!selected) return;
    setSelected(null);
    setRenamingId(null);
    onTemplateChange(null, { refresh: true });
  };

  // Asked inside the card, like the rest of the app, instead of a browser confirm box.
  const deleteTemplate = (template: WheelTemplate) => {
    setConfirmingDeleteId(null);
    remove(template.id);
    if (selected?.source === "template" && selected.id === template.id) {
      chooseDefault();
    }
  };

  return (
    <section className="wheel-setup-picker" aria-labelledby={headingId}>
      <div className="wheel-setup-heading">
        <div>
          <span id={headingId}>{t("wheelSetup")}</span>
          <p>{t("wheelSetupHint")}</p>
        </div>
        <span className="optional">{t("optional")}</span>
      </div>

      <div className="wheel-setup-tabs" role="tablist" aria-label={t("wheelSetup")}>
        <SetupTab active={view === "quick"} onClick={openQuickSetup}>
          {t("quickSetup")}
        </SetupTab>
        <SetupTab active={view === "scenarios"} onClick={() => setView("scenarios")}>
          {t("readyScenarios")}
        </SetupTab>
        <SetupTab active={view === "templates"} onClick={() => setView("templates")}>
          {t("myTemplates")}
          {templates.length > 0 && <i>{templates.length}</i>}
        </SetupTab>
      </div>

      {view === "quick" && (
        <div className="wheel-setup-content">
          <button
            className={`wheel-setup-card ${selected ? "" : "selected"}`}
            type="button"
            aria-pressed={!selected}
            onClick={chooseDefault}
          >
            <span className="wheel-setup-card-icon" aria-hidden="true">
              ↻
            </span>
            <span>
              <strong>{t("quickWheel")}</strong>
              <small>{t("quickWheelCopy")}</small>
            </span>
            <b>{t("defaultSlots")}</b>
          </button>
        </div>
      )}

      {view === "scenarios" && (
        <div className="wheel-setup-content preset-grid">
          {presets.map((preset) => {
            const isSelected =
              selected?.source === "preset" && selected.id === preset.id;
            return (
              <button
                className={`preset-card ${isSelected ? "selected" : ""}`}
                type="button"
                key={preset.id}
                aria-pressed={isSelected}
                onClick={() => choosePreset(preset)}
              >
                <span className="preset-card-meta">
                  {getWheelPresetCategoryLabel(locale, preset.category)}
                  <i>
                    {preset.selectionMode === "ELIMINATION"
                      ? t("noRepeatsShort")
                      : t("repeatsShort")}
                  </i>
                </span>
                <strong>{preset.name}</strong>
                <small>{preset.description}</small>
                <span className="preset-card-count">
                  {t("choiceCount", { count: preset.options.length })}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {view === "templates" && (
        <div className="wheel-setup-content template-library">
          {templates.length === 0 ? (
            <div className="template-library-empty">
              <strong>{t("noTemplates")}</strong>
              <p>{t("noTemplatesCopy")}</p>
            </div>
          ) : (
            templates.map((template) => {
              const isSelected =
                selected?.source === "template" && selected.id === template.id;
              return (
                <article
                  className={`template-library-card ${isSelected ? "selected" : ""}`}
                  key={template.id}
                >
                  {renamingId === template.id ? (
                    // Not a <form>: the picker sits inside the create-room form, and a nested
                    // form makes the browser submit the page instead of renaming.
                    <div
                      className="template-library-rename"
                      role="group"
                      aria-label={t("templateName")}
                    >
                      <input
                        value={name}
                        maxLength={60}
                        aria-label={t("templateName")}
                        aria-invalid={renameError ? true : undefined}
                        onChange={(event) => {
                          setName(event.target.value);
                          setRenameError("");
                        }}
                        onKeyDown={(event) => {
                          // Enter would otherwise create the room.
                          if (event.key === "Enter") {
                            event.preventDefault();
                            if (!event.nativeEvent.isComposing) submitRename(template);
                          }
                          if (event.key === "Escape") {
                            event.preventDefault();
                            setRenamingId(null);
                          }
                        }}
                        autoFocus
                        required
                      />
                      <button type="button" onClick={() => submitRename(template)}>
                        {t("saveName")}
                      </button>
                      <button type="button" onClick={() => setRenamingId(null)}>
                        {t("cancel")}
                      </button>
                      {renameError && (
                        <p className="form-error" role="alert">
                          {renameError}
                        </p>
                      )}
                    </div>
                  ) : confirmingDeleteId === template.id ? (
                    <div className="template-library-confirm" role="group">
                      <p>{t("deleteTemplateConfirm")}</p>
                      <button type="button" onClick={() => deleteTemplate(template)}>
                        {t("deleteTemplate")}
                      </button>
                      <button type="button" onClick={() => setConfirmingDeleteId(null)}>
                        {t("cancel")}
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        className="template-library-select"
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => chooseTemplate(template)}
                      >
                        <span>
                          <strong>{template.name}</strong>
                          <small>
                            {t("choiceCount", { count: template.options.length })}
                            {" · "}
                            {template.selectionMode === "ELIMINATION"
                              ? t("noRepeatsShort")
                              : t("repeatsShort")}
                          </small>
                        </span>
                        <b aria-hidden="true">{isSelected ? "✓" : "→"}</b>
                      </button>
                      <div className="template-library-actions">
                        <button type="button" onClick={() => startRename(template)}>
                          {t("renameTemplate")}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingId(null);
                            setConfirmingDeleteId(template.id);
                          }}
                        >
                          {t("deleteTemplate")}
                        </button>
                      </div>
                    </>
                  )}
                </article>
              );
            })
          )}
          <p className="template-local-hint">{t("templatesLocalHint")}</p>
        </div>
      )}
    </section>
  );
}

function SetupTab({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      className={active ? "active" : ""}
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function toPresetSelection(preset: WheelPreset): WheelSetupSelection {
  return {
    id: preset.id,
    source: "preset",
    name: preset.name,
    roomTitle: preset.name,
    options: preset.options,
    selectionMode: preset.selectionMode,
  };
}

function toTemplateSelection(template: WheelTemplate): WheelSetupSelection {
  return {
    id: template.id,
    source: "template",
    name: template.name,
    roomTitle: template.roomTitle ?? template.name,
    options: template.options,
    selectionMode: template.selectionMode,
  };
}
