import { useState, useEffect, useRef } from "react";
import { Target } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../lib/useAuth";
import type { UserProfile } from "../../lib/auth";
import { careerService } from "../../lib/api/services/careerService";
import { marketService } from "../../lib/api/services/marketService";

import type { CopilotMessage } from "../../lib/data/copilot";
import { isSmallTalk, replyTo, type ChatContext } from "../../lib/data/copilotChat";
import { CopilotChat } from "../../features/copilot/CopilotChat";

export function AICopilot() {
  const { profile, individualSession } = useAuth();
  const userProfile = (profile as UserProfile) || {};
  const targetCareer = userProfile.targetCareer || "";
  const targetCareerLabel = targetCareer || "your selected career";
  const userDomain = userProfile.careerDomain || "";
  const accountId = individualSession?.accountId || "demo";

  const [careerMatchScore, setCareerMatchScore] = useState<number | null>(null);
  const [marketProviderStatus, setMarketProviderStatus] = useState<string | undefined>(undefined);
  const [contextError, setContextError] = useState<string | null>(null);

  // The request that loads the profile context, so an early question can wait for it.
  const contextRequestRef = useRef<Promise<Partial<ChatContext>>>(Promise.resolve({}));

  useEffect(() => {
    let cancelled = false;
    if (!userProfile.targetCareer) {
      contextRequestRef.current = Promise.resolve({});
      return () => {
        cancelled = true;
      };
    }

    const context = { targetCareer, careerDomain: userDomain, skills: userProfile.skills || [] };
    contextRequestRef.current = Promise.allSettled([
      // Every career, so that questions about other fields can be answered.
      careerService.getCareerRecommendations({ skills: context.skills }),
      careerService.getSkillGaps(context),
      careerService.getNextBestMoves(context),
      careerService.getLearningRoadmap(context),
      careerService.getProjectTemplates(context),
      careerService.getCareerReadiness(context),
      careerService.getCertifications(context),
      userProfile.location
        ? marketService.getHiring({ city: userProfile.location, career: targetCareer })
        : Promise.resolve(null),
      careerService.getSkillStrengths(),
    ]).then((results) => {
      const [careersResult, gapsResult, movesResult, roadmapResult, projectsResult] = results;
      const [, , , , , readinessResult, certificationsResult, hiringResult, strengthsResult] = results;
      const careers = careersResult.status === "fulfilled" ? careersResult.value : [];
      const hiring = hiringResult.status === "fulfilled" ? hiringResult.value : null;
      const loaded: Partial<ChatContext> = {
        readiness:
          readinessResult.status === "fulfilled"
            ? {
                score: readinessResult.value.overallScore,
                parts: readinessResult.value.metrics.map(({ label, score }) => ({ label, score })),
              }
            : undefined,
        certifications:
          certificationsResult.status === "fulfilled"
            ? certificationsResult.value.map((item) => ({
                name: item.name,
                provider: item.provider,
                fit: item.relevance ?? 0,
              }))
            : [],
        hiring: hiring
          ? {
              city: hiring.city,
              career: hiring.career,
              skills: hiring.skills,
              sourceName: hiring.source.name,
            }
          : undefined,
        courses:
          roadmapResult.status === "fulfilled"
            ? Object.fromEntries(
                roadmapResult.value.recommendations.map((item: any) => [
                  item.relatedSkills?.[0],
                  item.courses ?? [],
                ]),
              )
            : {},
        loading: false,
        strengths: strengthsResult.status === "fulfilled" ? strengthsResult.value : [],
        careers: careers
          .map((career) => ({
            role: career.role || career.title || "",
            match: career.matchScore ?? 0,
            matched: career.matchedSkills ?? [],
            missing: career.missingSkills ?? [],
            description: career.description,
          }))
          .sort((a, b) => b.match - a.match),
        // An empty list means that every needed level is met.
        skillGaps: gapsResult.status === "fulfilled" ? gapsResult.value : undefined,
        nextBestMoves: movesResult.status === "fulfilled" ? movesResult.value : [],
        roadmapRecommendations:
          roadmapResult.status === "fulfilled" ? roadmapResult.value.recommendations : [],
        projectRecommendations: projectsResult.status === "fulfilled" ? projectsResult.value : [],
      };
      if (cancelled) return loaded;
      const target = careers.find(
        (career) => (career.role || career.title || "").toLowerCase() === targetCareer.toLowerCase(),
      );
      setCareerMatchScore(target?.matchScore ?? null);
      if (results.some((result) => result.status === "rejected")) {
        setContextError(
          "Some profile intelligence is unavailable; responses will use the data that loaded successfully.",
        );
      }
      return loaded;
    });

    if (userProfile.location) {
      marketService
        .getMarketPulse({ city: userProfile.location, career: targetCareer, domain: userDomain })
        .then((market) => {
          if (!cancelled) setMarketProviderStatus(market.providerStatus);
        })
        .catch(() => {
          if (!cancelled) setMarketProviderStatus("no_data");
        });
    }

    return () => {
      cancelled = true;
    };
  }, [targetCareer, userDomain, userProfile.targetCareer, userProfile.location, userProfile.skills]);

  const answer = async (text: string, history: CopilotMessage[]) =>
    replyTo(
      text,
      {
        ...(isSmallTalk(text) ? {} : await contextRequestRef.current),
        firstName: userProfile.firstName,
        targetCareer: targetCareerLabel,
        careerDomain: userDomain || "your field",
        skills: userProfile.skills,
        unsetLevels: userProfile.skillRecords?.filter((item) => !item.level).length,
      },
      history,
    );

  return (
    <CopilotChat
      storageId={accountId}
      title="Career Copilot"
      subtitle="Chat with me about your career, your skills or just your day."
      greeting={`Hey${userProfile.firstName ? ` ${userProfile.firstName}` : ""}, how's it going?`}
      introduction="Say hi, ask how ready you are, or practise an interview with me. I use your GLIDE profile and never make up facts about you."
      prompts={[
        "How ready am I?",
        "What should I learn next?",
        "Make me a 4-week plan",
        "Which careers suit me?",
        "Practise an interview",
        "How is hiring in my city?",
        "Tell me a joke",
      ]}
      notice={contextError}
      answer={answer}
      renderMessage={(message) =>
        message.content.includes("[CARD:TARGET_CAREER]") && (
          <TargetCareerCard
            text={message.content.replace("[CARD:TARGET_CAREER]", "").trim()}
            targetCareer={targetCareerLabel}
            matchScore={userProfile.targetCareer ? careerMatchScore : null}
            marketProviderStatus={userProfile.location ? marketProviderStatus : "no_data"}
          />
        )
      }
    />
  );
}

function TargetCareerCard({
  text,
  targetCareer,
  matchScore,
  marketProviderStatus,
}: {
  text: string;
  targetCareer: string;
  matchScore: number | null;
  marketProviderStatus?: string;
}) {
  return (
    <div className="flex flex-col gap-4">
      <p className="whitespace-pre-wrap">{text}</p>
      <div className="p-4 rounded-xl bg-background border border-border/50 shadow-sm flex flex-col sm:flex-row items-center gap-4 hover:border-border transition-colors">
        <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <Target className="w-6 h-6" />
        </div>
        <div className="flex-1 text-left">
          <h4 className="font-bold text-sm">{targetCareer}</h4>
          <p className="text-xs text-muted-foreground mt-0.5">
            {matchScore == null ? "Profile match unavailable" : `${Math.round(matchScore)}% Profile Match`} •{" "}
            {marketStatusLabel(marketProviderStatus)}
          </p>
        </div>
        <Link
          to="/career"
          className="px-4 py-2 bg-foreground text-background text-xs font-semibold rounded-lg shrink-0 w-full sm:w-auto text-center hover:bg-foreground/90 transition-colors"
        >
          View Vector
        </Link>
      </div>
    </div>
  );
}

function marketStatusLabel(status?: string): string {
  if (status === "verified_live") return "Verified market provider";
  if (status === "mixed") return "Mixed provider/reference data";
  if (status) return "Reference/simulation market data";
  return "Market status unavailable";
}
