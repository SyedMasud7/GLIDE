import type { PortfolioProjectInput } from "../../lib/api/services/portfolioService";

/**
 * Portfolio items that earlier versions of GLIDE kept only in this browser.
 * They are read so that their owner can copy them to the account; the original
 * browser copy is never changed or removed.
 */
interface BrowserProject {
  id: string;
  title: string;
  description?: string;
  content?: string;
  tech?: string[];
  category?: string;
  role?: string;
  date?: string;
  outcomes?: string;
}

const projectsKey = (accountId: string) => `glide_portfolio_${accountId}`;
const importedKey = (accountId: string) => `glide_portfolio_imported_${accountId}`;

const SAMPLE_CONTENT: Record<string, string> = {
  "1": "This work was designed to address the growing need in the market...",
  "2": "A detailed dive into the challenges and solutions...",
};

/** Earlier versions stored their two untouched sample items next to real ones. */
const isUnchangedSample = (project: BrowserProject) => SAMPLE_CONTENT[project.id] === project.content;

function readList<T>(key: string): T[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function getItemsToImport(accountId: string): BrowserProject[] {
  const imported = new Set(readList<string>(importedKey(accountId)));
  return readList<BrowserProject>(projectsKey(accountId)).filter(
    (project) => project?.title?.trim() && !imported.has(project.id) && !isUnchangedSample(project),
  );
}

export function markImported(accountId: string, projectId: string): void {
  const imported = new Set([...readList<string>(importedKey(accountId)), projectId]);
  localStorage.setItem(importedKey(accountId), JSON.stringify([...imported]));
}

/** Imported items start as private drafts, whatever their earlier label was. */
export function toPortfolioInput(project: BrowserProject): PortfolioProjectInput & { title: string } {
  return {
    title: project.title.trim().slice(0, 255),
    description: project.description?.slice(0, 1000) || null,
    content: project.content?.slice(0, 20_000) || null,
    outcomes: project.outcomes?.slice(0, 5000) || null,
    category: project.category?.slice(0, 100) || null,
    role: project.role?.slice(0, 150) || null,
    dateLabel: project.date?.slice(0, 100) || null,
    skills: (project.tech ?? [])
      .map((skill) => skill.trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, 30),
    isPublic: false,
  };
}
