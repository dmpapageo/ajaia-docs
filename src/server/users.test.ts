import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "@/db/test-db";
import type { DB } from "@/db/types";
import { ValidationError } from "./errors";
import { findOrCreateUserByEmail, getUserById, normalizeEmail } from "./users";

describe("normalizeEmail", () => {
  it("trims and lowercases", () => {
    expect(normalizeEmail("  Alice@Example.COM ")).toBe("alice@example.com");
  });

  it.each(["", "   ", "alice", "alice@", "@example.com", "alice@example", "a b@example.com", "a@b@c.com"])(
    "rejects %j",
    (bad) => {
      expect(() => normalizeEmail(bad)).toThrow(ValidationError);
    },
  );
});

describe("findOrCreateUserByEmail", () => {
  let db: DB;
  beforeEach(async () => {
    db = await createTestDb();
  });

  it("creates a user with a name from the capitalized local part", async () => {
    const user = await findOrCreateUserByEmail(db, "dave@example.com");
    expect(user.email).toBe("dave@example.com");
    expect(user.name).toBe("Dave");
    expect(user.id).toBeTruthy();
  });

  it("is idempotent and case-insensitive", async () => {
    const a = await findOrCreateUserByEmail(db, "Erin@Example.com");
    const b = await findOrCreateUserByEmail(db, "  erin@example.COM ");
    expect(b.id).toBe(a.id);
    expect(a.email).toBe("erin@example.com");
  });

  it("throws ValidationError for an invalid email", async () => {
    await expect(findOrCreateUserByEmail(db, "nope")).rejects.toThrow(ValidationError);
  });
});

describe("getUserById", () => {
  it("returns the user, or null for an unknown or malformed id", async () => {
    const db = await createTestDb();
    const user = await findOrCreateUserByEmail(db, "frank@example.com");
    expect((await getUserById(db, user.id))?.email).toBe("frank@example.com");
    expect(await getUserById(db, "00000000-0000-4000-8000-000000000000")).toBeNull();
    expect(await getUserById(db, "not-a-uuid")).toBeNull();
  });
});
