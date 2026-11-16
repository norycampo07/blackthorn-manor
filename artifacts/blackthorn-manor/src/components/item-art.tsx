import { useEffect, useState } from 'react';
import { KeyRound } from 'lucide-react';
import { artForItem, iconForItem } from '@/game/artwork';
import { getItem } from '@/game/engine';

export function ItemArt({ id, className = '', variant = 'illustration' }: {
  id: string;
  className?: string;
  variant?: 'illustration' | 'icon';
}) {
  const [failed, setFailed] = useState(false);
  const [iconFallback, setIconFallback] = useState(false);
  const illustrationSrc = artForItem(id);
  const src = variant === 'icon' && !iconFallback ? iconForItem(id) : illustrationSrc;
  useEffect(() => {
    setFailed(false);
    setIconFallback(false);
  }, [id, variant]);
  const handleError = () => {
    if (variant === 'icon' && src !== illustrationSrc) setIconFallback(true);
    else setFailed(true);
  };
  return src && !failed
    ? <img className={className} src={src} onError={handleError} alt={getItem(id)?.name ?? id.replaceAll('-', ' ')} />
    : <span className={`item-art-placeholder ${className}`} aria-label="Item illustration unavailable"><KeyRound /></span>;
}
