import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { ApiError } from "../../lib/api/client";
import { institutionService } from "../../lib/api/services/institutionService";
import { useAuth } from "../../lib/useAuth";

/** Setup and results of the signed-in institution, cached separately for each account. */
export function useInstitutionSetup() {
  const { organisationSession } = useAuth();
  const queryClient = useQueryClient();
  const accountKey = ["institution", organisationSession.accountId];
  const query = useQuery({
    queryKey: [...accountKey, "setup"],
    queryFn: institutionService.getSetup,
    retry: false,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: accountKey });

  return {
    setup: query.data,
    error: query.error?.message ?? null,
    saveSetup: useMutation({ mutationFn: institutionService.saveSetup, onSuccess: refresh }),
    uploadResults: useMutation({ mutationFn: institutionService.uploadResults, onSuccess: refresh }),
    deleteResults: useMutation({ mutationFn: institutionService.deleteResults, onSuccess: refresh }),
  };
}

/** Cohort analysis for the programme and year in the page address. */
export function useInstitutionAnalytics() {
  const { organisationSession } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const programmeId = searchParams.get("programme") ?? "";
  const year = searchParams.get("year") ?? "";
  const query = useQuery({
    queryKey: ["institution", organisationSession.accountId, "analytics", programmeId, year],
    queryFn: () => institutionService.getAnalytics({ programmeId, year }),
    // Keep the last figures on screen while another filter loads.
    placeholderData: (previous) => previous,
    retry: false,
  });
  const isFiltered = Boolean(programmeId || year);

  return {
    analytics: query.data,
    error: query.error?.message ?? null,
    needsSetup: !isFiltered && query.error instanceof ApiError && query.error.status === 404,
    isUpdating: query.isPlaceholderData,
    programmeId,
    year,
    isFiltered,
    setFilter: (name: "programme" | "year", value: string) =>
      setSearchParams(
        (current) => {
          if (value) current.set(name, value);
          else current.delete(name);
          // A shorter programme may not have the year that was chosen before.
          const length = query.data?.programmeOptions.find((item) => item.id === value)?.durationYears;
          if (length && Number(current.get("year")) > length) current.delete("year");
          return current;
        },
        { replace: true },
      ),
    clearFilters: () => setSearchParams({}, { replace: true }),
  };
}
