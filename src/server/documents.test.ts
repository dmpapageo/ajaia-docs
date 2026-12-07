import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createTestDb } from "@/db/test-db";
import { documentShares, documents, users, type User } from "@/db/schema";
import type { DB } from "@/db/types";
import { ForbiddenError, NotFoundError, ValidationError } from "./errors";
import {
  MAX_CONTENT_BYTES,
  MAX_TITLE_LENGTH,
  createDocument,
  deleteDocument,
  getDocumentForUser,
  listDocumentsForUser,
  listShares,
  renameDocument,
  shareDocument,
  unshareDocument,
  updateDocumentContent,
} from "./documents";

let db: DB;
let alice: User;
let bob: User;
let carol: User;

const MISSING_ID = "00000000-0000-4000-8000-000000000000";

beforeEach(async () => {
  db = await createTestDb();
  [alice, bob, carol] = await db
    .insert(users)
    .values([
      { email: "alice@example.com", name: "Alice" },
      { email: "bob@example.com", name: "Bob" },
      { email: "carol@example.com", name: "Carol" },
    ])
    .returning();
});

async function setUpdatedAt(id: string, iso: string) {
  await db.update(documents).set({ updatedAt: new Date(iso) }).where(eq(documents.id, id));
}

describe("createDocument", () => {
  it("defaults title and content", async () => {
    const doc = await createDocument(db, alice.id);
    expect(doc.title).toBe("Untitled document");
    expect(doc.content).toBe("");
    expect(doc.ownerId).toBe(alice.id);
  });

  it("uses the default title when the title is blank", async () => {
    const doc = await createDocument(db, alice.id, { title: "   " });
    expect(doc.title).toBe("Untitled document");
  });

  it("trims the title and sanitizes content", async () => {
    const doc = await createDocument(db, alice.id, {
      title: "  Plan  ",
      content: "<p>Hi</p><script>alert(1)</script>",
    });
    expect(doc.title).toBe("Plan");
    expect(doc.content).toBe("<p>Hi</p>");
  });

  it("rejects an over-long title and over-large content", async () => {
    await expect(createDocument(db, alice.id, { title: "x".repeat(MAX_TITLE_LENGTH + 1) })).rejects.toBeInstanceOf(ValidationError);
    await expect(
      createDocument(db, alice.id, { content: `<p>${"x".repeat(MAX_CONTENT_BYTES)}</p>` }),
    ).rejects.toBeInstanceOf(ValidationError);
  });
});

describe("listDocumentsForUser", () => {
  it("separates owned and shared documents, newest first, with owner and role", async () => {
    const a1 = await createDocument(db, alice.id, { title: "A1" });
    const a2 = await createDocument(db, alice.id, { title: "A2" });
    const b1 = await createDocument(db, bob.id, { title: "B1" });
    const b2 = await createDocument(db, bob.id, { title: "B2" });
    await createDocument(db, carol.id, { title: "C1" });
    await setUpdatedAt(a1.id, "2026-01-02T00:00:00Z");
    await setUpdatedAt(a2.id, "2026-01-01T00:00:00Z");
    await setUpdatedAt(b1.id, "2026-01-01T00:00:00Z");
    await setUpdatedAt(b2.id, "2026-01-03T00:00:00Z");
    await shareDocument(db, b1.id, bob.id, "alice@example.com", "viewer");
    await shareDocument(db, b2.id, bob.id, "alice@example.com", "editor");

    const { owned, shared } = await listDocumentsForUser(db, alice.id);
    expect(owned.map((d) => d.title)).toEqual(["A1", "A2"]);
    expect(owned[0]).toEqual({ id: a1.id, title: "A1", updatedAt: new Date("2026-01-02T00:00:00Z") });
    expect(shared.map((d) => d.title)).toEqual(["B2", "B1"]);
    expect(shared[0]).toMatchObject({ id: b2.id, ownerEmail: "bob@example.com", ownerName: "Bob", role: "editor" });
    expect(shared[1].role).toBe("viewer");
  });

  it("returns empty lists for a user with nothing", async () => {
    await createDocument(db, alice.id);
    expect(await listDocumentsForUser(db, carol.id)).toEqual({ owned: [], shared: [] });
  });
});

describe("getDocumentForUser", () => {
  it("returns owner access and owner details", async () => {
    const doc = await createDocument(db, alice.id, { title: "Mine" });
    const res = await getDocumentForUser(db, doc.id, alice.id);
    expect(res.access).toBe("owner");
    expect(res.document.id).toBe(doc.id);
    expect(res.owner).toEqual({ email: "alice@example.com", name: "Alice" });
  });

  it("returns the share role for shared users", async () => {
    const doc = await createDocument(db, alice.id);
    await shareDocument(db, doc.id, alice.id, "bob@example.com", "viewer");
    expect((await getDocumentForUser(db, doc.id, bob.id)).access).toBe("viewer");
  });

  it("forbids strangers", async () => {
    const doc = await createDocument(db, alice.id);
    await expect(getDocumentForUser(db, doc.id, carol.id)).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("throws NotFoundError for a missing doc or a non-uuid id", async () => {
    await expect(getDocumentForUser(db, MISSING_ID, alice.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(getDocumentForUser(db, "not-a-uuid", alice.id)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("renameDocument", () => {
  it("trims, renames and bumps updatedAt", async () => {
    const doc = await createDocument(db, alice.id);
    await setUpdatedAt(doc.id, "2020-01-01T00:00:00Z");
    const renamed = await renameDocument(db, doc.id, alice.id, "  New name ");
    expect(renamed.title).toBe("New name");
    expect(renamed.updatedAt.getTime()).toBeGreaterThan(new Date("2020-01-01T00:00:00Z").getTime());
  });

  it("rejects empty and over-long titles", async () => {
    const doc = await createDocument(db, alice.id);
    await expect(renameDocument(db, doc.id, alice.id, "   ")).rejects.toBeInstanceOf(ValidationError);
    await expect(renameDocument(db, doc.id, alice.id, "x".repeat(MAX_TITLE_LENGTH + 1))).rejects.toBeInstanceOf(ValidationError);
  });

  it("lets an editor rename but not a viewer or stranger", async () => {
    const doc = await createDocument(db, alice.id);
    await shareDocument(db, doc.id, alice.id, "bob@example.com", "editor");
    await shareDocument(db, doc.id, alice.id, "carol@example.com", "viewer");
    expect((await renameDocument(db, doc.id, bob.id, "Bob's")).title).toBe("Bob's");
    await expect(renameDocument(db, doc.id, carol.id, "Carol's")).rejects.toBeInstanceOf(ForbiddenError);
    const dave = await createUser("dave@example.com");
    await expect(renameDocument(db, doc.id, dave.id, "Dave's")).rejects.toBeInstanceOf(ForbiddenError);
  });
});

async function createUser(email: string) {
  const [u] = await db.insert(users).values({ email, name: email.split("@")[0] }).returning();
  return u;
}

describe("updateDocumentContent", () => {
  it("sanitizes HTML, stripping <script>, and bumps updatedAt", async () => {
    const doc = await createDocument(db, alice.id);
    await setUpdatedAt(doc.id, "2020-01-01T00:00:00Z");
    const updated = await updateDocumentContent(db, doc.id, alice.id, '<h1>T</h1><script>alert("x")</script><p onclick="x()">ok</p>');
    expect(updated.content).toBe("<h1>T</h1><p>ok</p>");
    expect(updated.content).not.toContain("script");
    expect(updated.updatedAt.getTime()).toBeGreaterThan(new Date("2020-01-01T00:00:00Z").getTime());
  });

  it("rejects content over MAX_CONTENT_BYTES (measured in bytes)", async () => {
    const doc = await createDocument(db, alice.id);
    // 3-byte chars: under the limit in characters, over it in bytes.
    const big = `<p>${"€".repeat(Math.ceil(MAX_CONTENT_BYTES / 3) + 1)}</p>`;
    expect(big.length).toBeLessThan(MAX_CONTENT_BYTES);
    await expect(updateDocumentContent(db, doc.id, alice.id, big)).rejects.toBeInstanceOf(ValidationError);
  });

  it("lets an editor update but not a viewer or stranger", async () => {
    const doc = await createDocument(db, alice.id);
    await shareDocument(db, doc.id, alice.id, "bob@example.com", "editor");
    await shareDocument(db, doc.id, alice.id, "carol@example.com", "viewer");
    expect((await updateDocumentContent(db, doc.id, bob.id, "<p>bob</p>")).content).toBe("<p>bob</p>");
    await expect(updateDocumentContent(db, doc.id, carol.id, "<p>carol</p>")).rejects.toBeInstanceOf(ForbiddenError);
    const dave = await createUser("dave@example.com");
    await expect(updateDocumentContent(db, doc.id, dave.id, "<p>dave</p>")).rejects.toBeInstanceOf(ForbiddenError);
    expect((await getDocumentForUser(db, doc.id, alice.id)).document.content).toBe("<p>bob</p>");
  });

  it("throws NotFoundError for a missing document", async () => {
    await expect(updateDocumentContent(db, MISSING_ID, alice.id, "<p/>")).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("shareDocument", () => {
  it("normalizes the email and returns the share entry", async () => {
    const doc = await createDocument(db, alice.id);
    const entry = await shareDocument(db, doc.id, alice.id, "  BOB@Example.COM ", "viewer");
    expect(entry).toEqual({ userId: bob.id, email: "bob@example.com", name: "Bob", role: "viewer" });
  });

  it("creates an account for an unknown email", async () => {
    const doc = await createDocument(db, alice.id);
    const entry = await shareDocument(db, doc.id, alice.id, "New.Person@Example.com", "editor");
    expect(entry).toMatchObject({ email: "new.person@example.com", name: "New.person", role: "editor" });
    const [created] = await db.select().from(users).where(eq(users.email, "new.person@example.com"));
    expect(created.id).toBe(entry.userId);
    expect((await getDocumentForUser(db, doc.id, created.id)).access).toBe("editor");
  });

  it("rejects invalid emails", async () => {
    const doc = await createDocument(db, alice.id);
    await expect(shareDocument(db, doc.id, alice.id, "not an email", "viewer")).rejects.toBeInstanceOf(ValidationError);
    await expect(shareDocument(db, doc.id, alice.id, "", "viewer")).rejects.toBeInstanceOf(ValidationError);
  });

  it("rejects sharing with yourself", async () => {
    const doc = await createDocument(db, alice.id);
    await expect(shareDocument(db, doc.id, alice.id, "Alice@example.com", "editor")).rejects.toBeInstanceOf(ValidationError);
  });

  it("re-sharing updates the role", async () => {
    const doc = await createDocument(db, alice.id);
    await shareDocument(db, doc.id, alice.id, "bob@example.com", "viewer");
    const entry = await shareDocument(db, doc.id, alice.id, "bob@example.com", "editor");
    expect(entry.role).toBe("editor");
    const rows = await db.select().from(documentShares).where(eq(documentShares.documentId, doc.id));
    expect(rows).toHaveLength(1);
    expect(rows[0].role).toBe("editor");
  });

  it("only the owner may share", async () => {
    const doc = await createDocument(db, alice.id);
    await shareDocument(db, doc.id, alice.id, "bob@example.com", "editor");
    await expect(shareDocument(db, doc.id, bob.id, "carol@example.com", "viewer")).rejects.toBeInstanceOf(ForbiddenError);
    await expect(shareDocument(db, doc.id, carol.id, "carol@example.com", "viewer")).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("throws NotFoundError for a missing document", async () => {
    await expect(shareDocument(db, "bad-id", alice.id, "bob@example.com", "viewer")).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("unshareDocument", () => {
  it("removes access", async () => {
    const doc = await createDocument(db, alice.id);
    await shareDocument(db, doc.id, alice.id, "bob@example.com", "editor");
    await unshareDocument(db, doc.id, alice.id, bob.id);
    await expect(getDocumentForUser(db, doc.id, bob.id)).rejects.toBeInstanceOf(ForbiddenError);
    expect((await listDocumentsForUser(db, bob.id)).shared).toEqual([]);
  });

  it("only the owner may unshare", async () => {
    const doc = await createDocument(db, alice.id);
    await shareDocument(db, doc.id, alice.id, "bob@example.com", "editor");
    await shareDocument(db, doc.id, alice.id, "carol@example.com", "editor");
    await expect(unshareDocument(db, doc.id, bob.id, carol.id)).rejects.toBeInstanceOf(ForbiddenError);
    expect((await getDocumentForUser(db, doc.id, carol.id)).access).toBe("editor");
  });
});

describe("listShares", () => {
  it("is visible to owner, editor and viewer, but not strangers", async () => {
    const doc = await createDocument(db, alice.id);
    await shareDocument(db, doc.id, alice.id, "bob@example.com", "editor");
    await shareDocument(db, doc.id, alice.id, "carol@example.com", "viewer");
    const expected = [
      { userId: bob.id, email: "bob@example.com", name: "Bob", role: "editor" },
      { userId: carol.id, email: "carol@example.com", name: "Carol", role: "viewer" },
    ];
    for (const u of [alice, bob, carol]) {
      expect(await listShares(db, doc.id, u.id)).toEqual(expected);
    }
    const dave = await createUser("dave@example.com");
    await expect(listShares(db, doc.id, dave.id)).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe("deleteDocument", () => {
  it("deletes the document and cascades its shares", async () => {
    const doc = await createDocument(db, alice.id);
    await shareDocument(db, doc.id, alice.id, "bob@example.com", "editor");
    await deleteDocument(db, doc.id, alice.id);
    await expect(getDocumentForUser(db, doc.id, alice.id)).rejects.toBeInstanceOf(NotFoundError);
    expect(await db.select().from(documentShares)).toEqual([]);
    expect((await listDocumentsForUser(db, bob.id)).shared).toEqual([]);
  });

  it("only the owner may delete", async () => {
    const doc = await createDocument(db, alice.id);
    await shareDocument(db, doc.id, alice.id, "bob@example.com", "editor");
    await expect(deleteDocument(db, doc.id, bob.id)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(deleteDocument(db, doc.id, carol.id)).rejects.toBeInstanceOf(ForbiddenError);
    expect((await getDocumentForUser(db, doc.id, alice.id)).document.id).toBe(doc.id);
  });

  it("throws NotFoundError for a missing document", async () => {
    await expect(deleteDocument(db, MISSING_ID, alice.id)).rejects.toBeInstanceOf(NotFoundError);
  });
});
