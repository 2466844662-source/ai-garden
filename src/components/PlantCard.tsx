'use client';

import type { IdentifiedPlant, PlantRecommendation } from '@/types';

interface PlantCardProps {
  plant: IdentifiedPlant | PlantRecommendation['plant'];
  showScore?: boolean;
  selected?: boolean;
  onToggle?: () => void;
  type?: 'identification' | 'recommendation';
}

export default function PlantCard({
  plant,
  showScore = true,
  selected,
  onToggle,
  type = 'identification',
}: PlantCardProps) {
  const score = 'score' in plant ? plant.score : undefined;
  const commonName = plant.commonName;
  const chineseName = 'chineseName' in plant ? plant.chineseName : undefined;
  const scientificName = plant.scientificName;

  return (
    <div
      className={`
        relative flex items-start gap-4 p-4 rounded-xl border transition-all duration-200
        ${
          selected
            ? 'border-garden-500 bg-garden-50 ring-1 ring-garden-500'
            : selected === false
            ? 'border-gray-200 bg-white opacity-60'
            : 'border-gray-200 bg-white hover:shadow-md'
        }
      `}
    >
      {/* Plant image placeholder */}
      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg bg-gradient-to-br from-garden-100 to-emerald-100 flex-shrink-0 flex items-center justify-center overflow-hidden">
        {plant.imageUrl ? (
          <img
            src={plant.imageUrl}
            alt={commonName}
            className="w-full h-full object-cover"
          />
        ) : (
          <svg className="w-8 h-8 text-garden-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M12 2v10m0 0c-4 0-7 3-7 7h14c0-4-3-7-7-7z" />
            <path d="M8 12c0-4 4-7 4-7s4 3 4 7" />
          </svg>
        )}
      </div>

      {/* Plant info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h4 className="font-semibold text-gray-900 truncate">
              {commonName}
            </h4>
            {chineseName && (
              <p className="text-sm text-gray-500">{chineseName}</p>
            )}
            <p className="text-xs text-gray-400 italic">{scientificName}</p>
          </div>
          {showScore && score !== undefined && (
            <span
              className={`
                flex-shrink-0 text-xs font-semibold px-2 py-1 rounded-full
                ${score >= 0.7 ? 'bg-green-100 text-green-700' : ''}
                ${score >= 0.4 && score < 0.7 ? 'bg-yellow-100 text-yellow-700' : ''}
                ${score < 0.4 ? 'bg-gray-100 text-gray-500' : ''}
              `}
            >
              {Math.round(score * 100)}%
            </span>
          )}
        </div>

        {type === 'recommendation' && 'careTips' in plant && plant.careTips && (
          <p className="text-xs text-gray-500 mt-1 line-clamp-2">
            {plant.careTips}
          </p>
        )}
      </div>

      {/* Selection checkbox */}
      {onToggle && selected !== undefined && (
        <button
          onClick={onToggle}
          className={`
            flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all
            ${
              selected
                ? 'bg-garden-500 border-garden-500 text-white'
                : 'border-gray-300 hover:border-garden-400'
            }
          `}
        >
          {selected && (
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
              <path d="M5 13l4 4L19 7" />
            </svg>
          )}
        </button>
      )}
    </div>
  );
}
