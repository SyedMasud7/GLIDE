import { apiClient } from '../client';

export interface MarketPulseQuery { city?: string; state?: string; country?: string; career?: string; domain?: string }
export interface MarketSignal { id: string; title: string; demand: string; trend: string; openingsCount?: number | null }
export interface MarketPulseData { location: string | null; locationLabel?: string | null; isDemo: boolean; providerStatus?: string; sourceType?: string; freshness?: string; retrievedAt?: string; source?: string; sourceUrl?: string; signals: MarketSignal[]; referenceDataNotice?: string }
export function marketProviderMessage(status?: string): string {
  if (status === 'provider_auth_failed') return 'Market provider authentication failed; GLIDE login is unaffected.';
  if (status === 'temporarily_unavailable') return 'Market provider temporarily unavailable; showing controlled reference data.';
  if (status === 'not_configured') return 'Market data provider not configured; showing controlled reference data.';
  if (status === 'verified_live') return 'Verified provider observations are available.';
  if (status === 'mixed') return 'Verified provider observations are shown alongside reference signals.';
  return 'Controlled reference/simulation data; not live market data.';
}
const params = (query: MarketPulseQuery) => new URLSearchParams(Object.entries({ location: query.city || query.state || query.country, career: query.career, domain: query.domain }).filter(([, value]) => value) as string[][]).toString();

export const marketService = {
  async getMarketPulse(query: MarketPulseQuery): Promise<MarketPulseData> {
    const suffix = params(query); const data = (await apiClient.get<any>(`/api/v1/market/pulse${suffix ? `?${suffix}` : ''}`, { authContext: 'individual' })).data;
    const metadata = data.metadata || {};
    const providerStatus = metadata.providerStatus || (data.metadata ? (metadata.isSimulation ? 'reference_fallback' : 'verified_live') : 'no_data');
    return { location: data.location?.name || null, locationLabel: [data.location?.name, data.location?.region, data.location?.countryCode === 'IN' ? 'India' : data.location?.countryCode].filter(Boolean).join(', ') || null, isDemo: providerStatus !== 'verified_live', providerStatus, sourceType: metadata.sourceType, freshness: metadata.freshness, retrievedAt: metadata.retrievedAt, source: metadata.source, sourceUrl: metadata.sourceUrl, referenceDataNotice: data.referenceDataNotice, signals: (data.topRoles || []).map((role: any) => ({ id: role.careerId, title: role.career, demand: role.openingsCount != null ? `${role.openingsCount} openings` : `${Math.round(role.demandIndex)} / 100`, trend: role.trend, openingsCount: role.openingsCount })) };
  },
  async getMarketIntelligence(query: MarketPulseQuery) {
    const [pulse, skills] = await Promise.all([this.getMarketPulse(query), this.getSkills(query)]);
    const skillSignals = (skills.skills || []).map((skill: any) => ({
      id: skill.skillId,
      title: skill.skill,
      demand: `${Math.round(skill.demandIndex)} / 100`,
      trend: skill.trend,
    }));
    return {
      location: skills.location?.name || pulse.location,
      locationLabel: pulse.locationLabel,
      isDemo: pulse.isDemo,
      providerStatus: pulse.providerStatus,
      sourceType: pulse.sourceType,
      freshness: pulse.freshness,
      retrievedAt: pulse.retrievedAt,
      source: pulse.source,
      sourceUrl: pulse.sourceUrl,
      referenceDataNotice: skills.referenceDataNotice || pulse.referenceDataNotice,
      // A reference provider may have role signals without skill signals for
      // the selected career. Keep the page useful without inventing skills;
      // the fallback is explicitly labelled as a market signal by the page.
      signals: skillSignals.length > 0 ? skillSignals : pulse.signals,
      signalKind: skillSignals.length > 0 ? 'skills' : 'roles',
      geo: null,
    };
  },
  async getRoles(query: MarketPulseQuery) { const suffix = params(query); return (await apiClient.get<any>(`/api/v1/market/roles${suffix ? `?${suffix}` : ''}`, { authContext: 'individual' })).data; },
  async getSkills(query: MarketPulseQuery) { const suffix = params(query); return (await apiClient.get<any>(`/api/v1/market/skills${suffix ? `?${suffix}` : ''}`, { authContext: 'individual' })).data; },
  async getForecast(query: MarketPulseQuery, horizon = 6) { const suffix = params(query); return (await apiClient.get<any>(`/api/v1/market/forecast/roles?${suffix}${suffix ? '&' : ''}horizon_months=${horizon}`, { authContext: 'individual' })).data; },
  async runSimulator(input: { targetCareer: string; hypotheticalSkills: string[]; horizonMonths: number; location?: string }) { return (await apiClient.post<any>('/api/v1/simulator/run', input, { authContext: 'individual' })).data; },
};
