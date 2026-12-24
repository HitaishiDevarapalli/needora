/** Dora's face: rendered from the same 3D character that appears on the homepage. */
export default function DoraAvatar({ large = false }: { large?: boolean }) {
  return (
    <img
      src="/images/categories/dora-face.webp"
      alt=""
      width={136}
      height={136}
      className={`dora-avatar${large ? ' dora-avatar-large' : ''}`}
    />
  );
}
