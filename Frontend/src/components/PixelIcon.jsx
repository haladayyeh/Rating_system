// Loaded as <img>: every SVG reuses .cls-1/.cls-2 with different colors,
// so inlining them makes the colors clash. Names = files in public/pixel.

export default function PixelIcon({ name, size = 20, label, className = "", style }) {
  return (
    <img
      src={`/pixel/${name}.svg`}
      alt={label || ""}
      aria-hidden={label ? undefined : true}
      width={size}
      height={size}
      draggable="false"
      className={`px-icon ${className}`}
      style={{ width: size, height: size, ...style }}
    />
  );
}
