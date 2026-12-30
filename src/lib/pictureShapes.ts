/** The size each picture is shown in on Needora. Kept in one place so every upload box asks for what the pages use. */
export type PictureShape = 'square' | 'photo' | 'banner' | 'cover';
interface Shape { width: number; height: number; /** Below this the picture looks blurred. */ minWidth: number; name: string }

export const SHAPES: Record<PictureShape, Shape> = {
  square: { width: 1000, height: 1000, minWidth: 500, name: 'square' },
  photo: { width: 1280, height: 800, minWidth: 640, name: 'wide' },
  banner: { width: 1600, height: 900, minWidth: 800, name: 'wide' },
  cover: { width: 1600, height: 500, minWidth: 1000, name: 'long and wide' },
};

export const sizeText = ({ width, height }: { width: number; height: number }) => `${width} × ${height}`;
const smallest = (shape: Shape) => ({ width: shape.minWidth, height: Math.round((shape.minWidth * shape.height) / shape.width) });
export const shapeHint = (shape: PictureShape) => `Best size ${sizeText(SHAPES[shape])} pixels (${SHAPES[shape].name}) · JPG, PNG, WebP · up to 10 MB`;

export interface PictureProblem { text: string; small: boolean }

/** Null when the picture already fits. A difference of 3% can't be seen. */
export function pictureProblem(size: { width: number; height: number }, shape: PictureShape): PictureProblem | null {
  const want = SHAPES[shape];
  const ratio = (size.width / size.height) / (want.width / want.height);
  const wrongShape = ratio < 0.97 || ratio > 1.03;
  const least = smallest(want);
  const small = size.width < least.width * 0.97 || size.height < least.height * 0.97;
  if (!wrongShape && !small) return null;
  return {
    small,
    text: wrongShape
      ? `Size doesn’t match. Your picture is ${sizeText(size)}; this place needs ${sizeText(want)} (${want.name}).`
      : `Picture is too small. Yours is ${sizeText(size)}; use at least ${sizeText(least)}.`,
  };
}

export type FitWay = 'fill' | 'whole';

/** Where the picture lands in the frame. `move` is 0–1: which end stays when a side is trimmed. */
export function placePicture(size: { width: number; height: number }, frame: { width: number; height: number }, way: FitWay, move = 0.5) {
  const scale = (way === 'fill' ? Math.max : Math.min)(frame.width / size.width, frame.height / size.height);
  const width = size.width * scale;
  const height = size.height * scale;
  const at = way === 'fill' ? move : 0.5;
  return { x: (frame.width - width) * at, y: (frame.height - height) * at, width, height };
}
