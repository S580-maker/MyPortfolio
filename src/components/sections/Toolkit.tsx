"use client";

import { useState } from "react";
import Section from "@/components/ui/Section";
import { capabilities, skillGroups } from "@/data/skills";
import { LEVEL_LABEL, type Level } from "@/lib/levels";
import { LevelDot } from "@/components/ui/StatusBadge";

type IconName = "api" | "layers" | "database" | "shield" | "cloud" | "terminal" | "network" | "container" | "platform" | "agent" | "automation" | "systems" | "aws" | "docker" | "kubernetes" | "terraform" | "openai" | "anthropic" | "ai-providers";

const iconFor: Record<string, IconName> = {
  "Application architecture": "layers",
  "API development": "api",
  "Database design": "database",
  "Backend security": "shield",
  "Cloud-native systems": "aws",
  Linux: "terminal",
  Networking: "network",
  Containers: "docker",
  "Distributed systems": "systems",
  "Platform engineering": "kubernetes",
  "Infrastructure automation": "terraform",
  "AI-native engineering": "openai",
  "AI agents": "anthropic",
  "Intelligent automation": "ai-providers",
};

const softwareFor: Record<string, string> = {
  "Cloud-native systems": "AWS",
  Containers: "Docker",
  "Platform engineering": "Kubernetes",
  "Infrastructure automation": "Terraform",
  "AI-native engineering": "OpenAI",
  "AI agents": "Claude",
  "Intelligent automation": "OpenAI + Claude",
};

const capabilityFor: Record<string, number> = {
  "Application architecture": 0,
  "API development": 0,
  "Database design": 0,
  "Backend security": 0,
  "Cloud-native systems": 1,
  Linux: 1,
  Networking: 1,
  Containers: 1,
  "Distributed systems": 3,
  "Platform engineering": 1,
  "Infrastructure automation": 1,
  "AI-native engineering": 2,
  "AI agents": 2,
  "Intelligent automation": 2,
};

const brandMarks: Partial<Record<IconName, string>> = {
  aws: "aws",
  docker: "docker",
  kubernetes: "K8s",
  terraform: "TF",
  openai: "OpenAI",
  anthropic: "Claude",
};

function TechnologyIcon({ name }: { name: IconName }) {
  if (name === "ai-providers") {
    return (
      <span className="toolkit-provider-pair" aria-hidden="true">
        <span>O</span>
        <span>C</span>
      </span>
    );
  }
  if (brandMarks[name]) {
    return <span className={`toolkit-brand-mark toolkit-brand-mark--${name}`} aria-hidden="true">{brandMarks[name]}</span>;
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" fill="none" className="size-8">
      {name === "api" && <path d="m11 8-7 8 7 8M21 8l7 8-7 8M19 5l-6 22" />}
      {name === "layers" && <><path d="m16 4 12 7-12 7-12-7 12-7Z" /><path d="m4 16 12 7 12-7M4 21l12 7 12-7" /></>}
      {name === "database" && <><ellipse cx="16" cy="7" rx="11" ry="4" /><path d="M5 7v18c0 2.2 4.9 4 11 4s11-1.8 11-4V7M5 16c0 2.2 4.9 4 11 4s11-1.8 11-4" /></>}
      {name === "shield" && <><path d="M16 3 27 7v8c0 7.3-4.8 11.6-11 14-6.2-2.4-11-6.7-11-14V7l11-4Z" /><path d="m11 16 3 3 7-7" /></>}
      {name === "cloud" && <path d="M9 25h15a6 6 0 0 0 .4-12A9 9 0 0 0 7 11.6 6.7 6.7 0 0 0 9 25Z" />}
      {name === "terminal" && <><rect x="3.5" y="5" width="25" height="22" rx="2" /><path d="m9 12 5 4-5 4M17 21h6" /></>}
      {name === "network" && <><circle cx="7" cy="16" r="3" /><circle cx="24" cy="7" r="3" /><circle cx="25" cy="24" r="3" /><circle cx="16" cy="16" r="3" /><path d="m10 15 3-1M18 14l4-5M18 18l5 4" /></>}
      {name === "container" && <><path d="M4 8h24v17H4zM4 13h24M10 8v5m6-5v5m6-5v5M9 18h4m3 0h4m3 0h3" /><path d="M8 25v3m16-3v3" /></>}
      {name === "platform" && <><path d="m16 4 12 6.5-12 6.5L4 10.5 16 4Z" /><path d="m4 16 12 6.5L28 16M4 21.5 16 28l12-6.5" /></>}
      {name === "agent" && <><circle cx="16" cy="16" r="4" /><circle cx="6" cy="7" r="2" /><circle cx="26" cy="8" r="2" /><circle cx="8" cy="25" r="2" /><circle cx="25" cy="24" r="2" /><path d="m9 10 4 4m6-1 5-4m-12 9-3 5m10-4 4 3" /></>}
      {name === "automation" && <><path d="M25 12a10 10 0 0 0-17-4L5 11m0 0V5m0 6h6M7 20a10 10 0 0 0 17 4l3-3m0 0v6m0-6h-6" /><circle cx="16" cy="16" r="3" /></>}
      {name === "systems" && <><circle cx="16" cy="16" r="3" /><circle cx="6" cy="7" r="2" /><circle cx="26" cy="7" r="2" /><circle cx="6" cy="25" r="2" /><circle cx="26" cy="25" r="2" /><path d="m8 9 6 5m10-5-6 5M8 23l6-5m10 5-6-5" /></>}
    </svg>
  );
}

const legend: Level[] = ["learning", "exploring"];

export default function Toolkit() {
  const [selectedCapability, setSelectedCapability] = useState<number | null>(null);
  const [focusedCapability, setFocusedCapability] = useState<number | null>(null);
  const activeCapability = focusedCapability ?? selectedCapability;

  return (
    <Section id="toolkit" label="Skills and capabilities">
      <p data-reveal className="section-tag font-mono text-xs tracking-[0.16em] text-ink-soft">02 / CAPABILITIES</p>
      <div className="mt-3 grid gap-6 md:grid-cols-[1.1fr_.9fr] md:items-end">
        <h2 data-reveal className="section-heading font-display text-[clamp(1.85rem,3.6vw,2.7rem)] lg:whitespace-nowrap font-semibold leading-[1.05] tracking-[-0.03em]">Skills and capabilities</h2>
        <p data-reveal className="max-w-xl text-base leading-relaxed text-ink-soft md:justify-self-end md:pb-1 md:text-lg">
          Backend and full-stack development is what I build with; cloud, infrastructure, and DevOps are what I&apos;m exploring.
        </p>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1.05fr_.95fr] lg:gap-14">
        <div data-reveal data-fabrication-target className="toolkit-field">
          <div className="mb-6 flex min-h-[4.25rem] items-end justify-between gap-4 border-b border-line pb-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-soft">Technology index</p>
              <h3 className="mt-2 font-display text-2xl font-semibold tracking-tight">Building &amp; exploring</h3>
            </div>
            <span className="font-mono text-[10px] text-ink-soft">01 — 14</span>
          </div>

          <div className="space-y-6">
            {skillGroups.map((group) => (
              <div key={group.category}>
                <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-soft">{group.category}</p>
                <ul className="toolkit-icon-grid">
                  {group.items.map((item) => {
                    const capabilityIndex = capabilityFor[item.name] ?? 0;
                    const isCurrent = activeCapability === capabilityIndex;
                    const iconName = iconFor[item.name];
                    const software = softwareFor[item.name];
                    return (
                      <li key={item.name}>
                        <button
                          type="button"
                          className={`toolkit-icon ${isCurrent ? "is-current" : ""}`}
                          aria-pressed={selectedCapability === capabilityIndex}
                          onFocus={() => setFocusedCapability(capabilityIndex)}
                          onBlur={() => setFocusedCapability(null)}
                          onClick={() => setSelectedCapability(capabilityIndex)}
                          aria-label={`${item.name}, ${LEVEL_LABEL[item.level]}${software ? `, ${software}` : ""}`}
                          title={software ? `${item.name} · ${software}` : item.name}
                        >
                          <span className="toolkit-icon-symbol" data-tool={iconName}><TechnologyIcon name={iconName} /></span>
                          <span className="toolkit-icon-label">{item.name}</span>
                          {software && <span className="toolkit-icon-tool">{software}</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
          <ul className="mt-7 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-4 text-[11px] text-ink-soft" aria-label="Experience level legend">
            {legend.map((level) => <li key={level} className="flex items-center gap-2"><LevelDot level={level} />{LEVEL_LABEL[level]}</li>)}
          </ul>
        </div>

        <div className="toolkit-capabilities lg:self-start">
          <div className="mb-6 flex min-h-[4.25rem] items-end justify-between gap-4 border-b border-line pb-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-soft">Engineering capabilities</p>
              <h3 className="mt-2 font-display text-2xl font-semibold tracking-tight">Four disciplines</h3>
            </div>
            <span className="font-mono text-[10px] text-ink-soft">01 — 04</span>
          </div>
          <ol className="toolkit-caps">
            {capabilities.map((capability, index) => (
              <li key={capability.number}>
                <article
                  data-build-item
                  className={`toolkit-cap ${activeCapability === index ? "is-current" : ""}`}
                >
                  <span className="toolkit-cap-index" aria-hidden="true">{capability.number}</span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <h3 className="section-heading font-display text-xl font-semibold leading-tight tracking-[-0.03em] md:text-[1.35rem]">{capability.title}</h3>
                      <span className="mt-1 flex shrink-0 items-center gap-2 font-mono text-[10px] text-ink-soft"><LevelDot level={capability.level} />{LEVEL_LABEL[capability.level]}</span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-ink-soft">{capability.body}</p>
                  </div>
                </article>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Section>
  );
}
