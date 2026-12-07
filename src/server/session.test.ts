import { describe, expect, it } from "vitest";
import { signSessionToken, verifySessionToken } from "./session";

const SECRET = "test-secret";
const USER_ID = "3f1c2b4a-5d6e-4f70-8a9b-0c1d2e3f4a5b";

describe("session tokens", () => {
  it("roundtrips a user id", () => {
    const token = signSessionToken(USER_ID, SECRET);
    expect(token.startsWith(`${USER_ID}.`)).toBe(true);
    expect(verifySessionToken(token, SECRET)).toBe(USER_ID);
  });

  it("rejects a tampered signature", () => {
    const token = signSessionToken(USER_ID, SECRET);
    const last = token.at(-1) === "A" ? "B" : "A";
    expect(verifySessionToken(token.slice(0, -1) + last, SECRET)).toBeNull();
  });

  it("rejects a swapped user id", () => {
    const sig = signSessionToken(USER_ID, SECRET).split(".")[1];
    const other = "00000000-0000-4000-8000-000000000000";
    expect(verifySessionToken(`${other}.${sig}`, SECRET)).toBeNull();
  });

  it("rejects a token signed with a different secret", () => {
    expect(verifySessionToken(signSessionToken(USER_ID, "other"), SECRET)).toBeNull();
  });

  it.each(["", ".", "abc", `${USER_ID}.`, `.${"x".repeat(43)}`, `${USER_ID}.short`, "a.b.c"])(
    "returns null for malformed token %j",
    (bad) => {
      expect(verifySessionToken(bad, SECRET)).toBeNull();
    },
  );
});
