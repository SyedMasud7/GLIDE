import type { PortfolioProjectInput } from "../../lib/api/services/portfolioService";

const GITHUB_API = "https://api.github.com/repos";
const REPOSITORY_URL = /^(?:https?:\/\/)?(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/i;

interface GitHubRepository {
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  topics?: string[];
}

async function fetchJson<T>(url: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { Accept: "application/vnd.github+json" },
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new Error("GitHub could not be reached. Check your connection and try again.");
  }
  if (response.status === 404) throw new Error("No public repository was found at that address.");
  if (response.status === 403 || response.status === 429)
    throw new Error("GitHub's limit for anonymous requests was reached. Try again in an hour.");
  if (!response.ok) throw new Error(`GitHub returned an error (${response.status}).`);
  return response.json() as Promise<T>;
}

/**
 * Read a public repository's description and languages. No GitHub sign-in or
 * token is used, so private repositories cannot be read.
 */
export async function readPublicRepository(
  address: string,
): Promise<PortfolioProjectInput & { title: string }> {
  const match = REPOSITORY_URL.exec(address.trim());
  if (!match) throw new Error("Enter a repository address such as https://github.com/owner/name");
  const url = `${GITHUB_API}/${match[1]}/${match[2]}`;
  const repository = await fetchJson<GitHubRepository>(url);
  const languages = await fetchJson<Record<string, number>>(`${url}/languages`).catch(() => ({}));
  const homepage = repository.homepage?.trim() ?? "";
  return {
    title: repository.name,
    description: repository.description?.slice(0, 1000) ?? null,
    category: "Repository",
    repositoryUrl: repository.html_url,
    url: /^https?:\/\//.test(homepage) ? homepage : null,
    skills: Object.keys(languages).slice(0, 10),
    isPublic: false,
  };
}
