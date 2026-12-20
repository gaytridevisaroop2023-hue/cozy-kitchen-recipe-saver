import { useState, useEffect } from 'react';
import { Utensils } from 'lucide-react';
import { CARD_TONES, type CardTone } from '../types/recipe';
import { resolveRecipeImage } from '../data/starterRecipes';
import { isUploadedPhotoKey, useUploadedPhoto } from '../lib/imageStore';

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
  const uploadedSrc = useUploadedPhoto(photoKey);
  const src =
    photoUrl && photoUrl.startsWith('https://')
      ? photoUrl
      : isUploadedPhotoKey(photoKey)
        ? uploadedSrc
        : resolveRecipeImage(photoKey, photoUrl);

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
          className="absolute inset-0 opacity-40 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.68), transparent 55%), radial-gradient(circle at 80% 85%, rgba(156,87,40,0.14), transparent 55%)',
          }}
        />
        <div className="relative z-10 flex flex-col items-center max-w-[85%]">
          <Utensils className="w-5 h-5 opacity-45 mb-2.5" strokeWidth={1.6} />
          {category && (
            <span className="font-display-soft text-xs opacity-70 mb-1">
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
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : 'low'}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.045]"
      />
    </div>
  );
}
