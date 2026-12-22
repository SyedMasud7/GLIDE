import { motion } from "framer-motion";
import { ArrowLeft, ExternalLink, Monitor, Smartphone } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useState } from "react";
import { PortfolioSite } from "../../features/portfolio/PortfolioSite";
import { publicPortfolioUrl } from "../../features/portfolio/publicAddress";
import { usePortfolio } from "../../features/portfolio/usePortfolio";

export function PortfolioPreview() {
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const { portfolio, error, setPublished } = usePortfolio();
  const [searchParams] = useSearchParams();
  const projectId = searchParams.get("id");
  const message = error ?? setPublished.error?.message;

  return (
    <div className="flex flex-col h-full bg-background relative z-0">
      {/* Header */}
      <header className="flex-none px-6 py-4 border-b border-border bg-card flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <Link
            to="/portfolio"
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-muted transition-colors text-muted-foreground"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="text-xs font-bold tracking-widest text-muted-foreground uppercase mb-0.5">
              Preview Mode
            </div>
            <h1 className="text-sm font-bold flex items-center gap-2">
              {portfolio?.isPublished ? (
                <a
                  href={publicPortfolioUrl(portfolio.slug)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 hover:underline"
                >
                  Your public page <ExternalLink className="w-3 h-3 text-muted-foreground" />
                </a>
              ) : (
                "Not published"
              )}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-muted p-1 rounded-xl">
          <button
            onClick={() => setDevice("desktop")}
            aria-label="Desktop preview"
            className={`p-2 rounded-lg transition-colors ${device === "desktop" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Monitor className="w-4 h-4" />
          </button>
          <button
            onClick={() => setDevice("mobile")}
            aria-label="Mobile preview"
            className={`p-2 rounded-lg transition-colors ${device === "mobile" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Smartphone className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to={`/portfolio/edit${projectId ? `?id=${projectId}` : ""}`}
            className="px-4 py-2 bg-muted text-foreground rounded-lg text-sm font-semibold hover:bg-muted/80 transition-colors"
          >
            Edit
          </Link>
          <button
            type="button"
            disabled={!portfolio || setPublished.isPending}
            onClick={() => setPublished.mutate(!portfolio?.isPublished)}
            className="disabled:opacity-60 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-bold hover:bg-primary/90 transition-colors shadow-sm shadow-primary/20"
          >
            {portfolio?.isPublished ? "Unpublish" : "Publish"}
          </button>
        </div>
      </header>

      {message && (
        <p role="alert" className="px-6 py-3 bg-red-50 text-red-700 text-sm border-b border-red-200">
          {message}
        </p>
      )}

      {/* The same component renders the public page, so the preview cannot differ from it. */}
      <div className="flex-1 overflow-y-auto bg-muted/30 p-8 flex justify-center">
        <motion.div
          layout
          className={`bg-background border border-border shadow-2xl rounded-b-lg overflow-hidden transition-all duration-500 ease-in-out ${
            device === "desktop"
              ? "w-full max-w-[1200px] h-[800px] rounded-t-xl"
              : "w-[375px] h-[812px] rounded-t-[3rem] border-8 border-foreground/10"
          }`}
        >
          <div className="h-full overflow-y-auto">
            {portfolio && <PortfolioSite portfolio={portfolio.preview} />}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
