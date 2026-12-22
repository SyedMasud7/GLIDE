const SAMPLES = [
  {
    title: "Core Capability Case Study",
    description: "Describe a problem you worked on, what you did, and what changed.",
    tags: ["Your skill", "Your tool"],
  },
  {
    title: "Impact Initiative",
    description: "Describe something you contributed to and your part in it.",
    tags: ["Your skill"],
  },
];

/** Examples for an empty portfolio. They are never saved, counted or published. */
export function SampleItems() {
  return (
    <>
      <p className="text-sm text-muted-foreground">
        You have no portfolio items yet. The examples below only show the format; they are not part of your
        portfolio.
      </p>
      {SAMPLES.map((sample) => (
        <div key={sample.title} className="level-3 rounded-2xl p-6 border border-dashed border-border">
          <div className="flex items-center gap-3 mb-1">
            <h2 className="text-xl font-bold">{sample.title}</h2>
            <span className="px-2 py-0.5 text-[10px] font-bold tracking-widest uppercase rounded bg-primary/5 text-primary border border-primary/20">
              Sample
            </span>
          </div>
          <p className="text-sm text-muted-foreground mb-4">{sample.description}</p>
          <div className="flex flex-wrap gap-2">
            {sample.tags.map((tag) => (
              <span
                key={tag}
                className="px-2.5 py-1 text-xs font-semibold rounded-md bg-muted text-muted-foreground border border-border"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}
