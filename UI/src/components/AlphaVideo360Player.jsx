import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

// Dual-channel Stacked-Alpha GPU Shader with silky Spin-Glide Morph between outgoing Cup A & incoming Cup B
const FRAG = `
  uniform sampler2D uMapA;
  uniform sampler2D uMapB;
  uniform float uMix;
  uniform float uDir;
  varying vec2 vUv;

  vec4 sampleStacked(sampler2D map, vec2 uv) {
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
      return vec4(0.0);
    }
    vec2 rgbUv = vec2(uv.x, 0.5 + uv.y * 0.5);
    vec2 alphaUv = vec2(uv.x, uv.y * 0.5);
    vec3 col = texture2D(map, rgbUv).rgb;
    float a = texture2D(map, alphaUv).r;
    return vec4(col, a);
  }

  void main() {
    if (uMix <= 0.001) {
      vec4 s = sampleStacked(uMapA, vUv);
      if (s.a < 0.025) discard;
      gl_FragColor = s;
      return;
    }

    // Smooth cubic ease
    float m = clamp(uMix, 0.0, 1.0);
    float ease = m < 0.5 ? 4.0 * m * m * m : 1.0 - pow(-2.0 * m + 2.0, 3.0) * 0.5;

    // Outgoing glides left/recedes slightly while rotating; incoming glides in from right cleanly
    float scaleA = mix(1.0, 1.14, ease);
    vec2 uvA = (vUv - 0.5) * scaleA + 0.5 + vec2(ease * 0.16 * uDir, ease * 0.025);

    float scaleB = mix(1.14, 1.0, ease);
    vec2 uvB = (vUv - 0.5) * scaleB + 0.5 - vec2((1.0 - ease) * 0.16 * uDir, (1.0 - ease) * 0.025);

    vec4 aSample = sampleStacked(uMapA, uvA);
    vec4 bSample = sampleStacked(uMapB, uvB);

    float wA = aSample.a * (1.0 - ease);
    float wB = bSample.a * ease;
    float outA = wA + wB;

    if (outA < 0.025) discard;
    vec3 outCol = (aSample.rgb * wA + bSample.rgb * wB) / max(outA, 0.001);
    gl_FragColor = vec4(outCol, outA);
  }
`;

/**
 * Single-Context Hardware 60fps Stacked-Alpha MP4 Photographic 360° Player.
 * Supports:
 * - Single-`src` mode ("auto" continuous spin or "scroll" progress scrub)
 * - Seamless multi-cup `playlist` carousel mode with dual prebuffered `<video>` textures
 *   and GPU Spin-Glide Morph transitions right after each full 360° rotation.
 */
export default function AlphaVideo360Player({
  src = '/assets/videos/kofee-360-alpha.mp4',
  poster = '/assets/collection/cup-kofee.png',
  playlist = null,
  activeIndex = 0,
  onCycleComplete = null,
  onSpinProgress = null,
  mode = 'auto',
  playbackRate = 1.0,
  scrollProgressRef = null,
  scrollTurns = 2.5,
  className = '',
  alt = '360 rotating photographic coffee cup',
  onCupClick = null,
}) {
  const hostRef = useRef(null);
  const [firstReady, setFirstReady] = useState(false);

  // Store latest callbacks/props in refs so WebGL context lives persistently with ZERO teardown churn
  const propsRef = useRef({
    src,
    playlist,
    activeIndex,
    onCycleComplete,
    onSpinProgress,
    mode,
    playbackRate,
    scrollProgressRef,
    scrollTurns,
    onCupClick,
  });
  propsRef.current = {
    src,
    playlist,
    activeIndex,
    onCycleComplete,
    onSpinProgress,
    mode,
    playbackRate,
    scrollProgressRef,
    scrollTurns,
    onCupClick,
  };

  const ctrlRef = useRef(null);
  const dragRef = useRef({
    dragging: false,
    startX: 0,
    moved: 0,
    manualOffset: 0,
  });

  // Persistent single-WebGL dual-buffer setup
  useEffect(() => {
    const wrap = hostRef.current;
    if (!wrap) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const width = wrap.clientWidth || 360;
    const height = wrap.clientHeight || 560;

    const createSlotVideo = () => {
      const v = document.createElement('video');
      v.muted = true;
      v.defaultMuted = true;
      v.loop = !playlist || playlist.length <= 1;
      v.autoplay = true;
      v.playsInline = true;
      v.preload = 'auto';
      v.setAttribute('muted', '');
      v.setAttribute('autoplay', '');
      v.setAttribute('playsinline', '');
      return v;
    };

    const vids = [createSlotVideo(), createSlotVideo()];
    const loadedSrc = ['', ''];
    const readyFlags = [false, false];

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
    wrap.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const cam = new THREE.Camera();

    const makeTex = (v) => {
      const t = new THREE.VideoTexture(v);
      t.minFilter = THREE.LinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.colorSpace = THREE.SRGBColorSpace;
      t.generateMipmaps = false;
      return t;
    };
    const texs = [makeTex(vids[0]), makeTex(vids[1])];

    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        uMapA: { value: texs[0] },
        uMapB: { value: texs[1] },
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
      activeSlot: 0,
      targetIdx: propsRef.current.playlist ? propsRef.current.activeIndex : 0,
      cycleTriggered: false,
      morphing: false,
      morphStart: 0,
      morphDur: 640,
      pendingSlot: -1,
      lastTimePos: 0,
    };

    const getSourceAt = (idx) => {
      const list = propsRef.current.playlist;
      if (list && list.length > 0) {
        return list[((idx % list.length) + list.length) % list.length].videoSrc;
      }
      return propsRef.current.src;
    };

    const bindSlotSource = (slot, url, autoStart = false) => {
      if (loadedSrc[slot] === url) {
        if (autoStart && readyFlags[slot] && propsRef.current.mode === 'auto' && !reduced) {
          vids[slot].currentTime = 0;
          vids[slot].playbackRate = propsRef.current.playbackRate;
          vids[slot].play().catch(() => {});
        }
        return;
      }
      loadedSrc[slot] = url;
      readyFlags[slot] = false;
      const v = vids[slot];
      v.pause();
      v.loop = !propsRef.current.playlist || propsRef.current.playlist.length <= 1;
      v.playbackRate = propsRef.current.playbackRate;
      v.src = url;
      v.load();
    };

    const preloadNextFor = (curIdx) => {
      const list = propsRef.current.playlist;
      if (!list || list.length <= 1) return;
      const nextIdx = (curIdx + 1) % list.length;
      const otherSlot = 1 - state.activeSlot;
      if (!state.morphing && state.pendingSlot !== otherSlot) {
        bindSlotSource(otherSlot, getSourceAt(nextIdx), false);
      }
    };

    const onSlotReady = (slot) => {
      readyFlags[slot] = true;
      if (slot === state.activeSlot) {
        setFirstReady(true);
        vids[slot].playbackRate = propsRef.current.playbackRate;
        if (propsRef.current.mode === 'auto' && !reduced) {
          vids[slot].play().catch(() => {});
        }
        preloadNextFor(state.targetIdx);
        renderer.render(scene, cam);
      } else if (state.pendingSlot === slot && !state.morphing) {
        // Incoming video finished buffering -> trigger Spin-Glide Morph!
        state.morphing = true;
        state.morphStart = performance.now();
        vids[slot].currentTime = 0;
        vids[slot].playbackRate = propsRef.current.playbackRate;
        if (propsRef.current.mode === 'auto' && !reduced) {
          vids[slot].play().catch(() => {});
        }
      }
    };

    vids[0].addEventListener('loadeddata', () => onSlotReady(0));
    vids[0].addEventListener('canplay', () => onSlotReady(0));
    vids[1].addEventListener('loadeddata', () => onSlotReady(1));
    vids[1].addEventListener('canplay', () => onSlotReady(1));

    ctrlRef.current = {
      vids,
      state,
      readyFlags,
      switchTo(nextIdx, dir = 1) {
        const targetUrl = getSourceAt(nextIdx);
        const curSlot = state.activeSlot;
        const otherSlot = 1 - curSlot;
        state.targetIdx = nextIdx;
        state.cycleTriggered = false;
        state.lastTimePos = 0;
        mat.uniforms.uDir.value = dir >= 0 ? 1.0 : -1.0;

        if (loadedSrc[curSlot] === targetUrl && !state.morphing) return;

        mat.uniforms.uMapA.value = texs[curSlot];
        mat.uniforms.uMapB.value = texs[otherSlot];
        state.pendingSlot = otherSlot;
        bindSlotSource(otherSlot, targetUrl, false);

        if (readyFlags[otherSlot]) {
          state.morphing = true;
          state.morphStart = performance.now();
          vids[otherSlot].currentTime = 0;
          vids[otherSlot].playbackRate = propsRef.current.playbackRate;
          if (propsRef.current.mode === 'auto' && !reduced) {
            vids[otherSlot].play().catch(() => {});
          }
        }
      },
    };

    // Load initial active slot
    bindSlotSource(0, getSourceAt(state.targetIdx), true);

    let isVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        const activeV = vids[state.activeSlot];
        if (propsRef.current.mode === 'auto' && !reduced && readyFlags[state.activeSlot]) {
          if (isVisible && !dragRef.current.dragging) {
            activeV.play().catch(() => {});
          } else {
            activeV.pause();
          }
        }
      },
      { rootMargin: '180px' }
    );
    io.observe(wrap);

    const ro = new ResizeObserver(() => {
      if (!wrap) return;
      renderer.setSize(wrap.clientWidth || 360, wrap.clientHeight || 560);
    });
    ro.observe(wrap);

    let rafId = 0;
    let lastNow = performance.now();
    let playRetryAt = 0;

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const p = propsRef.current;
      const curSlot = state.activeSlot;
      const activeV = vids[curSlot];

      if (isVisible && readyFlags[curSlot] && activeV.duration > 0) {
        if (p.mode === 'scroll' && !dragRef.current.dragging) {
          const sp = p.scrollProgressRef?.current ?? 0;
          const phase = ((sp * p.scrollTurns + dragRef.current.manualOffset) % 1 + 1) % 1;
          const targetT = phase * activeV.duration;
          if (Math.abs(activeV.currentTime - targetT) > 0.01 && !activeV.seeking) {
            activeV.currentTime = targetT;
          }
        } else if (p.mode === 'auto' && !dragRef.current.dragging && !reduced) {
          const hasPlaylist = p.playlist && p.playlist.length > 1;
          if (hasPlaylist) {
            if (activeV.paused && !activeV.ended) {
              if (now > playRetryAt) {
                playRetryAt = now + 900;
                activeV.play().catch(() => {});
              }
              if (!activeV.seeking) {
                activeV.currentTime = Math.min(activeV.duration, activeV.currentTime + dt * p.playbackRate);
              }
            } else if (Math.abs(activeV.playbackRate - p.playbackRate) > 0.01) {
              activeV.playbackRate = p.playbackRate;
            }

            const progress = Math.min(1, activeV.currentTime / activeV.duration);
            if (!state.morphing) {
              p.onSpinProgress?.(progress);
            }

            // Detect 1 full 360° completion -> smoothly handoff to next cup!
            if (
              !state.cycleTriggered &&
              !state.morphing &&
              (activeV.ended || activeV.currentTime >= activeV.duration - 0.045)
            ) {
              state.cycleTriggered = true;
              p.onCycleComplete?.();
            }
          } else {
            if (activeV.paused) {
              if (now > playRetryAt) {
                playRetryAt = now + 900;
                activeV.play().catch(() => {});
              }
              if (!activeV.seeking) {
                activeV.currentTime = (activeV.currentTime + dt * p.playbackRate) % activeV.duration;
              }
            } else if (Math.abs(activeV.playbackRate - p.playbackRate) > 0.01) {
              activeV.playbackRate = p.playbackRate;
            }
          }
        }

        // Advance GPU Spin-Glide Morph shader transition
        if (state.morphing) {
          const m = Math.min(1, (now - state.morphStart) / state.morphDur);
          mat.uniforms.uMix.value = m;
          if (m >= 1) {
            const oldSlot = state.activeSlot;
            const newSlot = 1 - oldSlot;
            state.activeSlot = newSlot;
            state.morphing = false;
            state.pendingSlot = -1;
            mat.uniforms.uMapA.value = texs[newSlot];
            mat.uniforms.uMix.value = 0.0;
            vids[oldSlot].pause();
            preloadNextFor(state.targetIdx);
          }
        }

        renderer.render(scene, cam);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      vids.forEach((v) => {
        v.pause();
        v.removeAttribute('src');
        v.load();
      });
      texs.forEach((t) => t.dispose());
      quad.geometry.dispose();
      mat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === wrap) {
        wrap.removeChild(renderer.domElement);
      }
      ctrlRef.current = null;
    };
    // Persistent context initialized once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Trigger smooth GPU Spin-Glide Morph whenever activeIndex or single-mode src changes
  const prevIdxRef = useRef(activeIndex);
  useEffect(() => {
    const ctrl = ctrlRef.current;
    if (!ctrl) return;
    if (playlist && playlist.length > 0) {
      const prev = prevIdxRef.current;
      const len = playlist.length;
      const forwardDist = (activeIndex - prev + len) % len;
      const dir = forwardDist <= len / 2 ? 1 : -1;
      prevIdxRef.current = activeIndex;
      ctrl.switchTo(activeIndex, dir);
    } else {
      ctrl.switchTo(0, 1);
    }
  }, [activeIndex, src, playlist]);

  const handlePointerDown = (e) => {
    const d = dragRef.current;
    d.dragging = true;
    d.startX = e.clientX;
    d.moved = 0;
    const ctrl = ctrlRef.current;
    if (mode === 'auto' && ctrl) {
      ctrl.vids[ctrl.state.activeSlot]?.pause();
    }
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e) => {
    const d = dragRef.current;
    const ctrl = ctrlRef.current;
    if (!d.dragging || !ctrl) return;
    const activeV = ctrl.vids[ctrl.state.activeSlot];
    if (!activeV || !(activeV.duration > 0)) return;

    const dx = e.clientX - d.startX;
    d.moved += Math.abs(dx);
    d.startX = e.clientX;

    const deltaPhase = dx / 240;
    if (mode === 'scroll') {
      d.manualOffset += deltaPhase;
      const sp = scrollProgressRef?.current ?? 0;
      const phase = ((sp * scrollTurns + d.manualOffset) % 1 + 1) % 1;
      activeV.currentTime = phase * activeV.duration;
    } else {
      const dur = activeV.duration;
      activeV.currentTime = ((activeV.currentTime + deltaPhase * dur) % dur + dur) % dur;
    }
  };

  const handlePointerUp = (e) => {
    const d = dragRef.current;
    const wasClick = d.dragging && d.moved < 8;
    d.dragging = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    const ctrl = ctrlRef.current;
    if (mode === 'auto' && ctrl) {
      ctrl.vids[ctrl.state.activeSlot]?.play().catch(() => {});
    }
    if (wasClick && onCupClick) onCupClick();
  };

  return (
    <div
      ref={hostRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={() => {
        if (dragRef.current.dragging) {
          dragRef.current.dragging = false;
          const ctrl = ctrlRef.current;
          if (mode === 'auto' && ctrl) {
            ctrl.vids[ctrl.state.activeSlot]?.play().catch(() => {});
          }
        }
      }}
      role="img"
      aria-label={alt}
      className={`relative select-none cursor-grab active:cursor-grabbing ${className}`}
    >
      {!firstReady && (
        <img
          src={poster}
          alt=""
          className="pointer-events-none absolute inset-0 w-full h-full object-contain"
        />
      )}
    </div>
  );
}
