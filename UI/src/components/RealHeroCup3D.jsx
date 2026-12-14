import { useEffect, useRef } from 'react';
import * as THREE from 'three';

const VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

// Pure Photographic 3D Cylindrical Projection Shader
// Uses real photographic silhouette + real photographic lid + de-lit 2K 360° panoramic wrap.
// Supports smooth 60fps continuous rotation AND GPU Spin-Glide Morph between cup A & cup B.
const FRAG = `
  uniform sampler2D uUvA;
  uniform sampler2D uProfA;
  uniform sampler2D uUvB;
  uniform sampler2D uProfB;
  uniform float uRotA;
  uniform float uRotB;
  uniform float uMix;
  uniform float uDir;
  varying vec2 vUv;

  vec4 renderPhotoCup(sampler2D uvTex, sampler2D profTex, float rotY, vec2 uv) {
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
      return vec4(0.0);
    }
    vec4 prof = texture2D(profTex, uv);
    float rNorm = max(0.02, prof.r);
    float alpha = prof.g;
    float sheenWeight = prof.b;
    if (alpha < 0.025) {
      return vec4(0.0);
    }

    float nx = clamp((uv.x - 0.5) * 2.0 / rNorm, -1.0, 1.0);
    float phi = asin(nx);
    float uCoord = fract((phi + rotY) / 6.28318530718 + 0.5);

    vec3 col = texture2D(uvTex, vec2(uCoord, uv.y)).rgb;

    // Stationary studio softbox key & rim light matching real product photography
    float keySpec = exp(-pow(nx + 0.42, 2.0) / 0.065) * 0.07;
    float rimSpec = exp(-pow(nx - 0.85, 2.0) / 0.025) * 0.05;
    float edgeShade = 1.0 - 0.14 * pow(nx, 4.0);
    col = col * edgeShade + (keySpec + rimSpec) * sheenWeight;

    return vec4(clamp(col, 0.0, 1.0), alpha);
  }

  void main() {
    if (uMix <= 0.001) {
      vec4 c = renderPhotoCup(uUvA, uProfA, uRotA, vUv);
      if (c.a < 0.02) discard;
      gl_FragColor = c;
      return;
    }

    // Quintic smootherstep for ultra-silky fluid cup transition
    float m = clamp(uMix, 0.0, 1.0);
    float ease = m * m * m * (m * (m * 6.0 - 15.0) + 10.0);
    float midPulse = sin(ease * 3.14159265);

    // Outgoing cup glides softly back & drifts outward; incoming emerges cleanly from subtle depth
    float scaleA = mix(1.0, 1.11, ease);
    vec2 uvA = (vUv - 0.5) * scaleA + 0.5 + vec2(ease * 0.11 * uDir, ease * 0.015);

    float scaleB = mix(1.10, 1.0, ease);
    vec2 uvB = (vUv - 0.5) * scaleB + 0.5 - vec2((1.0 - ease) * 0.11 * uDir, (1.0 - ease) * 0.015);

    vec4 sA = renderPhotoCup(uUvA, uProfA, uRotA, uvA);
    vec4 sB = renderPhotoCup(uUvB, uProfB, uRotB, uvB);

    float wA = sA.a * (1.0 - ease);
    float wB = sB.a * ease;
    float outA = wA + wB;

    if (outA < 0.02) discard;
    vec3 outCol = (sA.rgb * wA + sB.rgb * wB) / max(outA, 0.001);
    // Whisper-soft studio champagne shimmer across mid-dissolve
    outCol += vec3(0.055, 0.045, 0.025) * midPulse;
    gl_FragColor = vec4(clamp(outCol, 0.0, 1.0), outA);
  }
`;

/**
 * Pure Photographic 360° Coffee Cup Showcase.
 * Renders the user's real cup photographs (real lids, silhouettes, & lighting)
 * wrapped seamlessly 360° with zero synthetic 3D cones, instant texture preload,
 * and automatic 360° Spin-Glide progression across all 7 editions.
 */
export default function RealHeroCup3D({
  cups = [],
  activeIndex = 0,
  onCycleComplete = null,
  onSpinProgress = null,
  autoRotateSpeed = 1.65,
  className = '',
  onCupClick = null,
}) {
  const mountRef = useRef(null);
  const propsRef = useRef({
    cups,
    activeIndex,
    onCycleComplete,
    onSpinProgress,
    autoRotateSpeed,
    onCupClick,
  });
  propsRef.current = {
    cups,
    activeIndex,
    onCycleComplete,
    onSpinProgress,
    autoRotateSpeed,
    onCupClick,
  };

  const ctrlRef = useRef(null);
  const dragRef = useRef({
    dragging: false,
    startX: 0,
    moved: 0,
    manualRotY: 0,
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const width = container.clientWidth || 320;
    const height = container.clientHeight || 440;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.Camera();

    const texLoader = new THREE.TextureLoader();
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 4);
    const cache = new Map();

    // Preload all 7 photographic UV & Profile texture pairs cleanly on mount
    propsRef.current.cups.forEach((cup) => {
      if (!cup.photoUv || !cup.photoProfile || cache.has(cup.id)) return;
      const uvT = texLoader.load(cup.photoUv);
      uvT.colorSpace = THREE.SRGBColorSpace;
      uvT.wrapS = THREE.RepeatWrapping;
      uvT.wrapT = THREE.ClampToEdgeWrapping;
      uvT.anisotropy = maxAniso;

      const profT = texLoader.load(cup.photoProfile);
      profT.minFilter = THREE.LinearFilter;
      profT.magFilter = THREE.LinearFilter;
      profT.generateMipmaps = false;

      cache.set(cup.id, { uv: uvT, prof: profT });
    });

    const firstCup = propsRef.current.cups[propsRef.current.activeIndex] || propsRef.current.cups[0];
    const firstPair = cache.get(firstCup?.id) || cache.values().next().value;

    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        uUvA: { value: firstPair?.uv || null },
        uProfA: { value: firstPair?.prof || null },
        uUvB: { value: firstPair?.uv || null },
        uProfB: { value: firstPair?.prof || null },
        uRotA: { value: 0.0 },
        uRotB: { value: 0.0 },
        uMix: { value: 0.0 },
        uDir: { value: 1.0 },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    scene.add(quad);

    const state = {
      curIdx: propsRef.current.activeIndex,
      rotAngle: 0,
      cycleFired: false,
      morphing: false,
      morphStart: 0,
      morphDur: 1150,
    };

    ctrlRef.current = {
      switchTo(nextIdx, dir = 1) {
        const list = propsRef.current.cups;
        if (!list.length || nextIdx === state.curIdx) return;
        const nextCup = list[nextIdx];
        const nextPair = cache.get(nextCup?.id);
        if (!nextPair) return;

        // If already morphing, commit current target to slot A before sliding in new one
        if (state.morphing) {
          mat.uniforms.uUvA.value = mat.uniforms.uUvB.value;
          mat.uniforms.uProfA.value = mat.uniforms.uProfB.value;
          mat.uniforms.uRotA.value = mat.uniforms.uRotB.value;
        } else {
          const curPair = cache.get(list[state.curIdx]?.id);
          if (curPair) {
            mat.uniforms.uUvA.value = curPair.uv;
            mat.uniforms.uProfA.value = curPair.prof;
          }
          mat.uniforms.uRotA.value = state.rotAngle + dragRef.current.manualRotY;
        }

        mat.uniforms.uUvB.value = nextPair.uv;
        mat.uniforms.uProfB.value = nextPair.prof;
        // Start incoming cup slightly rotated so it glides smoothly forward to front during dissolve
        mat.uniforms.uRotB.value = -0.62 * (dir >= 0 ? 1.0 : -1.0);
        mat.uniforms.uDir.value = dir >= 0 ? 1.0 : -1.0;

        state.curIdx = nextIdx;
        state.rotAngle = 0;
        state.cycleFired = false;
        state.morphing = true;
        state.morphStart = performance.now();
      },
    };

    let isVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: '150px' }
    );
    io.observe(container);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      renderer.setSize(container.clientWidth || 320, container.clientHeight || 440);
    });
    ro.observe(container);

    let rafId = 0;
    let lastNow = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      if (isVisible) {
        const p = propsRef.current;
        const speed = reduced ? 0 : p.autoRotateSpeed;

        if (!state.morphing) {
          if (!dragRef.current.dragging && !reduced) {
            state.rotAngle += dt * speed;
            const norm = Math.min(1, state.rotAngle / (Math.PI * 2));
            p.onSpinProgress?.(norm);
            if (!state.cycleFired && state.rotAngle >= Math.PI * 2 && p.cups.length > 1) {
              state.cycleFired = true;
              p.onCycleComplete?.();
            }
          }
          mat.uniforms.uRotA.value = state.rotAngle + dragRef.current.manualRotY;
          mat.uniforms.uMix.value = 0.0;
        } else {
          const m = Math.min(1, (now - state.morphStart) / state.morphDur);
          const dir = mat.uniforms.uDir.value || 1.0;
          mat.uniforms.uMix.value = m;
          // Carry rotational momentum smoothly across dissolve
          mat.uniforms.uRotA.value += dt * speed * 1.15;
          mat.uniforms.uRotB.value += dt * (speed * 0.54 / Math.max(0.4, (state.morphDur / 1000))) * dir;

          if (m >= 1) {
            mat.uniforms.uUvA.value = mat.uniforms.uUvB.value;
            mat.uniforms.uProfA.value = mat.uniforms.uProfB.value;
            mat.uniforms.uRotA.value = mat.uniforms.uRotB.value;
            mat.uniforms.uMix.value = 0.0;
            state.rotAngle = mat.uniforms.uRotB.value;
            dragRef.current.manualRotY = 0;
            state.morphing = false;
            p.onSpinProgress?.(0);
          }
        }

        renderer.render(scene, camera);
      }

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      cache.forEach((pair) => {
        pair.uv.dispose();
        pair.prof.dispose();
      });
      quad.geometry.dispose();
      mat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      ctrlRef.current = null;
    };
  }, []);

  const prevIdxRef = useRef(activeIndex);
  useEffect(() => {
    const ctrl = ctrlRef.current;
    if (!ctrl || !cups.length) return;
    const prev = prevIdxRef.current;
    const len = cups.length;
    const forwardDist = (activeIndex - prev + len) % len;
    const dir = forwardDist <= len / 2 ? 1 : -1;
    prevIdxRef.current = activeIndex;
    ctrl.switchTo(activeIndex, dir);
  }, [activeIndex, cups.length]);

  const handlePointerDown = (e) => {
    const d = dragRef.current;
    d.dragging = true;
    d.startX = e.clientX;
    d.moved = 0;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e) => {
    const d = dragRef.current;
    if (!d.dragging) return;
    const dx = e.clientX - d.startX;
    d.moved += Math.abs(dx);
    d.startX = e.clientX;
    d.manualRotY += dx * 0.014;
  };

  const handlePointerUp = (e) => {
    const d = dragRef.current;
    const wasClick = d.dragging && d.moved < 8;
    d.dragging = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    if (wasClick && onCupClick) onCupClick();
  };

  return (
    <div
      ref={mountRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={() => {
        dragRef.current.dragging = false;
      }}
      role="img"
      aria-label="Real photographic 360 rotating coffee cup showcase"
      className={`relative select-none cursor-grab active:cursor-grabbing ${className}`}
    />
  );
}
