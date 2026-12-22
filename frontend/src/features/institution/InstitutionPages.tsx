import { useState } from "react";
import {
  AlertTriangle,
  Award,
  BookOpen,
  Briefcase,
  FolderKanban,
  GraduationCap,
  Target,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { FreeCourseList } from "../../components/FreeCourseList";
import type { InstitutionAnalytics } from "../../lib/api/services/institutionService";
import { formatChange, formatPercent } from "../../lib/format";
import { PopulationChart, SkillRadarChart, YearReadinessChart } from "./InstitutionCharts";
import { InstitutionPage, LevelBar, SeverityBadge, StatCard } from "./InstitutionPage";
import { PlacementSource, PlacementTable } from "./InstitutionMarket";
import { CARD_CLASS, percentOrNone, semesters } from "./display";

const ROLE_NOTE = "Target roles are example mappings, not claims about where students find work.";
const COUNT_LABEL = {
  provided: "Numbers entered by your institution",
  demonstration: "Demonstration split of the approximate total",
  seats: "Estimated from AICTE-approved seats",
  mixed: "Part entered, part demonstration split",
};

function Priorities({ analytics }: { analytics: InstitutionAnalytics }) {
  if (analytics.priorities.length === 0)
    return <p className="text-sm text-muted-foreground">No gaps of 10 points or more in this selection.</p>;
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {analytics.priorities.map((item) => (
        <div key={item.skillId} className="p-4 rounded-xl bg-background/50">
          <div className="flex items-start justify-between gap-2 mb-1">
            <h3 className="font-semibold">{item.skill}</h3>
            <SeverityBadge severity={item.severity} />
          </div>
          <p className="text-xs text-muted-foreground mb-3">
            {item.gap} points below the level needed • {item.students.toLocaleString()} students •{" "}
            {item.programmes.join(", ")}
          </p>
          <FreeCourseList courses={item.courses} />
        </div>
      ))}
    </div>
  );
}

export function InstitutionOverview() {
  return (
    <InstitutionPage
      section="Command Center"
      description="Students, skills and readiness across your programmes."
    >
      {(analytics) => {
        const { totals } = analytics;
        const groups = analytics.programmes.reduce((sum, item) => sum + item.years.length, 0);
        return (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                title="Students"
                value={totals.students.toLocaleString()}
                note={COUNT_LABEL[analytics.countSource]}
                icon={<Users className="w-5 h-5" />}
              />
              <StatCard
                title="Programmes"
                value={analytics.programmes.length.toString()}
                note={`${groups} programme-year ${groups === 1 ? "group" : "groups"}`}
                icon={<GraduationCap className="w-5 h-5" />}
              />
              <StatCard
                title="Career readiness"
                value={percentOrNone(totals.readinessPercent)}
                note="Average level against target roles"
                icon={<Target className="w-5 h-5" />}
              />
              <StatCard
                title="Skill gaps"
                value={(totals.criticalGaps + totals.highGaps).toString()}
                note={`${totals.criticalGaps} critical, ${totals.highGaps} high`}
                icon={<AlertTriangle className="w-5 h-5" />}
              />
              <StatCard
                title="Skill evidence"
                value={percentOrNone(totals.evidencePercent)}
                note="Average share of students showing evidence of a needed skill"
                icon={<Briefcase className="w-5 h-5" />}
              />
              <StatCard
                title="Project experience"
                value={percentOrNone(totals.projectPercent)}
                note="Students with a completed project"
                icon={<FolderKanban className="w-5 h-5" />}
              />
              <StatCard
                title="Certification coverage"
                value={percentOrNone(totals.certificationPercent)}
                note="Students with a certification"
                icon={<Award className="w-5 h-5" />}
              />
              <StatCard
                title="Learning progress"
                value={percentOrNone(totals.learningPercent)}
                note="Students on track with planned learning"
                icon={<BookOpen className="w-5 h-5" />}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className={CARD_CLASS}>
                <h2 className="text-lg font-semibold mb-1">Students by programme and year</h2>
                <p className="text-sm text-muted-foreground mb-4">{COUNT_LABEL[analytics.countSource]}.</p>
                <PopulationChart programmes={analytics.programmes} />
              </section>
              <section className={CARD_CLASS}>
                <h2 className="text-lg font-semibold mb-1">Readiness by year</h2>
                <p className="text-sm text-muted-foreground mb-4">
                  An estimate from skill levels, not a prediction of employment.
                </p>
                <YearReadinessChart years={analytics.years} />
              </section>
            </div>

            {analytics.placements && (
              <section className={CARD_CLASS}>
                <h2 className="text-lg font-semibold mb-1">
                  Placements {analytics.placements.academicYear}: {analytics.placements.placed} of{" "}
                  {analytics.placements.eligible} eligible students
                </h2>
                <p className="text-sm text-muted-foreground mb-4">
                  Real totals published by your college, not part of the demonstration.
                </p>
                <PlacementTable placements={analytics.placements} />
                <PlacementSource url={analytics.placements.sourceUrl} />
              </section>
            )}

            <section className={CARD_CLASS}>
              <h2 className="text-lg font-semibold mb-1">Learning priorities</h2>
              <p className="text-sm text-muted-foreground mb-4">
                Gaps ranked by size and number of students, with free courses.
              </p>
              <Priorities analytics={analytics} />
            </section>

            <section className={CARD_CLASS}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="text-lg font-semibold">Future skill themes in your programmes</h2>
                <Link to="/organisation-portal/signals" className="text-sm font-medium text-primary">
                  See all themes
                </Link>
              </div>
              <ul className="flex flex-wrap gap-2">
                {analytics.emerging
                  .filter((theme) => theme.programmes.length > 0)
                  .map((theme) => (
                    <li
                      key={theme.name}
                      className="rounded-full border border-border bg-background px-3 py-1.5 text-sm"
                    >
                      {theme.name}
                    </li>
                  ))}
              </ul>
            </section>
          </div>
        );
      }}
    </InstitutionPage>
  );
}

export function InstitutionTalent() {
  return (
    <InstitutionPage
      section="Students"
      title="Student Skills"
      description="What students can show evidence of, and how strong those skills are."
    >
      {(analytics) => (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {analytics.categories.map((item) => (
              <div key={item.category} className={CARD_CLASS}>
                <h2 className="font-semibold">{item.category}</h2>
                <p className="text-xs text-muted-foreground mb-4">{item.skillCount} skills</p>
                <LevelBar level={item.averageLevel} required={item.requiredLevel} />
                <p className="text-sm mt-3">
                  Average level <strong>{item.averageLevel}</strong>, needed{" "}
                  <strong>{item.requiredLevel}</strong>
                </p>
              </div>
            ))}
          </div>

          <section className={CARD_CLASS}>
            <h2 className="text-lg font-semibold mb-1">Skills</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Evidence is the share of students who show the skill. Level is how strong it is, out of 100. The
              two are measured separately.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Skill</th>
                    <th className="py-2 pr-4 font-medium">Programmes</th>
                    <th className="py-2 pr-4 font-medium">Evidence</th>
                    <th className="py-2 pr-4 font-medium">Level</th>
                    <th className="py-2 pr-4 font-medium">Needed</th>
                    <th className="py-2 font-medium">Gap</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.skills.map((item) => (
                    <tr key={item.skillId} className="border-t border-foreground/10">
                      <td className="py-2.5 pr-4 font-medium">{item.skill}</td>
                      <td className="py-2.5 pr-4 text-muted-foreground">{item.programmes.join(", ")}</td>
                      <td className="py-2.5 pr-4">{percentOrNone(item.evidencePercent)}</td>
                      <td className="py-2.5 pr-4">{item.averageLevel ?? "—"}</td>
                      <td className="py-2.5 pr-4">{item.requiredLevel ?? "—"}</td>
                      <td className="py-2.5">
                        <SeverityBadge severity={item.severity} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </InstitutionPage>
  );
}

export function InstitutionRoles() {
  return (
    <InstitutionPage
      section="Programme Outcomes"
      title="Career Outcomes"
      description="The roles each programme prepares for and the skills those roles need."
    >
      {(analytics) => (
        <>
          <p className="text-sm text-muted-foreground mb-4">{ROLE_NOTE}</p>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {analytics.roles.map((role) => (
              <section key={role.careerId} className={CARD_CLASS}>
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-semibold">{role.career}</h2>
                  <span className="shrink-0 font-bold text-primary">
                    {percentOrNone(role.readinessPercent)}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mb-4">
                  {role.programmes.join(", ")} • {role.students.toLocaleString()} students •{" "}
                  {role.hiring
                    ? `${role.hiring.category}: hiring ${formatChange(role.hiring.changePercent)} on last year`
                    : "No published hiring figure"}
                </p>
                <ul className="space-y-3">
                  {role.skills.map((item) => (
                    <li key={item.skill}>
                      <div className="flex justify-between gap-2 text-sm mb-1">
                        <span>
                          {item.skill}
                          {!item.required && <span className="text-muted-foreground"> (preferred)</span>}
                        </span>
                        <span className="text-muted-foreground">
                          {item.averageLevel ?? "—"} / {item.requiredLevel}
                        </span>
                      </div>
                      <LevelBar level={item.averageLevel} required={item.requiredLevel} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
    </InstitutionPage>
  );
}

export function InstitutionCohorts() {
  return (
    <InstitutionPage
      section="Students"
      title="Programme Readiness"
      description="Career readiness of each programme and year, from first year to final year."
    >
      {(analytics) => (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {analytics.years.map((item) => (
              <StatCard
                key={item.year}
                title={`Year ${item.year} readiness`}
                value={percentOrNone(item.readinessPercent)}
                note={`${item.students.toLocaleString()} students • ${semesters(item.year)}`}
                icon={<GraduationCap className="w-5 h-5" />}
              />
            ))}
          </div>
          <section className={CARD_CLASS}>
            <h2 className="text-lg font-semibold mb-1">Readiness by programme and year</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Each cell shows readiness and the number of students. Totals are weighted by student numbers.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Programme</th>
                    {analytics.years.map((item) => (
                      <th key={item.year} className="py-2 pr-4 font-medium">
                        Year {item.year}
                      </th>
                    ))}
                    <th className="py-2 pr-4 font-medium">All shown</th>
                    <th className="py-2 font-medium">Largest gap</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.programmes.map((programme) => (
                    <tr key={programme.id} className="border-t border-foreground/10">
                      <td className="py-3 pr-4 font-medium">{programme.name}</td>
                      {analytics.years.map(({ year }) => {
                        const item = programme.years.find((entry) => entry.year === year);
                        return (
                          <td key={year} className="py-3 pr-4">
                            {item ? percentOrNone(item.readinessPercent) : "—"}
                            {item && (
                              <span className="block text-xs text-muted-foreground">
                                {item.students} students
                              </span>
                            )}
                          </td>
                        );
                      })}
                      <td className="py-3 pr-4 font-semibold">
                        {percentOrNone(programme.readinessPercent)}
                        <span className="block text-xs font-normal text-muted-foreground">
                          {programme.students} students
                        </span>
                      </td>
                      <td className="py-3">{programme.largestGap ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </InstitutionPage>
  );
}

export function InstitutionSignals() {
  return (
    <InstitutionPage
      section="Curriculum Planning"
      title="Future Skills"
      description="Emerging skill themes and how your programmes cover them today."
    >
      {(analytics) => (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 text-sm">
            <div className={CARD_CLASS}>
              <h2 className="font-semibold mb-1">GLIDE reference</h2>
              <p className="text-muted-foreground">
                The themes below were chosen by the GLIDE team. They are not measured demand or a forecast.
              </p>
            </div>
            <div className={CARD_CLASS}>
              <h2 className="font-semibold mb-1">
                {analytics.resultSource === "recorded" ? "Institution results" : "Synthetic demonstration"}
              </h2>
              <p className="text-muted-foreground">
                {analytics.resultSource === "recorded"
                  ? "Student levels come from the group results your institution uploaded."
                  : "Student levels are generated examples until you upload group results."}
              </p>
            </div>
            <div className={CARD_CLASS}>
              <h2 className="font-semibold mb-1">Jobs and placements</h2>
              <p className="text-muted-foreground">
                Hiring figures and your placement results are on the Job Market page.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {analytics.emerging.map((theme) => (
              <section key={theme.name} className={CARD_CLASS}>
                <h2 className="text-lg font-semibold mb-1">{theme.name}</h2>
                <p className="text-sm text-muted-foreground mb-4">{theme.rationale}</p>
                <ul className="space-y-3 mb-4">
                  {theme.skills.map((item) => (
                    <li key={item.skill}>
                      <div className="flex justify-between gap-2 text-sm mb-1">
                        <span>{item.skill}</span>
                        <span className="text-muted-foreground">
                          {item.inProgrammes ? (item.averageLevel ?? "No results") : "Not in target roles"}
                        </span>
                      </div>
                      <LevelBar level={item.averageLevel} />
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-muted-foreground">
                  {theme.programmes.length
                    ? `Related programmes: ${theme.programmes.join(", ")}`
                    : "Not covered by the target roles in this selection"}
                </p>
              </section>
            ))}
          </div>
        </>
      )}
    </InstitutionPage>
  );
}

export function InstitutionGapRadar() {
  const [category, setCategory] = useState("");
  return (
    <InstitutionPage
      section="Strategic Planning"
      title="Skill Gap Radar"
      description="Where student skills fall short of the level their target roles need."
    >
      {(analytics) => {
        const categories = [...new Set(analytics.skills.map((item) => item.category))].sort();
        // A filter change can remove the chosen category from the list.
        const active = categories.includes(category) ? category : "";
        const skills = analytics.skills.filter(
          (item) => item.gap !== null && (!active || item.category === active),
        );
        return (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <section className={`${CARD_CLASS} lg:col-span-2`}>
                <h2 className="text-lg font-semibold mb-1">Largest gaps</h2>
                <p className="text-sm text-muted-foreground">
                  Average level against the level needed, for up to six skills.
                </p>
                <SkillRadarChart skills={skills.slice(0, 6)} />
              </section>
              <section className="level-3 rounded-2xl flex flex-col overflow-hidden h-[520px]">
                <div className="p-4 border-b border-foreground/10 flex items-center justify-between gap-2 bg-muted/20">
                  <h2 className="font-bold">Gap analysis</h2>
                  <select
                    aria-label="Skill category"
                    value={active}
                    onChange={(event) => setCategory(event.target.value)}
                    className="min-w-0 text-xs px-2 py-1 border border-border bg-background rounded"
                  >
                    <option value="">All categories</option>
                    {categories.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </div>
                <ul className="overflow-y-auto flex-1 p-4 space-y-3">
                  {skills.map((item) => (
                    <li key={item.skillId} className="p-4 rounded-xl bg-background/50">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h3 className="font-semibold text-sm">{item.skill}</h3>
                        <SeverityBadge severity={item.severity} />
                      </div>
                      <LevelBar level={item.averageLevel} required={item.requiredLevel} />
                      <p className="text-xs text-muted-foreground mt-2">
                        Level {item.averageLevel}, needed {item.requiredLevel} • evidence{" "}
                        {formatPercent(item.evidencePercent, 1)}
                      </p>
                    </li>
                  ))}
                  {skills.length === 0 && (
                    <li className="text-sm text-muted-foreground">No skill results in this selection.</li>
                  )}
                </ul>
              </section>
            </div>
            <section className={CARD_CLASS}>
              <h2 className="text-lg font-semibold mb-4">What to teach first</h2>
              <Priorities analytics={analytics} />
            </section>
          </div>
        );
      }}
    </InstitutionPage>
  );
}
