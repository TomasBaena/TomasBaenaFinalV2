"use client";

import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  ShaderMaterial,
  type Group,
  type Points,
} from "three";
import {
  Environment,
  Float,
  Lightformer,
  Text,
  useGLTF,
  useProgress,
} from "@react-three/drei";

const isTouchDevice =
  typeof window !== "undefined" &&
  (window.matchMedia?.("(pointer: coarse)").matches || "ontouchstart" in window);

type ModelDef = {
  id: string;
  src: string;
  url: string;
  position: [number, number, number];
  scale?: number;
  rotation?: [number, number, number];
  /** radians/sec around Y; negative = opposite direction */
  spinSpeed?: number;
  /** Optional label revealed behind the model on hover. */
  label?: string;
  /** Optional glow color under the model. */
  glow?: string;
};

// The UltraRunna hero model, placed so it starts in the top-left quadrant.
const hero: ModelDef = {
  id: "home",
  src: "/models/shoe.glb",
  url: "https://ultrarunna.app",
  position: [-3.8, 0.4, -2.0],
  scale: 0.6,
  spinSpeed: 0.4,
  rotation: [0.15, Math.PI, 0.1],
  glow: "#a855f7",
};

// A flat "plane" of models. Each one is a portal to a different page.
const models: ModelDef[] = [
  { id: "brain", src: "/models/brain.glb", url: "/ideas", position: [0, 0, 0], scale: 0.85, spinSpeed: 0.5, rotation: [0, 0, 0], label: "Notes", glow: "#ec4899" },
  { id: "pictures", src: "/models/camera.glb", url: "/pictures", position: [2.2, 0, -4.0], scale: 0.85, spinSpeed: -0.35, rotation: [-0.18, Math.PI + 0.5, -0.2], glow: "#22d3ee", label: "Pictures" },
];

function Starfield({ count = 1200, radius = 60 }: { count?: number; radius?: number }) {
  const ref = useRef<Points>(null);

  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = radius * (0.5 + Math.random() * 0.5);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
      phases[i] = Math.random() * Math.PI * 2;
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    geometry.setAttribute("phase", new BufferAttribute(phases, 1));

    const material = new ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
      },
      vertexShader: `
        attribute float phase;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vAlpha;
        void main() {
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = 3.5 * uPixelRatio;
          vAlpha = 0.3 + 0.05 * sin(uTime * 0.8 + phase);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          float a = (1.0 - smoothstep(0.0, 0.5, d)) * vAlpha;
          gl_FragColor = vec4(1.0, 1.0, 1.0, a);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });

    return { geometry, material };
  }, [count, radius]);

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
    material.uniforms.uPixelRatio.value = state.viewport.dpr;
  });

  return <points ref={ref} geometry={geometry} material={material} />;
}

function hexToRgba(hex: string, alpha: number) {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function Glow({
  position,
  scale = 2.2,
  color = "#a855f7",
}: {
  position: [number, number, number];
  scale?: number;
  color?: string;
}) {
  const texture = useMemo(() => {
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const half = size / 2;
    const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, hexToRgba(color, 0.2));
    gradient.addColorStop(0.5, hexToRgba(color, 0.05));
    gradient.addColorStop(1, hexToRgba(color, 0));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    return new CanvasTexture(canvas);
  }, [color]);

  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} scale={scale}>
      <circleGeometry args={[1, 32]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} fog={false} />
    </mesh>
  );
}

function Nebula({
  position,
  scale,
  color,
  opacity = 0.35,
  rotation = 0,
}: {
  position: [number, number, number];
  scale: [number, number, number];
  color: string;
  opacity?: number;
  rotation?: number;
}) {
  const texture = useMemo(() => {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const half = size / 2;
    const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, hexToRgba(color, opacity));
    gradient.addColorStop(0.5, hexToRgba(color, opacity * 0.4));
    gradient.addColorStop(1, hexToRgba(color, 0));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    return new CanvasTexture(canvas);
  }, [color, opacity]);

  return (
    <sprite position={position} scale={scale}>
      <spriteMaterial map={texture} transparent depthWrite={false} fog={false} rotation={rotation} />
    </sprite>
  );
}

function Planet({
  position,
  scale,
}: {
  position: [number, number, number];
  scale: [number, number, number];
}) {
  const texture = useMemo(() => {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const h = size / 2;
    // Soft atmosphere glow.
    const glow = ctx.createRadialGradient(h, h, h * 0.55, h, h, h);
    glow.addColorStop(0, "rgba(129, 92, 246, 0.35)");
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);
    // Planet body lit from the top-left.
    const body = ctx.createRadialGradient(h * 0.3, h * 0.3, h * 0.05, h, h, h * 0.98);
    body.addColorStop(0, "#b8c4ff");
    body.addColorStop(0.35, "#4c3f91");
    body.addColorStop(0.75, "#0a0618");
    body.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(h, h, h * 0.95, 0, Math.PI * 2);
    ctx.fill();
    return new CanvasTexture(canvas);
  }, []);

  return (
    <sprite position={position} scale={scale}>
      <spriteMaterial map={texture} transparent depthWrite={false} fog={false} />
    </sprite>
  );
}

function ModelLabel({
  text,
  hovered,
  focused = false,
}: {
  text: string;
  hovered: { current: boolean };
  focused?: boolean;
}) {
  const ref = useRef<Group>(null);

  useFrame((_, delta) => {
    if (!ref.current) return;
    const active = focused || hovered.current;
    const k = Math.min(delta * 8, 1);
    const targetY = active ? 1.1 : 0.2;
    const targetScale = active ? 1 : 0;
    ref.current.position.y += (targetY - ref.current.position.y) * k;
    const s = ref.current.scale.x + (targetScale - ref.current.scale.x) * k;
    ref.current.scale.setScalar(s);
  });

  return (
    <group ref={ref} position={[0, 0.2, -0.8]}>
      <Text
        font="/fonts/roboto.woff"
        fontSize={0.24}
        color="#c4b5fd"
        letterSpacing={0.1}
        anchorX="center"
        anchorY="middle"
      >
        {text.toUpperCase()}
      </Text>
    </group>
  );
}

function FloatingModel({
  src,
  url,
  position,
  scale = 1,
  rotation = [0, Math.PI, 0],
  spinSpeed = 0.5,
  label,
  glow,
  focused = false,
}: ModelDef & { focused?: boolean }) {
  // Meshopt decoding uses a bundled, self-contained decoder (no external files).
  const { scene } = useGLTF(src, false);
  const cloned = useMemo(() => scene.clone(true), [scene]);
  const groupRef = useRef<Group>(null);
  const spinRef = useRef<Group>(null);
  const hovered = useRef(false);
  const entrance = useRef(0);

  useFrame((_, delta) => {
    if (spinRef.current) spinRef.current.rotation.y += delta * spinSpeed;
    entrance.current = Math.min(1, entrance.current + delta * 1.4);
    // Ease in on load, then lerp hover scale without a React re-render.
    if (groupRef.current) {
      const base = focused
        ? scale * 1.15
        : hovered.current && !isTouchDevice
          ? scale * 1.08
          : scale;
      const eased = 1 - Math.pow(1 - entrance.current, 3);
      const target = base * eased;
      const current = groupRef.current.scale.x;
      const next = current + (target - current) * Math.min(delta * 10, 1);
      groupRef.current.scale.setScalar(next);
    }
  });

  const handleSelect = () => {
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <>
      <Float position={position} speed={1.5} rotationIntensity={0.3} floatIntensity={0.6}>
      <group
        ref={groupRef}
        rotation={rotation}
        scale={0}
        onClick={handleSelect}
        onPointerOver={(e) => {
          e.stopPropagation();
          hovered.current = true;
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          hovered.current = false;
          document.body.style.cursor = "auto";
        }}
      >
        <group ref={spinRef}>
          <primitive object={cloned} />
        </group>
      </group>
      {label && !isTouchDevice ? (
        <Suspense fallback={null}>
          <ModelLabel text={label} hovered={hovered} focused={focused} />
        </Suspense>
      ) : null}
      </Float>
      <Glow
        position={[position[0], -1.05, position[2]]}
        scale={scale * 2.6}
        color={glow ?? "#a855f7"}
      />
    </>
  );
}

function OrbitText({
  radius = 1.8,
  fontSize = 0.18,
}: {
  radius?: number;
  fontSize?: number;
}) {
  const group = useRef<Group>(null);
  const chars = "ULTRARUNNA • ".repeat(4).split("");

  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.5;
  });

  return (
    <group ref={group}>
      {chars.map((ch, i) => {
        const angle = -(i / chars.length) * Math.PI * 2;
        return (
          <Text
            key={i}
            font="/fonts/roboto.woff"
            position={[radius * Math.cos(angle), 0, radius * Math.sin(angle)]}
            rotation={[0, Math.PI / 2 - angle, 0]}
            fontSize={fontSize}
            color="#ffffff"
            anchorX="center"
            anchorY="middle"
          >
            {ch === " " ? "\u00A0" : ch}
          </Text>
        );
      })}
    </group>
  );
}

/**
 * Slides the whole plane opposite the cursor so the model near the cursor
 * moves toward the center of the screen.
 */
function PlanePan({
  children,
  insideRef,
  range,
}: {
  children: ReactNode;
  insideRef: { current: boolean };
  range: number;
}) {
  const group = useRef<Group>(null);

  useFrame((state, delta) => {
    if (!group.current) return;
    const k = Math.min(delta * 3, 1);
    let targetX = 0;
    let targetZ = 0;

    // Mobile is a static, evenly-spaced layout — no panning.
    if (!isTouchDevice && insideRef.current) {
      targetX = -state.pointer.x * range;
      targetZ = state.pointer.y * range;
    }

    group.current.position.x += (targetX - group.current.position.x) * k;
    group.current.position.z += (targetZ - group.current.position.z) * k;
  });

  return <group ref={group}>{children}</group>;
}

/** Keeps the camera fixed and aimed at the center of the plane. */
function CameraRig() {
  useFrame(({ camera }) => {
    camera.lookAt(0, 0, 0);
  });
  return null;
}

/** Resolves model spacing against the live viewport size. */
function Scene({
  insideRef,
  focusIndex,
}: {
  insideRef: { current: boolean };
  focusIndex: number;
}) {
  const { width, height } = useThree((state) => state.viewport);
  const mobile = isTouchDevice || height > width;

  const all = [hero, ...models];

  const resolve = (index: number, position: [number, number, number]): [number, number, number] => {
    if (mobile) {
      // Vertical column, evenly spaced, so each model can be larger.
      const zs = [-0.32 * height, 0, 0.32 * height];
      return [0, position[1], zs[index]];
    }
    const spread = Math.min(1.5, Math.max(0.6, Math.min(width, height) / 9));
    return [position[0] * spread, position[1], position[2] * spread];
  };

  const modelScale = (model: ModelDef) => (mobile ? 0.7 : model.scale ?? 1);
  const range = mobile ? 0 : 4 * Math.min(1.5, Math.max(0.6, Math.min(width, height) / 9));
  const heroPos = resolve(0, hero.position);

  return (
    <PlanePan insideRef={insideRef} range={range}>
      <Suspense fallback={null}>
        {all.map((model, index) => (
          <FloatingModel
            key={model.id}
            {...model}
            position={resolve(index, model.position)}
            scale={modelScale(model)}
            focused={index === focusIndex}
          />
        ))}
      </Suspense>
      <Suspense fallback={null}>
        <group position={heroPos}>
          <OrbitText radius={mobile ? 1.1 : 1.0} fontSize={mobile ? 0.16 : 0.13} />
        </group>
      </Suspense>
    </PlanePan>
  );
}

export default function ShoeViewer() {
  const insideRef = useRef(true);
  const { active, progress } = useProgress();
  const [focusIndex, setFocusIndex] = useState(-1);
  const focusIndexRef = useRef(-1);

  useEffect(() => {
    focusIndexRef.current = focusIndex;
  }, [focusIndex]);

  useEffect(() => {
    const all = [hero, ...models];
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        setFocusIndex((i) => (i + 1) % all.length);
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        setFocusIndex((i) => (i - 1 + all.length) % all.length);
      } else if (event.key === "Enter") {
        const idx = focusIndexRef.current;
        if (idx >= 0 && idx < all.length) {
          window.open(all[idx].url, "_blank", "noopener,noreferrer");
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <Canvas
        camera={{ position: [0, 6, 9], fov: 45 }}
        dpr={[1, 2]}
        gl={{ antialias: true }}
        onPointerEnter={() => {
          insideRef.current = true;
        }}
        onPointerLeave={() => {
          if (!isTouchDevice) insideRef.current = false;
        }}
      >
      <color attach="background" args={["#030111"]} />
      <ambientLight intensity={0.25} />
      <directionalLight position={[3, 4, 2]} intensity={0.9} />

      <Starfield />

      {/* Procedural studio environment: no external HDRI download, so it works offline/on mobile. */}
      <Environment resolution={256} environmentIntensity={0.6}>
        <Lightformer intensity={4} position={[0, 5, 0]} scale={[10, 5, 1]} />
        <Lightformer intensity={2} position={[-5, 2, 3]} scale={[4, 3, 1]} />
        <Lightformer intensity={2} position={[5, 2, 3]} scale={[4, 3, 1]} />
        <Lightformer intensity={1.5} position={[0, 2, 7]} scale={[5, 3, 1]} />
      </Environment>

      <fog attach="fog" args={["#030111", 8, 30]} />

      <Nebula position={[8, 2, -18]} scale={[18, 18, 1]} color="#6d28d9" opacity={0.16} />
      <Nebula position={[-9, 1, -20]} scale={[22, 22, 1]} color="#3730a3" opacity={0.15} />
      <Nebula position={[2, 5, -16]} scale={[16, 16, 1]} color="#155e75" opacity={0.12} />
      {/* Milky Way band */}
      <Nebula position={[-4, 4, -22]} scale={[28, 9, 1]} color="#8b5cf6" opacity={0.1} rotation={0.5} />
      <Planet position={[-7, 1.5, -24]} scale={[5, 5, 1]} />

        <Scene insideRef={insideRef} focusIndex={focusIndex} />

        <CameraRig />
      </Canvas>
      {active && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
          <div className="rounded-full border border-neutral-700 bg-neutral-900/80 px-5 py-2 text-sm text-neutral-300">
            Loading… {Math.round(progress)}%
          </div>
        </div>
      )}
    </>
  );
}
