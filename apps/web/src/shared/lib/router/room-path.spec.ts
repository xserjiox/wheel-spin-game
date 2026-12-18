import { describe, expect, it } from "vitest";
import { roomCodeFromInput, roomPath } from "./room-path";

describe("room links", () => {
  it("builds an encoded invite path", () => {
    expect(roomPath(" Ab7xK2pQ ")).toBe("/r/Ab7xK2pQ");
    expect(roomPath("room with spaces")).toBe("/r/room%20with%20spaces");
  });

  it("takes the room code out of a pasted invite link", () => {
    expect(roomCodeFromInput(" K7MX4QPA ")).toBe("K7MX4QPA");
    expect(roomCodeFromInput("https://gatherwheel.com/r/K7MX4QPA")).toBe("K7MX4QPA");
    expect(roomCodeFromInput("gatherwheel.com/r/K7MX4QPA?via=qr#top")).toBe("K7MX4QPA");
    expect(roomCodeFromInput("localhost:5173/r/k7mx4qpa/")).toBe("k7mx4qpa");
    expect(roomCodeFromInput(" k7mx 4qpa ")).toBe("k7mx4qpa");
  });
});
