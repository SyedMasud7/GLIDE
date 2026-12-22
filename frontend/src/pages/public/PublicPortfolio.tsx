import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { PortfolioSite } from "../../features/portfolio/PortfolioSite";
import { ApiError } from "../../lib/api/client";
import { portfolioService } from "../../lib/api/services/portfolioService";

/** Public, read-only portfolio. It is reachable without signing in. */
export function PublicPortfolio() {
  const { slug = "" } = useParams();
  const { data, error, isLoading } = useQuery({
    queryKey: ["public-portfolio", slug],
    queryFn: () => portfolioService.getPublic(slug),
    retry: false,
  });

  if (data) {
    return (
      <div className="min-h-screen bg-white text-foreground">
        <PortfolioSite portfolio={data} />
        <footer className="py-8 text-center text-xs text-muted-foreground">Made with GLIDE</footer>
      </div>
    );
  }
  const isMissing = error instanceof ApiError && error.status === 404;
  return (
    <main className="min-h-screen bg-white text-foreground flex flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-bold">
        {isLoading
          ? "Loading portfolio…"
          : isMissing
            ? "This portfolio is not available"
            : "Something went wrong"}
      </h1>
      {!isLoading && (
        <>
          <p className="text-muted-foreground">
            {isMissing ? "The address may be wrong, or its owner may have unpublished it." : error?.message}
          </p>
          <Link to="/" className="text-primary font-semibold hover:underline">
            Go to GLIDE
          </Link>
        </>
      )}
    </main>
  );
}
