import { useState } from "react";
import type { usePortfolio } from "./usePortfolio";
import { getItemsToImport, markImported, toPortfolioInput } from "./browserPortfolio";

interface BrowserItemsNoticeProps {
  accountId: string;
  createProject: ReturnType<typeof usePortfolio>["createProject"];
}

/** Offers to copy items that an earlier version of GLIDE saved only in this browser. */
export function BrowserItemsNotice({ accountId, createProject }: BrowserItemsNoticeProps) {
  const [items, setItems] = useState(() => getItemsToImport(accountId));
  const [isCopying, setIsCopying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!items.length) return null;

  const copyToAccount = async () => {
    setError(null);
    setIsCopying(true);
    try {
      for (const item of items) {
        await createProject.mutateAsync(toPortfolioInput(item));
        markImported(accountId, item.id);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Some items could not be copied.");
    } finally {
      setItems(getItemsToImport(accountId));
      setIsCopying(false);
    }
  };

  return (
    <div className="mb-6 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="text-sm">
        <p className="font-bold">
          {items.length === 1 ? "1 item is" : `${items.length} items are`} saved only in this browser
        </p>
        <p className="text-muted-foreground">
          Copy {items.length === 1 ? "it" : "them"} to your account as private drafts. The browser copy is
          kept.
        </p>
        {error && <p className="text-red-700 mt-1">{error}</p>}
      </div>
      <button
        type="button"
        disabled={isCopying}
        onClick={() => void copyToAccount()}
        className="shrink-0 px-4 py-2 bg-foreground text-background rounded-xl text-sm font-bold disabled:opacity-60"
      >
        {isCopying ? "Copying…" : "Copy to my account"}
      </button>
    </div>
  );
}
