import { useState, useEffect } from 'react';
import { Utensils } from 'lucide-react';
import { CARD_TONES, type CardTone } from '../types/recipe';
import { resolveRecipeImage } from '../data/starterRecipes';

interface RecipePhotoProps {
  title: string;
  category?: string;
  photoKey: string;
  photoUrl: string;
  cardTone: CardTone;
  className?: string;
  aspectClassName?: string;
  priority?: boolean;
}

export function RecipePhoto({
  title,
  category,
  photoKey,
  photoUrl,
  cardTone,
  className = '',
  aspectClassName = 'aspect-[4/3]',
  priority = false,
}: RecipePhotoProps) {
  const src = resolveRecipeImage(photoKey, photoUrl);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const toneConfig = CARD_TONES.find((t) => t.id === cardTone) ?? CARD_TONES[0];

  if (!src || failed) {
    return (
      <div
        className={`relative overflow-hidden ${aspectClassName} ${toneConfig.bg} ${toneConfig.text} flex flex-col items-center justify-center p-6 text-center select-none ${className}`}
      >
        <div
          className="absolute inset-0 opacity-35 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.65), transparent 55%), radial-gradient(circle at 80% 85%, rgba(140,78,46,0.12), transparent 55%)',
          }}
        />
        <div className="relative z-10 flex flex-col items-center max-w-[85%]">
          <Utensils className="w-5 h-5 opacity-45 mb-2.5" strokeWidth={1.6} />
          {category && (
            <span className="text-[11px] font-medium tracking-wide opacity-65 mb-1">
              {category}
            </span>
          )}
          <span className="font-display text-lg leading-snug font-medium line-clamp-2 text-balance">
            {title || 'Untitled Recipe'}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${aspectClassName} ${toneConfig.bg} ${className}`}>
      <img
        src={src}
        alt={title}
        loading={priority ? 'eager' : 'lazy'}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
}
