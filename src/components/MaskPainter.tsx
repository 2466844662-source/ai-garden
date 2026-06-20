'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

type Point = { x: number; y: number };
type Selection = { points: Point[] };

export default function MaskPainter({
  image,
  onMaskChange,
  labels,
}: {
  image?: string | null;
  onMaskChange: (mask: string | null) => void;
  labels: {
    title: string;
    helper: string;
    clear: string;
    brush: string;
    ready: string;
  };
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const selectionsRef = useRef<Selection[]>([]);
  const activeSelectionRef = useRef<Selection | null>(null);
  const [hasMask, setHasMask] = useState(false);

  const drawSelection = (ctx: CanvasRenderingContext2D, selection: Selection, active = false) => {
    if (selection.points.length < 2) return;
    ctx.fillStyle = active ? 'rgba(125, 243, 207, 0.22)' : 'rgba(125, 243, 207, 0.34)';
    ctx.strokeStyle = active ? 'rgba(255, 255, 255, 0.92)' : 'rgba(125, 243, 207, 0.88)';
    ctx.lineWidth = active ? 2 : 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    selection.points.forEach((point, index) => {
      const x = point.x * ctx.canvas.width;
      const y = point.y * ctx.canvas.height;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    if (!active && selection.points.length >= 3) {
      ctx.closePath();
      ctx.fill();
    }
    ctx.stroke();
  };

  const redraw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    selectionsRef.current.forEach((selection) => drawSelection(ctx, selection));
    if (activeSelectionRef.current) drawSelection(ctx, activeSelectionRef.current, true);
  };

  const resizeCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(rect.width));
    canvas.height = Math.max(1, Math.round(rect.height));
    redraw();
  };

  useEffect(() => {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const exportMask = () => {
    const baseImage = imageRef.current;
    if (!baseImage || selectionsRef.current.length === 0) {
      onMaskChange(null);
      setHasMask(false);
      return;
    }
    const width = baseImage.naturalWidth || 1024;
    const height = baseImage.naturalHeight || 768;
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = width;
    maskCanvas.height = height;
    const ctx = maskCanvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = 'white';
    selectionsRef.current.forEach((selection) => {
      if (selection.points.length < 3) return;
      ctx.beginPath();
      selection.points.forEach((point, index) => {
        const x = point.x * width;
        const y = point.y * height;
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.fill();
    });
    onMaskChange(maskCanvas.toDataURL('image/png'));
    setHasMask(true);
  };

  const pointFromEvent = (event: React.PointerEvent<HTMLCanvasElement>): Point => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
    };
  };

  const startSelection = (event: React.PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    activeSelectionRef.current = {
      points: [pointFromEvent(event)],
    };
  };

  const moveSelection = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeSelectionRef.current) return;
    const nextPoint = pointFromEvent(event);
    const previousPoint = activeSelectionRef.current.points[activeSelectionRef.current.points.length - 1];
    const dx = nextPoint.x - previousPoint.x;
    const dy = nextPoint.y - previousPoint.y;
    if (Math.sqrt(dx * dx + dy * dy) < 0.006) return;
    activeSelectionRef.current.points.push(nextPoint);
    redraw();
  };

  const endSelection = () => {
    if (activeSelectionRef.current && activeSelectionRef.current.points.length > 2) {
      selectionsRef.current.push(activeSelectionRef.current);
    }
    activeSelectionRef.current = null;
    redraw();
    exportMask();
  };

  const clear = () => {
    selectionsRef.current = [];
    activeSelectionRef.current = null;
    setHasMask(false);
    onMaskChange(null);
    redraw();
  };

  if (!image) {
    const isZh = /[\u4e00-\u9fff]/.test(labels.title);
    return (
      <section className="editorial-card p-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-app-primary">{labels.title}</p>
            <p className="mt-1 text-sm leading-6 text-app-muted">{labels.helper}</p>
          </div>
          <span className="rounded-full border border-app-border/[0.10] bg-app-border/[0.04] px-3 py-1 text-xs font-semibold text-app-muted">
            {isZh ? '等待原图' : 'Photo needed'}
          </span>
        </div>
        <div className="flex aspect-[4/3] flex-col items-center justify-center rounded-2xl border border-dashed border-app-border/[0.18] bg-app-border/[0.04] p-6 text-center sm:aspect-[16/10]">
          <p className="text-base font-semibold text-app-text">
            {isZh ? '原图没有恢复，暂时不能圈选种植区域' : 'The original photo is missing, so the plantable area cannot be painted yet'}
          </p>
          <p className="mt-2 max-w-md text-sm leading-6 text-app-muted">
            {isZh
              ? '请重新上传花园照片。上传后这里会显示可圈选的原图，平面图也会继续按你的圈选区域生成。'
              : 'Re-upload the garden photo. This area will show the paintable original photo, and the plan map will use your painted area.'}
          </p>
          <Link href="/upload" className="btn-secondary mt-5 min-h-10 px-4 py-2 text-sm">
            {isZh ? '重新上传照片' : 'Re-upload photo'}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="editorial-card p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-app-primary">{labels.title}</p>
          <p className="mt-1 text-sm leading-6 text-app-muted">{labels.helper}</p>
        </div>
        <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${hasMask ? 'border-app-primary/25 bg-app-primary/[0.10] text-app-primary' : 'border-app-border/[0.10] bg-app-border/[0.04] text-app-muted'}`}>
          {hasMask ? labels.ready : labels.brush}
        </span>
      </div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-app-border/[0.10] bg-app-border/[0.08] sm:aspect-[16/10]">
        <Image
          ref={imageRef}
          src={image}
          alt="Mask painting base"
          fill
          unoptimized
          className="object-cover"
          onLoad={resizeCanvas}
        />
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full touch-none cursor-crosshair"
          onPointerDown={startSelection}
          onPointerMove={moveSelection}
          onPointerUp={endSelection}
          onPointerCancel={endSelection}
        />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-app-muted">
          {labels.brush}
        </p>
        <button type="button" onClick={clear} className="btn-secondary min-h-10 px-4 py-2 text-sm">
          {labels.clear}
        </button>
      </div>
    </section>
  );
}
