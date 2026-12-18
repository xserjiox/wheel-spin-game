import { describe, expect, it } from "vitest";
import {
  joinRoomSchema,
  optionSchema,
  titleSchema,
} from "../src/modules/rooms/contracts/room.contracts";

describe("text that looks empty", () => {
  it("refuses a name made only of zero-width and other invisible characters", () => {
    expect(joinRoomSchema.safeParse({ name: "\u200b\u200b" }).success).toBe(false);
    expect(joinRoomSchema.safeParse({ name: " \u2060\ufeff\u3164 " }).success).toBe(
      false,
    );
    expect(optionSchema.safeParse({ label: "\u200b" }).success).toBe(false);
  });

  it("keeps names with emoji joiners and other real characters", () => {
    expect(joinRoomSchema.parse({ name: "Ann\u200b" }).name).toBe("Ann\u200b");
    expect(joinRoomSchema.parse({ name: "👩‍👩‍👧" }).name).toBe("👩‍👩‍👧");
  });

  it("turns a pasted line break in a title into a space", () => {
    expect(titleSchema.parse({ title: "Line one\nLine two" }).title).toBe(
      "Line one Line two",
    );
    expect(titleSchema.parse({ title: "\n\nLunch\r\n" }).title).toBe("Lunch");
  });
});
