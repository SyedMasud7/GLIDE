/**
 * Address of a published page. Set VITE_PUBLIC_SITE_URL when the deployed site
 * address differs from the address the app is opened at.
 */
const SITE_URL = (import.meta.env.VITE_PUBLIC_SITE_URL || window.location.origin).replace(/\/$/, "");

export const publicPortfolioUrl = (slug: string) => `${SITE_URL}/p/${slug}`;

/** A local address opens only on this computer, so it must not be presented as shareable. */
export const isLocalSite = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(new URL(SITE_URL).hostname);
