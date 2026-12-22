import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Target } from "lucide-react";
import { ChangeRow, CityHiringTrend, HiringSourceNote } from "../../features/market/HiringPanels";
import { organisationService } from "../../lib/api/services/organisationService";
import { useAuth } from "../../lib/useAuth";
import type { CareerHiring, HiringSummary } from "../../types/hiring";

const CARD = "level-3 rounded-2xl p-6";

interface RoleDemand {
  market: HiringSummary;
  roles: Array<{ careerId: string; career: string; hiring: CareerHiring | null }>;
  skills: Array<{ skillId: string; skill: string; hiringChangePercent: number | null; careerCount: number }>;
}

export function OrgMarketIntelligence() {
  const { organisationSession } = useAuth();
  const { data, error } = useQuery<RoleDemand>({
    queryKey: ["organisation-market", organisationSession.accountId],
    queryFn: organisationService.getRoleDemand,
    retry: false,
  });
  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full">
      <header className="mb-8">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 text-primary mb-2"
        >
          <Target className="w-5 h-5" />
          <h2 className="font-semibold tracking-wide uppercase text-sm">External Intelligence</h2>
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-3xl md:text-4xl font-bold tracking-tight"
        >
          Market Intelligence
        </motion.h1>
        <p className="text-muted-foreground mt-2 max-w-2xl text-lg">
          Published hiring activity for your city, and for the roles and skills of your industry.
        </p>
      </header>

      {error && (
        <p role="alert" className="text-sm text-muted-foreground">
          {error.message}
        </p>
      )}
      {!data && !error && <p className="text-sm text-muted-foreground">Loading market data…</p>}
      {data && (
        <div className="space-y-6">
          <section className={CARD}>
            <h2 className="font-bold text-lg mb-4">Hiring in {data.market.city?.name ?? "your city"}</h2>
            <CityHiringTrend summary={data.market} height={220} />
          </section>
          <div className="grid md:grid-cols-2 gap-6">
            <section className={CARD}>
              <h2 className="font-bold text-lg mb-3">Roles in your industry</h2>
              <ul>
                {data.roles.map(
                  (role) =>
                    role.hiring && (
                      <ChangeRow
                        key={role.careerId}
                        label={role.career}
                        note={role.hiring.category}
                        value={role.hiring.changePercent}
                      />
                    ),
                )}
              </ul>
            </section>
            <section className={CARD}>
              <h2 className="font-bold text-lg mb-3">Skills those roles need</h2>
              <ul>
                {data.skills.map(
                  (item) =>
                    item.hiringChangePercent !== null && (
                      <ChangeRow
                        key={item.skillId}
                        label={item.skill}
                        note={`Needed in ${item.careerCount} careers`}
                        value={item.hiringChangePercent}
                      />
                    ),
                )}
              </ul>
            </section>
          </div>
          <HiringSourceNote source={data.market.source} />
        </div>
      )}
    </div>
  );
}
