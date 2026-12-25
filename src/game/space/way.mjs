// way.mjs: which way is up on a world. Pure.
/** a point of a body's ground (degrees), as a way from its middle; `east` and `north` there. frame: sol.turn's three columns */
export function groundWay(F, lat, lon) {
  const a = lat * Math.PI / 180, o = lon * Math.PI / 180, w = (v) => [0, 1, 2].map((i) => F[i] * v[0] + F[3 + i] * v[1] + F[6 + i] * v[2]);
  return { up: w([Math.cos(a) * Math.cos(o), Math.cos(a) * Math.sin(o), Math.sin(a)]), east: w([-Math.sin(o), Math.cos(o), 0]), north: w([-Math.sin(a) * Math.cos(o), -Math.sin(a) * Math.sin(o), Math.cos(a)]) };
}
