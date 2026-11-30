"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { ArrowUpRight, Copy, House, Trash2, ZoomIn, ZoomOut } from "lucide-react";
import { SECTIONS, type SectionId } from "@/lib/camera-layout";
import { clamp, pad2 } from "@/lib/format";

/** The button guide (a tab in MENU): every control and what it does. */
const GUIDE: Array<[string, string]> = [
  ["Tabs", "Change section"],
  ["MENU", "Sections and this guide"],
  ["⌂", "Home"],
  ["?", "Values"],
  ["▶", "Photos"],
  ["● Record", "Listening"],
  ["i", "Experience"],
  ["⊕ ⊖", "Zoom in and out"],
  ["Shutter", "Say hello"],
  ["Delete", "Don't press it twice"],
  ["Esc", "Back out of anything"],
];

type Props = {
  /** The section being read. */
  active: SectionId;
  /** The camera has finished arriving: controls work. */
  docked: boolean;
  /** Reduced motion: no flashes or smooth scrolling. */
  still: boolean;
  /** The screen, and the scrolling page inside it (the page reads these). */
  screenRef: RefObject<HTMLDivElement | null>;
  scrollRef: RefObject<HTMLDivElement | null>;
  /** Scroll the screen to a section (or the experience book). */
  goTo: (id: string) => void;
  /** The shutter: a flash (the page draws it). */
  onHello: () => void;
  /** The address the shutter shows. */
  email: string;
  /** Delete, pressed twice: fall into the Underground from (x, y). */
  onFall: (x: number, y: number) => void;
  /** A project or photo opened over the screen (from the page), and how to close it. */
  overlay: ReactNode;
  overlayOpen: boolean;
  closeOverlay: () => boolean;
  /** The website itself. */
  children: ReactNode;
};

/**
 * The camera, once you're inside it: its screen fills the window, inside a
 * black bezel on the white body, and a strip of camera controls runs along
 * the bottom (on a phone held sideways, down the right).
 */
export default function CameraBack(props: Props) {
  const { active, docked, still, screenRef, scrollRef, goTo } = props;
  const content = useRef<HTMLDivElement>(null);
  // MENU (and which of its tabs), the delete question, the hello screen, a delete in progress
  const [menu, setMenu] = useState<number | null>(null);
  const [menuTab, setMenuTab] = useState<"sections" | "guide">("sections");
  const [askDelete, setAskDelete] = useState(false);
  const [hello, setHello] = useState<"open" | "copied" | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [zoom, setZoom] = useState(0);
  // the screen's blink between sections, and the battery that drains as you scroll down
  const [blink, setBlink] = useState(0);
  const [battery, setBattery] = useState(4);
  // the last thing focused in the screen: what ⊕ zooms into
  const selected = useRef<HTMLElement | null>(null);

  const index = Math.max(0, SECTIONS.findIndex((s) => s.id === active));
  const section = SECTIONS[index];
  const somethingOpen = menu !== null || askDelete || !!hello || props.overlayOpen;

  // ------------------------------------------------------------ zoom

  /** Scale the page so the chosen item (or the middle of the screen) fills the screen; level 0 = normal. */
  const applyZoom = useCallback(
    (level: number) => {
      const box = content.current;
      const scroll = scrollRef.current;
      if (!box || !scroll) return;
      if (level === 0) {
        box.style.transform = "";
        scroll.style.overflowY = "";
        return;
      }
      // measure without the current zoom
      box.style.transition = "none";
      box.style.transform = "none";
      const base = box.getBoundingClientRect();
      const view = scroll.getBoundingClientRect();
      const el = selected.current && box.contains(selected.current) ? selected.current : null;
      const r = el?.getBoundingClientRect() ?? {
        left: view.left + view.width * 0.3,
        top: view.top + view.height * 0.3,
        width: view.width * 0.4,
        height: view.height * 0.4,
      };
      const fit = Math.min((view.width * 0.92) / r.width, (view.height * 0.88) / r.height);
      const s = Math.min(6, clamp(fit, 1.25, 4) * 1.6 ** (level - 1));
      const tx = view.width / 2 - s * (r.left - base.left + r.width / 2);
      const ty = scroll.scrollTop + view.height / 2 - s * (r.top - base.top + r.height / 2);
      void box.offsetWidth; // apply the reset before turning the transition back on
      box.style.transition = still ? "none" : "";
      box.style.transformOrigin = "0 0";
      box.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
      scroll.style.overflowY = "hidden";
    },
    [scrollRef, still],
  );

  const setZoomLevel = useCallback(
    (level: number) => {
      setZoom(level);
      applyZoom(level);
    },
    [applyZoom],
  );

  // ------------------------------------------------------------ actions

  /** Change section, with a quick blink of the screen like a shutter. */
  const go = useCallback(
    (id: string) => {
      setZoomLevel(0);
      props.closeOverlay();
      setMenu(null);
      setAskDelete(false);
      setHello(null);
      if (!still) setBlink((b) => b + 1);
      goTo(id);
    },
    [goTo, props, setZoomLevel, still],
  );

  const toggleMenu = () => {
    setAskDelete(false);
    setHello(null);
    setMenuTab("sections");
    setMenu((m) => (m === null ? index : null));
  };

  const shutter = () => {
    setMenu(null);
    setAskDelete(false);
    props.onHello();
    setHello((h) => (h ? null : "open"));
  };

  const del = () => {
    if (deleting) return;
    if (!askDelete) {
      setMenu(null);
      setHello(null);
      setAskDelete(true);
      return;
    }
    // the page "deletes" (a progress bar, then the picture collapses to a dot), then you fall through
    setAskDelete(false);
    setZoomLevel(0);
    setDeleting(true);
    // the darkness opens out of the dot the screen collapses into
    const r = screenRef.current?.getBoundingClientRect();
    const x = r ? r.left + r.width / 2 : innerWidth / 2;
    const y = r ? r.top + r.height * 0.3 : innerHeight / 2;
    window.setTimeout(() => props.onFall(x, y), still ? 0 : 1500);
  };

  const zoomIn = () => {
    if (somethingOpen) return;
    const el = selected.current;
    // projects and photos open their own view
    if (zoom === 0 && el?.dataset.zoom === "open" && scrollRef.current?.contains(el)) return el.click();
    setZoomLevel(Math.min(3, zoom + 1));
  };

  /** ⊖ and Escape: close whatever is open, else zoom back out a step. */
  const back = useCallback(() => {
    if (askDelete) return setAskDelete(false);
    if (hello) return setHello(null);
    if (menu !== null) return setMenu(null);
    if (props.closeOverlay()) return;
    setZoomLevel(Math.max(0, zoom - 1));
  }, [askDelete, hello, menu, props, setZoomLevel, zoom]);

  // ------------------------------------------------------------ keyboard, scrolling

  // Escape backs out; in MENU, the arrows choose and Enter opens
  useEffect(() => {
    if (!docked) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape" && (somethingOpen || zoom > 0)) {
        e.preventDefault();
        back();
      } else if (menu !== null) {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          setMenuTab(e.key === "ArrowRight" ? "guide" : "sections");
        } else if (menuTab === "sections" && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
          e.preventDefault();
          setMenu((m) => ((m ?? 0) + (e.key === "ArrowDown" ? 1 : SECTIONS.length - 1)) % SECTIONS.length);
        } else if (e.key === "Enter" && menuTab === "sections") {
          e.preventDefault();
          go(SECTIONS[menu].id);
        }
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [docked, back, go, menu, menuTab, somethingOpen, zoom]);

  // the battery drains as you scroll down the screen; whatever gets focus is what ⊕ zooms into
  useEffect(() => {
    const scroll = scrollRef.current;
    if (!scroll) return;
    const onScroll = () => {
      const left = 1 - scroll.scrollTop / Math.max(1, scroll.scrollHeight - scroll.clientHeight);
      setBattery(Math.max(1, Math.ceil(left * 4)));
    };
    const onFocus = (e: FocusEvent) => {
      if (e.target !== scroll) selected.current = e.target as HTMLElement;
    };
    scroll.addEventListener("scroll", onScroll, { passive: true });
    scroll.addEventListener("focusin", onFocus);
    return () => {
      scroll.removeEventListener("scroll", onScroll);
      scroll.removeEventListener("focusin", onFocus);
    };
  }, [scrollRef]);

  // while zoomed in the screen can't scroll, so the wheel zooms back out instead
  useEffect(() => {
    const scroll = scrollRef.current;
    if (!scroll || zoom === 0) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setZoomLevel(0);
    };
    scroll.addEventListener("wheel", onWheel, { passive: false });
    return () => scroll.removeEventListener("wheel", onWheel);
  }, [scrollRef, zoom, setZoomLevel]);

  // a resized window drops any zoom
  useEffect(() => {
    const reset = () => setZoomLevel(0);
    addEventListener("resize", reset);
    return () => removeEventListener("resize", reset);
  }, [setZoomLevel]);

  return (
    <div
      className={`cam ${docked ? "cam-docked" : ""}`}
      // until it has arrived, the camera is only something to look at
      inert={!docked}
      aria-label="Camera"
      role="region"
    >
      {/* ---------------- the screen: the website lives here */}
      <div ref={screenRef} className={`cam-screen ${deleting ? "is-deleting" : ""}`}>
        <div className="cam-hud" aria-hidden="true">
          <span className="cam-hud-mode">{section.mark}</span>
          <span>
            {pad2(index)} {section.label.toUpperCase()}
          </span>
          <span className="cam-hud-gap" />
          {zoom > 0 && <span>⊕ ×{zoom}</span>}
          <span className="cam-battery" data-level={battery}>
            <i />
            <i />
            <i />
            <i />
          </span>
        </div>
        <div ref={scrollRef} className="cam-scroll" tabIndex={-1}>
          <div ref={content} className="cam-content">
            {props.children}
          </div>
        </div>
        {props.overlay}
        {menu !== null && (
          <div className="cam-menu" role="dialog" aria-label="Menu">
            <div className="cam-menu-tabs" role="tablist" aria-label="Menu tabs">
              <button
                type="button"
                role="tab"
                aria-selected={menuTab === "sections"}
                aria-label="Sections"
                className={menuTab === "sections" ? "is-on" : ""}
                onClick={() => setMenuTab("sections")}
              >
                ▶
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={menuTab === "guide"}
                aria-label="Button guide"
                className={menuTab === "guide" ? "is-on" : ""}
                onClick={() => setMenuTab("guide")}
              >
                ?
              </button>
            </div>
            {menuTab === "sections" ? (
              <div className="cam-menu-list" role="tabpanel" aria-label="Sections">
                <p>SECTIONS</p>
                {SECTIONS.map((s, i) => (
                  <button key={s.id} type="button" className={i === menu ? "is-on" : ""} onClick={() => go(s.id)} onPointerEnter={() => setMenu(i)}>
                    <span>{s.label}</span>
                    <span>{pad2(i)}</span>
                  </button>
                ))}
                <small>▲▼ choose · Enter open · ▶ button guide</small>
              </div>
            ) : (
              <div className="cam-menu-list cam-guide" role="tabpanel" aria-label="Button guide">
                <p>BUTTON GUIDE</p>
                <dl>
                  {GUIDE.map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                <small>◀ sections · MENU close</small>
              </div>
            )}
          </div>
        )}
        {askDelete && (
          <div className="cam-delete" role="alertdialog" aria-label="Delete this page?">
            <p>Delete this page?</p>
            <small>Press delete again to fall through</small>
            <div>
              <button type="button" className="is-on" onClick={del}>
                Yes
              </button>
              <button type="button" onClick={() => setAskDelete(false)}>
                No
              </button>
            </div>
          </div>
        )}
        {hello && (
          <div className="cam-hello" role="dialog" aria-label="Say hello">
            <span className="eyebrow">SAY HELLO</span>
            <strong>{props.email}</strong>
            <div>
              <a href={`mailto:${props.email}`}>
                Write an email <ArrowUpRight size={13} />
              </a>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(props.email).then(
                    () => setHello("copied"),
                    () => {},
                  );
                }}
              >
                <Copy size={12} /> {hello === "copied" ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        )}
        {deleting && (
          <div className="cam-deleting" role="status">
            <span>DELETING…</span>
            <span className="cam-deleting-bar" aria-hidden="true">
              <i />
            </span>
          </div>
        )}
        {blink > 0 && <div key={blink} className="cam-blink" aria-hidden="true" />}
        <div className="cam-glare" aria-hidden="true" />
      </div>

      {/* ---------------- the controls: section tabs, the camera's buttons, the shutter */}
      <nav className="cam-dock" aria-label="Camera controls">
        <div className="cam-modes">
          {SECTIONS.map((s) => (
            <button key={s.id} type="button" aria-current={s.id === active ? "location" : undefined} onClick={() => go(s.id)}>
              {s.label}
            </button>
          ))}
        </div>
        <div className="cam-dock-buttons">
          <button type="button" className="cam-btn cam-btn-menu" aria-label="MENU: Menu" onClick={toggleMenu}>
            <span aria-hidden="true">MENU</span>
          </button>
          {/* the sections, in the order they come on the page */}
          <button type="button" className="cam-btn cam-wide" aria-label="Home" onClick={() => go("home")}>
            <House aria-hidden="true" />
          </button>
          <button type="button" className="cam-btn" aria-label="?: Values" onClick={() => go("values")}>
            <span aria-hidden="true">?</span>
          </button>
          <button type="button" className="cam-btn" aria-label="▶: Photos" onClick={() => go("photos")}>
            <span aria-hidden="true">▶</span>
          </button>
          <button type="button" className="cam-btn cam-btn-rec" aria-label="Record: Listening" onClick={() => go("listening")}>
            <i aria-hidden="true" />
          </button>
          <button type="button" className="cam-btn cam-btn-i" aria-label="i: Experience" onClick={() => go("experience")}>
            <span aria-hidden="true">i</span>
          </button>
          <button type="button" className="cam-btn cam-wide" aria-label="⊕: Zoom in" onClick={zoomIn}>
            <ZoomIn aria-hidden="true" />
          </button>
          <button type="button" className="cam-btn cam-wide" aria-label="⊖: Zoom out" onClick={back}>
            <ZoomOut aria-hidden="true" />
          </button>
          <button type="button" className="cam-btn" aria-label="Delete: Delete…" onClick={del}>
            <Trash2 aria-hidden="true" />
          </button>
          <button type="button" className="cam-shutter" aria-label="Shutter: say hello" onClick={shutter}>
            <span aria-hidden="true" />
          </button>
        </div>
      </nav>
    </div>
  );
}
