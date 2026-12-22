import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  portfolioService,
  type PortfolioDetails,
  type PortfolioProjectInput,
} from "../../lib/api/services/portfolioService";
import { useAuth } from "../../lib/useAuth";

/** The signed-in person's saved portfolio, cached separately for each account. */
export function usePortfolio() {
  const { individualSession } = useAuth();
  const accountId = individualSession.accountId;
  const queryClient = useQueryClient();
  const queryKey = ["portfolio", accountId];

  const query = useQuery({
    queryKey,
    queryFn: portfolioService.get,
    enabled: Boolean(accountId),
    retry: false,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey });

  const createProject = useMutation({
    mutationFn: (project: PortfolioProjectInput & { title: string }) =>
      portfolioService.createProject(project),
    onSuccess: refresh,
  });
  const updateProject = useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: PortfolioProjectInput }) =>
      portfolioService.updateProject(id, changes),
    onSuccess: refresh,
  });
  const deleteProject = useMutation({ mutationFn: portfolioService.deleteProject, onSuccess: refresh });
  const updateDetails = useMutation({
    mutationFn: (details: PortfolioDetails) => portfolioService.updateDetails(details),
    onSuccess: (portfolio) => queryClient.setQueryData(queryKey, portfolio),
  });
  const setPublished = useMutation({
    mutationFn: portfolioService.setPublished,
    onSuccess: (portfolio) => queryClient.setQueryData(queryKey, portfolio),
  });

  return {
    accountId: accountId ?? "",
    portfolio: query.data,
    isLoading: query.isLoading,
    error: query.error?.message ?? null,
    createProject,
    updateProject,
    deleteProject,
    updateDetails,
    setPublished,
  };
}
