'use client';

/** A small fingerprint of a picture: the same photo, resized or saved again, gives nearly the same one. */
async function lookOf(file: File): Promise<string> {
  try {
    const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const canvas = document.createElement('canvas');
    canvas.width = 17; canvas.height = 16;
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    context.fillStyle = '#fff'; context.fillRect(0, 0, 17, 16);
    context.drawImage(picture, 0, 0, 17, 16);
    picture.close();
    const { data } = context.getImageData(0, 0, 17, 16);
    const light = (x: number, y: number) => { const at = (y * 17 + x) * 4; return data[at] * 3 + data[at + 1] * 6 + data[at + 2]; };
    let look = '';
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) look += light(x, y) > light(x + 1, y) + 8 ? '1' : '0';
    return look;
  } catch { return ''; }
}

const seen: { look: string; secret: boolean }[] = [];
/** True when this picture was already chosen on the other side: an ID as a public photo, or the other way round. */
export async function usedOnOtherSide(file: File, secret: boolean) {
  const look = await lookOf(file);
  // A plain picture has hardly any edges, and would match every other plain one.
  if (!look || (look.match(/1/g)?.length || 0) < 20) return false;
  const at = seen.findIndex((item) => item.secret !== secret && [...look].filter((bit, index) => bit !== item.look[index]).length <= 18);
  if (at < 0) { seen.push({ look, secret }); return false; }
  // Said once for a document, so that it can be added after the public photo is taken away.
  if (secret) seen.splice(at, 1);
  return true;
}
