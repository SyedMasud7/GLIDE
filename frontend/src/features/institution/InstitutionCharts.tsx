import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ProgrammeSummary, SkillSummary, YearSummary } from "../../lib/api/services/institutionService";

const TOOLTIP_STYLE = { borderRadius: "12px", border: "1px solid #e5e7eb" };
const YEAR_COLORS = ["#c3d3e0", "#8fadc4", "#55809f", "#2f5274", "#1b3247"];

/** Students in each programme, split by year. */
export function PopulationChart({ programmes }: { programmes: ProgrammeSummary[] }) {
  const years = [...new Set(programmes.flatMap((programme) => programme.years.map((item) => item.year)))];
  const data = programmes.map((programme) => ({
    code: programme.code,
    ...Object.fromEntries(programme.years.map((item) => [`Year ${item.year}`, item.students])),
  }));
  return (
    <div className="w-full" style={{ height: 90 + data.length * 36 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
          <XAxis type="number" allowDecimals={false} stroke="#888888" fontSize={12} />
          <YAxis type="category" dataKey="code" width={104} stroke="#888888" fontSize={11} interval={0} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend iconType="circle" />
          {years.map((year) => (
            <Bar key={year} dataKey={`Year ${year}`} stackId="students" fill={YEAR_COLORS[year - 1]} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function YearReadinessChart({ years }: { years: YearSummary[] }) {
  const data = years.map((item) => ({ year: `Year ${item.year}`, Readiness: item.readinessPercent }));
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
          <XAxis dataKey="year" stroke="#888888" fontSize={12} />
          <YAxis domain={[0, 100]} stroke="#888888" fontSize={12} tickFormatter={(value) => `${value}%`} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(value) => [`${value}%`, "Readiness"]} />
          <Bar dataKey="Readiness" fill="#4f8a8b" radius={[8, 8, 0, 0]} maxBarSize={72} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SkillRadarChart({ skills }: { skills: SkillSummary[] }) {
  const data = skills.map((item) => ({
    skill: item.skill,
    Recorded: item.averageLevel,
    Required: item.requiredLevel,
  }));
  return (
    <div className="w-full h-[400px]">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="65%" data={data}>
          <PolarGrid stroke="#e5e7eb" />
          <PolarAngleAxis dataKey="skill" tick={{ fill: "#6b7280", fontSize: 12 }} />
          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: "#9ca3af", fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend verticalAlign="bottom" />
          <Radar name="Average level" dataKey="Recorded" stroke="#4f8a8b" fill="#4f8a8b" fillOpacity={0.5} />
          <Radar
            name="Level needed"
            dataKey="Required"
            stroke="#f59e0b"
            fill="#f59e0b"
            fillOpacity={0.1}
            strokeDasharray="5 5"
            strokeWidth={2}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
