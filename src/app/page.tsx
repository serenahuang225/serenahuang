"use client";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import SilverCursor from "@/components/silver-cursor";
import MusicPlayer from "@/components/music-player";
import Values from "@/components/values";
import Experience from "@/components/experience";
import PhotoGallery from "@/components/photo-gallery";
import FallHole from "@/components/fall-hole";
import CameraBack from "@/components/camera-back";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, ArrowDown, ArrowRight, X, Headphones } from "lucide-react";
import { quotes, projects, type Photo } from "@/content/serena";
import type { SectionId } from "@/lib/camera-layout";
import { clamp } from "@/lib/format";
import type { SceneTarget } from "@/components/glass-scene";

// The 3D camera only loads in the browser (it needs WebGL).
const GlassScene = dynamic(() => import("@/components/glass-scene"), {
  ssr: false,
});

const EMAIL = "serenahuang@mit.edu";

/** If the 3D camera crashes, leave it out rather than break the page (the flat camera still arrives). */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
/** The illustrated cover for each project card, drawn with CSS (one per project slug). */
function ProjectArt({ kind }: { kind: string }) {
  return (
    <div className={`project-art ${kind}`} aria-hidden="true">
      {kind === "hydrology" && (
        <>
          <div className="contours">
            {Array.from({ length: 12 }, (_, i) => (
              <i
                key={i}
                style={{
                  width: `${28 + i * 7}%`,
                  height: `${20 + i * 8}%`,
                  transform: `translate(-50%,-50%) rotate(${-30 + i * 5}deg)`,
                }}
              />
            ))}
          </div>
          <span className="art-coordinate">38° N &nbsp; / &nbsp; 97° W</span>
          <div className="art-cross">+</div>
          <span className="art-bottom">PATTERNS IN THE NATURAL WORLD</span>
        </>
      )}
      {kind === "tunas" && (
        <>
          <div className="pool-lanes">
            {Array.from({ length: 6 }, (_, i) => (
              <i key={i} />
            ))}
          </div>
          <span className="pool-word">
            tunas<span>↗</span>
          </span>
          <span className="art-bottom">EVERY FRACTION COUNTS.</span>
        </>
      )}
      {kind === "lively" && (
        <>
          <div className="lively-orbit orbit-one" />
          <div className="lively-orbit orbit-two" />
          <div className="lively-note">
            <span>A LITTLE SPACE FOR</span>
            <strong>
              your
              <br />
              <em>everyday.</em>
            </strong>
            <div className="note-dots">
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
            <span>lively</span>
          </div>
        </>
      )}
    </div>
  );
}

/** Eases 0..1 between two points (like GLSL's smoothstep). */
function smoothstep(a: number, b: number, x: number) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}


export default function Home() {
  const router = useRouter();
  const hero = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  // how far you've scrolled through the intro (0..1): the 3D camera reads it every frame
  const progress = useRef(0);
  // where the camera's screen sits, so the 3D camera can zoom in until its own screen covers it
  const target = useRef<SceneTarget | null>(null);
  // where the mouse is (-1..1), so the camera can tilt toward it
  const pointer = useRef({ x: 0, y: 0 });
  const screenRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [docked, setDocked] = useState(false);
  const dockedRef = useRef(false);
  const [active, setActive] = useState<SectionId>("home");
  const [still, setStill] = useState(false);
  const [canRender, setCanRender] = useState(false);
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState<(typeof projects)[number] | null>(null);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [quote, setQuote] = useState(0);
  const [flash, setFlash] = useState(0);
  const [falling, setFalling] = useState<{ x: number; y: number } | null>(null);
  // whatever opened a project or photo gets focus back when it closes
  const opener = useRef<HTMLElement | null>(null);
  const detailClose = useRef<HTMLButtonElement>(null);

  // follow the system's reduced-motion setting, and check WebGL works before loading the 3D camera
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    setStill(media.matches);
    const change = () => setStill(media.matches);
    media.addEventListener("change", change);
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    setCanRender(!!gl);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return () => media.removeEventListener("change", change);
  }, []);

  // the scroll-driven intro: fade the name, turn the camera, bring in the flat one (at most once a frame)
  useEffect(() => {
    document.documentElement.dataset.motion = still ? "still" : "full";
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = hero.current;
      if (!el) return;
      const p = clamp(-el.getBoundingClientRect().top / Math.max(1, el.offsetHeight - innerHeight));
      // with motion off, the camera simply appears once you scroll a little
      progress.current = still ? (p > 0.12 ? 1 : 0) : p;
      // on the root, so the header (outside the stage) fades too
      const root = document.documentElement.style;
      root.setProperty("--entry", String(still ? 0 : p));
      root.setProperty("--dock", String(smoothstep(0.88, 0.985, progress.current)));
      const arrived = progress.current > 0.995;
      if (arrived !== dockedRef.current) {
        dockedRef.current = arrived;
        setDocked(arrived);
        document.documentElement.toggleAttribute("data-docked", arrived);
      }
      // the 3D camera zooms in until its own screen covers the flat camera's screen
      const r = screenRef.current?.getBoundingClientRect();
      if (r) target.current = { x: r.left, y: r.top, w: r.width, h: r.height, part: "display" };
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [still]);

  // the mouse tilts the camera a little while it's still facing you
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.current = { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 };
    };
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, []);

  /** Scroll the screen to a section (or the experience book), arriving at the camera first if needed. */
  const goTo = useCallback(
    (id: string) => {
      const scroll = scrollRef.current;
      if (!scroll) return;
      const el = id === "home" ? null : scroll.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
      const top = el ? el.getBoundingClientRect().top - scroll.getBoundingClientRect().top + scroll.scrollTop : 0;
      const here = dockedRef.current;
      scroll.scrollTo({ top, behavior: here && !still ? "smooth" : "instant" });
      if (!here) scrollTo({ top: document.documentElement.scrollHeight, behavior: still ? "instant" : "smooth" });
      history.replaceState(null, "", id === "home" ? location.pathname : `#${id}`);
    },
    [still],
  );

  // links to "#work" and friends scroll the screen; a link in the address bar arrives straight away
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.("a[href^='#']");
      if (!a) return;
      e.preventDefault();
      goTo(a.getAttribute("href")!.slice(1) || "home");
    };
    /** Arrive straight at the section in the address bar. */
    const arrive = () => {
      // the values section used to be called "writing": keep old links working
      const hash = location.hash.slice(1).replace(/^writing$/, "values");
      if (!hash) return;
      requestAnimationFrame(() => {
        scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
        const scroll = scrollRef.current;
        const el = scroll?.querySelector<HTMLElement>(`#${CSS.escape(hash)}`);
        if (scroll) scroll.scrollTop = el ? el.getBoundingClientRect().top - scroll.getBoundingClientRect().top + scroll.scrollTop : 0;
      });
    };
    document.addEventListener("click", onClick);
    addEventListener("hashchange", arrive);
    arrive();
    return () => {
      document.removeEventListener("click", onClick);
      removeEventListener("hashchange", arrive);
    };
  }, [goTo]);

  // which section you're reading, for the camera's readout
  useEffect(() => {
    const scroll = scrollRef.current;
    if (!scroll) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id as SectionId);
        });
      },
      { root: scroll, rootMargin: "-20% 0px -55% 0px" },
    );
    scroll.querySelectorAll(".cam-content > section[id]").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // once the camera has arrived, the wheel scrolls its screen wherever the mouse is on the body;
  // at the top of the screen, scrolling up backs out of the camera again
  useEffect(() => {
    const box = stage.current;
    if (!box) return;
    const onWheel = (e: WheelEvent) => {
      const scroll = scrollRef.current;
      if (!dockedRef.current || !scroll) return;
      const t = e.target as Element;
      if (t.closest("[data-dial]")) return e.preventDefault();
      if (scroll.contains(t) || t.closest(".screen-detail, .cam-menu")) return;
      if (e.deltaY < 0 && scroll.scrollTop <= 0) return;
      e.preventDefault();
      scroll.scrollBy({ top: e.deltaY });
    };
    box.addEventListener("wheel", onWheel, { passive: false });
    return () => box.removeEventListener("wheel", onWheel);
  }, []);

  // a project or photo fills the screen: focus its close button, and give focus back afterwards
  const detailOpen = !!selected || !!photo;
  useEffect(() => {
    if (detailOpen) {
      if (!opener.current) opener.current = document.activeElement as HTMLElement;
      detailClose.current?.focus({ preventScroll: true });
    } else if (opener.current) {
      opener.current.focus({ preventScroll: true });
      opener.current = null;
    }
  }, [detailOpen, selected, photo]);
  const closeDetail = useCallback(() => {
    if (!selected && !photo) return false;
    setSelected(null);
    setPhoto(null);
    return true;
  }, [selected, photo]);

  /** The shutter: a flash (the camera then shows the email address). */
  const hello = useCallback(() => {
    if (!still) setFlash((f) => f + 1);
  }, [still]);

  /** Fall into the Underground: darkness opens out of (x, y), then the next page. */
  const fall = useCallback(
    (x: number, y: number) => {
      if (still) return router.push("/underground");
      setFalling({ x, y });
      setTimeout(() => router.push("/underground"), 1050);
    },
    [router, still],
  );

  const visibleProjects = projects.filter((p) => filter === "All" || p.kind === filter);

  /** A project or photo, opened in the original panel over a dimmed screen (a click outside closes it). */
  const backdropClose = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) closeDetail();
  };
  const detail = selected ? (
    <div className="screen-overlay" onClick={backdropClose}>
      <div className="screen-dialog project-dialog" role="dialog" aria-modal="true" aria-labelledby="project-title">
            <button
              ref={detailClose}
              className="dialog-close"
              aria-label="Close project"
              onClick={closeDetail}
            >
              <X size={22} />
            </button>
            <ProjectArt kind={selected.slug} />
            <div className="dialog-content">
              <span className="eyebrow">{selected.category}</span>
              <h2 id="project-title">{selected.title}</h2>
              <p>{selected.detail}</p>
              <div className="project-metric">
                <strong>{selected.metric}</strong>
                <span>{selected.metricLabel}</span>
              </div>
              <div className="tags">
                {selected.tags.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
              <a
                className="text-link"
                href={selected.href}
                target="_blank"
                rel="noreferrer"
              >
                Explore {selected.name}
                <ArrowUpRight size={17} />
              </a>
            </div>
      </div>
    </div>
  ) : photo ? (
    <div className="screen-overlay" onClick={backdropClose}>
      <div className="screen-dialog photo-dialog" role="dialog" aria-modal="true" aria-label="Photograph detail">
            <button
              ref={detailClose}
              className="dialog-close"
              aria-label="Close photograph"
              onClick={closeDetail}
            >
              <X />
            </button>
            <img src={photo.src} alt={photo.alt} />
            <p>
              {photo.caption}
              {photo.location && ` · ${photo.location}`}
            </p>
      </div>
    </div>
  ) : null;

  return (
    <>
      <a className="skip-link" href="#home">
        Skip to the camera
      </a>
      <header className="header">
        <a className="wordmark" href="#home" aria-label="Serena Huang, open the camera">
          ssh
        </a>
        <a className="header-contact" href={`mailto:${EMAIL}`}>
          Say hello <ArrowUpRight size={15} />
        </a>
      </header>
      <SilverCursor still={still} />
      <main>
        <section className="hero" id="intro" ref={hero}>
          <div className="hero-sticky" ref={stage}>
            <div className="hero-ambient" />
            {canRender && (
              <div className="scene-canvas" aria-hidden="true">
                <SceneBoundary>
                  <GlassScene progress={progress} target={target} pointer={pointer} still={still} docked={docked} />
                </SceneBoundary>
              </div>
            )}
            <div className="hero-copy">
              <p className="eyebrow">
                <span className="status-dot" /> ALWAYS IN MOTION
              </p>
              <h1>
                Serena
                <br />
                <em>Huang</em>
                <span className="name-period">.</span>
              </h1>
              <p className="hero-description">
                Think freely, build thoughtfully,
                <br />
                and find a little fun and wonder in between :)
              </p>
              <a className="text-link" href="#home">
                take a look into my world <ArrowDown size={16} />
              </a>
            </div>
            <button
              className="camera-hit"
              aria-label="Turn the camera around and look inside"
              data-cursor-label="Look"
              onClick={() => goTo("home")}
            />
            <div className="sculpture-caption">
              <span>001 — BEHIND THE CAMERA</span>
              <span>Scroll to turn it around. Every button opens something.</span>
            </div>
            <div className="hero-bottom">
              <span>MATHEMATICS, AI & THE THINGS THAT MAKE US HUMAN</span>
              <a href="#home">
                SCROLL TO EXPLORE <ArrowDown size={13} />
              </a>
            </div>
            <CameraBack
              active={active}
              docked={docked}
              still={still}
              screenRef={screenRef}
              scrollRef={scrollRef}
              goTo={goTo}
              onHello={hello}
              email={EMAIL}
              onFall={fall}
              overlay={detail}
              overlayOpen={detailOpen}
              closeOverlay={closeDetail}
            >
              <section className="screen-home section-pad" id="home">
                <p className="eyebrow">
                  <span className="status-dot" /> ALWAYS IN MOTION
                </p>
                <h2>
                  Serena
                  <br />
                  <em>Huang</em>
                  <span className="name-period">.</span>
                </h2>
                <p className="hero-description">
                  Think freely, build thoughtfully,
                  <br />
                  and find a little fun and wonder in between :)
                </p>
                <a className="text-link" href="#work">
                  take a look into my world <ArrowDown size={16} />
                </a>
              </section>
              <section className="work section-pad" id="work">
                <div className="section-top">
                  <span className="eyebrow">01 / THINGS I’VE BUILT</span>
                  <span className="quiet">A few ideas I've brought to life.</span>
                </div>
                <div className="section-heading">
                  <h2>
                    Curiosity,
                    <br />
                    <em>put to work.</em>
                  </h2>
                  <div className="filters" aria-label="Filter projects">
                    {["All", "Research", "Product"].map((f) => (
                      <button
                        key={f}
                        aria-pressed={filter === f}
                        onClick={() => setFilter(f)}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="project-grid">
                  {visibleProjects.map((project) => (
                    <button
                      key={project.slug}
                      className="project"
                      onClick={() => setSelected(project)}
                      data-zoom="open"
                      aria-label={`Read about ${project.name}`}
                    >
                      <div className="art-wrap">
                        <ProjectArt kind={project.slug} />
                        <span className="project-open">
                          <ArrowUpRight size={19} />
                        </span>
                      </div>
                      <div className="project-meta">
                        <span>{project.category}</span>
                        <span>{project.number}</span>
                      </div>
                      <h3>{project.name}</h3>
                      <p>{project.description}</p>
                    </button>
                  ))}
                </div>
                <div className="work-foot">
                  <span>
                    From learning patterns to making everyday life a little better.
                  </span>
                  <a
                    href="https://github.com/serenahuang225"
                    target="_blank"
                    rel="noreferrer"
                  >
                    More on GitHub <ArrowUpRight size={15} />
                  </a>
                </div>
                <div className="section-whisper">
                  “Everyone’s a beginner at some point so don’t let it stop you from
                  trying something new.”
                </div>
              </section>
              <section className="writing section-pad" id="values">
                <div className="section-top">
                  <span className="eyebrow">02 / VALUES TO LIVE BY</span>
                  <span className="quiet">
                    Thoughtfull: full of thoughts and thoughtful
                  </span>
                </div>
                <div className="writing-layout">
                  <div className="writing-intro">
                    <h2>
                      A few things
                      <br />I <em>live by.</em>
                    </h2>
                    <p>
                      A set of axioms I've chosen to meditate, build on,
                      <br />
                      and bring into my daily life.
                    </p>
                    <span className="handwritten">mens et manus ↗</span>
                  </div>
                  <Values />
                </div>
                <div className="section-whisper">“Think freely and openly.”</div>
              </section>
              <section className="photos section-pad" id="photos">
                <div className="section-top">
                  <span className="eyebrow">03 / THROUGH MY EYES</span>
                  <span className="quiet">
                    An invitation to look a little closer.
                  </span>
                </div>
                <div className="photo-heading">
                  <h2>
                    The in-between
                    <br />
                    <em>is everything.</em>
                  </h2>
                  <p>
                    A place for the things I notice.
                    <br />
                    Small, big; simple, complex; light, dark; all beautiful.
                    <br />
                    Moments worth keeping.
                  </p>
                </div>
                <PhotoGallery onOpen={setPhoto} />
                <div className="section-whisper">
                  “As important as it is to embrace yourself, you should still
                  recognize that your habits can be shaped by your environment.”
                </div>
              </section>
              <section className="listening section-pad" id="listening">
                <div className="section-top">
                  <span className="eyebrow">04 / THE SOUNDTRACK</span>
                  <Headphones size={18} />
                </div>
                <MusicPlayer />
                <div className="section-whisper">
                  “Optimize your life, which means taking into account time for
                  sleep.”
                </div>
              </section>
              <section className="about section-pad" id="about">
                <div className="section-top">
                  <span className="eyebrow">05 / WHO I AM</span>
                  <span className="quiet">Still learning, always becoming.</span>
                </div>
                <div className="about-layout">
                  <h2>
                    Head in the
                    <br />
                    possibilities.
                    <br />
                    <em>Hands at work.</em>
                  </h2>
                  <div className="about-copy">
                    <p>
                      I’m Serena, an MIT student exploring math, ai, and philosophy.
                    </p>
                    <p>
                      I’m drawn to the space where ideas become useful: from diving
                      deep into cybersecurity or agentic AI research to building tools
                      for swimmers, planners, and everyday life.
                    </p>
                    <p>
                      I care about learning deeply, making things thoughtfully, and
                      showing up as myself.
                    </p>
                    <p>
                      Some hobbies of mine include reading great books (always excited for recs),
                      gymming, swimming, board/card gaming, and eating (beli: @kingbubbles)
                    </p>
                    <div className="about-links">
                      <a
                        href="https://www.linkedin.com/in/serenahuang225"
                        target="_blank"
                        rel="noreferrer"
                      >
                        LinkedIn <ArrowUpRight size={15} />
                      </a>
                      <a
                        href="https://github.com/serenahuang225"
                        target="_blank"
                        rel="noreferrer"
                      >
                        GitHub <ArrowUpRight size={15} />
                      </a>
                    </div>
                  </div>
                </div>
                <Experience />
                <div className="contact-line">
                  <span>Good conversations start somewhere.</span>
                  <a href="mailto:serenahuang@mit.edu">
                    Let’s say hello.
                    <ArrowUpRight />
                  </a>
                </div>
                <div className="floating-thought">
                  <span className="thought-star">✳</span>
                  <div>
                    <span className="eyebrow">A THOUGHT TO TAKE WITH YOU</span>
                    <p aria-live="polite">“{quotes[quote]}”</p>
                  </div>
                  <button
                    aria-label="Next thought"
                    onClick={() => setQuote((quote + 1) % quotes.length)}
                  >
                    <ArrowRight size={18} />
                  </button>
                </div>
                <footer>
                  <a className="footer-signature" href="#home">
                    Serena Huang<span>↗</span>
                  </a>
                  <span>A WORK IN PROGRESS, LAST UPDATED SEPTEMBER 2026</span>
                  <a href="#home">
                    TOP <ArrowUpRight size={13} />
                  </a>
                </footer>
                <FallHole onFall={fall} />
              </section>
            </CameraBack>
          </div>
        </section>
      </main>
      {flash > 0 && <div key={flash} className="shutter-flash" aria-hidden="true" />}
      {falling && (
        <div
          className="fall-hole-swallow"
          style={{ "--fx": `${falling.x}px`, "--fy": `${falling.y}px` } as React.CSSProperties}
          aria-hidden="true"
        />
      )}
    </>
  );
}
