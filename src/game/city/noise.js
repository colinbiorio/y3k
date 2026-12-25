// noise.js — the small numbers every stuff of the city is speckled with, one set for all. Sound as far out as the river's last bend:
// the hash it had before gave out a kilometre off, and the far fields showed its rows of dots. No page, no three.
export const NOISE_GLSL = `
float cH( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float cN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( cH( i ), cH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( cH( i + vec2( 0.0, 1.0 ) ), cH( i + 1.0 ), f.x ), f.y ); }
float cF( vec2 p ) { return cN( p ) * 0.5 + cN( p * 2.03 + 7.1 ) * 0.25 + cN( p * 4.1 + 3.3 ) * 0.125 + cN( p * 8.3 + 1.7 ) * 0.0625; }
`;
// a stuff's own small unevenness, `h` metres high, in the light that falls on it (after three's bump map)
export const BUMP_GLSL = `
vec3 cityBump( vec3 at, vec3 n, float h ) { vec3 x = dFdx( at ), y = dFdy( at ), a = cross( y, n ), b = cross( n, x ); float d = dot( x, a ); return normalize( abs( d ) * n - sign( d ) * ( dFdx( h ) * a + dFdy( h ) * b ) ); }
`;
