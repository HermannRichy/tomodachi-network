// Kami-sama en calques : ombre fixe, corps qui rebondit, clignement, auréole qui flotte.
import { kamiLayers, motion, type KamiMood } from '@tomodachi/design-tokens';
import { Image, View, type ImageSourcePropType } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

// Metro a besoin de require() statiques.
const FILES: Record<string, ImageSourcePropType> = {
  'shadow.webp': require('../../assets/images/kami/shadow.webp'),
  'halo.webp': require('../../assets/images/kami/halo.webp'),
  'halo-dodo.webp': require('../../assets/images/kami/halo-dodo.webp'),
  'body-base.webp': require('../../assets/images/kami/body-base.webp'),
  'body-joie.webp': require('../../assets/images/kami/body-joie.webp'),
  'body-clin.webp': require('../../assets/images/kami/body-clin.webp'),
  'body-question.webp': require('../../assets/images/kami/body-question.webp'),
  'body-surpris.webp': require('../../assets/images/kami/body-surpris.webp'),
  'body-agace.webp': require('../../assets/images/kami/body-agace.webp'),
  'body-dodo.webp': require('../../assets/images/kami/body-dodo.webp'),
  'body-cligne.webp': require('../../assets/images/kami/body-cligne.webp'),
};

export function KamiArt({ size, mood = 'base', animated = true }: { size: number; mood?: KamiMood; animated?: boolean }) {
  const reduced = useReducedMotion();
  const live = animated && !reduced;
  const l = kamiLayers(mood);
  const fill = { position: 'absolute' as const, top: 0, left: 0, width: size, height: size };
  const loop = (duration: number, timing: 'ease-in-out' | 'linear' = 'ease-in-out') => ({
    animationDuration: duration,
    animationIterationCount: 'infinite' as const,
    animationTimingFunction: timing,
  });
  return (
    <View style={{ width: size, height: size }}>
      <Image source={FILES[l.shadow]} style={fill} />
      <Animated.View
        style={[
          fill,
          { transformOrigin: '50% 80%' },
          live && {
            animationName: {
              '0%': { transform: [{ translateY: 0 }, { scaleX: 1 }, { scaleY: 1 }] },
              '40%': { transform: [{ translateY: -size * 0.03 }, { scaleX: 0.98 }, { scaleY: 1.03 }] },
              '60%': { transform: [{ translateY: 0 }, { scaleX: 1.03 }, { scaleY: 0.97 }] },
              '100%': { transform: [{ translateY: 0 }, { scaleX: 1 }, { scaleY: 1 }] },
            },
            ...loop(motion.kamiBounce),
          },
        ]}
      >
        <Image source={FILES[l.body]} style={fill} />
        {l.blink ? (
          <Animated.View
            style={[
              fill,
              { opacity: 0 },
              live && {
                animationName: {
                  '0%': { opacity: 0 },
                  '92%': { opacity: 0 },
                  '93%': { opacity: 1 },
                  '97%': { opacity: 1 },
                  '98%': { opacity: 0 },
                  '100%': { opacity: 0 },
                },
                ...loop(motion.kamiBlink, 'linear'),
              },
            ]}
          >
            <Image source={FILES[l.blink]} style={fill} />
          </Animated.View>
        ) : null}
      </Animated.View>
      <Animated.View
        style={[
          fill,
          live && {
            animationName: {
              '0%': { transform: [{ translateY: 0 }] },
              '50%': { transform: [{ translateY: -size * 0.04 }] },
              '100%': { transform: [{ translateY: 0 }] },
            },
            ...loop(motion.kamiFloat),
          },
        ]}
      >
        <Image source={FILES[l.halo]} style={fill} />
      </Animated.View>
    </View>
  );
}
