import Link from "next/link";
import { BookOpen, Camera, Cpu, FileText, HeartHandshake, Languages, Lock, MessageCircleQuestion, Mic, PlayCircle, ShieldCheck, Volume2 } from "lucide-react";
import { GreetingCycle } from "@/components/landing/GreetingCycle";
import { HelloLanguages } from "@/components/landing/HelloLanguages";
import { LandingNav } from "@/components/landing/LandingNav";
import { DEMO_URL, GITHUB_URL } from "@/lib/links";
import { StoryPath } from "@/components/landing/StoryPath";

const FOR_PARENTS = [
  { icon: ShieldCheck, title: "No sign-up", text: "Children, stories and books stay on this phone. Save them to a file, and bring them back on a new phone." },
  { icon: Lock, title: "A corner for grown-ups", text: "Hold the button for two seconds: change the app's language, edit a child, choose who tells a book, pick a morning or night sky." },
  { icon: MessageCircleQuestion, title: "Questions for you", text: "After your child teaches the story back, the parts they missed become questions for you to ask, in your language." },
  { icon: HeartHandshake, title: "No marks, no red crosses", text: "A wrong answer gets a hint and another go. Stars for trying, a high-five for teaching." },
];

/** Which Sarvam product does which job, in the order a page meets them. */
const UNDER_THE_HOOD = [
  { icon: Camera, product: "Document AI", job: "reads the photo of the page" },
  { icon: Cpu, product: "Sarvam 105B", job: "writes the hero's telling, the meaning, the mix-up and the quiz" },
  { icon: Volume2, product: "Bulbul", job: "gives each hero a voice, 22 of them across 11 languages" },
  { icon: Mic, product: "Saaras", job: "listens when your child reads aloud or teaches it back" },
  { icon: FileText, product: "Prism", job: "checks which parts of the story your child told" },
  { icon: Languages, product: "Sarvam Translate", job: "put every button and hint of the app into 11 languages" },
];

export default function Landing() {
  return (
    <>
    <LandingNav />
    <div className="mx-auto max-w-6xl px-5">

      <section className="grid items-center gap-10 pb-16 pt-6 md:grid-cols-[1.1fr_0.9fr] md:pt-12">
        <div>
          <h1 className="text-5xl font-extrabold leading-[1.05] sm:text-6xl lg:text-7xl">
            Reading, <span className="text-lamp-text">together.</span>
          </h1>
          <p className="mt-6 max-w-xl text-xl text-muted">
            Some pages are hard. Some are in a language nobody at home reads. Kahani Saathi lets the story&apos;s own
            character tell it in your family&apos;s language, then listens while your child explains it back.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link href="/read" className="btn">Start reading</Link>
            <Link href="/read?try=1" className="btn btn-ghost" data-testid="try-sample">
              <BookOpen size={22} strokeWidth={2.4} aria-hidden /> Try a sample story
            </Link>
            <a href={DEMO_URL} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
              <PlayCircle size={22} strokeWidth={2.4} aria-hidden /> Watch the demo
            </a>
          </div>
          <p className="mt-5 text-sm font-semibold text-faint">Free · no sign-up · stories stay on your phone</p>
        </div>
        <GreetingCycle />
      </section>

      <section id="how" className="scroll-mt-24 py-14">
        <h2 className="text-center text-4xl font-extrabold">One page, start to finish</h2>
        <p className="mt-2 text-center text-lg text-muted">About ten minutes at bedtime. Follow the crow.</p>
        <div className="mt-10"><StoryPath /></div>
      </section>

      <section id="languages" className="scroll-mt-24 py-14">
        <h2 className="text-4xl font-extrabold">Eleven languages. Tap one.</h2>
        <p className="mt-2 text-lg text-muted">The book can be in one language and the telling in another: an English school book, told in Marathi at home.</p>
        <div className="panel mt-8 p-6 md:p-10"><HelloLanguages /></div>
      </section>

      <section id="parents" className="scroll-mt-24 py-14">
        <h2 className="text-4xl font-extrabold">For parents</h2>
        <p className="mt-2 text-lg text-muted">You set it up once. Your child plays.</p>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FOR_PARENTS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="panel p-6">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-lamp text-on-lamp"><Icon size={24} strokeWidth={2.4} aria-hidden /></span>
              <h3 className="mt-4 text-xl font-bold">{title}</h3>
              <p className="mt-1 text-muted">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="demo" className="scroll-mt-24 py-14">
        <div className="panel grid gap-10 p-8 md:grid-cols-2 md:p-12">
          <div>
            <h2 className="text-4xl font-extrabold">See it in two minutes</h2>
            <p className="mt-3 text-lg text-muted">
              The live app with real Sarvam calls: a photo of a book page, its hero telling it in the home language, a
              game, a quiz, and a child teaching it back.
            </p>
            <div className="mt-6 flex flex-wrap gap-4">
              <a href={DEMO_URL} target="_blank" rel="noopener noreferrer" className="btn">
                <PlayCircle size={22} strokeWidth={2.4} aria-hidden /> Play the demo
              </a>
              <Link href="/read?try=1" className="btn btn-ghost"><BookOpen size={22} strokeWidth={2.4} aria-hidden /> Try a sample story</Link>
            </div>
            <p className="mt-4 text-muted">
              No book needed: a made-up child with a book already started, three printed sample pages to snap, and a
              list of every feature to try, all running live.
            </p>
          </div>
          <div>
            <h3 className="text-xl font-bold">Built on Sarvam AI</h3>
            <ul className="mt-3 space-y-3">
              {UNDER_THE_HOOD.map(({ icon: Icon, product, job }) => (
                <li key={product} className="flex items-start gap-3">
                  <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface-2 text-lamp-text"><Icon size={18} aria-hidden /></span>
                  <span><b>{product}</b> <span className="text-muted">{job}</span></span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="py-14 text-center">
        <h2 className="text-4xl font-extrabold">Tonight&apos;s page is waiting.</h2>
        <Link href="/read" className="btn mt-8">Read tonight&apos;s page</Link>
      </section>

      <footer className="border-t border-line py-8 text-center text-sm text-faint">
        Built on Sarvam AI for the Sarvam AI Year-End Hackathon 2026 ·{" "}
        <a className="underline" href={DEMO_URL} target="_blank" rel="noopener noreferrer">Demo video</a> ·{" "}
        <a className="underline" href={GITHUB_URL} target="_blank" rel="noopener noreferrer">Code on GitHub</a>
      </footer>
    </div>
    </>
  );
}
