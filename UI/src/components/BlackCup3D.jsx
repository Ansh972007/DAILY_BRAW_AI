import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Photorealistic Retina Three.js PBR 3D Black Takeaway Coffee Cup.
 * Uses the user's actual unwrapped matte-black artwork + white bottom collar + stepped sip lid.
 * Supports 360° user pointer drag, hover parallax, auto-spin, and scroll-linked rotation.
 */
export default function BlackCup3D({
  className = '',
  interactive = true,
  autoSpinSpeed = 0.52,
  scrollRotationRef = null,
  showBeansOrbital = true,
  onCupClick = null,
}) {
  const mountRef = useRef(null);
  const dragStateRef = useRef({
    dragging: false,
    startX: 0,
    startY: 0,
    moved: 0,
    manualRotY: 0,
    manualRotX: 0.14,
    hoverOffsetX: 0,
    hoverOffsetY: 0,
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 420;
    const height = container.clientHeight || 520;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 50);
    camera.position.set(0, 0.25, 6.2);
    camera.lookAt(0, 0.05, 0);

    // Studio 3-point + soft hemisphere studio lighting for crisp glossy lid & rim separation
    const hemi = new THREE.HemisphereLight('#fff2df', '#120806', 1.35);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff8f0', 3.1);
    keyLight.position.set(3.4, 4.8, 5.5);
    scene.add(keyLight);

    const rimCrimson = new THREE.DirectionalLight('#DF020B', 4.0);
    rimCrimson.position.set(-4.8, 1.8, -2.5);
    scene.add(rimCrimson);

    const rimGold = new THREE.DirectionalLight('#E6B84D', 3.4);
    rimGold.position.set(4.5, -1.2, -2.2);
    scene.add(rimGold);

    const topFill = new THREE.DirectionalLight('#ffffff', 1.55);
    topFill.position.set(0, 6.2, 2.4);
    scene.add(topFill);

    // Root Cup Pivot
    const cupGroup = new THREE.Group();
    scene.add(cupGroup);

    // Load 2K Unwrapped Matte Sleeve Texture extracted from cutout-1.png
    const texLoader = new THREE.TextureLoader();
    const sleeveTex = texLoader.load('/assets/textures/black-cup-sleeve.png');
    sleeveTex.colorSpace = THREE.SRGBColorSpace;
    sleeveTex.anisotropy = 8;

    // Micro paper fiber bump canvas
    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = 256;
    bumpCanvas.height = 256;
    const bCtx = bumpCanvas.getContext('2d');
    const bImg = bCtx.createImageData(256, 256);
    for (let i = 0; i < bImg.data.length; i += 4) {
      const v = 120 + Math.floor(Math.random() * 28);
      bImg.data[i] = v;
      bImg.data[i + 1] = v;
      bImg.data[i + 2] = v;
      bImg.data[i + 3] = 255;
    }
    bCtx.putImageData(bImg, 0, 0);
    const paperBump = new THREE.CanvasTexture(bumpCanvas);
    paperBump.wrapS = THREE.RepeatWrapping;
    paperBump.wrapT = THREE.RepeatWrapping;
    paperBump.repeat.set(6, 4);

    // 1. Matte Black Tapered Sleeve (Open-ended cylinder centered around y = -0.04)
    const sleeveGeo = new THREE.CylinderGeometry(0.985, 0.705, 2.18, 96, 1, false);
    const sleeveMat = new THREE.MeshStandardMaterial({
      map: sleeveTex,
      bumpMap: paperBump,
      bumpScale: 0.004,
      roughness: 0.62,
      metalness: 0.06,
    });
    const sleeveMesh = new THREE.Mesh(sleeveGeo, sleeveMat);
    sleeveMesh.position.y = -0.02;
    // Rotate sleeve UV so front print ("Don't EVER FORGET...") faces Z+ camera
    sleeveMesh.rotation.y = -Math.PI * 0.5;
    cupGroup.add(sleeveMesh);

    // 2. Signature White Paper Bottom Sleeve / Collar (y = -1.11 .. -1.32)
    const collarGeo = new THREE.CylinderGeometry(0.714, 0.678, 0.24, 96);
    const collarMat = new THREE.MeshStandardMaterial({
      color: '#f3f2ed',
      roughness: 0.65,
      metalness: 0.05,
      bumpMap: paperBump,
      bumpScale: 0.003,
    });
    const collarMesh = new THREE.Mesh(collarGeo, collarMat);
    collarMesh.position.y = -1.20;
    cupGroup.add(collarMesh);

    // Subtle dark recessed floor cap inside bottom collar
    const baseCapGeo = new THREE.CircleGeometry(0.676, 64);
    const baseCapMat = new THREE.MeshStandardMaterial({ color: '#1a1a1c', roughness: 0.9 });
    const baseCap = new THREE.Mesh(baseCapGeo, baseCapMat);
    baseCap.rotation.x = Math.PI / 2;
    baseCap.position.y = -1.321;
    cupGroup.add(baseCap);

    // 3. Sculpted Clearcoat Stepped Matte-Black Sip Lid (Physical Polymer Speculars)
    const lidPoints = [
      new THREE.Vector2(0.0, 1.38),
      new THREE.Vector2(0.62, 1.38),
      new THREE.Vector2(0.76, 1.36),
      new THREE.Vector2(0.84, 1.31),
      new THREE.Vector2(0.86, 1.24),
      new THREE.Vector2(0.97, 1.18),
      new THREE.Vector2(1.055, 1.11),
      new THREE.Vector2(1.06, 1.045),
      new THREE.Vector2(0.99, 1.03),
      new THREE.Vector2(0.96, 1.06),
      new THREE.Vector2(0.0, 1.06),
    ];
    const lidGeo = new THREE.LatheGeometry(lidPoints, 96);
    const lidMat = new THREE.MeshPhysicalMaterial({
      color: '#17181f',
      roughness: 0.22,
      metalness: 0.24,
      clearcoat: 0.88,
      clearcoatRoughness: 0.14,
    });
    const lidMesh = new THREE.Mesh(lidGeo, lidMat);
    cupGroup.add(lidMesh);

    // Raised ergonomic sip spout & micro drink aperture on front-top rim
    const spoutGeo = new THREE.CylinderGeometry(0.14, 0.20, 0.13, 32);
    const spoutMesh = new THREE.Mesh(spoutGeo, lidMat);
    spoutMesh.position.set(0, 1.39, 0.62);
    spoutMesh.rotation.x = 0.14;
    cupGroup.add(spoutMesh);

    const slotGeo = new THREE.BoxGeometry(0.12, 0.04, 0.06);
    const slotMat = new THREE.MeshStandardMaterial({ color: '#040405', roughness: 0.95 });
    const slotMesh = new THREE.Mesh(slotGeo, slotMat);
    slotMesh.position.set(0, 1.455, 0.64);
    cupGroup.add(slotMesh);

    // Subtle crisp collar ring shadow line at lid seam
    const rimRingGeo = new THREE.TorusGeometry(0.985, 0.012, 16, 96);
    const rimRing = new THREE.Mesh(rimRingGeo, lidMat);
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 1.05;
    cupGroup.add(rimRing);

    // 4. Soft studio aroma halo dust motes (zero synthetic geometric blocks/spheres)
    const dustCount = showBeansOrbital ? 28 : 0;
    const dustPos = new Float32Array(Math.max(1, dustCount) * 3);
    for (let i = 0; i < dustCount; i++) {
      const ang = (i / dustCount) * Math.PI * 2;
      const rad = 1.45 + (i % 3) * 0.28;
      dustPos[i * 3] = Math.cos(ang) * rad;
      dustPos[i * 3 + 1] = -0.8 + ((i * 0.21) % 2.1);
      dustPos[i * 3 + 2] = Math.sin(ang) * rad;
    }
    const dustCanvas = document.createElement('canvas');
    dustCanvas.width = 48;
    dustCanvas.height = 48;
    const dCtx = dustCanvas.getContext('2d');
    const dGrad = dCtx.createRadialGradient(24, 24, 0, 24, 24, 24);
    dGrad.addColorStop(0, 'rgba(255, 224, 155, 0.9)');
    dGrad.addColorStop(0.4, 'rgba(230, 184, 77, 0.25)');
    dGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    dCtx.fillStyle = dGrad;
    dCtx.fillRect(0, 0, 48, 48);
    const dustTex = new THREE.CanvasTexture(dustCanvas);
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      size: 0.16,
      map: dustTex,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const aromaHalo = new THREE.Points(dustGeo, dustMat);
    if (showBeansOrbital) scene.add(aromaHalo);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 420;
      const h = container.clientHeight || 520;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    // Pause 3D WebGL render when offscreen so simultaneous cups stay silky 60/120fps
    let isVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: '160px' }
    );
    io.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      if (isVisible) {
        const elapsed = clock.getElapsedTime();
        const dt = Math.min(0.05, clock.getDelta() || 0.016);
        const ds = dragStateRef.current;

        if (!reduced && !ds.dragging && autoSpinSpeed !== 0) {
          ds.manualRotY += dt * autoSpinSpeed;
        }

        const scrollRot = scrollRotationRef?.current ?? 0;
        const targetRotY = ds.manualRotY + scrollRot + ds.hoverOffsetX * 0.42;
        const targetRotX = ds.manualRotX + ds.hoverOffsetY * 0.24;

        cupGroup.rotation.y += (targetRotY - cupGroup.rotation.y) * 0.11;
        cupGroup.rotation.x += (targetRotX - cupGroup.rotation.x) * 0.11;
        if (!reduced) {
          cupGroup.position.y = Math.sin(elapsed * 1.6) * 0.055;
          if (showBeansOrbital) {
            aromaHalo.rotation.y = elapsed * 0.24 + scrollRot * 0.4;
            aromaHalo.position.y = Math.sin(elapsed * 0.9) * 0.06;
          }
        }

        renderer.render(scene, camera);
      }
      rafId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      sleeveTex.dispose();
      paperBump.dispose();
      sleeveGeo.dispose();
      sleeveMat.dispose();
      collarGeo.dispose();
      collarMat.dispose();
      baseCapGeo.dispose();
      baseCapMat.dispose();
      lidGeo.dispose();
      lidMat.dispose();
      spoutGeo.dispose();
      slotGeo.dispose();
      slotMat.dispose();
      rimRingGeo.dispose();
      dustTex.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [autoSpinSpeed, showBeansOrbital, scrollRotationRef]);

  const onPointerDown = (e) => {
    if (!interactive) return;
    const ds = dragStateRef.current;
    ds.dragging = true;
    ds.startX = e.clientX;
    ds.startY = e.clientY;
    ds.moved = 0;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ds = dragStateRef.current;
    ds.hoverOffsetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    ds.hoverOffsetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

    if (interactive && ds.dragging) {
      const dx = e.clientX - ds.startX;
      const dy = e.clientY - ds.startY;
      ds.moved += Math.abs(dx) + Math.abs(dy);
      ds.manualRotY += dx * 0.012;
      ds.manualRotX = Math.max(-0.4, Math.min(0.55, ds.manualRotX + dy * 0.006));
      ds.startX = e.clientX;
      ds.startY = e.clientY;
    }
  };

  const onPointerUp = (e) => {
    const ds = dragStateRef.current;
    const wasClick = ds.dragging && ds.moved < 8;
    ds.dragging = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    if (wasClick && onCupClick) onCupClick();
  };

  return (
    <div
      ref={mountRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={() => {
        dragStateRef.current.dragging = false;
        dragStateRef.current.hoverOffsetX = 0;
        dragStateRef.current.hoverOffsetY = 0;
      }}
      className={`select-none ${interactive ? 'cursor-grab active:cursor-grabbing' : ''} ${className}`}
      role={interactive ? 'img' : undefined}
      aria-label="Interactive 3D matte-black Coffee Rise cup"
    />
  );
}
