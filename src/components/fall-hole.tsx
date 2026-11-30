"use client";
import Link from "next/link";

/**
 * A little hole at the very bottom of the page. Clicking it "falls in": the
 * page (onFall) spreads darkness out of the hole until it swallows
 * everything, then lands the visitor in the underground world.
 */
export default function FallHole({ onFall }: { onFall: (x: number, y: number) => void }) {
  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // let new-tab clicks go straight through
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.classList.add("is-falling");
    onFall(r.left + r.width / 2, r.top + r.height / 2);
  };

  return (
    <div className="fall-hole-wrap">
      <Link
        href="/underground"
        className="fall-hole"
        onClick={onClick}
        aria-label="Fall into the hole and explore the glowing world underneath"
      >
        <span className="fall-hole-pit" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
        </span>
      </Link>
      <span className="fall-hole-note" aria-hidden="true">
        something glows down there…
      </span>
    </div>
  );
}
