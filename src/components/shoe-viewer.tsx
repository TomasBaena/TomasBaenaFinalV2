"use client";

import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  AdditiveBlending,
  Box3,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  IcosahedronGeometry,
  RepeatWrapping,
  Sphere,
  SRGBColorSpace,
  ShaderMaterial,
  type Group,
  type Mesh,
  type MeshStandardMaterial,
  type Points,
  type SpriteMaterial,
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

/** Internal routes navigate in place; external links open in a new tab. */
function navigateTo(url: string) {
  if (url.startsWith("/")) {
    window.location.href = url;
  } else {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

type ModelDef = {
  id: string;
  src: string;
  url: string;
  position: [number, number, number];
  scale?: number;
  rotation?: [number, number, number];
  /** radians/sec around Y; negative = opposite direction */
  spinSpeed?: number;
  /** radians/sec around Z; negative = opposite direction */
  zSpinSpeed?: number;
  /** radians/sec around X; negative = opposite direction */
  xSpinSpeed?: number;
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
  scale: 0.85,
  spinSpeed: 0.3,
  zSpinSpeed: 0.1,
  rotation: [0.15, Math.PI, 0.1],
  label: "UltraRunna",
  glow: "#a855f7",
};

// A flat "plane" of models. Each one is a portal to a different page.
const models: ModelDef[] = [
  { id: "brain", src: "/models/brain.glb", url: "/notes", position: [0, 0, 0], scale: 0.9, spinSpeed: 0.4, zSpinSpeed: -0.14, rotation: [0, 0, 0], label: "Notes", glow: "#ec4899" },
  { id: "pictures", src: "/models/camera.glb", url: "/photos", position: [2.2, 0, -4.0], scale: 1.15, spinSpeed: -0.28, zSpinSpeed: 0.15, rotation: [-0.18, Math.PI + 0.5, -0.2], glow: "#22d3ee", label: "Photos" },
  { id: "career", src: "/models/career.glb", url: "https://careerdisco.app", position: [3.2, -4.0, -1.0], scale: 1.0, spinSpeed: -0.4, zSpinSpeed: 0.2, rotation: [0.12, Math.PI - 0.5, -0.1], glow: "#fbbf24", label: "CareerDisco" },
  { id: "me", src: "/models/astronaut.glb", url: "/contact", position: [-3.2, -4.0, -1.0], scale: 1.0, spinSpeed: 0, zSpinSpeed: -0.35, rotation: [-0.6, 0.35, 0], glow: "#93c5fd", label: "Contact" },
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

/** A rocky comet: a tumbling rock with a glowing tail, streaking across the
 *  far background from a fresh random direction each pass. */
function Comet() {
  const groupRef = useRef<Group>(null);
  const rockRef = useRef<Mesh>(null);
  const tailRef = useRef<SpriteMaterial>(null);
  const rockGeometry = useMemo(() => makeRockGeometry(777), []);
  const flightRef = useRef({
    start: [-30, -7] as [number, number],
    end: [30, -7] as [number, number],
    duration: 16,
    startedAt: 0,
  });

  const tailTexture = useMemo(() => {
    // Tapered tail: bright at the front (rock), fading toward the back.
    const w = 512;
    const h = 96;
    const cy = h / 2;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d")!;
    const grad = ctx.createLinearGradient(w, cy, 0, cy);
    grad.addColorStop(0, "rgba(205,225,255,0.3)");
    grad.addColorStop(0.4, "rgba(150,185,255,0.12)");
    grad.addColorStop(1, "rgba(100,140,255,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(w, cy - 12);
    ctx.lineTo(w, cy + 12);
    ctx.lineTo(0, cy);
    ctx.closePath();
    ctx.fill();
    return new CanvasTexture(canvas);
  }, []);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const now = state.clock.elapsedTime;
    let f = flightRef.current;
    let t = (now - f.startedAt) / f.duration;

    if (t >= 1) {
      // New pass: a fresh random direction through the upper background.
      const angle = Math.random() * Math.PI * 2;
      const dist = 55;
      const cx = 0;
      const cy = -12;
      f = {
        start: [cx - (Math.cos(angle) * dist) / 2, cy - (Math.sin(angle) * dist) / 2] as [number, number],
        end: [cx + (Math.cos(angle) * dist) / 2, cy + (Math.sin(angle) * dist) / 2] as [number, number],
        duration: 18 + Math.random() * 10,
        startedAt: now,
      };
      flightRef.current = f;
      t = 0;
    }

    const x = f.start[0] + (f.end[0] - f.start[0]) * t;
    const y = f.start[1] + (f.end[1] - f.start[1]) * t;
    groupRef.current.position.set(x, y, -30);

    // Point the tail opposite the direction of travel (both the sprite's
    // position behind the rock and its on-screen texture rotation).
    const angle = Math.atan2(f.end[1] - f.start[1], f.end[0] - f.start[0]);
    groupRef.current.rotation.z = angle;
    if (tailRef.current) tailRef.current.rotation = angle;

    if (rockRef.current) {
      rockRef.current.rotation.y += delta * 0.5;
      rockRef.current.rotation.x += delta * 0.18;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Glowing tail trailing behind the rock. */}
      <sprite position={[-1.05, 0, 0]} scale={[2.1, 0.52, 1]}>
        <spriteMaterial ref={tailRef} map={tailTexture} transparent depthWrite={false} blending={AdditiveBlending} fog={false} />
      </sprite>
      {/* The rock head. */}
      <mesh ref={rockRef} geometry={rockGeometry} scale={0.16}>
        <meshStandardMaterial color="#7d8594" roughness={1} metalness={0} flatShading />
      </mesh>
    </group>
  );
}

function GlacialPlanet({
  position,
  scale,
}: {
  position: [number, number, number];
  scale: [number, number, number];
}) {
  // Meshopt decoding uses a bundled, self-contained decoder (no external files).
  const { scene } = useGLTF("/models/glacial-planet.glb", false);
  const cloned = useMemo(() => {
    const c = scene.clone(true);
    // A far-away planet should be flat-lit (unlit) — no directional shading or
    // reflections — so it reads as distant rather than a close, studio-lit object.
    c.traverse((obj) => {
      const mesh = obj as Mesh;
      if (!mesh.isMesh) return;
      const sources = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mesh.material = sources.map((m) => {
        const src = m as MeshStandardMaterial;
        // Unlit base + a whisper of limb darkening, so the disc reads as a
        // sphere without the harsh terminator of scene lights.
        const mat = new ShaderMaterial({
          uniforms: {
            uMap: { value: src.map },
            uTint: { value: src.color },
            uFade: { value: 0.6 },
          },
          vertexShader: `
            varying vec2 vUv;
            varying vec3 vViewNormal;
            void main() {
              vUv = uv;
              vViewNormal = normalize(normalMatrix * normal);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: `
            uniform sampler2D uMap;
            uniform vec3 uTint;
            uniform float uFade;
            varying vec2 vUv;
            varying vec3 vViewNormal;
            void main() {
              // sRGB texture is hardware-decoded to linear here.
              vec3 color = texture2D(uMap, vUv).rgb;
              float ndotv = clamp(dot(normalize(vViewNormal), vec3(0.0, 0.0, 1.0)), 0.0, 1.0);
              float limb = 0.7 + 0.3 * ndotv; // bright center -> softly darker limb
              color *= limb * uTint * uFade; // dim (faint) but stay opaque
              color = pow(color, vec3(1.0 / 2.2)); // linear -> sRGB output
              gl_FragColor = vec4(color, 1.0);
            }
          `,
        });
        return mat;
      });
      if (sources.length === 1) mesh.material = mesh.material[0];
    });
    return c;
  }, [scene]);
  const spin = useRef<Group>(null);

  useFrame((_, delta) => {
    if (spin.current) spin.current.rotation.y += delta * 0.05;
  });

  return (
    <group position={position} scale={scale}>
      {/* The Meshy glacial-planet model, slowly rotating on its axis */}
      <group ref={spin}>
        <primitive object={cloned} />
      </group>
    </group>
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
    const targetY = active ? 1.8 : 0.2;
    const targetZ = active ? 0.55 : -0.9;
    const targetScale = active ? 1 : 0;
    ref.current.position.y += (targetY - ref.current.position.y) * k;
    ref.current.position.z += (targetZ - ref.current.position.z) * k;
    const s = ref.current.scale.x + (targetScale - ref.current.scale.x) * k;
    ref.current.scale.setScalar(s);
  });

  return (
    <group ref={ref} position={[0, 0.2, -0.9]}>
      <Text
        font="/fonts/orbitron.ttf"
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
  zSpinSpeed = 0,
  xSpinSpeed = 0,
  label,
  glow,
  focused = false,
}: ModelDef & { focused?: boolean }) {
  // Meshopt decoding uses a bundled, self-contained decoder (no external files).
  const { scene } = useGLTF(src, false);
  const cloned = useMemo(() => scene.clone(true), [scene]);
  // Cheap hit target: raycast a sphere around the model instead of its
  // high-poly mesh. The four models total ~1.2M triangles — triangle-accurate
  // raycasting on every pointer move is what caused the hover lag.
  const hitbox = useMemo(() => {
    const sphere = new Box3().setFromObject(cloned).getBoundingSphere(new Sphere());
    return { center: sphere.center.clone(), radius: Math.max(0.5, sphere.radius) };
  }, [cloned]);
  const groupRef = useRef<Group>(null);
  const spinRef = useRef<Group>(null);
  const hovered = useRef(false);
  const entrance = useRef(0);

  useFrame((_, delta) => {
    if (spinRef.current) {
      spinRef.current.rotation.x += delta * xSpinSpeed;
      spinRef.current.rotation.y += delta * spinSpeed;
      spinRef.current.rotation.z += delta * zSpinSpeed;
    }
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
    navigateTo(url);
  };

  return (
    <>
      <Float position={position} speed={1.5} rotationIntensity={0.3} floatIntensity={0.6}>
      <group ref={groupRef} rotation={rotation} scale={0}>
        <group ref={spinRef}>
          <primitive object={cloned} />
        </group>
        <mesh
          position={hitbox.center}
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
          <sphereGeometry args={[hitbox.radius, 8, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
      {label && !isTouchDevice ? (
        <Suspense fallback={null}>
          <ModelLabel text={label} hovered={hovered} focused={focused} />
        </Suspense>
      ) : null}
      </Float>
      <Glow
        position={[position[0], position[1] - 1.05, position[2]]}
        scale={scale * 2.6}
        color={glow ?? "#a855f7"}
      />
    </>
  );
}

/** Flat ring in the XY plane with U = angle (around) and V = radius (inner→outer). */
function createRingGeometry(innerRadius: number, outerRadius: number, segments = 128) {
  const positions = new Float32Array((segments + 1) * 2 * 3);
  const uvs = new Float32Array((segments + 1) * 2 * 2);
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const angle = t * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const vi = i * 2;

    positions[vi * 3] = cos * innerRadius;
    positions[vi * 3 + 1] = sin * innerRadius;
    positions[vi * 3 + 2] = 0;
    uvs[vi * 2] = 1 - t;
    uvs[vi * 2 + 1] = 0;

    positions[(vi + 1) * 3] = cos * outerRadius;
    positions[(vi + 1) * 3 + 1] = sin * outerRadius;
    positions[(vi + 1) * 3 + 2] = 0;
    uvs[(vi + 1) * 2] = 1 - t;
    uvs[(vi + 1) * 2 + 1] = 1;

    if (i < segments) {
      const a = vi;
      const b = vi + 1;
      const c = vi + 2;
      const d = vi + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

function CautionTape({
  position,
  innerRadius = 3.6,
  outerRadius = 5.1,
}: {
  position: [number, number, number];
  innerRadius?: number;
  outerRadius?: number;
}) {
  const geometry = useMemo(
    () => createRingGeometry(innerRadius, outerRadius, 128),
    [innerRadius, outerRadius]
  );

  const texture = useMemo(() => {
    const width = 2048;
    const midRadius = (innerRadius + outerRadius) / 2;
    const circumference = Math.PI * 2 * midRadius;
    const ringWidth = outerRadius - innerRadius;
    const px = Math.max(16, Math.round((width * ringWidth) / circumference));
    const fontSize = Math.floor(width / 30);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = px;
    const ctx = canvas.getContext("2d")!;

    // Yellow base (muted — atmospheric haze for distance).
    ctx.fillStyle = "#ddd28e";
    ctx.fillRect(0, 0, width, px);

    // Diagonal black stripes — classic caution tape.
    ctx.fillStyle = "#3a3a3a";
    const stripe = 64;
    for (let x = -px; x < width + px; x += stripe * 2) {
      ctx.beginPath();
      ctx.moveTo(x, px);
      ctx.lineTo(x + px, 0);
      ctx.lineTo(x + px + stripe, 0);
      ctx.lineTo(x + stripe, px);
      ctx.closePath();
      ctx.fill();
    }

    // Two copies of the message, one on each half of the band.
    const msg = "SITE UNDER CONSTRUCTION • ";
    ctx.font = `bold ${fontSize}px Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#ddd28e";
    ctx.lineWidth = Math.max(2, Math.round(fontSize * 0.16));
    ctx.strokeText(msg, width / 4, px / 2);
    ctx.strokeText(msg, (3 * width) / 4, px / 2);
    ctx.fillStyle = "#0f0f0f";
    ctx.fillText(msg, width / 4, px / 2);
    ctx.fillText(msg, (3 * width) / 4, px / 2);

    // Soften the whole strip so it reads as slightly out of focus (it's far away).
    const blurred = document.createElement("canvas");
    blurred.width = width;
    blurred.height = px;
    const bctx = blurred.getContext("2d")!;
    bctx.filter = "blur(0.5px)";
    bctx.drawImage(canvas, 0, 0);

    const tex = new CanvasTexture(blurred);
    tex.colorSpace = SRGBColorSpace;
    tex.wrapS = RepeatWrapping;
    return tex;
  }, [innerRadius, outerRadius]);

  return (
    <group position={position}>
      <group rotation={[-Math.PI / 3, 0, 0]}>
        <mesh geometry={geometry}>
          <meshBasicMaterial map={texture} transparent opacity={0.4} side={DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * The far "under construction" planet. On narrow/touch screens it's parked in
 * the top-right corner so it stays in frame behind the model column.
 */
function ConstructionPlanet() {
  const { width, height } = useThree((state) => state.viewport);
  const mobile = isTouchDevice || height > width;
  // The frustum at z≈-34 is ~3.9x wider than at the origin plane, so scale the
  // origin-plane half-width up before tucking the planet in at the right edge.
  const x = mobile ? (width / 2) * 3.9 - 3.2 : 12;
  return (
    <>
      <GlacialPlanet position={[x, -5.5, -34]} scale={[3, 3, 3]} />
      <CautionTape position={[x, -5.5, -34]} />
      {/* Soft, faint atmosphere glow — distant planet reads slightly out of focus */}
      <Nebula position={[x, -5.5, -35]} scale={[11, 11, 1]} color="#a5d8ff" opacity={0.07} />
      <Nebula position={[x, -5.5, -36]} scale={[16, 16, 1]} color="#cfe6ff" opacity={0.04} />
    </>
  );
}

/** Deterministic PRNG so rocks keep the same lumpy shape across re-renders. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeRockGeometry(seed: number) {
  const rng = mulberry32(seed);
  const geo = new IcosahedronGeometry(1, 1);
  const pos = geo.attributes.position as BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const n = 0.7 + rng() * 0.55;
    pos.setXYZ(i, pos.getX(i) * n, pos.getY(i) * n, pos.getZ(i) * n);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Mid-ground dust: sparse, slow-drifting motes between the links and the planet. */
function DustField({ count = 380 }: { count?: number }) {
  const ref = useRef<Points>(null);

  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const sizes = new Float32Array(count);
    const colors = new Float32Array(count * 3);
    const tint = ["#8b5cf6", "#22d3ee", "#ec4899", "#a855f7"];

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() * 2 - 1) * 11;
      positions[i * 3 + 1] = -6 + Math.random() * 9;
      positions[i * 3 + 2] = -8 - Math.random() * 14; // -8 .. -22
      phases[i] = Math.random() * Math.PI * 2;
      sizes[i] = 0.6 + Math.random() * 1.6;

      // Mostly cold grey dust; a few tinted motes echo the model glows.
      const c = Math.random() < 0.12
        ? tint[Math.floor(Math.random() * tint.length)]
        : "#9aa3b2";
      colors[i * 3] = parseInt(c.slice(1, 3), 16) / 255;
      colors[i * 3 + 1] = parseInt(c.slice(3, 5), 16) / 255;
      colors[i * 3 + 2] = parseInt(c.slice(5, 7), 16) / 255;
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    geometry.setAttribute("phase", new BufferAttribute(phases, 1));
    geometry.setAttribute("size", new BufferAttribute(sizes, 1));
    geometry.setAttribute("color", new BufferAttribute(colors, 3));

    const material = new ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
      },
      vertexShader: `
        attribute float phase;
        attribute float size;
        attribute vec3 color;
        uniform float uTime;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * uPixelRatio;
          vColor = color;
          vAlpha = 0.35 + 0.25 * sin(uTime * 0.6 + phase);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          float a = (1.0 - smoothstep(0.0, 0.5, d)) * vAlpha;
          gl_FragColor = vec4(vColor, a);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });

    return { geometry, material };
  }, [count]);

  useFrame((state, delta) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
    material.uniforms.uPixelRatio.value = state.viewport.dpr;
    if (ref.current) ref.current.rotation.y += delta * 0.012;
  });

  return <points ref={ref} geometry={geometry} material={material} />;
}

/** One lumpy, slowly tumbling rock. `depth` dims it toward the background. */
function Rock({
  position,
  scale,
  seed,
  depth,
}: {
  position: [number, number, number];
  scale: number;
  seed: number;
  depth: number;
}) {
  const geometry = useMemo(() => makeRockGeometry(seed), [seed]);
  const ref = useRef<Mesh>(null);

  const color = useMemo(() => {
    const base = new Color("#8b93a6");
    const bg = new Color("#030111");
    return base.clone().lerp(bg, depth * 0.75);
  }, [depth]);

  useFrame((_, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += delta * (0.015 + (seed % 5) * 0.005);
    ref.current.rotation.x += delta * 0.003;
  });

  return (
    <mesh ref={ref} geometry={geometry} position={position} scale={scale}>
      <meshStandardMaterial color={color} roughness={1} metalness={0} flatShading />
    </mesh>
  );
}

// A scattered mid-ground field. `fx` is a fractional horizontal position
// (-1 left edge .. 1 right edge) resolved against the live viewport in
// RockBelt, so the rocks always spread edge-to-edge on any window size.
// The camera sits above the origin looking down, so far-away objects drift
// UP in frame — the y values compensate for that. Scale and `depth` (dimness)
// are varied and decoupled from distance so the field feels organic.
const rocks: Array<{
  seed: number;
  fx: number;
  y: number;
  z: number;
  scale: number;
  depth: number;
}> = [
  { seed: 301, fx: -0.9, y: -3.5, z: -16, scale: 0.2, depth: 0.45 },
  { seed: 302, fx: 0.5, y: -17.9, z: -16, scale: 0.12, depth: 0.7 },
  { seed: 303, fx: 0.9, y: -2.4, z: -18, scale: 0.16, depth: 0.55 },
  { seed: 304, fx: -0.4, y: -26.4, z: -18, scale: 0.24, depth: 0.8 },
  { seed: 305, fx: -0.7, y: -8.5, z: -20, scale: 0.14, depth: 0.5 },
  { seed: 306, fx: 0.3, y: -30.2, z: -20, scale: 0.18, depth: 0.75 },
  { seed: 307, fx: 0.7, y: -14.1, z: -23, scale: 0.22, depth: 0.6 },
  { seed: 308, fx: -0.5, y: -35.9, z: -25, scale: 0.26, depth: 0.82 },
  { seed: 309, fx: 0.2, y: -41.5, z: -28, scale: 0.15, depth: 0.68 },
  { seed: 310, fx: -0.95, y: -5.6, z: -30, scale: 0.28, depth: 0.85 },
];

function RockBelt() {
  const { width, height } = useThree((state) => state.viewport);
  const aspect = width / height;

  return (
    <>
      {rocks.map((r) => {
        // Visible half-width at this rock's depth (camera fov 45°), shrunk a
        // touch so edge rocks don't clip when pointer parallax nudges them out.
        const halfW = (10.82 - 0.5547 * r.y - 0.8321 * r.z) * 0.4142 * aspect * 0.85;
        return (
          <Rock
            key={r.seed}
            position={[r.fx * halfW, r.y, r.z]}
            scale={r.scale}
            seed={r.seed}
            depth={r.depth}
          />
        );
      })}
    </>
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

/**
 * Pointer parallax for a whole depth layer. Near elements travel more, far
 * elements less — the difference in travel is what sells depth, so each layer
 * gets its own x/y strength.
 */
function Parallax({
  children,
  x = 0.3,
  y = 0.15,
}: {
  children: ReactNode;
  x?: number;
  y?: number;
}) {
  const group = useRef<Group>(null);

  useFrame((state, delta) => {
    if (!group.current || isTouchDevice) return;
    const k = Math.min(delta * 3, 1);
    const targetX = -state.pointer.x * x;
    const targetY = -state.pointer.y * y;
    group.current.position.x += (targetX - group.current.position.x) * k;
    group.current.position.y += (targetY - group.current.position.y) * k;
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
      // Vertical column, evenly spaced, staggered left/right so the models
      // don't sit in a single file. Tighter step keeps all five models in frame.
      const step = 0.2 * height;
      const start = -((all.length - 1) / 2) * step;
      const x = (index % 2 === 0 ? -1 : 1) * (width / 2) * 0.5;
      return [x, 0, start + index * step];
    }
    const spread = Math.min(1.5, Math.max(0.6, Math.min(width, height) / 9));
    return [position[0] * spread, position[1], position[2] * spread];
  };

  const modelScale = (model: ModelDef) => (mobile ? 0.7 : model.scale ?? 1);
  const range = mobile ? 0 : 4 * Math.min(1.5, Math.max(0.6, Math.min(width, height) / 9));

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
          navigateTo(all[idx].url);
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

      <Nebula position={[8, 2, -18]} scale={[18, 18, 1]} color="#6d28d9" opacity={0.16} />
      <Nebula position={[-9, 1, -20]} scale={[22, 22, 1]} color="#3730a3" opacity={0.15} />
      <Nebula position={[2, 5, -16]} scale={[16, 16, 1]} color="#155e75" opacity={0.12} />
      {/* Milky Way band */}
      <Nebula position={[-4, 4, -22]} scale={[28, 9, 1]} color="#8b5cf6" opacity={0.1} rotation={0.5} />
      <Comet />
      <Parallax x={0.3} y={0.15}>
        <ConstructionPlanet />
      </Parallax>

      {/* Mid-ground: rocks move more (nearer, solid debris); dust moves less
          (finer, farther atmospheric motes). */}
      <Parallax x={0.55} y={0.28}>
        <RockBelt />
      </Parallax>
      <Parallax x={0.4} y={0.2}>
        <DustField />
      </Parallax>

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
