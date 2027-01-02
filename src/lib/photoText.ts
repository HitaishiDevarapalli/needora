/** What the owner wrote about a photo. It is kept at the end of the photo's own address, which browsers ignore when they load the picture. */
const MARK = '#about=';
export const MAX_PHOTO_TEXT = 100;

export const photoAddress = (photo: string) => photo.split('#')[0];
export function photoText(photo: string) {
  const at = photo.indexOf(MARK);
  if (at < 0) return '';
  try { return decodeURIComponent(photo.slice(at + MARK.length)); } catch { return ''; }
}
export function withPhotoText(photo: string, text: string) {
  const words = [...text.trim().replace(/\s+/g, ' ')].slice(0, MAX_PHOTO_TEXT).join('');
  return photoAddress(photo) + (words ? MARK + encodeURIComponent(words).replace(/'/g, '%27') : '');
}
