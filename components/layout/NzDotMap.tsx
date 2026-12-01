// Decorative dot map of New Zealand behind the hero (styled as #svgNZ). A
// static file, so the browser caches it once instead of every page carrying
// its ~170 dots in the HTML. A plain <img>: next/image adds nothing to an SVG.

export default function NzDotMap() {
  return <img id="svgNZ" src="/images/nz-dot-map.svg" alt="" />;
}
