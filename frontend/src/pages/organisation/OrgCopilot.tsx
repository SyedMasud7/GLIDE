import { useQueryClient } from "@tanstack/react-query";
import { CopilotChat } from "../../features/copilot/CopilotChat";
import { ApiError } from "../../lib/api/client";
import { institutionService } from "../../lib/api/services/institutionService";
import { organisationService } from "../../lib/api/services/organisationService";
import type { CopilotMessage } from "../../lib/data/copilot";
import { orgReplyTo, type BusinessData, type OrgContext, type OrgFocus } from "../../lib/data/orgCopilot";
import { useAuth } from "../../lib/useAuth";

const COLLEGE_PROMPTS = [
  "Give me a summary",
  "What are our biggest skill gaps?",
  "Compare all programmes",
  "What training should we run?",
  "How are our placements?",
  "What should we do first?",
];
const BUSINESS_PROMPTS = [
  "Give me a summary",
  "What are our biggest skill gaps?",
  "Should we hire or train?",
  "Which roles should we plan for?",
  "How is hiring in our city?",
  "What should we do first?",
];

async function loadBusiness(): Promise<BusinessData> {
  const [workforce, radar, demand, future] = await Promise.all([
    organisationService.getWorkforceInsights(),
    organisationService.getTalentGapRadar(),
    organisationService.getRoleDemand(),
    organisationService.getFutureSkills(),
  ]);
  return {
    coveragePercent: workforce.coveragePercent,
    capabilities: workforce.capabilityBreakdown ?? [],
    trend: workforce.readinessTrend ?? [],
    gaps: radar.gaps ?? [],
    roles: demand.roles ?? [],
    market: demand.market ?? null,
    future: future.signals ?? [],
    notice: workforce.referenceDataNotice,
  };
}

/** Answers questions about the signed-in organisation from its own figures. */
export function OrgCopilot() {
  const { organisationProfile, organisationSession } = useAuth();
  const queryClient = useQueryClient();
  const accountId = organisationSession.accountId;
  const isCollege = organisationProfile?.type === "Institution";
  const name = organisationProfile?.companyName || organisationProfile?.name || "your organisation";

  // The same cache as the college pages, so a new upload is used at once.
  const loadCohort = ({ programmeId = "", year }: OrgFocus) =>
    queryClient.fetchQuery({
      queryKey: ["institution", accountId, "analytics", programmeId, year ? String(year) : ""],
      queryFn: () => institutionService.getAnalytics({ programmeId, year: year ? String(year) : "" }),
      staleTime: 60_000,
      retry: false,
    });

  const loadContext = async (): Promise<OrgContext> => {
    try {
      return isCollege
        ? { name, institution: await loadCohort({}), loadCohort }
        : {
            name,
            business: await queryClient.fetchQuery({
              queryKey: ["organisation-copilot", accountId],
              queryFn: loadBusiness,
              staleTime: 60_000,
              retry: false,
            }),
          };
    } catch (error) {
      return { name, needsSetup: isCollege && error instanceof ApiError && error.status === 404 };
    }
  };

  const answer = async (question: string, history: CopilotMessage[]) =>
    orgReplyTo(question, await loadContext(), history);

  return (
    <CopilotChat
      storageId={`organisation_${accountId}`}
      title="Organisation Copilot"
      subtitle={
        isCollege
          ? "Ask about your programmes, skill gaps, placements and the job market."
          : "Ask about your skill gaps, roles and the job market."
      }
      greeting="Hello! What would you like to know?"
      introduction={`I answer from ${name}'s own figures in GLIDE, and I tell you when they are only demonstration or reference data.`}
      prompts={isCollege ? COLLEGE_PROMPTS : BUSINESS_PROMPTS}
      answer={answer}
    />
  );
}
