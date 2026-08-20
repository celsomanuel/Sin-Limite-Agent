import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

// --- Scenario knobs the mock reads -----------------------------------------
// `mockUser`         — what getUser() resolves to (a refreshed session ⇒ user,
//                      or null for the logged-out path).
// `refreshedCookies` — cookies Supabase writes via setAll() during getUser(),
//                      i.e. the freshly *rotated* auth token. The whole point
//                      of the test is that these must survive onto whatever
//                      response the middleware returns — including redirects.
let mockUser: { id: string } | null = null;
let refreshedCookies: Array<{
  name: string;
  value: string;
  options: Record<string, unknown>;
}> = [];

vi.mock("@supabase/ssr", () => ({
  createServerClient: (
    _url: string,
    _key: string,
    opts: {
      cookies: { setAll: (c: typeof refreshedCookies) => void };
    },
  ) => ({
    auth: {
      // Mirrors real auth-js: an expired access token is transparently
      // refreshed inside getUser(), which rotates the refresh token and
      // pushes the new cookies through setAll() before resolving.
      getUser: async () => {
        if (refreshedCookies.length) opts.cookies.setAll(refreshedCookies);
        return { data: { user: mockUser } };
      },
    },
  }),
}));

// Imported after the mock is registered.
const { middleware } = await import("./middleware");

beforeEach(() => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://test.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";
  mockUser = null;
  refreshedCookies = [];
});

afterEach(() => vi.clearAllMocks());

const ROTATED = {
  name: "sb-test-auth-token",
  value: "rotated-refresh-token",
  options: { path: "/", httpOnly: true },
};

describe("middleware — refreshed auth cookies survive redirects", () => {
  it("carries the rotated token when redirecting a signed-in user off /login", async () => {
    mockUser = { id: "user-1" };
    refreshedCookies = [ROTATED];

    const res = await middleware(
      new NextRequest("https://app.test/login"),
    );

    // Redirect to /dashboard…
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/dashboard");
    // …and the rotated cookie MUST ride along, otherwise the browser keeps
    // replaying the now-consumed refresh token and the session wedges until
    // the user manually clears cookies.
    expect(res.cookies.get(ROTATED.name)?.value).toBe(ROTATED.value);
  });

  it("carries the rotated token when redirecting an unauth user to /login", async () => {
    mockUser = null;
    // Even on the logged-out path getUser() may emit cookie writes (e.g.
    // clearing a dead session); those must not be dropped on the redirect.
    refreshedCookies = [{ ...ROTATED, value: "cleared" }];

    const res = await middleware(
      new NextRequest("https://app.test/dashboard"),
    );

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/login");
    expect(res.cookies.get(ROTATED.name)?.value).toBe("cleared");
  });

  it("redirects a signed-in user with an invite token to /join/<token>", async () => {
    mockUser = { id: "user-1" };
    refreshedCookies = [ROTATED];

    const res = await middleware(
      new NextRequest("https://app.test/login?invite=abc123"),
    );

    expect(res.headers.get("location")).toContain("/join/abc123");
    expect(res.cookies.get(ROTATED.name)?.value).toBe(ROTATED.value);
  });

  it("passes through (no redirect) for a signed-in user on a protected page", async () => {
    mockUser = { id: "user-1" };
    refreshedCookies = [ROTATED];

    const res = await middleware(
      new NextRequest("https://app.test/dashboard"),
    );

    // No redirect — the normal NextResponse.next() already carries cookies.
    expect(res.headers.get("location")).toBeNull();
    expect(res.cookies.get(ROTATED.name)?.value).toBe(ROTATED.value);
  });
});

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

describe("middleware — x-request-id", () => {
  it("generates a valid UUID v4 when the request has no x-request-id", async () => {
    mockUser = null;

    const res = await middleware(new NextRequest("https://app.test/"));

    expect(res.headers.get("x-request-id")).toMatch(UUID_V4);
  });

  it("echoes back a valid incoming UUID v4 unchanged", async () => {
    mockUser = null;
    const incoming = "123e4567-e89b-42d3-a456-426614174000";

    const res = await middleware(
      new NextRequest("https://app.test/", {
        headers: { "x-request-id": incoming },
      }),
    );

    expect(res.headers.get("x-request-id")).toBe(incoming);
  });

  // The Fetch `Headers` implementation NextRequest is built on rejects
  // CR/LF in header values outright (TypeError), so a literal
  // newline-in-header can't be constructed here — an arbitrary
  // non-UUID string and an over-length value exercise the same
  // "doesn't match the strict pattern" rejection path in practice.
  it.each([
    ["empty string", ""],
    ["arbitrary non-UUID string", "not-a-uuid"],
    ["over-length value", "123e4567-e89b-42d3-a456-426614174000-extra-junk"],
  ])("replaces an invalid x-request-id (%s) with a newly generated UUID", async (_label, invalid) => {
    mockUser = null;

    const res = await middleware(
      new NextRequest("https://app.test/", {
        headers: { "x-request-id": invalid },
      }),
    );

    const outgoing = res.headers.get("x-request-id");
    expect(outgoing).toMatch(UUID_V4);
    expect(outgoing).not.toBe(invalid);
  });

  it("preserves refreshed auth cookies alongside x-request-id, with and without an incoming value", async () => {
    mockUser = { id: "user-1" };
    refreshedCookies = [ROTATED];

    const withoutIncoming = await middleware(
      new NextRequest("https://app.test/dashboard"),
    );
    expect(withoutIncoming.cookies.get(ROTATED.name)?.value).toBe(
      ROTATED.value,
    );
    expect(withoutIncoming.headers.get("x-request-id")).toMatch(UUID_V4);

    const withIncoming = await middleware(
      new NextRequest("https://app.test/dashboard", {
        headers: { "x-request-id": "123e4567-e89b-42d3-a456-426614174000" },
      }),
    );
    expect(withIncoming.cookies.get(ROTATED.name)?.value).toBe(
      ROTATED.value,
    );
    expect(withIncoming.headers.get("x-request-id")).toBe(
      "123e4567-e89b-42d3-a456-426614174000",
    );
  });
});
