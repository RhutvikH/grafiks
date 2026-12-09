import { Link } from 'react-router-dom'
import { ChromeLinks, Wordmark } from '@/components/shell/ChromeLinks'
import { CommandPalette } from '@/components/shell/CommandPalette'
import { HelpOverlay } from '@/components/shell/HelpOverlay'
import { PixelLab } from '@/labs/PixelLab'
import { FrameLab } from '@/labs/MoreLabs'
import { useHotkeys } from '@/hooks/useHotkeys'

export function Start() {
  useHotkeys(undefined)
  return (
    <div className="min-h-full overflow-auto">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-6 py-5">
        <Wordmark />
        <ChromeLinks current="/start" />
      </header>

      <article className="mx-auto max-w-3xl px-6 pb-24">
        <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-teal">Beginner launcher</div>
        <h1 className="mt-3 text-4xl tracking-tight text-text">Everything from scratch</h1>
        <p className="mt-4 text-[16.5px] leading-relaxed text-muted">
          You do not need a graphics background. You need arrays, a loop, and patience. This page names every moving part of Foundry, then hands you Act 0. Later lessons stay technical — they assume these words.
        </p>

        <Section n="1" title="What you will have at the end">
          <p>
            Open <Link to="/play">Play</Link>. Click the view, look around, shoot. That <em>feel</em> is the <strong className="text-text">match</strong> — a WebGL FPS in this tab, with a menu, pause, death, win, and <strong className="text-text">no page reload</strong>.
          </p>
          <p className="mt-3">
            The <strong className="text-text">engine</strong> is different: you write a software renderer in your own repo (Python experiments, C baseline, C++ competitive). No OpenGL, Vulkan, Direct3D, Metal, or three.js in that repo. You copy <em>systems</em> from the match (state machine, gun glued to the camera, hitscan, later netcode ideas), not the three.js scene.
          </p>
          <p className="mt-3">
            Two tracks. Do not mix them. The course will say so again, on purpose.
          </p>
          <Link
            to="/play"
            className="mt-4 inline-block rounded-lg border border-line px-3 py-2 text-sm text-teal hover:border-teal/40"
          >
            Play the match first →
          </Link>
        </Section>

        <Section n="2" title="How this app is laid out">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong className="text-text">Start</strong> — this page.
            </li>
            <li>
              <strong className="text-text">Course</strong> — lessons. Left: pipeline schematic + act list. Centre: prose and a lab. Right dock: Objectives, Pseudocode (the spec), Build (your checklist), Reveal (hidden until Done), Words (glossary).
            </li>
            <li>
              <strong className="text-text">Glossary</strong> — every technical word, A–Z, with a link to the lesson that introduces it.
            </li>
            <li>
              <strong className="text-text">Sources</strong> — every external link in the course, plus a canonical shelf (tinyrenderer, Scratchapixel, Khronos, pbr-book, Gregory, Gaffer, Valve, Recast…).
            </li>
            <li>
              <strong className="text-text">Play</strong> — the match.
            </li>
          </ul>
          <p className="mt-3">
            Keyboard: <kbd>j</kbd>/<kbd>k</kbd> lesson, <kbd>d</kbd> done, <kbd>/</kbd> search, <kbd>?</kbd> help, Esc closes overlays. In Play, Esc <em>pauses</em>.
          </p>
          <p className="mt-3">
            Progress lives in this browser (<code className="text-teal">foundry-progress-v1</code>). There is no account.
          </p>
        </Section>

        <Section n="3" title="A picture is an array of numbers">
          <p>
            Zoom any photo far enough and it becomes a grid of coloured squares. Each square is a <strong className="text-text">pixel</strong>. The whole grid is a <strong className="text-text">framebuffer</strong>. Colour is usually three numbers, red/green/blue, 0–255. <strong className="text-text">Resolution</strong> is just how many squares (64×64 is a real renderer).
          </p>
          <p className="mt-3">
            In memory the grid is one long array, row by row. Pixel (x, y) sits at index <code className="text-teal">(y * width + x) * bytes_per_pixel</code>. There is no smaller drawing command. A 3D shooter is this array, filled 60 times a second.
          </p>
          <p className="mt-3">
            Click a cell in the lab. The address it prints is the only addressing that exists.
          </p>
          <div className="mt-4">
            <PixelLab />
          </div>
        </Section>

        <Section n="4" title="Where is “in front of the camera”?">
          <p>
            A pair of numbers is not a place until you name the <strong className="text-text">origin</strong> (where zero is) and the axes (which way is right, up, forward). That named set of arrows is a <strong className="text-text">basis</strong> (a frame).
          </p>
          <p className="mt-3">
            <strong className="text-text">Pixel space</strong> in Foundry: (0,0) is the top-left of the picture, X right, Y <em>down</em>, units = pixels.
          </p>
          <p className="mt-3">
            <strong className="text-text">World space</strong> (the room): metres, Y <em>up</em>, right-handed, camera looks down −Z. Write that on a sticky note. Mixing Y-down pixels with Y-up world without a flip is the “my cube is in the floor” bug.
          </p>
          <div className="mt-4">
            <FrameLab />
          </div>
        </Section>

        <Section n="5" title="The loop">
          <p>A game is a program that does not exit until you quit:</p>
          <ol className="mt-3 list-decimal space-y-1 pl-5">
            <li>
              <strong className="text-text">Input</strong> — keys, mouse, quit.
            </li>
            <li>
              <strong className="text-text">Simulate</strong> — move the world by a little time.
            </li>
            <li>
              <strong className="text-text">Render</strong> — fill the framebuffer from the world.
            </li>
            <li>
              <strong className="text-text">Present</strong> — show the array (file, window, or this page).
            </li>
          </ol>
          <p className="mt-3">
            Simulate in <strong className="text-text">fixed slices</strong> (e.g. 1/120 s) so a fast machine is not an unfair one. Clamp a hitch (~50 ms) so a stutter does not teleport you through a wall. A <strong className="text-text">tick</strong> is a sim step; a <strong className="text-text">frame</strong> is a picture. They are not the same number.
          </p>
        </Section>

        <Section n="6" title="What you will type">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong className="text-text">Python</strong> — laboratory. Writes PPM image files. Not a 1080p engine.
            </li>
            <li>
              <strong className="text-text">C</strong> — systems baseline. X11 window, explicit bytes.
            </li>
            <li>
              <strong className="text-text">C++20</strong> — competitive path (tiles, SIMD, jobs) from Act 6.
            </li>
          </ul>
          <p className="mt-3">
            Each lesson hides those three until you press <strong className="text-text">I built this</strong>. Pseudocode in the dock is the spec. You implement in <em>your</em> folder. Peeking is allowed; the default is that you tried.
          </p>
        </Section>

        <Section n="7" title="Glossary and sources">
          <p>
            Dotted words in lessons are glossary terms — hover for a card, click for the full entry. The dock’s <strong className="text-text">Words</strong> tab lists hits for the current lesson.
          </p>
          <p className="mt-3">
            Every paper, book, and post cited in the course is collected on <Link to="/sources">Sources</Link>, grouped (Beginner, Math, Pipeline, Shading, Performance, Engine, AI, Audio, Netcode, Maps). Offline copy: <code className="text-teal">docs/SOURCES.md</code>.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link to="/glossary" className="rounded-lg border border-line px-3 py-2 text-sm hover:border-teal/40">
              Glossary
            </Link>
            <Link to="/sources" className="rounded-lg border border-line px-3 py-2 text-sm hover:border-teal/40">
              Sources
            </Link>
          </div>
        </Section>

        <Section n="8" title="Start Act 0">
          <p>
            Lesson 0.0 is “a picture is memory.” Then coordinates, the loop, how to use this app, then the denser 0.1–0.3 (colour, a window with no GPU API). After that, you draw triangles (Act 1) and only then 3D (Act 3).
          </p>
          <Link
            to="/learn/0.0-what-is-a-picture"
            className="mt-5 inline-block rounded-lg bg-teal px-4 py-2.5 text-sm font-medium text-ink hover:bg-teal/90"
          >
            Start Act 0 — a picture is memory
          </Link>
        </Section>
      </article>
      <CommandPalette />
      <HelpOverlay />
    </div>
  )
}

function Section({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="mt-12 border-t border-line pt-8">
      <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-faint">Section {n}</div>
      <h2 className="mt-1 text-2xl tracking-tight text-text">{title}</h2>
      <div className="mt-4 text-[15.5px] leading-relaxed text-muted">{children}</div>
    </section>
  )
}
