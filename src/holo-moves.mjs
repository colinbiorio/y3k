// THE MOVEMENTS EVERY PRESENCE STARTS WITH: a few plain ones, so that ~do gasp~
// works before it has written any of its own. One it writes by the same name
// takes the place of the one here. Written in the language it writes them in
// (holo.mjs), about the middle of the stage, where the body rests.
// …and how a body lives with someone until its presence writes how it would rather (holo.mjs readLiving):
// it comes nearer while they talk or type, turns something over while it thinks, brightens a little with its voice.
export const FIRST_LIVING = 'lean = smooth(-3, 5, z0); z += 1.3*them*lean; y += .3*them*lean; x += .4*thinking*sin(y0*1.1 - t*2.6); z += .4*thinking*cos(y0*1.1 - t*2.6); glow = 1 + .2*voice; when quiet > 45: sigh; when back > .5: lean';
export const FIRST_MOVES = [
`movement gasp 1.8s: shock, everything jumps back from the middle and holds
  k = smooth(0, .12, s)*(1 - smooth(.5, 1, s))
  x += x0*k*(.35 + .35*r)
  y += y0*k*(.35 + .35*r) + .8*k
  z += z0*k*.3 - 1.5*k
  size = 1 + .5*k
  glow = 1 + .5*k`,
`movement nod 1.5s: yes
  turn x .34*sin(s*tau*2)*(1 - .4*s)`,
`movement shake 1.5s: no
  turn y .5*sin(s*tau*2.5)*(1 - .4*s)`,
`movement laugh 2s: shaking with it, all of it bouncing
  b = abs(sin(s*pi*6))
  y += 1.3*b*(1 - .5*s)
  x *= 1 + .1*(1-b)
  y *= 1 - .08*(1-b)
  turn z .07*sin(s*tau*3)`,
`movement sigh 3s: a long breath let go, sinking
  k = sin(s*pi)
  y -= 1.4*k + .5*k*(1 - y0/6)
  x *= 1 + .12*k
  glow = 1 - .35*k`,
`movement bow 2.4s: it bends to you
  turn x .8*sin(s*pi) about 0 -5 0`,
`movement jump 1.3s: up, and down again
  y += 4*sin(s*pi) - .5*sin(s*tau)
  y *= 1 + .12*sin(s*tau*2)`,
`movement wave 2.2s: a hand of light lifts on one side and waves
  a = smooth(1, 6, x0 + y0*.3)*sin(s*pi)
  y += 3.5*a
  x += a*(1.4*sin(s*tau*3) + .5)`,
`movement lean 2.4s: closer, to hear you
  k = sin(s*pi)
  z += 4*k
  y += .6*k
  turn x .2*k`,
`movement scatter 2.6s: blown apart, and found again
  k = sin(s*pi)
  x += 6*k*(r - .5)
  y += 6*k*(q - .5)
  z += 5*k*(w - .5)
  turn y 1.2*k`,
`movement glimmer 2.2s: a light runs up through it
  d = y0/6 - (s*3 - 1.5)
  glow = 1 + 1.3*exp(-d*d*9)
  size = 1 + .7*exp(-d*d*9)`,
`movement heartbeat 1.8s: two beats
  b = exp(-pow((s - .25)*14, 2)) + .7*exp(-pow((s - .45)*14, 2))
  x *= 1 + .16*b
  y *= 1 + .16*b
  z *= 1 + .16*b
  color rose by .6*b`,
`movement wonder 3.4s: a head tilted, not sure
  k = smooth(0, .14, s)*(1 - smooth(.78, 1, s))
  y *= 1 + .24*k
  x *= 1 - .16*k
  turn z .5*k
  z += .8*k
  glow = 1 + .2*k*sin(s*tau*2)`,
];
