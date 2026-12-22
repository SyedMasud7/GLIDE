import { ATS_ENTRY_SECTIONS, type AtsResume } from "../../lib/api/services/atsResumeService";

function SectionHeading({ children }: { children: string }) {
  return <h4 className="mt-4 mb-1 text-[13px] font-bold">{children}</h4>;
}

/** Shows the same content and order as the exported file; empty sections are left out. */
export function AtsResumePreview({ resume }: { resume: AtsResume }) {
  const { contact } = resume;
  const contactLines = [
    contact.headline,
    [contact.email, contact.phone, contact.location].filter(Boolean).join(" | "),
    contact.links.filter(Boolean).join(" | "),
  ].filter(Boolean);
  const skills = resume.skills.filter(Boolean);

  return (
    <article
      aria-label="ATS resume preview"
      className="rounded-xl bg-white text-black border border-slate-200 shadow-sm p-6 md:p-8 text-xs leading-relaxed break-words"
    >
      <header className="text-center">
        <h3 className="text-lg font-bold">{contact.name || "Your name"}</h3>
        {contactLines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </header>

      {resume.summary && (
        <section>
          <SectionHeading>Professional Summary</SectionHeading>
          <p>{resume.summary}</p>
        </section>
      )}

      {skills.length > 0 && (
        <section>
          <SectionHeading>Technical Skills</SectionHeading>
          {skills.map((line, index) => (
            <p key={index}>{line}</p>
          ))}
        </section>
      )}

      {ATS_ENTRY_SECTIONS.map(({ key, title }) => {
        const entries = resume[key].filter(
          (entry) => entry.heading || entry.details || entry.bullets.some(Boolean),
        );
        if (!entries.length) return null;
        return (
          <section key={key}>
            <SectionHeading>{title}</SectionHeading>
            {entries.map((entry, index) => (
              <div key={index} className="mb-2">
                {entry.heading && <p className="font-semibold">{entry.heading}</p>}
                {entry.details && <p>{entry.details}</p>}
                {entry.bullets.some(Boolean) && (
                  <ul className="list-disc pl-5">
                    {entry.bullets.filter(Boolean).map((bullet, bulletIndex) => (
                      <li key={bulletIndex}>{bullet}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </section>
        );
      })}
    </article>
  );
}
