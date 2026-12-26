"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

export const DEMO_URL = "https://drive.google.com/file/d/1boKE9T9yCeT2zppzzfpWhdIj5R61MneJ/view?usp=sharing";
export const GITHUB_URL = "https://github.com/RajRudra06/sarvam-hackathon-2026";

const LINKS = [
  { href: "#how", label: "How it works" },
  { href: "#languages", label: "Languages" },
  { href: "#parents", label: "For parents" },
  { href: "#demo", label: "Demo" },
  { href: GITHUB_URL, label: "GitHub", external: true },
];

/** The landing page's top bar: the sections, GitHub, and "Start reading". On phones the links fold into a menu. */
export function LandingNav() {
  const [open, setOpen] = useState(false);
  return (
    <nav className="sticky top-0 z-40 -mx-5 bg-night/80 px-5 backdrop-blur-md" aria-label="Kahani Saathi">
      <div className="flex items-center justify-between gap-4 py-4">
        <Link href="/" className="shrink-0 text-2xl font-extrabold">
          <span lang="hi">कहानी <span className="text-lamp">साथी</span></span>
          <span className="ml-2 hidden text-base font-bold text-muted sm:inline">Kahani Saathi</span>
        </Link>
        <ul className="hidden items-center gap-6 lg:flex">
          {LINKS.map((l) => (
            <li key={l.label}>
              <a href={l.href} className="font-semibold text-muted transition-colors hover:text-ink" {...(l.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{l.label}</a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          <Link href="/read" className="btn btn-small">Start reading</Link>
          <button className="icon-btn lg:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="landing-menu" aria-label={open ? "Close the menu" : "Open the menu"}>
            {open ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
          </button>
        </div>
      </div>
      {open && (
        <ul id="landing-menu" className="grid gap-1 pb-4 lg:hidden">
          {LINKS.map((l) => (
            <li key={l.label}>
              <a href={l.href} onClick={() => setOpen(false)} className="block rounded-2xl px-3 py-3 text-lg font-bold hover:bg-surface" {...(l.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{l.label}</a>
            </li>
          ))}
        </ul>
      )}
    </nav>
  );
}
