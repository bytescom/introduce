import { EXPLAINER, FAQ } from "../data/content";

export function FaqSection() {
  return (
    <section
      id="faq"
      aria-labelledby={FAQ.id}
      className="relative z-10 mx-auto max-w-3xl px-4 pb-16 sm:px-6 sm:pb-24 lg:px-8"
    >
      <h2 id={FAQ.id} className="mb-6 font-heading text-2xl font-bold tracking-tight sm:mb-8 sm:text-3xl">
        {FAQ.title}
      </h2>

      <div className="space-y-4">
        {FAQ.items.map((item) => (
          <div id={item.id} key={item.question} className="glass-card rounded-2xl p-6 sm:p-7">
            <h3 className="mb-2 font-heading font-semibold text-primary">{item.question}</h3>
            <p className="text-sm leading-relaxed text-primary/70 sm:text-[15px]">{item.answer}</p>
            <p className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium">
              {item.links.map((link) => (
                <cite key={link.href} className="not-italic">
                  <a
                    className="text-primary/70 underline underline-offset-4 transition-colors hover:text-primary"
                    href={link.href}
                  >
                    {link.label}
                  </a>
                </cite>
              ))}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ExplainerSection() {
  const { source, quote } = EXPLAINER;

  return (
    <section
      id="features"
      aria-labelledby={EXPLAINER.headingId}
      className="relative z-10 mx-auto max-w-3xl px-4 pb-16 sm:px-6 sm:pb-24 lg:px-8"
    >
      <div className="border-t border-border pt-6">
        <h2
          id={EXPLAINER.headingId}
          className="mb-2.5 font-heading text-[11px] font-semibold uppercase tracking-[0.2em] text-primary/70"
        >
          {EXPLAINER.title}
        </h2>
        <p className="text-xs leading-relaxed text-primary/70">
          {EXPLAINER.lead} {EXPLAINER.bridge}{" "}
          <cite className="not-italic">
            <a
              href={source.href}
              rel="noopener noreferrer"
              className="text-primary underline underline-offset-4 hover:text-primary/80"
            >
              {source.label}
            </a>
          </cite>{" "}
          {EXPLAINER.tail}
        </p>
        <blockquote
          cite={source.href}
          lang="en"
          className="mt-2 text-xs italic leading-relaxed text-primary/70"
        >
          <span dir="ltr">{quote}</span>{" "}
          <footer className="inline not-italic">
            —{" "}
            <cite className="not-italic">
              <a
                href={source.href}
                rel="noopener noreferrer"
                className="underline underline-offset-4 hover:text-primary"
              >
                {source.label}
              </a>
            </cite>
          </footer>
        </blockquote>
      </div>
    </section>
  );
}
