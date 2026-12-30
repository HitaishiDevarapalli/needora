/** Some businesses posted a photo as their reel. */
export const isClip = (url?: string) => Boolean(url) && !/\.(jpe?g|png|webp|avif)$/i.test(url!);
