import { useState } from "react";
import { ExternalLink, LayoutTemplate, Link as LinkIcon, Share2 } from "lucide-react";
import type { Portfolio } from "../../lib/api/services/portfolioService";
import { isLocalSite, publicPortfolioUrl } from "./publicAddress";
import { usePortfolio } from "./usePortfolio";

const FIELD_CLASS = "mt-1 w-full bg-background border border-border rounded-lg px-3 py-2 text-sm font-normal";
const SECONDARY_BUTTON =
  "w-full py-2.5 bg-background border border-border hover:bg-muted text-foreground rounded-xl font-medium transition-colors flex items-center justify-center gap-2 text-sm disabled:opacity-60";

/** Page address, introduction and the explicit publish switch. */
export function PublicSiteCard({ portfolio }: { portfolio: Portfolio }) {
  const { updateDetails, setPublished } = usePortfolio();
  const [slug, setSlug] = useState(portfolio.slug);
  const [headline, setHeadline] = useState(portfolio.headline ?? "");
  const [bio, setBio] = useState(portfolio.bio ?? "");
  const [notice, setNotice] = useState<string | null>(null);
  const address = publicPortfolioUrl(portfolio.slug);
  const error = updateDetails.error?.message ?? setPublished.error?.message;
  const hasChanges =
    slug !== portfolio.slug || headline !== (portfolio.headline ?? "") || bio !== (portfolio.bio ?? "");

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setNotice("Link copied.");
    } catch {
      setNotice(`Copy this link: ${address}`);
    }
  };

  const share = () => {
    // Closing the share sheet rejects the promise; that is not an error.
    navigator.share({ title: "My portfolio", url: address }).catch(() => undefined);
  };

  return (
    <div className="level-3 rounded-[2rem] p-6 border border-border">
      <h2 className="text-sm font-bold tracking-widest text-muted-foreground mb-6 uppercase flex items-center gap-2">
        <LayoutTemplate className="w-4 h-4" /> Public Site
      </h2>

      <div className="p-4 rounded-xl bg-background border border-border mb-6">
        <div className="text-xs text-muted-foreground mb-1">
          {portfolio.isPublished ? "Published" : "Not published"}
        </div>
        {portfolio.isPublished ? (
          <a
            href={address}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-primary hover:underline break-all"
          >
            {address} <ExternalLink className="inline w-3 h-3" />
          </a>
        ) : (
          <p className="text-sm">Only you can see your portfolio.</p>
        )}
        {portfolio.isPublished && isLocalSite && (
          <p className="text-xs text-muted-foreground mt-2">
            This is a local address. It opens only on this computer until GLIDE is deployed.
          </p>
        )}
      </div>

      <form
        className="space-y-3 mb-6"
        onSubmit={(event) => {
          event.preventDefault();
          setNotice(null);
          updateDetails.mutate(
            { slug, headline: headline || null, bio: bio || null },
            { onSuccess: () => setNotice("Page details saved.") },
          );
        }}
      >
        <label className="block text-sm font-medium">
          Page address
          <input
            value={slug}
            maxLength={60}
            onChange={(event) => setSlug(event.target.value)}
            className={FIELD_CLASS}
          />
        </label>
        <label className="block text-sm font-medium">
          Headline
          <input
            value={headline}
            maxLength={255}
            onChange={(event) => setHeadline(event.target.value)}
            className={FIELD_CLASS}
          />
        </label>
        <label className="block text-sm font-medium">
          About you
          <textarea
            value={bio}
            rows={3}
            maxLength={3000}
            onChange={(event) => setBio(event.target.value)}
            className={`${FIELD_CLASS} resize-y`}
          />
        </label>
        <button type="submit" disabled={!hasChanges || updateDetails.isPending} className={SECONDARY_BUTTON}>
          {updateDetails.isPending ? "Saving…" : "Save page details"}
        </button>
      </form>

      <div className="flex items-center justify-between mb-6">
        <span className="text-sm font-medium text-foreground/80">Custom Domain</span>
        <span className="text-xs text-muted-foreground">Not available yet</span>
      </div>

      <p className="text-xs text-muted-foreground mb-3">
        Visitors see your name, headline, about text, profile skills, certifications and included items. Your
        email, phone number and resume are never shown.
      </p>
      {error && (
        <p role="alert" className="text-sm text-red-700 mb-3">
          {error}
        </p>
      )}
      {notice && !error && (
        <p role="status" className="text-sm text-emerald-700 mb-3 break-all">
          {notice}
        </p>
      )}

      <div className="space-y-2">
        <button
          type="button"
          disabled={setPublished.isPending}
          onClick={() => {
            setNotice(null);
            setPublished.mutate(!portfolio.isPublished);
          }}
          className="w-full py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-bold hover:bg-primary/90 transition-colors disabled:opacity-60"
        >
          {portfolio.isPublished ? "Unpublish" : "Publish portfolio"}
        </button>
        {portfolio.isPublished && (
          <button type="button" onClick={() => void copyLink()} className={SECONDARY_BUTTON}>
            <LinkIcon className="w-4 h-4" /> Copy Link
          </button>
        )}
        {portfolio.isPublished && !isLocalSite && "share" in navigator && (
          <button type="button" onClick={share} className={SECONDARY_BUTTON}>
            <Share2 className="w-4 h-4" /> Share
          </button>
        )}
      </div>
    </div>
  );
}
