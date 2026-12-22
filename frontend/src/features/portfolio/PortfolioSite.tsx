import type { PublicPortfolio, PublicProject } from "../../lib/api/services/portfolioService";

const TAG_CLASS =
  "text-[10px] font-bold tracking-widest uppercase text-muted-foreground bg-muted border border-border px-2 py-1 rounded";
const LINK_PROPS = { target: "_blank", rel: "noopener noreferrer nofollow" } as const;

function ProjectCard({ project }: { project: PublicProject }) {
  const links = [
    { label: "View project", url: project.url },
    { label: "View code", url: project.repositoryUrl },
  ].filter((link): link is { label: string; url: string } => Boolean(link.url));

  return (
    <article className="flex flex-col h-full min-w-0">
      {project.imageUrls.length > 0 && (
        <div className="grid grid-cols-2 gap-2 mb-4">
          {project.imageUrls.map((url, index) => (
            <img
              key={url}
              src={url}
              alt={`${project.title}, image ${index + 1}`}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="aspect-video w-full object-cover rounded-xl border border-border first:col-span-2"
            />
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-2 mb-3">
        {project.category && (
          <span className="text-[10px] font-bold tracking-widest uppercase text-primary bg-primary/10 px-2 py-1 rounded">
            {project.category}
          </span>
        )}
        {project.dateLabel && <span className={TAG_CLASS}>{project.dateLabel}</span>}
      </div>
      <h3 className="text-xl font-bold mb-1 break-words">{project.title}</h3>
      {project.role && (
        <div className="text-sm font-semibold text-foreground/80 mb-2">Role: {project.role}</div>
      )}
      {project.description && <p className="text-muted-foreground text-sm mb-4">{project.description}</p>}
      {project.content && <p className="text-sm mb-4 whitespace-pre-line">{project.content}</p>}
      {project.outcomes && (
        <div className="bg-muted/50 rounded-xl p-4 mb-4">
          <div className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-1">
            Key Outcomes
          </div>
          <div className="text-sm text-foreground/90 whitespace-pre-line">{project.outcomes}</div>
        </div>
      )}
      {project.extraSections.map((section, index) => (
        <div key={index} className="mb-4">
          {section.title && <h4 className="text-sm font-bold mb-1">{section.title}</h4>}
          <p className="text-sm whitespace-pre-line">{section.body}</p>
        </div>
      ))}
      {links.length > 0 && (
        <div className="flex flex-wrap gap-4 mb-4">
          {links.map((link) => (
            <a
              key={link.label}
              href={link.url}
              {...LINK_PROPS}
              className="text-sm font-semibold text-primary hover:underline"
            >
              {link.label}
            </a>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-2 mt-auto">
        {project.skills.map((skill) => (
          <span key={skill} className={TAG_CLASS}>
            {skill}
          </span>
        ))}
      </div>
    </article>
  );
}

/** The page a visitor sees; also used for the owner's preview. */
export function PortfolioSite({ portfolio }: { portfolio: PublicPortfolio }) {
  return (
    <div className="p-6 md:p-12 max-w-5xl mx-auto">
      <header className="mb-12">
        <h1 className="text-4xl md:text-6xl font-black mb-4 leading-tight break-words">{portfolio.name}</h1>
        {portfolio.headline && <p className="text-xl md:text-2xl font-semibold mb-4">{portfolio.headline}</p>}
        {portfolio.bio && (
          <p className="text-lg text-muted-foreground max-w-2xl whitespace-pre-line">{portfolio.bio}</p>
        )}
      </header>

      <section aria-label="Projects" className="mb-12">
        <h2 className="text-2xl font-bold mb-6">Projects</h2>
        {portfolio.projects.length > 0 ? (
          <div className="grid md:grid-cols-2 gap-10">
            {portfolio.projects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground">No items are included yet.</p>
        )}
      </section>

      {portfolio.skills.length > 0 && (
        <section aria-label="Skills" className="mb-12">
          <h2 className="text-2xl font-bold mb-4">Skills</h2>
          <div className="flex flex-wrap gap-2">
            {portfolio.skills.map((skill) => (
              <span key={skill} className={TAG_CLASS}>
                {skill}
              </span>
            ))}
          </div>
        </section>
      )}

      {portfolio.certifications.length > 0 && (
        <section aria-label="Certifications">
          <h2 className="text-2xl font-bold mb-4">Certifications</h2>
          <ul className="space-y-2">
            {portfolio.certifications.map((certification) => (
              <li key={`${certification.name}-${certification.issuer}`}>
                <span className="font-semibold">{certification.name}</span>
                <span className="text-muted-foreground"> · {certification.issuer}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
