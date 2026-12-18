// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { FormEvent } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/shared/lib/i18n";
import { SaveWheelTemplate } from "./SaveWheelTemplate";
import { WheelTemplatePicker } from "./WheelTemplatePicker";

describe("wheel template flow", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => cleanup());

  it("saves, selects, renames, and deletes a local template", () => {
    const onStatus = vi.fn();
    const saveView = render(
      <I18nProvider>
        <SaveWheelTemplate
          title="Friday lunch"
          options={["Pizza", "Sushi"]}
          onStatus={onStatus}
        />
      </I18nProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Save slots" }));
    fireEvent.click(screen.getByRole("button", { name: "Save template" }));
    expect(onStatus).toHaveBeenCalledWith("Template “Friday lunch” saved");
    saveView.unmount();

    const onTemplateChange = vi.fn();
    render(
      <I18nProvider>
        <WheelTemplatePicker onTemplateChange={onTemplateChange} />
      </I18nProvider>,
    );

    fireEvent.click(screen.getByRole("tab", { name: /My templates/ }));
    const savedOption = screen.getByRole("button", {
      name: /Friday lunch 2 choices/,
    });
    fireEvent.click(savedOption);
    expect(onTemplateChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        name: "Friday lunch",
        options: ["Pizza", "Sushi"],
        selectionMode: "REPEAT",
      }),
      { refresh: false },
    );

    fireEvent.click(screen.getByRole("button", { name: "Rename" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Template name" }), {
      target: { value: "Dinner" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save name" }));
    expect(screen.getByRole("button", { name: /Dinner 2 choices/ })).toBeTruthy();
    // Renaming the chosen template re-applies it as a refresh, which keeps a typed title.
    expect(onTemplateChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ name: "Dinner" }),
      { refresh: true },
    );

    // Deleting asks inside the card first.
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(screen.getByText("Delete this template?")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(screen.queryByRole("button", { name: /Dinner 2 choices/ })).toBeNull();
  });

  it("renames with Enter inside the create-room form without submitting it", () => {
    window.localStorage.setItem(
      "gatherwheel-templates",
      JSON.stringify({
        version: 2,
        templates: [
          {
            id: "lunch",
            name: "Friday lunch",
            options: ["Pizza", "Sushi"],
            selectionMode: "REPEAT",
            createdAt: "2026-01-01T00:00:00.000Z",
            updatedAt: "2026-01-01T00:00:00.000Z",
          },
        ],
      }),
    );
    const onCreate = vi.fn((event: FormEvent) => event.preventDefault());
    render(
      <I18nProvider>
        <form onSubmit={onCreate}>
          <WheelTemplatePicker onTemplateChange={vi.fn()} />
        </form>
      </I18nProvider>,
    );

    fireEvent.click(screen.getByRole("tab", { name: /My templates/ }));
    fireEvent.click(screen.getByRole("button", { name: "Rename" }));
    const field = screen.getByRole("textbox", { name: "Template name" });
    // The rename controls must not be a form of their own inside the page's form.
    expect(field.closest("form")?.querySelector("form")).toBeNull();
    fireEvent.change(field, { target: { value: "Dinner" } });
    fireEvent.keyDown(field, { key: "Enter" });

    expect(onCreate).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /Dinner 2 choices/ })).toBeTruthy();
  });

  it("goes back to the default wheel when the quick tab is opened", () => {
    const onTemplateChange = vi.fn();
    render(
      <I18nProvider>
        <WheelTemplatePicker onTemplateChange={onTemplateChange} />
      </I18nProvider>,
    );

    fireEvent.click(screen.getByRole("tab", { name: "Scenarios" }));
    fireEvent.click(screen.getByRole("button", { name: /Icebreaker questions/ }));
    fireEvent.click(screen.getByRole("tab", { name: "Quick" }));

    expect(onTemplateChange).toHaveBeenLastCalledWith(null, { refresh: true });
    expect(
      screen.getByRole("button", { name: /Quick wheel/ }).getAttribute("aria-pressed"),
    ).toBe("true");
  });

  it("applies a localized ready scenario with its recommended mode", () => {
    const onTemplateChange = vi.fn();
    render(
      <I18nProvider>
        <WheelTemplatePicker onTemplateChange={onTemplateChange} />
      </I18nProvider>,
    );

    fireEvent.click(screen.getByRole("tab", { name: "Scenarios" }));
    fireEvent.click(screen.getByRole("button", { name: /Icebreaker questions/ }));

    expect(onTemplateChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        source: "preset",
        roomTitle: "Icebreaker questions",
        selectionMode: "ELIMINATION",
      }),
      { refresh: false },
    );
  });
});
