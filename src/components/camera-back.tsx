"use client";
import { useEffect, useState, type ReactNode, type RefObject } from "react";
import { SECTIONS, type SectionId } from "@/lib/camera-layout";
import { pad2 } from "@/lib/format";

type Props = {
  /** The section being read. */
  active: SectionId;
  /** The camera has finished arriving: the page inside can be used. */
  docked: boolean;
  /** The screen, and the scrolling page inside it (the page reads these). */
  screenRef: RefObject<HTMLDivElement | null>;
  scrollRef: RefObject<HTMLDivElement | null>;
  /** A project or photo opened over the screen (from the page), and how to close it. */
  overlay: ReactNode;
  overlayOpen: boolean;
  closeOverlay: () => boolean;
  /** The website itself. */
  children: ReactNode;
};

/**
 * The camera, once you're inside it: its screen fills the window, inside a
 * black bezel on the white body, with a status line along the top (the
 * section you're in, and a battery that drains as you scroll down).
 */
export default function CameraBack(props: Props) {
  const { active, docked, screenRef, scrollRef } = props;
  const [battery, setBattery] = useState(4);
  const index = Math.max(0, SECTIONS.findIndex((s) => s.id === active));
  const section = SECTIONS[index];

  // Escape closes an open project or photo
  useEffect(() => {
    if (!docked || !props.overlayOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && props.closeOverlay()) e.preventDefault();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [docked, props]);

  // the battery drains as you scroll down the screen
  useEffect(() => {
    const scroll = scrollRef.current;
    if (!scroll) return;
    const onScroll = () => {
      const left = 1 - scroll.scrollTop / Math.max(1, scroll.scrollHeight - scroll.clientHeight);
      setBattery(Math.max(1, Math.ceil(left * 4)));
    };
    scroll.addEventListener("scroll", onScroll, { passive: true });
    return () => scroll.removeEventListener("scroll", onScroll);
  }, [scrollRef]);

  return (
    <div
      className={`cam ${docked ? "cam-docked" : ""}`}
      // until it has arrived, the camera is only something to look at
      inert={!docked}
      aria-label="Camera"
      role="region"
    >
      <div ref={screenRef} className="cam-screen">
        <div className="cam-hud" aria-hidden="true">
          <span className="cam-hud-mode">{section.mark}</span>
          <span>
            {pad2(index + 1)} {section.label.toUpperCase()}
          </span>
          <span className="cam-hud-gap" />
          <span className="cam-battery" data-level={battery}>
            <i />
            <i />
            <i />
            <i />
          </span>
        </div>
        <div ref={scrollRef} className="cam-scroll" tabIndex={-1}>
          <div className="cam-content">{props.children}</div>
        </div>
        {props.overlay}
        <div className="cam-glare" aria-hidden="true" />
      </div>
    </div>
  );
}
