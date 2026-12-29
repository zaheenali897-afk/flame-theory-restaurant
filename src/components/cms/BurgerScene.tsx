"use client";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, useGLTF } from "@react-three/drei";
import { gsap } from "@/lib/gsap";

const MODEL = "/models/burger.glb";
/** node name, resting height, extra lift when opened, turn when opened */
const LAYERS = [
  ["bun_bottom", 0, 0, 0], ["lettuce_bottom", 0.43, 0.42, 0.5], ["patty", 0.45, 0.92, -0.4], ["cheese", 0.8, 1.18, 0.7], ["tomato", 0.86, 1.62, -0.8],
  ["onion", 1.0, 1.98, 0.9], ["lettuce_top", 1.12, 2.3, -0.5], ["bun_top", 1.16, 2.72, 0.35],
] as const;
const NOTE_LAYERS = ["bun_top", "onion", "tomato", "cheese", "patty", "bun_bottom"];

export type HeroState = { open: number; turn: number; notes: (HTMLElement | null)[] };

function Burger({ state, still, onReady }: { state: React.RefObject<HeroState>; still: boolean; onReady: () => void }) {
  const { scene: shared } = useGLTF(MODEL);
  // Parts are moved into animated groups, so every mount needs its own copy of the cached model.
  const scene = useMemo(() => shared.clone(true), [shared]);
  const gl = useThree((s) => s.gl);
  const root = useRef<THREE.Group>(null);
  const groups = useRef<Record<string, THREE.Group>>({});
  const drop = useRef({ v: still ? 1 : 0 });
  const smooth = useRef({ open: still ? 0.55 : 0, turn: 0, px: 0, py: 0 });
  const probe = useMemo(() => new THREE.Vector3(), []);

  const parts = useMemo(() => {
    const max = gl.capabilities.getMaxAnisotropy();
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.castShadow = o.receiveShadow = true;
      const m = o.material as THREE.MeshStandardMaterial;
      if (m.map) { m.map.anisotropy = max; m.map.needsUpdate = true; }
      if (/lettuce|cheese/.test(o.name)) m.side = THREE.DoubleSide;
    });
    return LAYERS.map(([name]) => scene.getObjectByName(name)!);
  }, [scene, gl]);

  useEffect(() => {
    onReady();
    if (still) return;
    const t = gsap.to(drop.current, { v: 1, duration: 1.7, ease: "none" });
    return () => { t.kill(); };
  }, [onReady, still]);

  useFrame(({ clock, pointer, camera, size }, dt) => {
    const s = smooth.current, g = state.current, k = 1 - Math.exp(-dt * 7);
    if (!still) { s.open += (g.open - s.open) * k; s.turn += (g.turn - s.turn) * k; s.px += (pointer.x - s.px) * k * 0.5; s.py += (pointer.y - s.py) * k * 0.5; }
    const t = still ? 0 : clock.elapsedTime, narrow = size.width / size.height < 0.8;
    LAYERS.forEach(([name, rest, lift, turn], i) => {
      const o = groups.current[name]; if (!o) return;
      const p = gsap.utils.clamp(0, 1, drop.current.v * 2.2 - i * 0.15), fall = 1 - gsap.parseEase("bounce.out")(p);
      o.position.y = rest + lift * s.open + fall * (3.4 + i * 0.3) + Math.sin(t * 1.1 + i * 0.9) * 0.035 * s.open;
      o.rotation.y = turn * s.open; o.rotation.z = Math.sin(t * 0.8 + i) * 0.03 * s.open; o.visible = p > 0;
    });
    const r = root.current!, height = 1.96 + 2.72 * s.open;
    r.rotation.y = 0.35 + s.turn * Math.PI * 2 + s.px * 0.35 + (still ? 0 : Math.sin(t * 0.35) * 0.08);
    r.rotation.x = 0.1 - s.py * 0.08; r.position.y = -height / 2 - (narrow ? 0.05 : 0.12) * (1 - s.open);
    const fov = ((camera as THREE.PerspectiveCamera).fov * Math.PI) / 180, aspect = size.width / size.height;
    const fitH = (height * (1.75 - 0.45 * s.open)) / (2 * Math.tan(fov / 2)), fitW = (narrow ? 2.9 : 3.4) / (2 * Math.tan(fov / 2) * aspect);
    camera.position.z = Math.max(fitH, fitW) + 1; camera.position.y = 0.55; camera.lookAt(0, 0, 0);
    // Pin the HTML notes to the layers they describe.
    NOTE_LAYERS.forEach((name, i) => {
      const el = g.notes[i], o = groups.current[name]; if (!el || !o) return;
      const side = i % 2 ? 1 : -1; o.getWorldPosition(probe); probe.x = side * 1.32; probe.y += name === "bun_top" ? 0.4 : 0.14; probe.z = 0; probe.project(camera);
      el.style.transform = `translate3d(${((probe.x + 1) / 2) * size.width}px, ${((1 - probe.y) / 2) * size.height}px, 0)`;
    });
  });

  return <group ref={root}>{LAYERS.map(([name], i) => <group key={name} ref={(g) => { if (g) groups.current[name] = g; }}><primitive object={parts[i]} />{name === "bun_top" && <Seeds scene={scene} />}</group>)}</group>;
}
function Seeds({ scene }: { scene: THREE.Group }) {
  const seeds = useMemo(() => scene.getObjectByName("seeds"), [scene]);
  return seeds ? <primitive object={seeds} /> : null;
}

export default function BurgerScene({ state, still, active, onReady }: { state: React.RefObject<HeroState>; still: boolean; active: boolean; onReady: () => void }) {
  return (
    <Canvas shadows dpr={[1, 2]} frameloop={active ? (still ? "demand" : "always") : "never"} camera={{ fov: 26, position: [0, 0.5, 9], near: 0.1, far: 60 }} gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.05 }} aria-hidden>
      <directionalLight castShadow position={[-3.2, 6.5, 4.2]} intensity={2.6} color="#fff2e8" shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} shadow-normalBias={0.03} shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-top={4} shadow-camera-bottom={-4} />
      <pointLight position={[0, -3.4, 2.4]} intensity={16} color="#ff5a45" />
      <Suspense fallback={null}>
        <Burger state={state} still={still} onReady={onReady} />
        {/* A studio built from light panels, rendered once, so no HDR file is downloaded. */}
        <Environment resolution={256} frames={1}>
          <color attach="background" args={["#3a2228"]} />
          <Lightformer form="rect" intensity={5} position={[-4, 4, 3]} scale={[3, 3, 1]} target={[0, 0, 0]} />
          <Lightformer form="rect" intensity={2.2} color="#f5c9c6" position={[5, 1, 1]} scale={[2, 5, 1]} target={[0, 0, 0]} />
          <Lightformer form="rect" intensity={3} position={[0, 5, -3]} scale={[7, 1.4, 1]} target={[0, 0, 0]} />
          <Lightformer form="rect" intensity={1.6} color="#e0503c" position={[0, -5, 2]} scale={[6, 3, 1]} target={[0, 0, 0]} />
        </Environment>
      </Suspense>
    </Canvas>
  );
}
useGLTF.preload(MODEL);
