/**
 * The 3D camera (glass-scene.tsx), measured in millimetres from behind (x
 * right, y down, from the top left of its silhouette). During the intro it
 * turns around and zooms in until its screen (DISPLAY) covers the real one.
 *
 * The proportions follow a mid-size DSLR seen from behind: a pentaprism hump
 * with the eyepiece, a big 4:3 screen low and to the left, a column of
 * buttons beside it, and the thumb controls on the right.
 */

/** The whole silhouette, in mm. */
export const BODY = { w: 128, h: 100, depth: 52 };

/**
 * The outline of the back, as path commands: M/L to a point, Q a smooth
 * corner (control point, then end point). Used for the SVG and the 3D extrude.
 */
export type PathCommand = ["M" | "L", number, number] | ["Q", number, number, number, number];

export const OUTLINE: PathCommand[] = [
  ["M", 0, 28],
  ["Q", 0, 18.5, 9, 18.5],
  ["L", 37, 18],
  ["Q", 41, 18, 42.5, 14],
  ["L", 45.8, 6],
  ["Q", 46.9, 3, 50.5, 3],
  ["L", 77.5, 3],
  ["Q", 81.1, 3, 82.2, 6],
  ["L", 85.5, 12.5],
  ["Q", 86.8, 15, 90.5, 15],
  ["L", 97, 15],
  // the grip's top rises a little, where the shutter sits
  ["Q", 99.5, 15, 101.2, 12.2],
  ["Q", 102.8, 10, 106, 10],
  ["L", 119.5, 10],
  ["Q", 126.6, 10, 127.6, 17],
  ["Q", 128, 21, 128, 29],
  ["L", 128, 89],
  ["Q", 128, 100, 117, 100],
  ["L", 11, 100],
  ["Q", 0, 100, 0, 89],
  ["L", 0, 28],
];

/** The outline as an SVG path string. */
export function outlinePath(commands: PathCommand[] = OUTLINE) {
  return (
    commands
      .map((c) => (c[0] === "Q" ? `Q${c[1]} ${c[2]} ${c[3]} ${c[4]}` : `${c[0]}${c[1]} ${c[2]}`))
      .join(" ") + " Z"
  );
}

/** A rectangle in mm, with its corner radius. */
export type Rect = { x: number; y: number; w: number; h: number; r: number };

/** The tilting screen's plastic housing. */
export const SCREEN_HOUSING: Rect = { x: 19.5, y: 29.5, w: 81, h: 65, r: 4.5 };
/** The black glass in front of it. */
export const SCREEN_GLASS: Rect = { x: 22, y: 31.8, w: 76, h: 60.4, r: 2.6 };
/** The part that lights up: 4:3, where the website shows. */
export const DISPLAY: Rect = { x: 25, y: 34.5, w: 70, h: 52.5, r: 0.8 };

/** The rubber eyecup around the viewfinder, and its dark window. */
export const EYECUP: Rect = { x: 50, y: 5.5, w: 28, h: 19.5, r: 6 };
export const EYEPIECE: Rect = { x: 55.5, y: 9.5, w: 17, h: 11, r: 2.6 };

/** The textured thumb rest on the right. */
export const THUMB_REST: Rect = { x: 102.5, y: 25, w: 24, h: 16.5, r: 7 };

/** What each control does on the website. */
export type CameraAction =
  | "mode"
  | "command"
  | "about"
  | "hello"
  | "listening"
  | "photos"
  | "delete"
  | "menu"
  | "values"
  | "zoomIn"
  | "zoomOut"
  | "work"
  | "up"
  | "down"
  | "left"
  | "right"
  | "ok"
  | "home"
  | "experience";

/**
 * The round buttons on the back: centre (x, y) and diameter d in mm, the
 * small print beside them, and what they open.
 */
export type CameraButton = {
  id: string;
  action: CameraAction;
  x: number;
  y: number;
  d: number;
  /** Printed on or beside the button on a real camera. */
  print: string;
  /** What it does here, for the hover label and screen readers. */
  label: string;
};

export const BUTTONS: CameraButton[] = [
  { id: "play", action: "photos", x: 9.5, y: 25.8, d: 8.4, print: "▶", label: "Photos" },
  { id: "delete", action: "delete", x: 20.5, y: 25.8, d: 8.4, print: "🗑", label: "Delete…" },
  { id: "menu", action: "menu", x: 10, y: 40, d: 9.2, print: "MENU", label: "Menu" },
  { id: "help", action: "values", x: 10, y: 52, d: 9.2, print: "?", label: "Values" },
  { id: "zoom-in", action: "zoomIn", x: 10, y: 64, d: 9.2, print: "⊕", label: "Zoom in" },
  { id: "zoom-out", action: "zoomOut", x: 10, y: 76, d: 9.2, print: "⊖", label: "Zoom out" },
  { id: "lv", action: "home", x: 10, y: 88, d: 9.2, print: "Home", label: "Home" },
  { id: "afl", action: "work", x: 87.5, y: 21, d: 9.2, print: "AE-L AF-L", label: "Work" },
  { id: "i", action: "experience", x: 114.5, y: 85.5, d: 9.6, print: "i", label: "Experience" },
];

/** The four-way pad and its OK button. */
export const PAD = { x: 114.5, y: 55, d: 24.5, ok: 10.5 };

/** The focus-point lock switch under the pad (just for looks). */
export const LOCK_SWITCH = { x: 119.5, y: 73.5, w: 7, h: 3.4 };

/** The mode dial, standing on the left shoulder (seen edge-on). */
export const MODE_DIAL = { x: 12.5, y: 10.4, w: 20, h: 8 };

/** The rear command dial, a wheel poking out of the top right corner. */
export const COMMAND_DIAL = { x: 103, y: 18.4, w: 21, h: 5 };

/** On the grip's top (y = 10): the shutter button in its collar. */
export const GRIP_TOP = 10;
export const SHUTTER = { x: 113, top: 3, w: 9, collarW: 16 };
/** The record button, on the back beside AE-L/AF-L. */
export const RECORD = { x: 97.4, y: 21, d: 7.8 };

/** The hot shoe on top of the hump. */
export const HOT_SHOE = { x: 55, y: 0, w: 18, h: 3.2 };

/** Sections, in the order the mode dial clicks through them. Each id is an element id in the screen. */
export const SECTIONS = [
  { id: "home", label: "Home", mark: "AUTO" },
  { id: "work", label: "Work", mark: "W" },
  { id: "values", label: "Values", mark: "V" },
  { id: "photos", label: "Photos", mark: "P" },
  { id: "listening", label: "Listening", mark: "♪" },
  { id: "about", label: "About", mark: "A" },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];
