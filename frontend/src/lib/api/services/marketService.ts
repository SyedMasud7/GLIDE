export interface MarketPulseQuery {
  city?: string;
  state?: string;
  country?: string;
}

export interface MarketSignal {
  id: string;
  title: string;
  demand: string;
  trend: "up" | "down";
}

export interface MarketPulseData {
  location: string;
  isDemo: boolean;
  signals: MarketSignal[];
}

export const marketService = {
  getMarketPulse({ city, state, country }: MarketPulseQuery): MarketPulseData {
    // Determine location string, fallback to Bengaluru
    const location = city || state || country || "Bengaluru, Karnataka";
    const isBengaluru = location.toLowerCase().includes("bengaluru") || location.toLowerCase().includes("bangalore");

    // DEMO DATA: Hardcoded mock signals based on location
    if (isBengaluru) {
      return {
        location,
        isDemo: true,
        signals: [
          { id: "b1", title: "Full Stack Engineer (MERN)", demand: "+28%", trend: "up" },
          { id: "b2", title: "Cloud Architecture (AWS)", demand: "+18%", trend: "up" },
          { id: "b3", title: "Technical Product Manager", demand: "+12%", trend: "up" }
        ]
      };
    } else {
      return {
        location,
        isDemo: true,
        signals: [
          { id: "g1", title: "Software Engineer", demand: "+15%", trend: "up" },
          { id: "g2", title: "Data Analyst", demand: "+10%", trend: "up" },
          { id: "g3", title: "Product Designer", demand: "+8%", trend: "up" }
        ]
      };
    }
  },
  
  getMarketIntelligence({ city, state, country }: MarketPulseQuery) {
    const location = city || state || country || "Bengaluru, Karnataka";
    const normalized = location.toLowerCase();

    // Default to a central location (Bengaluru) if not recognized, 
    // but keep the user's string
    let geo = { longitude: 77.5946, latitude: 12.9716, zoom: 11 };

    if (normalized.includes("mumbai")) {
      geo = { longitude: 72.8777, latitude: 19.0760, zoom: 11 };
    } else if (normalized.includes("san francisco") || normalized.includes("sf")) {
      geo = { longitude: -122.4194, latitude: 37.7749, zoom: 11 };
    } else if (normalized.includes("new york") || normalized.includes("ny")) {
      geo = { longitude: -74.0060, latitude: 40.7128, zoom: 11 };
    }
    
    return {
      location,
      isDemo: true,
      geo
    };
  }
};
