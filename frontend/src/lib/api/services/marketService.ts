import { apiClient } from "../client";
import type { MarketHiring } from "../../../types/hiring";

export interface MarketPulseQuery {
  city?: string;
  state?: string;
  country?: string;
  career?: string;
  domain?: string;
}
export interface MarketSignal {
  id: string;
  title: string;
  demand: string;
  trend: string;
  openingsCount?: number | null;
}
export interface MarketPulseData {
  location: string | null;
  locationLabel?: string | null;
  isDemo: boolean;
  providerStatus?: string;
  sourceType?: string;
  freshness?: string;
  retrievedAt?: string;
  source?: string;
  sourceUrl?: string;
  signals: MarketSignal[];
  referenceDataNotice?: string;
}
// A named career already determines its domain. Sending the profile's domain as well makes the
// API reject the request whenever the two differ (e.g. a career switcher).
const params = (query: MarketPulseQuery) =>
  new URLSearchParams(
    Object.entries({
      location: query.city || query.state || query.country,
      career: query.career,
      domain: query.career ? undefined : query.domain,
    }).filter(([, value]) => value) as string[][],
  ).toString();

export const marketService = {
  async getMarketPulse(query: MarketPulseQuery): Promise<MarketPulseData> {
    const suffix = params(query);
    const data = (
      await apiClient.get<any>(`/api/v1/market/pulse${suffix ? `?${suffix}` : ""}`, {
        authContext: "individual",
      })
    ).data;
    const metadata = data.metadata || {};
    const providerStatus =
      metadata.providerStatus ||
      (data.metadata ? (metadata.isSimulation ? "reference_fallback" : "verified_live") : "no_data");
    return {
      location: data.location?.name || null,
      locationLabel:
        [
          data.location?.name,
          data.location?.region,
          data.location?.countryCode === "IN" ? "India" : data.location?.countryCode,
        ]
          .filter(Boolean)
          .join(", ") || null,
      isDemo: providerStatus !== "verified_live",
      providerStatus,
      sourceType: metadata.sourceType,
      freshness: metadata.freshness,
      retrievedAt: metadata.retrievedAt,
      source: metadata.source,
      sourceUrl: metadata.sourceUrl,
      referenceDataNotice: data.referenceDataNotice,
      signals: (data.topRoles || []).map((role: any) => ({
        id: role.careerId,
        title: role.career,
        demand:
          role.openingsCount != null
            ? `${role.openingsCount} openings`
            : `${Math.round(role.demandIndex)} / 100`,
        trend: role.trend,
        openingsCount: role.openingsCount,
      })),
    };
  },
  /** Published Indian hiring figures for the city, the career and its skills. */
  async getHiring(query: MarketPulseQuery) {
    const suffix = params(query);
    return (
      await apiClient.get<MarketHiring>(`/api/v1/market/hiring${suffix ? `?${suffix}` : ""}`, {
        authContext: "individual",
      })
    ).data;
  },
  async getRoles(query: MarketPulseQuery) {
    const suffix = params(query);
    return (
      await apiClient.get<any>(`/api/v1/market/roles${suffix ? `?${suffix}` : ""}`, {
        authContext: "individual",
      })
    ).data;
  },
  async getSkills(query: MarketPulseQuery) {
    const suffix = params(query);
    return (
      await apiClient.get<any>(`/api/v1/market/skills${suffix ? `?${suffix}` : ""}`, {
        authContext: "individual",
      })
    ).data;
  },
};
