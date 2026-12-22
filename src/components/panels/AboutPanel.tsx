"use client";

import { useState, useEffect } from "react";
import { CloudUpload, Info, Map, Repeat, TableProperties, X } from "lucide-react";
import { trackEvent } from "@/lib/analytics";

// The first three use the icons of the view tabs they describe.
const sections = [
  { title: "All Questions", icon: TableProperties, text: "Filter by difficulty, pattern or company. Tick off what you solve and keep notes." },
  { title: "Roadmaps", icon: Map, text: "Not sure where to start? Follow the Beginner or Experienced path." },
  { title: "Revision", icon: Repeat, text: "Solved questions come back when they're due. Rate how it went to set the next review." },
  { title: "Your progress", icon: CloudUpload, text: "Saved in this browser. Sign in with GitHub to sync it across devices." },
];

export default function AboutPanel() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); trackEvent("panel_close", { panel: "about" }); }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open]);

  return (
    <>
      {/* Opener – sits in the masthead's reference row in page.tsx */}
      <button
        type="button"
        onClick={() => { setOpen(true); trackEvent("panel_open", { panel: "about" }); }}
        className="btn btn-quiet"
        aria-label="Open about"
      >
        <Info className="h-4 w-4" aria-hidden="true" />
        About
      </button>

      {/* Panel */}
      <div
        className={`drawer fixed left-0 top-0 z-(--z-modal) flex h-full w-80 flex-col transition-[transform,visibility] duration-(--dur-long) ease-out sm:w-96 ${
          open ? "visible translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-rule py-2 pl-6 pr-3">
          <h2 className="flex items-center gap-2">
            <Info className="h-4 w-4" aria-hidden="true" />
            About
          </h2>
          <button
            type="button"
            onClick={() => { setOpen(false); trackEvent("panel_close", { panel: "about" }); }}
            aria-label="Close about"
            className="btn btn-quiet btn-icon"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
          <p className="text-lg leading-normal text-ink">
            LeetCode questions grouped by the pattern that solves them, so you learn to spot which one to use.
          </p>
          <div className="mt-8 space-y-7">
            {sections.map(({ title, icon: Icon, text }) => (
              <section key={title}>
                <h3 className="flex items-center gap-2 text-ink">
                  <Icon className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  {title}
                </h3>
                <p className="mt-2 text-md leading-relaxed text-muted">{text}</p>
              </section>
            ))}
          </div>
          <p className="mt-8 border-t border-rule pt-4 text-sm leading-relaxed text-muted">
            Free and <a
              href="https://github.com/yutoc05/yeetcode-patterns"
              target="_blank"
              rel="noopener noreferrer"
              className="link"
            >open source</a>.<br />Good luck with your interviews.
          </p>
        </div>
      </div>
    </>
  );
}
