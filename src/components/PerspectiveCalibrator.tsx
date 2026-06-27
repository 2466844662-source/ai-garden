'use client';

import Image from 'next/image';
import type { PerspectiveCalibration, PlanPoint } from '@/types';

const labels = ['后左', '后右', '前右', '前左'];

export default function PerspectiveCalibrator({
  image,
  value,
  onChange,
}: {
  image?: string | null;
  value?: PerspectiveCalibration | null;
  onChange: (value: PerspectiveCalibration | null) => void;
}) {
  const points = value?.points || [];

  const addPoint = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!image) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const point: PlanPoint = {
      x: Math.min(100, Math.max(0, ((event.clientX - rect.left) / rect.width) * 100)),
      y: Math.min(100, Math.max(0, ((event.clientY - rect.top) / rect.height) * 100)),
    };
    const next = points.length >= 4 ? [point] : [...points, point];
    onChange({ points: next, source: 'manual', semantic: 'back-left-back-right-front-right-front-left' });
  };

  if (!image) return null;

  return (
    <section className="editorial-card p-5">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-app-primary">透视转俯视标定</p>
          <p className="mt-1 text-sm leading-6 text-app-muted">
            依次点击地面同一平面的后左、后右、前右、前左四个边界点。前边是靠近镜头的一边，后边是远离镜头的一边；斜拍照片也按真实地面前后点击。
          </p>
        </div>
        <span className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${points.length === 4 ? 'border-app-primary/25 bg-app-primary/[0.10] text-app-primary' : 'border-app-border/[0.10] bg-app-border/[0.04] text-app-muted'}`}>
          {points.length}/4
        </span>
      </div>
      <button type="button" onPointerDown={addPoint} className="relative block aspect-[4/3] w-full touch-none overflow-hidden rounded-2xl border border-app-border/[0.10] bg-app-border/[0.08] text-left sm:aspect-[16/10]">
        <Image src={image} alt="透视标定原图" fill unoptimized className="object-cover" />
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {points.length > 1 && <polyline points={points.map((point) => `${point.x},${point.y}`).join(' ')} fill={points.length === 4 ? 'rgba(35,120,70,.18)' : 'none'} stroke="white" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />}
          {points.length === 4 && <line x1={points[3].x} y1={points[3].y} x2={points[0].x} y2={points[0].y} stroke="white" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />}
          {points.map((point, index) => (
            <g key={`${point.x}-${point.y}-${index}`}>
              <circle cx={point.x} cy={point.y} r="3.1" fill="#18723d" stroke="white" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
              <text x={point.x} y={point.y + 1.15} textAnchor="middle" fill="white" fontSize="3.5" fontWeight="800">{index + 1}</text>
            </g>
          ))}
        </svg>
      </button>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-app-muted">下一点：{labels[Math.min(points.length, 3)]}{points.length === 4 ? '（已完成）' : ''}</p>
        <button type="button" onClick={() => onChange(null)} className="btn-secondary min-h-10 px-4 py-2 text-sm">重新标定</button>
      </div>
    </section>
  );
}
