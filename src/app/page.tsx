import Link from "next/link";
import { BookOpen, Camera, GraduationCap, PlayCircle, Sparkles } from "lucide-react";
import { GreetingCycle } from "@/components/landing/GreetingCycle";
import { SPOKEN_LANGUAGES } from "@/lib/languages";
import { htmlLang } from "@/lib/client/settings";

/** The 80-second demo: the live app with real Sarvam calls, recorded 25 Dec. */
const DEMO_URL = "https://drive.google.com/file/d/1boKE9T9yCeT2zppzzfpWhdIj5R61MneJ/view?usp=sharing";

const STEPS = [
  { icon: Camera, title: "Snap the page", text: "Any page of any book, in English or an Indian language." },
  { icon: BookOpen, title: "Meet its hero", text: "The story's own hero tells it aloud, in the language you speak at home." },
  { icon: Sparkles, title: "Play together", text: "Catch the hero's mix-up, then an easy or tricky quiz." },
  { icon: GraduationCap, title: "Your child teaches", text: "They tell the story back. You get the questions to ask next." },
];

export default function Landing() {
  return (
    <div className="mx-auto max-w-6xl px-5">
      <nav className="flex items-center justify-between py-5">
        <Link href="/" className="text-2xl font-extrabold">
          <span lang="hi">कहानी <span className="text-lamp">साथी</span></span>
          <span className="ml-2 hidden text-base font-bold text-muted sm:inline">Kahani Saathi</span>
        </Link>
        <div className="flex items-center gap-5">
          <a href="#how" className="hidden font-semibold text-muted hover:text-ink sm:inline">How it works</a>
          <Link href="/read" className="btn btn-small">Start reading</Link>
        </div>
      </nav>

      <section className="grid items-center gap-10 pb-16 pt-6 md:grid-cols-[1.1fr_0.9fr] md:pt-12">
        <div>
          <h1 className="text-5xl font-extrabold leading-[1.05] sm:text-6xl lg:text-7xl">
            Every book page, told at home in <span className="text-lamp">your language.</span>
          </h1>
          <p className="mt-6 max-w-xl text-xl text-muted">
            School books are in English. Home speaks Marathi, Tamil or Bengali. Snap a page and its hero tells
            your child the story in your language, plays with them, then listens as your child teaches it back.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link href="/read" className="btn">Start reading</Link>
            <a href={DEMO_URL} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
              <PlayCircle size={22} strokeWidth={2.4} aria-hidden /> Watch the demo
            </a>
            <a href="#how" className="link font-bold">How it works</a>
          </div>
          <p className="mt-5 text-sm font-semibold text-faint">Free · no sign-up · stories stay on your phone</p>
        </div>
        <GreetingCycle />
      </section>

      <section id="how" className="scroll-mt-8 py-14">
        <h2 className="text-4xl font-extrabold">One page, four steps</h2>
        <p className="mt-2 text-lg text-muted">About ten minutes at bedtime.</p>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="panel relative p-6">
              <span className="absolute right-5 top-4 text-5xl font-extrabold text-surface-3" aria-hidden>{i + 1}</span>
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-lamp text-night">
                <Icon size={28} strokeWidth={2.4} aria-hidden />
              </span>
              <h3 className="mt-4 text-2xl font-bold">{title}</h3>
              <p className="mt-1 text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="py-14">
        <div className="panel grid gap-8 p-8 md:grid-cols-2 md:p-12">
          <div>
            <h2 className="text-4xl font-extrabold">The best way to learn a story is to teach it.</h2>
            <p className="mt-4 text-lg text-muted">
              At the end, your child becomes the teacher and tells you the story in their own words. Kahani Saathi
              listens, ticks the parts they told, and turns the parts they missed into questions for you to ask.
              No marks. No red crosses.
            </p>
          </div>
          <div className="space-y-3 self-center">
            <p className="told" lang="mr">कावळ्याला खूप तहान लागली होती.</p>
            <p className="told" lang="mr">त्याला एक माठ दिसला.</p>
            <p className="told" lang="mr">त्याने माठात खडे टाकले.</p>
            <p className="hint"><span className="font-bold">Ask next:</span> How did the water reach the top?</p>
          </div>
        </div>
      </section>

      <section className="py-14 text-center">
        <h2 className="text-4xl font-extrabold">Eleven languages, one hero each</h2>
        <ul className="mx-auto mt-6 flex max-w-3xl flex-wrap justify-center gap-3">
          {SPOKEN_LANGUAGES.map((l) => (
            <li key={l.code} lang={htmlLang(l.code)} className="chip text-xl">{l.native}</li>
          ))}
        </ul>
        <Link href="/read" className="btn mt-10">Read tonight&apos;s page</Link>
      </section>

      <footer className="border-t border-line py-8 text-center text-sm text-faint">
        Built on Sarvam AI for the Sarvam AI Year-End Hackathon 2026 ·{" "}
        <a className="underline" href={DEMO_URL} target="_blank" rel="noopener noreferrer">Demo video</a> ·{" "}
        <a className="underline" href="https://github.com/RajRudra06/sarvam-hackathon-2026">Code on GitHub</a>
      </footer>
    </div>
  );
}
