"use client";

import Image from "next/image";
import { useRef, useState, type PointerEvent, type KeyboardEvent } from "react";
import type { Project } from "@/data/projects";

function relativeOffset(index: number, activeIndex: number, length: number) {
  const raw = index - activeIndex;
  if (raw > Math.floor(length / 2)) return raw - length;
  if (raw < -Math.floor(length / 2)) return raw + length;
  return raw;
}

function Arrow({ direction }: { direction: "previous" | "next" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4">
      {direction === "previous" ? (
        <path d="M12.5 4.5 7 10l5.5 5.5M7.5 10h8" />
      ) : (
        <path d="m7.5 4.5 5.5 5.5-5.5 5.5M12.5 10h-8" />
      )}
    </svg>
  );
}

const DRAG_LIMIT = 260;
const DRAG_THRESHOLD = 48;

export default function ProjectGallery({ projects }: { projects: Project[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ pointerId: number; x: number; y: number; moved: boolean; cardIndex: number | null } | null>(null);
  const suppressClick = useRef(false);
  const project = projects[activeIndex];

  const select = (index: number) => {
    const next = (index + projects.length) % projects.length;
    if (next === activeIndex) return;
    setActiveIndex(next);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest("[data-gallery-control]")) return;
    const card = (event.target as HTMLElement).closest<HTMLElement>("[data-gallery-index]");
    drag.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      moved: false,
      cardIndex: card ? Number(card.dataset.galleryIndex) : null,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || drag.current.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    if (!drag.current.moved && Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
    drag.current.moved = true;
    setDragging(true);
    setDragX(Math.max(-DRAG_LIMIT, Math.min(DRAG_LIMIT, dx * 0.85)));
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || drag.current.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    const wasDragging = drag.current.moved;
    const cardIndex = drag.current.cardIndex;
    drag.current = null;
    setDragging(false);
    setDragX(0);
    if (!wasDragging && cardIndex !== null) select(cardIndex);
    if (!wasDragging || Math.abs(dx) < DRAG_THRESHOLD || Math.abs(dx) < Math.abs(dy)) return;
    suppressClick.current = true;
    select(activeIndex + (dx < 0 ? 1 : -1));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      select(activeIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      select(activeIndex + 1);
    }
  };

  const handleClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!suppressClick.current) return;
    suppressClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div data-projects-stage data-fabrication-target data-build-item className="project-gallery mt-8 md:mt-10">
      <div
        className="project-gallery-stage"
        role="region"
        aria-label="Project gallery"
        aria-roledescription="carousel"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={() => { drag.current = null; setDragging(false); setDragX(0); }}
        onClickCapture={handleClickCapture}
      >
        <div
          className={`project-gallery-track ${dragging ? "is-dragging" : ""}`}
          style={{ transform: `translateX(${dragX}px)` }}
        >
          {projects.map((item, index) => {
            const offset = relativeOffset(index, activeIndex, projects.length);
            const itemImage = item.screenshots[0];
            const isActive = index === activeIndex;

            return (
              <button
                key={item.id}
                type="button"
                className={`project-gallery-card ${isActive ? "is-active" : "is-preview"}`}
                style={{
                  transform: `translate(-50%, -50%) translateX(${offset * 34}%) translateZ(${isActive ? 0 : -160}px) rotateY(${offset * 9}deg) scale(${isActive ? 1 : 0.52})`,
                  zIndex: isActive ? 3 : 2,
                  opacity: Math.abs(offset) > 1 ? 0 : isActive ? 1 : 0.55,
                }}
                data-gallery-index={index}
                aria-label={`Show ${item.title}`}
                aria-pressed={isActive}
                onClick={() => select(index)}
              >
                <span className="project-gallery-image" data-gallery-media>
                  <Image
                    src={itemImage.src}
                    alt={itemImage.alt}
                    fill
                    sizes="(max-width: 640px) 84vw, (max-width: 1024px) 76vw, 900px"
                    unoptimized
                    draggable={false}
                    className="object-cover"
                  />
                </span>
                {!isActive && (
                  <span className="project-gallery-preview-label">
                    <span>{item.category}</span>
                    <span>{item.title}</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="project-gallery-details" aria-live="polite">
        <div className="project-gallery-meta">
          <span>{project.category}</span>
          <span className="dot dot--burnt" aria-hidden="true" />
          <span>{project.status}</span>
          <span className="dot" aria-hidden="true" />
          <span>{String(activeIndex + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}</span>
        </div>
        <h3 className="mt-3 font-display text-2xl font-semibold tracking-[-0.035em] md:text-4xl">{project.title}</h3>
        <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft md:text-base">{project.description}</p>
        {project.technologies.length > 0 && (
          <ul className="mt-4 flex flex-wrap justify-center gap-2" aria-label={`${project.title} technologies`}>
            {project.technologies.map((tech) => (
              <li key={tech} className="rounded-full border border-line px-3 py-1 font-mono text-[11px] text-ink-soft">{tech}</li>
            ))}
          </ul>
        )}
        {project.liveUrl && (
          <a className="project-gallery-link mt-4" href={project.liveUrl} target="_blank" rel="noopener noreferrer">
            Visit live project <span aria-hidden>↗</span>
          </a>
        )}
      </div>

      <div className="project-gallery-controls">
        <button data-gallery-control type="button" className="project-gallery-arrow" onClick={() => select(activeIndex - 1)} aria-label="Previous project">
          <Arrow direction="previous" />
          <span>Previous</span>
        </button>
        <div className="project-gallery-progress" aria-hidden="true">
          {projects.map((item, index) => (
            <button
              key={item.id}
              type="button"
              className={index === activeIndex ? "is-current" : ""}
              onClick={() => select(index)}
              tabIndex={-1}
              aria-label={`Show project ${index + 1}: ${item.title}`}
            />
          ))}
        </div>
        <button data-gallery-control type="button" className="project-gallery-arrow" onClick={() => select(activeIndex + 1)} aria-label="Next project">
          <span>Next</span>
          <Arrow direction="next" />
        </button>
      </div>
    </div>
  );
}
