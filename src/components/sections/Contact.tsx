import Section from "@/components/ui/Section";
import { site } from "@/data/site";

type ContactKind = "email" | "github" | "linkedin" | "other";

function ContactIcon({ kind }: { kind: ContactKind }) {
  if (kind === "email") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m4 7 8 6 8-6" />
      </svg>
    );
  }

  const mark = kind === "github" ? "GH" : kind === "linkedin" ? "in" : "↗";
  return <span aria-hidden="true">{mark}</span>;
}

export default function Contact() {
  const { email, github, linkedin, cv, other } = site.links;
  const displayUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  const rows = [
    { kind: "email" as const, label: "Email", href: `mailto:${email}`, text: email },
    { kind: "github" as const, label: "GitHub", href: github, text: displayUrl(github) },
    { kind: "linkedin" as const, label: "LinkedIn", href: linkedin, text: displayUrl(linkedin) },
    ...other.map((item) => ({
      kind: "other" as const,
      label: item.label,
      href: item.href,
      text: displayUrl(item.href),
    })),
  ];

  return (
    <Section id="contact" label="Contact" className="contact-section flex min-h-[70svh] items-center">
      <div data-contact className="contact-layout grid w-full items-center gap-12 md:grid-cols-[1.05fr_.95fr] md:gap-12 lg:gap-20">
        <div className="contact-intro">
          <p className="contact-eyebrow">GET IN TOUCH</p>
          <h2 data-reveal className="contact-title">
            <span>Let&apos;s</span>
            <span>work</span>
            <span>together.</span>
          </h2>
          <p className="contact-lead">Open to backend / full-stack roles, collaboration, and meaningful work.</p>
          <p className="contact-note">
            Have a role, a product idea, or a system that needs a careful backend? Send a message — I reply to every serious enquiry.
          </p>
          <div className="contact-actions">
            <a className="contact-message" href={`mailto:${email}`}>
              <span>Send me a message</span>
              <span aria-hidden="true">→</span>
            </a>
            <a className="contact-message" href={cv} download>
              <span>Download my CV</span>
              <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>

        <ul id="contact-links" className="contact-list" aria-label="Contact links">
          {rows.map((row) => (
            <li key={row.label}>
              <a
                href={row.href}
                data-interactive
                aria-label={`${row.label}: ${row.text}`}
                {...(row.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="contact-card"
              >
                <span className={`contact-card-icon contact-card-icon--${row.kind}`}>
                  <ContactIcon kind={row.kind} />
                </span>
                <span className="contact-card-copy">
                  <span className="contact-card-label">{row.label}</span>
                  <span className="contact-card-value">{row.text}</span>
                </span>
                <span className="contact-card-arrow" aria-hidden="true">↗</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
