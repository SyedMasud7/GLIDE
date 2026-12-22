/** Published hiring figures. Every figure is a change against the same months a year earlier. */
export interface HiringSummary {
  city: {
    name: string;
    changePercent: number;
    series: Array<{ month: string; index: number }>;
    forecast: {
      points: Array<{ month: string; index: number }>;
      typicalErrorPercent: number;
      recentChangePercent: number;
    };
  } | null;
  indiaChangePercent: number;
  source: { name: string; url: string; comparison: string; note: string; reviewedOn: string };
}

export interface CareerHiring {
  category: string;
  changePercent: number;
}

export interface SkillHiring {
  skillId: string;
  skill: string;
  careerCount: number;
  changePercent: number;
}

export interface MarketHiring extends HiringSummary {
  career: (CareerHiring & { careerId: string; career: string }) | null;
  related: Array<CareerHiring & { careerId: string; career: string }>;
  skills: SkillHiring[];
}
