import { PixelRatio } from 'react-native';

// Asks the Sanity image CDN for a resized, best-format copy instead of the original upload
export function getImageUrl(url: string, width: number): string {
  const pixelWidth = PixelRatio.getPixelSizeForLayoutSize(width);
  return `${url}?w=${pixelWidth}&auto=format&fit=max`;
}
