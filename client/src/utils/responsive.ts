import { useMemo } from 'react';
import { PixelRatio, useWindowDimensions } from 'react-native';

const BASE_WIDTH = 375;
const BASE_HEIGHT = 812;

export function useResponsive() {
  const { width, height } = useWindowDimensions();

  return useMemo(() => {
    const scaleW = width / BASE_WIDTH;
    const scaleH = height / BASE_HEIGHT;
    const scale = Math.min(Math.max(scaleW, 0.82), 1.35);

    const wp = (percentage: number) => (width * percentage) / 100;
    const hp = (percentage: number) => (height * percentage) / 100;
    const rs = (size: number) =>
      Math.round(PixelRatio.roundToNearestPixel(size * scale));
    const rf = (size: number) =>
      Math.round(PixelRatio.roundToNearestPixel(size * Math.min(scale, 1.25)));

    return {
      width,
      height,
      scaleW,
      scaleH,
      wp,
      hp,
      rs,
      rf,
      isSmallDevice: width < 360,
      isTablet: width >= 768,
    };
  }, [width, height]);
}
