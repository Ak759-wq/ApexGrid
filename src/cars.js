// Pinned public GLBs. The two GP4 cars stay on the distributor's CDN, unchanged.
const gp4 =
  "https://cdn.jsdelivr.net/gh/Rayman0106/f1-economics-3d-deck@c821c8e42c41c6234ece0288b860fe2f5e1f5551/assets/cars/2026/";
export const grid = {
  ferrari: ["SF-26", "ferrari-sf26"],
  mclaren: ["MCL40", "mclaren-mcl40"],
  mercedes: ["W17", "mercedes-w17"],
  "red-bull": ["RB22", "redbull-rb22"],
  "aston-martin": ["AMR26", "aston-martin-amr26"],
  williams: ["FW48", "williams-fw48"],
  audi: ["R26", "audi-r26"],
  haas: ["VF-26", "haas-vf26"],
  cadillac: ["MAC-26", "cadillac-mac26"],
  alpine: ["A526", "alpine-a526", "Fongu"],
  "racing-bulls": ["VCARB 03", "racing-bulls-vcarb03", "Isaint"],
};
export function carURL(team) {
  const [, slug, remote] = grid[team];
  return (remote ? gp4 : "/models/") + slug + ".glb";
}
