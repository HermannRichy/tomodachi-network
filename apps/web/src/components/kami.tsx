// Kami-sama en calques : ombre fixe, corps qui rebondit, clignement, auréole qui flotte.
/* eslint-disable @next/next/no-img-element -- couches superposées et animées, déjà optimisées en WebP */
import { kamiLayers, kamiMoodLabel, type KamiMood } from '@tomodachi/design-tokens';

export function KamiImage({
  size,
  mood = 'base',
  alt = '',
  animated = true,
  className,
}: {
  size: number;
  mood?: KamiMood;
  alt?: string;
  animated?: boolean;
  className?: string;
}) {
  const l = kamiLayers(mood);
  const layer = 'absolute inset-0 h-full w-full select-none';
  return (
    <span
      role={alt ? 'img' : undefined}
      aria-label={alt ? alt || kamiMoodLabel[mood] : undefined}
      aria-hidden={alt ? undefined : true}
      className={['relative inline-block shrink-0', animated ? '' : 'kami-still', className].filter(Boolean).join(' ')}
      style={{ width: size, height: size }}
    >
      <img src={`/kami/${l.shadow}`} alt="" draggable={false} className={layer} />
      <span className={`${layer} kami-body`}>
        <img src={`/kami/${l.body}`} alt="" draggable={false} className={layer} />
        {l.blink ? <img src={`/kami/${l.blink}`} alt="" draggable={false} className={`${layer} kami-blink`} /> : null}
      </span>
      <img src={`/kami/${l.halo}`} alt="" draggable={false} className={`${layer} kami-halo`} />
    </span>
  );
}
