import { useEffect, useRef } from 'react';
import * as THREE from 'three';

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const SILK_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uIntensity;
  uniform vec3 uColorPrimary;
  uniform vec3 uColorSecondary;
  uniform vec3 uColorDeep;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 res = max(uResolution, vec2(1.0));
    vec2 uv = (gl_FragCoord.xy - 0.5 * res) / min(res.x, res.y);
    vec2 screenUv = gl_FragCoord.xy / res;
    vec2 mouseUv = (uMouse - 0.5) * vec2(res.x / min(res.x, res.y), res.y / min(res.x, res.y));

    float t = uTime * 0.22;
    vec2 warpMouse = (uMouse - 0.5) * 0.42;

    // Creamy high-FPS domain-warped liquid espresso silk
    vec2 q = vec2(
      fbm(uv * 1.32 + t * 0.8 + warpMouse),
      fbm(uv * 1.32 + vec2(5.2, 1.3) - t * 0.6)
    );
    vec2 r = vec2(
      fbm(uv * 1.75 + 2.4 * q + vec2(1.7, 9.2) + t * 0.42),
      fbm(uv * 1.75 + 2.4 * q + vec2(8.3, 2.8) - t * 0.34)
    );
    float f = fbm(uv * 1.55 + 2.2 * r);

    vec3 obsidian = vec3(0.020, 0.018, 0.026);
    vec3 col = mix(obsidian, uColorDeep, smoothstep(0.12, 0.80, f));

    // Iridescent liquid silk fold ridges (restrained luxury satin folds)
    float ridgeA = pow(max(0.0, 1.0 - abs(f - 0.51) * 4.4), 2.5);
    float ridgeB = pow(max(0.0, 1.0 - abs(r.x - 0.50) * 5.2), 2.8);
    vec3 crestBlend = mix(uColorPrimary, uColorSecondary, smoothstep(0.35, 0.72, r.y));
    col += crestBlend * (ridgeA * 0.48 + ridgeB * 0.28) * uIntensity;

    // Satin crema gleam on wave peaks
    float goldCrest = pow(max(0.0, f - 0.58) * 2.2, 2.1);
    col += uColorSecondary * goldCrest * 0.34 * uIntensity;

    // Cursor liquid optical bloom + concentric ripple ring
    float dMouse = length(uv - mouseUv * 0.75);
    float cursorGlow = exp(-dMouse * 2.1) * 0.26 * uIntensity;
    float ripple = exp(-dMouse * 2.7) * (0.5 + 0.5 * cos(dMouse * 13.0 - uTime * 3.2)) * 0.14;
    col += mix(uColorPrimary, uColorSecondary, 0.62) * (cursorGlow + ripple);

    // Sweeping soft studio light wash
    float beam = exp(-pow((screenUv.x - 0.48 + screenUv.y * 0.32 + sin(t * 0.8) * 0.07) * 2.9, 2.0));
    col += uColorSecondary * beam * 0.12 * uIntensity;

    float vig = 1.0 - smoothstep(0.45, 1.44, length(uv));
    col = mix(vec3(0.0196, 0.0196, 0.0275), col, mix(0.42, 1.0, vig));

    gl_FragColor = vec4(col, 1.0);
  }
`;

const PALETTES = {
  hero: {
    deep: [0.055, 0.062, 0.072], // Smoked Slate Charcoal matching Kofee Smoke Edition
    primary: [0.56, 0.05, 0.09], // Restrained Velvet Crimson
    secondary: [0.76, 0.64, 0.42], // Soft Smoked Champagne Crema
  },
  crimson: {
    deep: [0.19, 0.03, 0.05],
    primary: [0.93, 0.06, 0.12],
    secondary: [0.97, 0.70, 0.28],
  },
  beans: {
    deep: [0.16, 0.08, 0.03],
    primary: [0.90, 0.54, 0.13],
    secondary: [0.98, 0.81, 0.38],
  },
  aurora: {
    deep: [0.05, 0.13, 0.10],
    primary: [0.18, 0.74, 0.55],
    secondary: [0.92, 0.72, 0.30],
  },
};

/**
 * Silky 60/120fps Domain-Warped Liquid Silk WebGL Engine with offscreen IntersectionObserver pause
 * and continuous fiber-optic glowing silk light ribbons.
 */
export default function FluidShaderBackground({
  className = '',
  variant = 'hero',
  customPalette = null,
  showBeans = true,
  showMotes = true,
  intensity = 1.15,
}) {
  const wrapRef = useRef(null);
  const hostRef = useRef(null);
  const customPaletteRef = useRef(customPalette);
  customPaletteRef.current = customPalette;

  useEffect(() => {
    const wrap = wrapRef.current;
    const container = hostRef.current;
    if (!wrap || !container) return;

    const basePalette = PALETTES[variant] || PALETTES.hero;
    const initPalette = customPaletteRef.current || basePalette;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
    // Fluid silk intentionally renders at DPR=1 for velvety soft interpolation & locked 60/120fps
    renderer.setPixelRatio(1);
    renderer.setSize(width, height);
    renderer.autoClear = false;
    container.appendChild(renderer.domElement);

    const silkScene = new THREE.Scene();
    const silkCam = new THREE.Camera();
    const uniforms = {
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(width, height) },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uIntensity: { value: intensity },
      uColorDeep: { value: new THREE.Vector3(...initPalette.deep) },
      uColorPrimary: { value: new THREE.Vector3(...initPalette.primary) },
      uColorSecondary: { value: new THREE.Vector3(...initPalette.secondary) },
    };
    const tmpDeep = new THREE.Vector3();
    const tmpPrimary = new THREE.Vector3();
    const tmpSecondary = new THREE.Vector3();
    const silkMat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: SILK_FRAGMENT_SHADER,
      uniforms,
      depthWrite: false,
      depthTest: false,
    });
    const silkQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), silkMat);
    silkScene.add(silkQuad);

    const bokehScene = new THREE.Scene();
    const bokehCam = new THREE.PerspectiveCamera(45, width / height, 0.1, 50);
    bokehCam.position.z = 12;

    const count = !showMotes ? 0 : showBeans ? 64 : 32;
    const pos = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 20;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 12;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 4;
      speeds[i] = 0.15 + Math.random() * 0.34;
    }

    const moteCanvas = document.createElement('canvas');
    moteCanvas.width = 48;
    moteCanvas.height = 48;
    const ctx = moteCanvas.getContext('2d');
    const grad = ctx.createRadialGradient(24, 24, 0, 24, 24, 24);
    grad.addColorStop(0, 'rgba(255, 234, 180, 0.95)');
    grad.addColorStop(0.32, 'rgba(230, 184, 77, 0.38)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 48, 48);

    const moteTex = new THREE.CanvasTexture(moteCanvas);
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const moteMat = new THREE.PointsMaterial({
      size: 0.25,
      map: moteTex,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    bokehScene.add(new THREE.Points(moteGeo, moteMat));

    const targetMouse = { x: 0.5, y: 0.5 };
    const onPointerMove = (e) => {
      targetMouse.x = e.clientX / window.innerWidth;
      targetMouse.y = 1.0 - e.clientY / window.innerHeight;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      renderer.setSize(w, h);
      uniforms.uResolution.value.set(w, h);
      bokehCam.aspect = w / h;
      bokehCam.updateProjectionMatrix();
    };
    window.addEventListener('resize', onResize);

    // Pause WebGL render loop automatically when offscreen for butter-smooth full-page scroll
    let isVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: '180px' }
    );
    io.observe(wrap);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      if (isVisible) {
        const elapsed = clock.getElapsedTime();
        const tp = customPaletteRef.current || PALETTES[variant] || PALETTES.hero;
        tmpDeep.set(...tp.deep);
        tmpPrimary.set(...tp.primary);
        tmpSecondary.set(...tp.secondary);
        uniforms.uColorDeep.value.lerp(tmpDeep, 0.055);
        uniforms.uColorPrimary.value.lerp(tmpPrimary, 0.055);
        uniforms.uColorSecondary.value.lerp(tmpSecondary, 0.055);

        if (!reducedMotion) {
          uniforms.uTime.value = elapsed;
          uniforms.uMouse.value.x += (targetMouse.x - uniforms.uMouse.value.x) * 0.06;
          uniforms.uMouse.value.y += (targetMouse.y - uniforms.uMouse.value.y) * 0.06;

          if (count > 0) {
            const p = moteGeo.attributes.position.array;
            for (let i = 0; i < count; i++) {
              p[i * 3 + 1] += speeds[i] * 0.01;
              p[i * 3] += Math.sin(elapsed * 0.5 + i) * 0.002;
              if (p[i * 3 + 1] > 6.5) p[i * 3 + 1] = -6.5;
            }
            moteGeo.attributes.position.needsUpdate = true;
          }
        }

        renderer.clear();
        renderer.render(silkScene, silkCam);
        if (count > 0) {
          renderer.clearDepth();
          renderer.render(bokehScene, bokehCam);
        }
      }

      if (!reducedMotion) rafId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      silkQuad.geometry.dispose();
      silkMat.dispose();
      moteTex.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, [intensity, showBeans, showMotes, variant]);

  const gradIdA = `silk-grad-a-${variant}`;
  const gradIdB = `silk-grad-b-${variant}`;
  const linePrimary =
    customPalette?.linePrimary || (variant === 'beans' ? '#FACC15' : variant === 'aurora' ? '#34D399' : '#DF020B');
  const lineSecondary = customPalette?.lineSecondary || '#E6B84D';

  return (
    <div ref={wrapRef} className={`pointer-events-none overflow-hidden bg-[#050507] ${className}`} aria-hidden="true">
      <div ref={hostRef} className="absolute inset-0" />

      {/* Smooth Continuous Luminous Silk Fiber Ribbons (no choppy dashed cuts) */}
      <svg
        viewBox="0 0 1440 800"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full opacity-65 mix-blend-screen"
        fill="none"
      >
        <defs>
          <linearGradient id={gradIdA} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={linePrimary} stopOpacity="0" />
            <stop offset="45%" stopColor={linePrimary} stopOpacity="0.85" />
            <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="100%" stopColor={lineSecondary} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={gradIdB} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={lineSecondary} stopOpacity="0" />
            <stop offset="50%" stopColor={lineSecondary} stopOpacity="0.75" />
            <stop offset="100%" stopColor={linePrimary} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M-140 620 C 260 430, 620 740, 980 390 C 1220 180, 1440 280, 1580 140"
          stroke={`url(#${gradIdA})`}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeDasharray="460 1200"
          className="animate-silk-glide"
        />
        <path
          d="M-80 210 C 310 380, 740 80, 1520 460"
          stroke={`url(#${gradIdB})`}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeDasharray="380 1200"
          className="animate-silk-glide-reverse"
        />
      </svg>
    </div>
  );
}
