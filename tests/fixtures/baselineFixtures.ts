import type { Page } from "@playwright/test";

export const ALL_15_TEMPLATE_IDS = [
  "terminal-cli",
  "neo-brutal-zine",
  "wabi-sabi-zen",
  "polaroid-studio",
  "cyber-hud",
  "kinetic-gallery",
  "retro-os",
  "editorial-broadsheet",
  "liquid-glass",
  "noir-editorial",
  "swiss-index",
  "sidebar-command",
  "bento-hub",
  "masonry-wall",
  "dual-craft",
] as const;

/**
 * Deterministic inline SVG placeholder returned for external Unsplash hotlinks
 * during visual regression tests so screenshots are 100% reproducible offline
 * and immune to CDN latency or upstream image changes.
 */
function deterministicPlaceholderSvg(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const h1 = hash % 360;
  const h2 = (h1 + 42) % 360;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="hsl(${h1}, 32%, 34%)"/>
        <stop offset="100%" stop-color="hsl(${h2}, 38%, 22%)"/>
      </linearGradient>
    </defs>
    <rect width="800" height="600" fill="url(#g)"/>
    <circle cx="400" cy="240" r="92" fill="rgba(255,255,255,0.16)"/>
    <rect x="240" y="365" width="320" height="120" rx="60" fill="rgba(255,255,255,0.12)"/>
  </svg>`;
}

/**
 * Intercepts external third-party image and Google Font requests so Playwright
 * baseline tests are fully deterministic and runnable without internet flakiness.
 */
export async function stabilizeTestNetwork(page: Page): Promise<void> {
  await page.route("**/*fonts.googleapis.com/**", (route) =>
    route.fulfill({ status: 200, contentType: "text/css", body: "" })
  );
  await page.route("**/*fonts.gstatic.com/**", (route) =>
    route.fulfill({ status: 200, contentType: "font/woff2", body: Buffer.alloc(0) })
  );
  await page.route("**/*images.unsplash.com/**", (route) => {
    const svg = deterministicPlaceholderSvg(route.request().url());
    return route.fulfill({
      status: 200,
      contentType: "image/svg+xml",
      body: svg,
    });
  });
}

/**
 * Injects an isolated mocked Supabase session and sample portfolios for
 * non-destructive Dashboard testing without touching live Supabase data.
 */
export async function mockIsolatedSupabaseDashboard(page: Page): Promise<void> {
  const mockUser = {
    id: "00000000-0000-4000-8000-000000000001",
    aud: "authenticated",
    role: "authenticated",
    email: "qa-baseline@portforyow.local",
    user_metadata: { full_name: "Baseline Tester" },
    app_metadata: { provider: "email" },
    created_at: "2026-01-01T00:00:00.000Z",
  };

  const mockSession = {
    access_token: "mock-access-token",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    refresh_token: "mock-refresh-token",
    user: mockUser,
  };

  const mockPortfolios = [
    {
      id: "11111111-1111-4111-8111-111111111111",
      user_id: mockUser.id,
      name: "Haruka Monograph",
      handle: "haruka-takahashi",
      description: "Spatial architecture monograph baseline fixture",
      template_id: "wabi-sabi-zen",
      mode: "template",
      status: "published",
      theme_bg: "#F6F3EC",
      theme_accent: "#B83B2A",
      theme_text: "#1F1D1A",
      section_count: 4,
      data: {},
      created_at: "2026-12-20T10:00:00.000Z",
      updated_at: "2026-12-26T10:00:00.000Z",
    },
    {
      id: "22222222-2222-4222-8222-222222222222",
      user_id: mockUser.id,
      name: "Alex Noir Draft",
      handle: "alex-rivera",
      description: "Dark monochrome architecture fixture",
      template_id: "noir-monochrome",
      mode: "template",
      status: "draft",
      theme_bg: "#111111",
      theme_accent: "#4E7276",
      theme_text: "#E8E8E8",
      section_count: 6,
      data: {},
      created_at: "2026-12-21T10:00:00.000Z",
      updated_at: "2026-12-27T10:00:00.000Z",
    },
  ];

  // Seed Supabase localStorage auth token before app boots
  await page.addInitScript((session) => {
    const ref = "andshonhztmlimdgpmmh";
    window.localStorage.setItem(`sb-${ref}-auth-token`, JSON.stringify(session));
  }, mockSession);

  await page.route("**/*.supabase.co/auth/v1/user**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(mockUser),
    })
  );

  await page.route("**/*.supabase.co/rest/v1/portfolios**", (route) => {
    const method = route.request().method();
    if (method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(mockPortfolios),
      });
    }
    if (method === "POST") {
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify(mockPortfolios[0]),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(mockPortfolios[0]),
    });
  });
}
