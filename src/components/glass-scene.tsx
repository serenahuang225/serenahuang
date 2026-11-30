"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, MeshTransmissionMaterial, RoundedBox } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import {
  BODY,
  BUTTONS,
  COMMAND_DIAL,
  DISPLAY,
  EYECUP,
  EYEPIECE,
  GRIP_TOP,
  HOT_SHOE,
  MODE_DIAL,
  OUTLINE,
  PAD,
  RECORD,
  SCREEN_GLASS,
  SCREEN_HOUSING,
  SHUTTER,
  THUMB_REST,
  type Rect,
} from "@/lib/camera-layout";

/** Where the flat camera sits on screen (px), so the 3D one can land on it: its whole body, or (on phones) just its screen. */
export type SceneTarget = { x: number; y: number; w: number; h: number; part: "body" | "display" };

/** What the home page passes in. The refs change on scroll / mouse move without re-rendering. */
type SceneProps = {
  /** How far you've scrolled through the intro, 0..1. */
  progress: React.RefObject<number>;
  /** Where to land at the end of the intro. */
  target: React.RefObject<SceneTarget | null>;
  /** Where the mouse is, -1..1 on each axis. */
  pointer: React.RefObject<{ x: number; y: number }>;
  /** Motion is off: hold everything still. */
  still: boolean;
  /** The flat camera has taken over: stop drawing. */
  docked: boolean;
};

/** 3D units per millimetre of camera. */
const S = 0.05;
const DEPTH = BODY.depth * S;
const BEVEL = 0.1;
/** The back face, where the screen and buttons sit (the lens faces +z, the back faces -z). */
const BACK = -DEPTH / 2;
const FOV = 36;
const CAM_Z = 12;
/** Which way the camera faces at the start (a three-quarter view of the lens). */
const START_TURN = -0.62;

/** A point on the back (mm from its top left) in the model's own coordinates. Seen from behind, x is mirrored. */
const at = (x: number, y: number): [number, number] => [-(x - BODY.w / 2) * S, -(y - BODY.h / 2) * S];
/** The centre of a mm rectangle, in model coordinates. */
const centre = (r: { x: number; y: number; w: number; h: number }) => at(r.x + r.w / 2, r.y + r.h / 2);

/** The outline of the back, extruded into the body. */
function useBodyGeometry() {
  return useMemo(() => {
    const shape = new THREE.Shape();
    for (const c of OUTLINE) {
      if (c[0] === "Q") shape.quadraticCurveTo(...at(c[1], c[2]), ...at(c[3], c[4]));
      else if (c[0] === "M") shape.moveTo(...at(c[1], c[2]));
      else shape.lineTo(...at(c[1], c[2]));
    }
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: DEPTH - BEVEL * 2,
      bevelEnabled: true,
      bevelThickness: BEVEL,
      bevelSize: BEVEL,
      bevelSegments: 4,
      curveSegments: 12,
    });
    geometry.translate(0, 0, -DEPTH / 2 + BEVEL);
    return geometry;
  }, []);
}

const WHITE = { color: "#f4f4f2", roughness: 0.42, metalness: 0.04 };
const PALE = { color: "#e4e6e9", roughness: 0.4, metalness: 0.08 };
const RUBBER = { color: "#cfd2d6", roughness: 0.88, metalness: 0 };
const SILVER = { color: "#c9cdd4", roughness: 0.26, metalness: 0.8 };

/** A flat slab on the back face, `lift` deep. */
function BackSlab({ rect, lift, material }: { rect: Rect; lift: number; material: typeof WHITE }) {
  const [x, y] = centre(rect);
  return (
    <RoundedBox args={[rect.w * S, rect.h * S, lift]} radius={Math.min(rect.r * S, lift / 2)} smoothness={3} position={[x, y, BACK - lift / 2 + 0.01]}>
      <meshStandardMaterial {...material} />
    </RoundedBox>
  );
}

/** A round button standing out of the back. */
function BackButton({ x, y, d, lift = 0.09, material = PALE }: { x: number; y: number; d: number; lift?: number; material?: typeof WHITE }) {
  const [mx, my] = at(x, y);
  return (
    <mesh position={[mx, my, BACK - lift / 2]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[(d / 2) * S, (d / 2) * S * 1.04, lift, 32]} />
      <meshStandardMaterial {...material} />
    </mesh>
  );
}

/** A knurled dial, standing upright (its axis is the camera's up). */
function Dial({ x, y, r, h, z, material = SILVER }: { x: number; y: number; r: number; h: number; z: number; material?: typeof WHITE }) {
  return (
    <group position={[x, y, z]}>
      <mesh>
        <cylinderGeometry args={[r, r, h, 48]} />
        <meshStandardMaterial {...material} />
      </mesh>
      {Array.from({ length: 36 }, (_, i) => {
        const a = (i / 36) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * r, 0, Math.sin(a) * r]} rotation={[0, -a, 0]}>
            <boxGeometry args={[0.025, h * 0.82, 0.03]} />
            <meshStandardMaterial color="#aeb3ba" roughness={0.4} metalness={0.7} />
          </mesh>
        );
      })}
    </group>
  );
}

/** The silver lens: a metal barrel, glass element and aperture blades. It turns slowly, and with scroll. */
function Lens({ progress, still }: Pick<SceneProps, "progress" | "still">) {
  const group = useRef<THREE.Group>(null);
  const background = useMemo(() => new THREE.Color("#f0edf7"), []);
  const spin = useRef(0);
  useFrame((_, delta) => {
    if (!group.current) return;
    const dt = Math.min(delta, 0.05);
    if (!still) spin.current += dt * 0.18;
    group.current.rotation.z = THREE.MathUtils.damp(
      group.current.rotation.z,
      still ? 0 : spin.current + progress.current * Math.PI * 2,
      7,
      dt,
    );
  });
  return (
    <group ref={group}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.45, 1.45, 0.45, 96, 1, true]} />
        <meshStandardMaterial
          color="#c6c9d3"
          metalness={1}
          roughness={0.21}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* metal rings around the front and back of the barrel */}
      {[
        { r: 1.45, z: 0.23, t: 0.065 },
        { r: 1.36, z: 0.26, t: 0.025 },
        { r: 1.26, z: 0.23, t: 0.028 },
        { r: 1.45, z: -0.23, t: 0.035 },
      ].map((ring, i) => (
        <mesh key={i} position={[0, 0, ring.z]}>
          <torusGeometry args={[ring.r, ring.t, 16, 96]} />
          <meshStandardMaterial
            color="#e5e6ed"
            metalness={1}
            roughness={0.16}
          />
        </mesh>
      ))}
      {/* focus-ring tick marks, a longer one every fourth */}
      {Array.from({ length: 48 }, (_, i) => {
        const a = (i / 48) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 1.406, Math.sin(a) * 1.406, 0.275]}
            rotation={[0, 0, a]}
          >
            <boxGeometry args={[0.044, i % 4 === 0 ? 0.017 : 0.009, 0.009]} />
            <meshStandardMaterial
              color="#aaa6bb"
              metalness={0.65}
              roughness={0.4}
            />
          </mesh>
        );
      })}
      {/* the glass */}
      <mesh scale={[1.26, 1.26, 0.22]} position={[0, 0, 0.12]}>
        <sphereGeometry args={[1, 64, 32]} />
        <MeshTransmissionMaterial
          background={background}
          resolution={256}
          samples={4}
          transmission={1}
          thickness={0.65}
          roughness={0.045}
          ior={1.45}
          chromaticAberration={0.025}
          color="#f5efff"
          attenuationColor="#b5a1d3"
          attenuationDistance={5}
        />
      </mesh>
      {/* seven-sided aperture behind the glass */}
      <mesh position={[0, 0, -0.15]}>
        <ringGeometry args={[0.6, 1.25, 7]} />
        <meshStandardMaterial
          color="#dedde9"
          metalness={0.35}
          roughness={0.28}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, 0, -0.18]}>
        <circleGeometry args={[0.61, 64]} />
        <meshBasicMaterial color="#e2dcef" />
      </mesh>
    </group>
  );
}

/**
 * The white camera: the body (extruded from the same outline as the flat
 * camera), the grip and lens on the front, and the screen, eyecup, dials
 * and buttons on the back.
 */
function Camera({ progress, still, screen }: Pick<SceneProps, "progress" | "still"> & { screen: React.RefObject<THREE.MeshStandardMaterial | null> }) {
  const body = useBodyGeometry();
  const [lensX, lensY] = at(64, 54);
  const [gripX] = at(SHUTTER.x, 0);
  const [, gripTop] = at(0, GRIP_TOP);
  const [hx, hy] = centre(HOT_SHOE);
  const [mx, my] = centre(MODE_DIAL);
  const [cx, cy] = centre(COMMAND_DIAL);
  const [sx] = at(SHUTTER.x, 0);
  const [px, py] = at(PAD.x, PAD.y);
  const [ex, ey] = centre(EYEPIECE);
  const [gx, gy] = centre(SCREEN_GLASS);
  return (
    <group>
      <mesh geometry={body}>
        <meshStandardMaterial {...WHITE} />
      </mesh>

      {/* ---- front: the grip and the lens */}
      <RoundedBox args={[1.55, gripTop + BODY.h / 2 * S, 1.5]} radius={0.5} smoothness={5} position={[gripX - 0.1, (gripTop - BODY.h / 2 * S) / 2, DEPTH / 2 + 0.25]}>
        <meshStandardMaterial {...RUBBER} />
      </RoundedBox>
      <group position={[lensX, lensY, DEPTH / 2]}>
        <mesh position={[0, 0, 0.03]}>
          <torusGeometry args={[1.32, 0.06, 16, 64]} />
          <meshStandardMaterial {...SILVER} />
        </mesh>
        <mesh position={[0, 0, 0.75]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.3, 1.36, 1.5, 64]} />
          <meshStandardMaterial {...WHITE} />
        </mesh>
        <mesh position={[0, 0, 0.95]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.39, 1.39, 0.5, 64]} />
          <meshStandardMaterial {...RUBBER} />
        </mesh>
        <group position={[0, 0, 1.62]} scale={0.93}>
          <Lens progress={progress} still={still} />
        </group>
      </group>

      {/* ---- top: hot shoe, mode dial, shutter, record button */}
      <RoundedBox args={[HOT_SHOE.w * S, 0.08, HOT_SHOE.w * S * 0.9]} radius={0.02} smoothness={2} position={[hx, hy + 0.06, 0.1]}>
        <meshStandardMaterial {...SILVER} />
      </RoundedBox>
      <Dial x={mx} y={my} r={(MODE_DIAL.w / 2) * S} h={MODE_DIAL.h * S} z={-0.35} />
      <group position={[sx, gripTop - 0.02, DEPTH / 2 + 0.35]}>
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[(SHUTTER.collarW / 2) * S, (SHUTTER.collarW / 2) * S, 0.14, 48]} />
          <meshStandardMaterial {...SILVER} />
        </mesh>
        <mesh position={[0, 0.17, 0]}>
          <sphereGeometry args={[(SHUTTER.w / 2) * S, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#e9ebee" roughness={0.18} metalness={0.85} />
        </mesh>
      </group>

      {/* ---- back: screen, eyecup, thumb rest, buttons, pad, command dial */}
      <BackSlab rect={SCREEN_HOUSING} lift={0.12} material={PALE} />
      <mesh position={[gx, gy, BACK - 0.125]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[SCREEN_GLASS.w * S, SCREEN_GLASS.h * S]} />
        <meshStandardMaterial ref={screen} color="#101215" roughness={0.18} metalness={0.3} emissive="#f5f0e9" emissiveIntensity={0} />
      </mesh>
      <BackSlab rect={EYECUP} lift={0.5} material={RUBBER} />
      <mesh position={[ex, ey, BACK - 0.51]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[EYEPIECE.w * S, EYEPIECE.h * S]} />
        <meshStandardMaterial color="#14171c" roughness={0.1} metalness={0.4} />
      </mesh>
      <BackSlab rect={THUMB_REST} lift={0.05} material={RUBBER} />
      {BUTTONS.map((b) => (
        <BackButton key={b.id} x={b.x} y={b.y} d={b.d} />
      ))}
      <BackButton x={RECORD.x} y={RECORD.y} d={RECORD.d} />
      <mesh position={[...at(RECORD.x, RECORD.y), BACK - 0.095]} rotation={[0, Math.PI, 0]}>
        <circleGeometry args={[(RECORD.d / 2) * S * 0.36, 24]} />
        <meshStandardMaterial color="#d8392f" roughness={0.4} />
      </mesh>
      <BackButton x={PAD.x} y={PAD.y} d={PAD.d} lift={0.12} />
      <BackButton x={PAD.x} y={PAD.y} d={PAD.ok} lift={0.17} material={WHITE} />
      <Dial x={cx} y={cy} r={(COMMAND_DIAL.w / 2) * S * 0.48} h={COMMAND_DIAL.h * S} z={BACK + 0.25} />
      <mesh position={[px, py, BACK - 0.125]} rotation={[0, Math.PI, 0]}>
        <ringGeometry args={[(PAD.d / 2) * S * 0.82, (PAD.d / 2) * S * 0.86, 48]} />
        <meshStandardMaterial color="#c4c8ce" />
      </mesh>
    </group>
  );
}

/** Where the camera group sits and how it's turned. */
type Pose = { x: number; y: number; z: number; turn: number };

/**
 * Place the camera so a part of it (its whole back, or just its screen)
 * covers a rectangle of the page, `w` x `h` px at (x, y), seen from CAM_Z.
 */
function landOn(rect: { x: number; y: number; w: number; h: number }, part: "body" | "display", vw: number, vh: number, turn: number): Pose {
  const view = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  // px per 3D unit at the distance we need
  const unitPx = part === "body" ? rect.w / (BODY.w * S) : Math.max(rect.w / (DISPLAY.w * S), rect.h / (DISPLAY.h * S));
  const distance = vh / (view * unitPx);
  const perPx = (view * distance) / vh;
  // the screen sits off-centre on the back; after the turn, the back's x is no longer mirrored
  const [ox, oy] = part === "display" ? [(DISPLAY.x + DISPLAY.w / 2 - BODY.w / 2) * S, -(DISPLAY.y + DISPLAY.h / 2 - BODY.h / 2) * S] : [0, 0];
  const face = part === "display" ? DEPTH / 2 + 0.125 : DEPTH / 2;
  return {
    x: (rect.x + rect.w / 2 - vw / 2) * perPx - ox,
    y: -(rect.y + rect.h / 2 - vh / 2) * perPx - oy,
    z: CAM_Z - distance - face,
    turn,
  };
}

/** Where the camera waits before you scroll: beside the name (or under it, on phones). */
function startRect(vw: number, vh: number) {
  if (vw <= 760 && vh > vw) {
    const w = vw * 0.8;
    return { x: vw / 2 - w / 2, y: vh * 0.73 - (w * 106) / 136 / 2, w, h: (w * 106) / 136 };
  }
  const w = Math.min(vw * 0.42, vh * 0.62 * (136 / 106));
  const h = (w * 106) / 136;
  return { x: vw * 0.72 - w / 2, y: vh * 0.52 - h / 2, w, h };
}

/**
 * Scrolling through the intro turns the camera around and brings its back
 * up to fill the flat camera's place exactly, while its screen lights up.
 */
function CameraRig(props: SceneProps) {
  const group = useRef<THREE.Group>(null);
  const screen = useRef<THREE.MeshStandardMaterial>(null);
  const size = useThree((s) => s.size);
  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const p = props.still ? 0 : props.progress.current;
    const { width: vw, height: vh } = size;
    const from = landOn(startRect(vw, vh), "body", vw, vh, START_TURN);
    const t = props.target.current;
    const to = t ? landOn(t, t.part, vw, vh, Math.PI) : { ...from, turn: Math.PI };
    const turn = THREE.MathUtils.smoothstep(p, 0.05, 0.62);
    const travel = THREE.MathUtils.smoothstep(p, 0.03, 0.93);
    // the mouse tilts it, and it floats a little, only while it still faces you
    const free = props.still ? 0 : 1 - turn;
    const float = Math.sin(state.clock.elapsedTime * 0.8) * 0.06 * free;
    const goal = {
      x: THREE.MathUtils.lerp(from.x, to.x, travel),
      y: THREE.MathUtils.lerp(from.y, to.y, travel) + float,
      z: THREE.MathUtils.lerp(from.z, to.z, travel),
      ry: THREE.MathUtils.lerp(from.turn, to.turn, turn) + props.pointer.current.x * 0.28 * free,
      rx: 0.1 * (1 - turn) + Math.sin(turn * Math.PI) * 0.16 + props.pointer.current.y * 0.16 * free,
    };
    // follow quickly, so the end lines up with the flat camera
    const k = props.still ? 1 : 1 - Math.exp(-dt * 14);
    g.position.x += (goal.x - g.position.x) * k;
    g.position.y += (goal.y - g.position.y) * k;
    g.position.z += (goal.z - g.position.z) * k;
    g.rotation.y += (goal.ry - g.rotation.y) * k;
    g.rotation.x += (goal.rx - g.rotation.x) * k;
    // the screen switches on just before the flat camera takes over
    if (screen.current) screen.current.emissiveIntensity = THREE.MathUtils.smoothstep(p, 0.8, 0.95) * 0.95;
  });
  return (
    <group ref={group} rotation={[0.1, START_TURN, 0]}>
      <Camera progress={props.progress} still={props.still} screen={screen} />
    </group>
  );
}

/** The 3D camera on the home page, lit by soft studio "light panels" for the reflections. */
export default function GlassScene(props: SceneProps) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={props.docked ? "never" : props.still ? "demand" : "always"}
      camera={{ position: [0, 0, CAM_Z], fov: FOV, near: 0.1, far: 60 }}
      gl={{ alpha: true, antialias: true }}
      aria-hidden="true"
    >
      {/* a little less fill light, so the white body shows its shape */}
      <ambientLight intensity={0.4} />
      <directionalLight position={[4, 5, 6]} intensity={1.7} />
      <directionalLight position={[-5, 2, -6]} intensity={1.1} />
      <CameraRig {...props} />
      <Environment resolution={128}>
        <color attach="background" args={["#a9adbd"]} />
        <Lightformer
          form="rect"
          intensity={3}
          color="#ffffff"
          scale={[6, 3, 1]}
          position={[-3, 3, 4]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={3}
          color="#d6dfff"
          scale={[2, 6, 1]}
          position={[4, 0, 2]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={4}
          color="#ffffff"
          scale={[1, 7, 1]}
          position={[-4, 0, 0]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2}
          color="#b0a2c7"
          scale={[8, 8, 1]}
          position={[0, 0, -5]}
          target={[0, 0, 0]}
        />
      </Environment>
    </Canvas>
  );
}
