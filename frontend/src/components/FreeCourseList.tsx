import { ExternalLink } from "lucide-react";
import type { FreeCourse } from "../types/domain";

/** Reviewed free courses, with any certificate cost stated next to each one. */
export function FreeCourseList({ courses }: { courses: FreeCourse[] }) {
  if (courses.length === 0)
    return <p className="text-sm text-muted-foreground">No reviewed free course for this skill yet.</p>;
  return (
    <ul className="space-y-2">
      {courses.map((course) => (
        <li key={course.url}>
          <a
            href={course.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-xl border border-border bg-background p-3 hover:border-primary/50 transition-colors"
          >
            <span className="flex items-start justify-between gap-2 text-sm font-medium">
              {course.title}
              <ExternalLink className="w-4 h-4 shrink-0 text-muted-foreground" />
            </span>
            <span className="block text-xs text-muted-foreground mt-1">
              {course.provider} • <span className="capitalize">{course.level}</span> • Free to study
            </span>
            <span className="block text-xs text-muted-foreground">Certificate: {course.certificate}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
