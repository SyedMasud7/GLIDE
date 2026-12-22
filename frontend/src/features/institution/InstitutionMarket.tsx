import { Briefcase, IndianRupee, Percent, Users } from "lucide-react";
import type { InstitutionAnalytics } from "../../lib/api/services/institutionService";
import { ChangeBadge, ChangeRow, CityHiringTrend, HiringSourceNote } from "../market/HiringPanels";
import { InstitutionPage, StatCard } from "./InstitutionPage";
import { CARD_CLASS, percentOrNone } from "./display";

const lakh = (value: number | null) => (value === null ? "—" : `₹${value} lakh`);

export function PlacementTable({
  placements,
}: {
  placements: NonNullable<InstitutionAnalytics["placements"]>;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-sm">
        <thead className="text-left text-xs text-muted-foreground">
          <tr>
            {[
              "Programme",
              "Eligible",
              "Placed",
              "Share placed",
              "Offers",
              "Companies",
              "Highest",
              "Median",
            ].map((heading) => (
              <th key={heading} className="py-2 pr-4 font-medium">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {placements.programmes.map((row) => (
            <tr key={row.code} className="border-t border-foreground/10">
              <td className="py-2.5 pr-4 font-medium">{row.programme}</td>
              <td className="py-2.5 pr-4">{row.eligible}</td>
              <td className="py-2.5 pr-4">{row.placed}</td>
              <td className="py-2.5 pr-4 font-semibold">
                {percentOrNone(row.placedPercent)}
                {row.previousPlacedPercent !== null && (
                  <span className="block text-xs font-normal text-muted-foreground">
                    {row.previousYear}: {percentOrNone(row.previousPlacedPercent)}
                  </span>
                )}
              </td>
              <td className="py-2.5 pr-4">{row.offers ?? "—"}</td>
              <td className="py-2.5 pr-4">{row.companies ?? "—"}</td>
              <td className="py-2.5 pr-4">{lakh(row.highestLakh)}</td>
              <td className="py-2.5">{lakh(row.medianLakh)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PlacementSource({ url }: { url: string | null }) {
  return (
    <p className="text-xs text-muted-foreground mt-4">
      Totals entered by your college. Pay is yearly.{" "}
      {url && (
        <a href={url} target="_blank" rel="noreferrer" className="underline">
          Published source
        </a>
      )}
    </p>
  );
}

export function InstitutionMarket() {
  return (
    <InstitutionPage
      section="Jobs and placements"
      title="Job Market"
      description="Hiring in your city, the fields your programmes lead to, and your own placement results."
    >
      {(analytics) => {
        const { market, placements } = analytics;
        const roles = analytics.roles
          .flatMap((role) => (role.hiring ? [{ ...role, hiring: role.hiring }] : []))
          .sort((a, b) => b.hiring.changePercent - a.hiring.changePercent);
        const skills = analytics.skills
          .flatMap((item) =>
            item.hiringChangePercent === null ? [] : [{ ...item, change: item.hiringChangePercent }],
          )
          .sort((a, b) => b.change - a.change);
        const medians =
          placements?.programmes.flatMap((row) => (row.medianLakh ? [row.medianLakh] : [])) ?? [];
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              <section className={`${CARD_CLASS} lg:col-span-3`}>
                <h2 className="text-lg font-semibold mb-4">Hiring in {market.city?.name ?? "your city"}</h2>
                <CityHiringTrend summary={market} height={220} />
              </section>
              <section className={`${CARD_CLASS} lg:col-span-2`}>
                <h2 className="text-lg font-semibold mb-1">Skills to teach for growing fields</h2>
                <p className="text-sm text-muted-foreground mb-3">
                  Average hiring change of the careers that need each skill.
                </p>
                <ul>
                  {skills.slice(0, 6).map((item) => (
                    <ChangeRow
                      key={item.skillId}
                      label={item.skill}
                      note={`Student level ${item.averageLevel ?? "—"}, needed ${item.requiredLevel ?? "—"}`}
                      value={item.change}
                    />
                  ))}
                </ul>
              </section>
            </div>

            <section className={CARD_CLASS}>
              <h2 className="text-lg font-semibold mb-1">Your placement results</h2>
              {placements ? (
                <>
                  <p className="text-sm text-muted-foreground mb-5">
                    Academic year {placements.academicYear}. Real totals from your college, not part of the
                    demonstration.
                  </p>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    <StatCard
                      title="Eligible students"
                      value={placements.eligible.toLocaleString("en-IN")}
                      icon={<Users className="w-5 h-5" />}
                    />
                    <StatCard
                      title="Students placed"
                      value={placements.placed.toLocaleString("en-IN")}
                      icon={<Briefcase className="w-5 h-5" />}
                    />
                    <StatCard
                      title="Share placed"
                      value={percentOrNone(placements.placedPercent)}
                      icon={<Percent className="w-5 h-5" />}
                    />
                    <StatCard
                      title="Median pay by programme"
                      value={medians.length ? `₹${Math.min(...medians)}–${Math.max(...medians)} lakh` : "—"}
                      icon={<IndianRupee className="w-5 h-5" />}
                    />
                  </div>
                  <PlacementTable placements={placements} />
                  <PlacementSource url={placements.sourceUrl} />
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No placement totals yet. Add them for each programme in College Settings.
                </p>
              )}
            </section>

            <section className={CARD_CLASS}>
              <h2 className="text-lg font-semibold mb-1">Fields your programmes lead to</h2>
              <p className="text-sm text-muted-foreground mb-4">
                Hiring across India in the closest published field, against last year.
              </p>
              <ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {roles.map((role) => (
                  <li key={role.careerId} className="rounded-xl bg-background/50 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-sm">{role.career}</h3>
                      <ChangeBadge value={role.hiring.changePercent} />
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">{role.hiring.category}</p>
                    <p className="text-xs text-muted-foreground">{role.programmes.join(", ")}</p>
                  </li>
                ))}
              </ul>
            </section>
            <HiringSourceNote source={market.source} />
          </div>
        );
      }}
    </InstitutionPage>
  );
}
