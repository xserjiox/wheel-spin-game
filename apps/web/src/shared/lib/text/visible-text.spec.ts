import { describe, expect, it } from "vitest";
import { flattenLineBreaks, isBlankText } from "./visible-text";

describe("visible text", () => {
  it("treats spaces and invisible characters as blank", () => {
    expect(isBlankText("   ")).toBe(true);
    expect(isBlankText("\u200b\u200b")).toBe(true);
    expect(isBlankText(" \u2060\ufeff\u3164 ")).toBe(true);
  });

  it("keeps real text, emoji included", () => {
    expect(isBlankText("Ann")).toBe(false);
    expect(isBlankText("👩‍👩‍👧")).toBe(false);
  });

  it("turns line breaks into spaces", () => {
    expect(flattenLineBreaks("One\nTwo\r\nThree")).toBe("One Two Three");
  });
});
