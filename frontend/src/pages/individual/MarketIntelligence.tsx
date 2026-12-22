import { motion } from "framer-motion";
import { Activity, Globe, MapPin, TrendingUp } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import Map from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";

import { useAuth } from "../../lib/useAuth";
import type { UserProfile } from "../../lib/auth";

import { ChangeRow, CityHiringTrend, HiringSourceNote } from "../../features/market/HiringPanels";
import { marketService } from "../../lib/api/services/marketService";
import { ChooseTargetCareer } from "../../components/ChooseTargetCareer";

const LOCATION_VIEWPORTS: Record<string, { latitude: number; longitude: number; zoom: number }> = {
  Bengaluru: { latitude: 12.9716, longitude: 77.5946, zoom: 9 },
  Mumbai: { latitude: 19.076, longitude: 72.8777, zoom: 9 },
  Delhi: { latitude: 28.6139, longitude: 77.209, zoom: 9 },
  Hyderabad: { latitude: 17.385, longitude: 78.4867, zoom: 9 },
  Chennai: { latitude: 13.0827, longitude: 80.2707, zoom: 9 },
  Pune: { latitude: 18.5204, longitude: 73.8567, zoom: 9 },
  Kolkata: { latitude: 22.5726, longitude: 88.3639, zoom: 9 },
  London: { latitude: 51.5072, longitude: -0.1276, zoom: 9 },
};
export function MarketIntelligence() {
  const { profile } = useAuth();
  const userProfile = profile as UserProfile;

  const { data: hiring, error } = useQuery({
    queryKey: ["market-hiring", userProfile.id, userProfile.location, userProfile.targetCareer],
    queryFn: () => marketService.getHiring({ city: userProfile.location, career: userProfile.targetCareer }),
    enabled: Boolean(userProfile.targetCareer && userProfile.location),
    retry: false,
  });
  const viewportKey = hiring?.city?.name || userProfile.location?.split(",")[0]?.trim() || "";
  const viewport = LOCATION_VIEWPORTS[viewportKey];

  if (!userProfile.targetCareer || !userProfile.location) {
    return <ChooseTargetCareer message="Set a target career and your location to see hiring in your city." />;
  }

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto min-h-full flex flex-col h-[calc(100vh-4rem)] relative z-0">
      {/* Background Depth */}
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-primary/5 blur-[100px] rounded-full pointer-events-none -z-10" />

      <header className="mb-8 shrink-0 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 text-primary font-mono text-xs tracking-widest font-semibold mb-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 w-max"
          >
            <Globe className="w-3.5 h-3.5" /> GEOSPATIAL ANALYSIS
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl md:text-4xl font-bold tracking-tight mb-2"
          >
            Market Intelligence
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-muted-foreground text-sm"
          >
            Published hiring activity for your city, your career and its skills.
          </motion.p>
        </div>
        <div className="px-4 py-1.5 bg-muted border border-border rounded-full font-mono text-xs text-foreground">
          {profile?.location}
        </div>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
        {/* Left Panel: Market Stats */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="lg:col-span-4 xl:col-span-3 flex flex-col gap-6 overflow-y-auto pr-2 pb-6"
        >
          <section className="level-3 rounded-2xl p-6">
            <h2 className="text-xs font-bold tracking-widest text-muted-foreground mb-4 uppercase flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" /> City hiring
            </h2>
            {error && <p className="text-sm text-muted-foreground">{error.message}</p>}
            {!error && !hiring && <p className="text-sm text-muted-foreground">Loading market data…</p>}
            {hiring && <CityHiringTrend summary={hiring} height={130} />}
          </section>

          {hiring && (
            <>
              <section className="level-3 rounded-2xl p-6">
                <h2 className="text-xs font-bold tracking-widest text-muted-foreground mb-3 uppercase flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-amber-500" /> Your career
                </h2>
                <ul>
                  {hiring.career && (
                    <ChangeRow
                      label={hiring.career.career}
                      note={`${hiring.career.category}, India`}
                      value={hiring.career.changePercent}
                    />
                  )}
                  {hiring.related
                    .filter((item) => item.category !== hiring.career?.category)
                    .slice(0, 3)
                    .map((item) => (
                      <ChangeRow
                        key={item.careerId}
                        label={item.career}
                        note={item.category}
                        value={item.changePercent}
                      />
                    ))}
                </ul>
              </section>
              <section className="level-3 rounded-2xl p-6">
                <h2 className="text-xs font-bold tracking-widest text-muted-foreground mb-1 uppercase">
                  Skills you need
                </h2>
                <p className="text-xs text-muted-foreground mb-2">
                  Average hiring change of all careers that use each skill.
                </p>
                <ul>
                  {hiring.skills.map((item) => (
                    <ChangeRow
                      key={item.skillId}
                      label={item.skill}
                      note={`Used in ${item.careerCount} careers`}
                      value={item.changePercent}
                    />
                  ))}
                </ul>
              </section>
              <HiringSourceNote source={hiring.source} />
            </>
          )}
        </motion.div>

        {/* Center/Right Panel: The Map */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-8 xl:col-span-9 level-3 rounded-2xl overflow-hidden relative p-1"
        >
          {/* Map Overlay UI */}
          <div className="absolute top-6 left-6 z-10 bg-card/80 px-4 py-2 rounded-xl flex items-center gap-3 shadow-sm backdrop-blur-md border border-border">
            <MapPin className="w-4 h-4 text-primary animate-bounce" />
            <span className="font-semibold text-sm tracking-wide">{viewportKey} map</span>
          </div>

          <div className="w-full h-full rounded-[1rem] overflow-hidden relative bg-muted">
            {viewport ? (
              <Map
                key={viewportKey}
                initialViewState={viewport}
                mapStyle="https://basemaps.cartocdn.com/gl/positron-gl-style/style.json"
                style={{ width: "100%", height: "100%" }}
              >
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-primary/20 rounded-full blur-3xl pointer-events-none animate-pulse" />
                <div className="absolute top-[40%] left-[45%] -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />
                <div
                  className="absolute top-[60%] left-[60%] -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-primary/10 rounded-full blur-3xl pointer-events-none animate-pulse"
                  style={{ animationDelay: "1s" }}
                />

                {/* Decorative markers; they do not mark employers. */}
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.5 }}
                  className="absolute top-[50%] left-[50%] -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-primary rounded-full border-2 border-background shadow-[0_0_10px_rgba(47,82,116,0.5)]"
                />
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.6 }}
                  className="absolute top-[42%] left-[46%] -translate-x-1/2 -translate-y-1/2 w-3 h-3 bg-primary rounded-full border-2 border-background shadow-[0_0_8px_rgba(47,82,116,0.3)]"
                />
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.7 }}
                  className="absolute top-[58%] left-[55%] -translate-x-1/2 -translate-y-1/2 w-3 h-3 bg-primary rounded-full border-2 border-background shadow-[0_0_8px_rgba(47,82,116,0.3)]"
                />
              </Map>
            ) : (
              <div className="h-full flex items-center justify-center p-8 text-center text-sm text-muted-foreground">
                No controlled map viewport is available for {userProfile.location}. GLIDE will not substitute
                another city.
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
