import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ReadinessPoint } from "../../lib/api/services/careerService";

const label = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

/** The person's own recorded scores. One point is added each time the score changes. */
export function ReadinessHistory({ points }: { points: ReadinessPoint[] }) {
  if (points.length === 0)
    return (
      <p className="text-sm text-muted-foreground">
        No scores in this period. Your history starts when your readiness is calculated.
      </p>
    );
  return (
    <>
      <div className="h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#d1d5db" />
            <XAxis
              dataKey="capturedAt"
              tickFormatter={label}
              fontSize={11}
              stroke="#6b7280"
              minTickGap={40}
            />
            <YAxis
              domain={[0, 100]}
              tickFormatter={(value) => `${value}%`}
              fontSize={11}
              stroke="#6b7280"
              width={44}
            />
            <Tooltip
              labelFormatter={(value) => label(String(value))}
              formatter={(value, name) => [`${value}%`, name]}
              contentStyle={{ borderRadius: "12px", border: "1px solid #e5e7eb", background: "#ffffff" }}
            />
            <Legend iconType="circle" />
            <Line
              name="Readiness"
              dataKey="readiness"
              stroke="var(--primary)"
              strokeWidth={3}
              dot={{ r: 4 }}
            />
            <Line name="Skill level" dataKey="skillLevel" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      {points.length === 1 && (
        <p className="mt-3 text-sm text-muted-foreground">
          This is your first recorded score. Set a skill level, add a skill or finish learning, and the next
          point appears here.
        </p>
      )}
    </>
  );
}
