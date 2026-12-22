import { useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Save,
  ArrowLeft,
  Image as ImageIcon,
  AlignLeft,
  Type,
  Link as LinkIcon,
  Eye,
  Plus,
  Trash2,
} from "lucide-react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { usePortfolio } from "../../features/portfolio/usePortfolio";
import type { PortfolioProject, PortfolioSection } from "../../lib/api/services/portfolioService";

const MAX_IMAGES = 6;
const MAX_EXTRA_SECTIONS = 10;

export function PortfolioEdit() {
  const { portfolio, isLoading, error } = usePortfolio();
  const [searchParams] = useSearchParams();
  const projectId = searchParams.get("id");

  if (isLoading) return <p className="p-8 text-sm text-muted-foreground">Loading portfolio item…</p>;
  if (error)
    return (
      <p role="alert" className="p-8 text-sm text-red-700">
        {error}
      </p>
    );
  const projects = portfolio?.projects ?? [];
  if (!projectId && projects.length > 0)
    return <Navigate to={`/portfolio/edit?id=${projects[0].id}`} replace />;
  const project = projects.find((item) => item.id === projectId);
  // Unknown or deleted item: go back to the list instead of waiting for something that never loads.
  if (!project) return <Navigate to="/portfolio" replace />;
  return <PortfolioEditForm key={project.id} project={project} />;
}

function PortfolioEditForm({ project }: { project: PortfolioProject }) {
  const navigate = useNavigate();
  const { updateProject, deleteProject } = usePortfolio();
  const [title, setTitle] = useState(project.title);
  const [description, setDescription] = useState(project.description ?? "");
  const [content, setContent] = useState(project.content ?? "");
  const [tech, setTech] = useState<string[]>(project.skills);
  const [category, setCategory] = useState(project.category ?? "");
  const [role, setRole] = useState(project.role ?? "");
  const [date, setDate] = useState(project.dateLabel ?? "");
  const [outcomes, setOutcomes] = useState(project.outcomes ?? "");
  const [isPublic, setIsPublic] = useState(project.isPublic);
  const [url, setUrl] = useState(project.url ?? "");
  const [repositoryUrl, setRepositoryUrl] = useState(project.repositoryUrl ?? "");
  const [imageUrls, setImageUrls] = useState(project.imageUrls.join("\n"));
  const [extraSections, setExtraSections] = useState<PortfolioSection[]>(project.extraSections);
  const [isSaved, setIsSaved] = useState(true);
  const [error, setError] = useState("");
  const isSaving = updateProject.isPending;

  const titleRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLTextAreaElement>(null);
  const imagesRef = useRef<HTMLTextAreaElement>(null);
  const linkRef = useRef<HTMLInputElement>(null);
  const goTo = (field: React.RefObject<HTMLElement | null>) => {
    field.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    field.current?.focus({ preventScroll: true });
  };

  const handleSave = async () => {
    if (!title.trim()) {
      setError("Title is required.");
      return;
    }
    setError("");
    try {
      await updateProject.mutateAsync({
        id: project.id,
        changes: {
          title,
          description: description || null,
          content: content || null,
          outcomes: outcomes || null,
          category: category || null,
          role: role || null,
          dateLabel: date || null,
          url: url.trim() || null,
          repositoryUrl: repositoryUrl.trim() || null,
          skills: tech,
          imageUrls: imageUrls.split(/\s+/).filter(Boolean),
          extraSections: extraSections.filter((section) => section.title.trim() || section.body.trim()),
          isPublic,
        },
      });
      setIsSaved(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The item could not be saved.");
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete "${project.title}"?`)) return;
    try {
      await deleteProject.mutateAsync(project.id);
      navigate("/portfolio");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The item could not be deleted.");
    }
  };

  const updateSection = (index: number, changes: Partial<PortfolioSection>) => {
    setExtraSections((current) =>
      current.map((section, position) => (position === index ? { ...section, ...changes } : section)),
    );
    setIsSaved(false);
  };

  const removeSection = (index: number) => {
    setExtraSections((current) => current.filter((_, position) => position !== index));
    setIsSaved(false);
  };

  const addTech = () => {
    const newTech = prompt("Enter new skill/tech:");
    const skill = newTech?.trim().slice(0, 60);
    if (skill && !tech.includes(skill)) {
      setTech([...tech, skill]);
      setIsSaved(false);
    }
  };

  const removeTech = (t: string) => {
    setTech(tech.filter((x) => x !== t));
    setIsSaved(false);
  };

  return (
    <div className="flex flex-col h-full bg-background relative z-0">
      {/* Header */}
      <header className="flex-none px-6 py-4 border-b border-border bg-card flex flex-wrap items-center justify-between gap-3 sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <Link
            to="/portfolio"
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-muted transition-colors text-muted-foreground"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="text-xs font-bold tracking-widest text-muted-foreground uppercase mb-0.5">
              Editing Case Study
            </div>
            <h1 className="text-sm font-bold truncate max-w-[200px]">{title || "Untitled"}</h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {error && <span className="text-destructive text-sm font-medium mr-2">{error}</span>}
          <Link
            to={`/portfolio/preview?id=${project.id}`}
            className="px-4 py-2 bg-muted text-foreground rounded-lg text-sm font-semibold hover:bg-muted/80 transition-colors flex items-center gap-2"
          >
            <Eye className="w-4 h-4" /> Preview
          </Link>
          <button
            onClick={() => void handleSave()}
            disabled={isSaving}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors flex items-center gap-2 ${isSaved ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20" : "bg-foreground text-background hover:bg-foreground/90"} ${isSaving ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <Save className="w-4 h-4" /> {isSaving ? "Saving..." : isSaved ? "Saved" : "Save Changes"}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
        {/* Editor sidebar */}
        <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-border bg-card/50 overflow-y-auto p-4 flex flex-row md:flex-col gap-2 overflow-x-auto shrink-0">
          <div className="text-xs font-bold tracking-widest text-muted-foreground uppercase mb-2 px-2 hidden md:block">
            Blocks
          </div>

          <button
            type="button"
            onClick={() => goTo(titleRef)}
            className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted transition-colors text-sm font-medium text-foreground/80 hover:text-foreground text-left whitespace-nowrap"
          >
            <Type className="w-4 h-4 text-primary" /> Title & Meta
          </button>
          <button
            type="button"
            onClick={() => goTo(contentRef)}
            className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted transition-colors text-sm font-medium text-foreground/80 hover:text-foreground text-left whitespace-nowrap"
          >
            <AlignLeft className="w-4 h-4 text-emerald-500" /> Summary Text
          </button>
          <button
            type="button"
            onClick={() => goTo(imagesRef)}
            className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted transition-colors text-sm font-medium text-foreground/80 hover:text-foreground text-left whitespace-nowrap"
          >
            <ImageIcon className="w-4 h-4 text-amber-500" /> Image Gallery
          </button>
          <button
            type="button"
            onClick={() => goTo(linkRef)}
            className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted transition-colors text-sm font-medium text-foreground/80 hover:text-foreground text-left whitespace-nowrap"
          >
            <LinkIcon className="w-4 h-4 text-primary" /> External Links
          </button>
        </div>

        {/* Canvas */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 lg:p-12 bg-muted/30">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-3xl mx-auto space-y-6"
          >
            <div className="level-3 p-6 md:p-8 rounded-2xl border border-border shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <input
                  ref={titleRef}
                  type="text"
                  maxLength={255}
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setIsSaved(false);
                  }}
                  placeholder="Portfolio Item Title *"
                  className="w-full text-3xl md:text-4xl font-black bg-transparent border-none outline-none placeholder:text-muted-foreground/30"
                />
              </div>
              <input
                type="text"
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setIsSaved(false);
                }}
                placeholder="Short Description"
                className="w-full text-base md:text-lg text-muted-foreground bg-transparent border-none outline-none placeholder:text-muted-foreground/30 mb-6"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest block mb-1">
                    Category / Type
                  </label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      setIsSaved(false);
                    }}
                    placeholder="e.g. Case Study, Initiative..."
                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest block mb-1">
                    Role
                  </label>
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => {
                      setRole(e.target.value);
                      setIsSaved(false);
                    }}
                    placeholder="e.g. Lead, Contributor..."
                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest block mb-1">
                    Date / Duration
                  </label>
                  <input
                    type="text"
                    value={date}
                    onChange={(e) => {
                      setDate(e.target.value);
                      setIsSaved(false);
                    }}
                    placeholder="e.g. Q3 2023..."
                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest block mb-1">
                    Status
                  </label>
                  <select
                    aria-label="Status"
                    value={isPublic ? "included" : "draft"}
                    onChange={(e) => {
                      setIsPublic(e.target.value === "included");
                      setIsSaved(false);
                    }}
                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm"
                  >
                    <option value="draft">Draft (private)</option>
                    <option value="included">Included on public page</option>
                  </select>
                </div>
              </div>

              <div className="mb-6">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest block mb-2">
                  Skills / Tools
                </label>
                <div className="flex flex-wrap gap-2">
                  {tech.map((t, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 bg-muted rounded-full text-xs font-semibold text-muted-foreground border border-border flex items-center gap-2 group cursor-pointer"
                      onClick={() => removeTech(t)}
                    >
                      {t}
                      <span className="opacity-0 group-hover:opacity-100">&times;</span>
                    </span>
                  ))}
                  <button
                    onClick={addTech}
                    className="px-3 py-1 bg-background rounded-full text-xs font-semibold text-primary border border-primary/30 border-dashed hover:bg-primary/5 transition-colors"
                  >
                    + Add Tag
                  </button>
                </div>
              </div>
            </div>

            <div className="level-3 p-6 md:p-8 rounded-2xl border border-border shadow-sm">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest block mb-2">
                Key Outcomes
              </label>
              <textarea
                rows={3}
                value={outcomes}
                onChange={(e) => {
                  setOutcomes(e.target.value);
                  setIsSaved(false);
                }}
                placeholder="What were the measurable results or key takeaways?"
                className="w-full text-base leading-relaxed text-foreground bg-background border border-border rounded-xl p-4 outline-none resize-y"
              />
            </div>

            <div className="level-3 p-6 md:p-8 rounded-2xl border border-primary/30 shadow-[0_0_20px_rgba(47,82,116,0.05)] relative">
              <div className="absolute -left-3 top-8 w-1 h-8 bg-primary rounded-r-full" />
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest block mb-2">
                Detailed Content
              </label>
              <textarea
                ref={contentRef}
                rows={8}
                value={content}
                onChange={(e) => {
                  setContent(e.target.value);
                  setIsSaved(false);
                }}
                placeholder="Write your detailed case study, analysis, or project specifics here..."
                className="w-full text-base leading-relaxed text-foreground bg-transparent border-none outline-none resize-y min-h-[200px]"
              />
            </div>

            <div className="level-3 p-6 md:p-8 rounded-2xl border border-border shadow-sm space-y-4">
              <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                Links and images
              </h2>
              <label className="block text-sm font-medium">
                Project link
                <input
                  ref={linkRef}
                  type="url"
                  value={url}
                  onChange={(e) => {
                    setUrl(e.target.value);
                    setIsSaved(false);
                  }}
                  placeholder="https://"
                  className="mt-1 w-full bg-background border border-border rounded-lg px-3 py-2 text-sm font-normal"
                />
              </label>
              <label className="block text-sm font-medium">
                Code repository link
                <input
                  type="url"
                  value={repositoryUrl}
                  onChange={(e) => {
                    setRepositoryUrl(e.target.value);
                    setIsSaved(false);
                  }}
                  placeholder="https://"
                  className="mt-1 w-full bg-background border border-border rounded-lg px-3 py-2 text-sm font-normal"
                />
              </label>
              <label className="block text-sm font-medium">
                Image links (one per line, up to {MAX_IMAGES})
                <textarea
                  ref={imagesRef}
                  rows={3}
                  value={imageUrls}
                  onChange={(e) => {
                    setImageUrls(e.target.value);
                    setIsSaved(false);
                  }}
                  placeholder="https://"
                  className="mt-1 w-full bg-background border border-border rounded-lg px-3 py-2 text-sm font-normal resize-y"
                />
              </label>
            </div>

            {extraSections.map((section, index) => (
              <div key={index} className="level-3 p-6 md:p-8 rounded-2xl border border-border shadow-sm">
                <div className="flex items-center gap-3 mb-3">
                  <input
                    type="text"
                    aria-label={`Block ${index + 1} heading`}
                    maxLength={150}
                    value={section.title}
                    onChange={(e) => updateSection(index, { title: e.target.value })}
                    placeholder="Block heading"
                    className="flex-1 min-w-0 text-lg font-bold bg-transparent border-none outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => removeSection(index)}
                    aria-label={`Remove block ${index + 1}`}
                    className="p-2 text-destructive"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <textarea
                  rows={4}
                  aria-label={`Block ${index + 1} text`}
                  maxLength={5000}
                  value={section.body}
                  onChange={(e) => updateSection(index, { body: e.target.value })}
                  placeholder="Block text"
                  className="w-full text-base leading-relaxed bg-background border border-border rounded-xl p-4 outline-none resize-y"
                />
              </div>
            ))}

            <div className="flex gap-4">
              <button
                type="button"
                disabled={extraSections.length >= MAX_EXTRA_SECTIONS}
                onClick={() => {
                  setExtraSections((current) => [...current, { title: "", body: "" }]);
                  setIsSaved(false);
                }}
                className="disabled:opacity-60 flex-1 py-4 md:py-6 rounded-2xl border-2 border-dashed border-border text-muted-foreground hover:bg-muted hover:text-foreground hover:border-border/80 transition-all flex flex-col items-center justify-center gap-2"
              >
                <Plus className="w-5 h-5 md:w-6 md:h-6" />
                <span className="font-semibold text-sm md:text-base">Add New Block</span>
              </button>
              <button
                onClick={() => void handleDelete()}
                className="w-16 md:w-24 rounded-2xl border border-destructive/30 text-destructive hover:bg-destructive/10 transition-colors flex flex-col items-center justify-center gap-2"
              >
                <Trash2 className="w-5 h-5 md:w-6 md:h-6" />
                <span className="font-semibold text-xs md:text-sm">Delete</span>
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
