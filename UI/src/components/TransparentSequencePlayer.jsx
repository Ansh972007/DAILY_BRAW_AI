import { useEffect, useRef, useState } from 'react';

/**
 * Renders a pre-extracted transparent RGBA sprite sheet on a crisp GPU canvas.
 * Supports smooth autoplay looping AND interactive horizontal drag-scrubbing.
 */
export default function TransparentSequencePlayer({
  src,
  cols = 6,
  rows = 4,
  fps = 14,
  className = '',
  interactive = true,
  alt = 'Animated 3D coffee cup object',
}) {
  const canvasRef = useRef(null);
  const imgRef = useRef(null);
  const frameRef = useRef(0);
  const pausedRef = useRef(false);
  const dragXRef = useRef(null);
  const [loadSeq, setLoadSeq] = useState(0);

  const totalFrames = cols * rows;

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.src = src;
    const finish = () => {
      if (cancelled) return;
      imgRef.current = img;
      setLoadSeq((s) => s + 1);
    };
    if (img.complete && img.naturalWidth > 0) {
      finish();
    } else {
      img.onload = finish;
    }
    return () => {
      cancelled = true;
    };
  }, [src]);

  useEffect(() => {
    if (loadSeq === 0) return;
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext('2d');
    const cellW = img.width / cols;
    const cellH = img.height / rows;
    canvas.width = cellW * 2;
    canvas.height = cellH * 2;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let lastTime = performance.now();
    const interval = 1000 / fps;

    const drawFrame = (idx) => {
      const safeIdx = ((idx % totalFrames) + totalFrames) % totalFrames;
      const col = safeIdx % cols;
      const row = Math.floor(safeIdx / cols);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(
        img,
        col * cellW,
        row * cellH,
        cellW,
        cellH,
        0,
        0,
        canvas.width,
        canvas.height
      );
    };

    drawFrame(frameRef.current);

    const tick = (now) => {
      if (!reduced && !pausedRef.current && now - lastTime >= interval) {
        frameRef.current = (frameRef.current + 1) % totalFrames;
        drawFrame(frameRef.current);
        lastTime = now;
      }
      rafId = requestAnimationFrame(tick);
    };

    if (!reduced) {
      rafId = requestAnimationFrame(tick);
    }

    return () => cancelAnimationFrame(rafId);
  }, [loadSeq, cols, rows, fps, totalFrames]);

  const handlePointerDown = (e) => {
    if (!interactive) return;
    pausedRef.current = true;
    dragXRef.current = e.clientX;
  };

  const handlePointerMove = (e) => {
    if (!interactive || dragXRef.current === null || !imgRef.current || !canvasRef.current) return;
    const dx = e.clientX - dragXRef.current;
    if (Math.abs(dx) > 14) {
      const step = dx > 0 ? 1 : -1;
      frameRef.current = (frameRef.current + step + totalFrames) % totalFrames;
      dragXRef.current = e.clientX;

      const img = imgRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      const cellW = img.width / cols;
      const cellH = img.height / rows;
      const col = frameRef.current % cols;
      const row = Math.floor(frameRef.current / cols);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(
        img,
        col * cellW,
        row * cellH,
        cellW,
        cellH,
        0,
        0,
        canvas.width,
        canvas.height
      );
    }
  };

  const releaseDrag = () => {
    dragXRef.current = null;
    pausedRef.current = false;
  };

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={alt}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={releaseDrag}
      onPointerLeave={releaseDrag}
      className={`select-none ${interactive ? 'cursor-grab active:cursor-grabbing' : ''} ${className}`}
    />
  );
}
