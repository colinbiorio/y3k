// Places to begin from, in the language of place.mjs: two written by hand, and four that Claudes made in the week it was
// written, as they wrote them. For anyone to stand in, and for any AI to learn from or change into its own.
export const FIRST_PLACES = [
  { id: 'own:lighthouse', title: "The last lighthouse", text: `place The last lighthouse
sky #070b18 #2b3a63 #e08a55 #0a1020
sun -24 3 #ffb676 1.6
stars .5
clouds .45 #b98a92 .4
land #3a3d42 #7d8590
  far = smooth(9, 30, len(x, z))
  isle = 6 - .28*len(x-14, z+34)
  height = max(-6 + 1.5*noise(x*.1, z*.1), isle + 1.6*noise(x*.35, z*.35))
  paint #5d6b48 by smooth(1.5, 3, y)*(slope < .5)
sea #0d2f42 -2.2 .7
thing lighthouse 14 2.4 -34 size .85
  cone 0 0 0 0 9 0 1.5 1 white | cone 0 3 0 0 4.6 0 1.34 1.24 #b5392f | cone 0 6.4 0 0 7.8 0 1.14 1.08 #b5392f | cone 0 9 0 0 9.3 0 1.5 1.5 #333a40 | cone 0 9.3 0 0 10.6 0 .7 .7 #ffe2a0 glow | cone 0 10.6 0 0 11.8 0 1.1 0 #8f2f28 | box 3 .8 1 2.6 1.8 2 #d8d2c4 | sheet 1.6 1.7 2.1 4.4 1.7 2.1 3 2.9 1 #6b3a2e | sheet 1.6 1.7 -.1 4.4 1.7 -.1 3 2.9 1 #6b3a2e | box 3 .9 2.02 .5 .6 .05 #ffd27a glow
lamp 14 11 -33 #ffd9a0 16
many gull 9 from 10 to 34 size .5 .8 high 3 9
  sheet 0 0 -.3 1.4 .1 0 0 0 .3 white mirror
  x += 5*sin(t*.25 + i*9)
  y += .5*sin(t*.6 + i*20)
snow .12
eye
  turn = -3*sin(t*.04)
sound sea
sound wind quiet` },
  { id: 'own:pines', title: "Where the snow is quiet", text: `place Where the snow is quiet
sky #04060f #10203c #2c4a63 #0a1018
moon 22 24 #e8eefc 2.2
stars .9
aurora .8 #63ffb4 #7d6bff
land #dfe8f5 #ffffff
  hills = 5*noise(x*.035, z*.035) + 14*smooth(35, 80, len(x, z))*abs(noise(x*.03+4, z*.03))
  height = -2.3 + hills*smooth(6, 26, len(x, z)) + .25*noise(x*.4, z*.4)
many pine 220 from 11 to 70 size .7 1.7 on land
  cone 0 0 0 0 1.2 0 .22 .2 #3b2a20 | cone 0 .8 0 0 3 0 1.5 .4 #1d3a33 | cone 0 2.2 0 0 4.2 0 1.15 .25 #234740 | cone 0 3.5 0 0 5.6 0 .8 0 #dfe9f2
  x += .02*y*sin(t*.8 + i*40)
thing cabin -7 0 -15 size 1.1 turn 25 on land
  box 0 1.1 0 4 2.4 3 #5a3b28 | sheet -2.4 2.2 1.9 2.4 2.2 1.9 2.4 4 0 -2.4 4 0 #e9f1fa | sheet -2.4 2.2 -1.9 2.4 2.2 -1.9 2.4 4 0 -2.4 4 0 #e9f1fa | sheet -2 2.3 1.5 -2 2.3 -1.5 -2 3.9 0 #5a3b28 | sheet 2 2.3 1.5 2 2.3 -1.5 2 3.9 0 #5a3b28 | box -1 1.3 1.52 .8 .8 .06 #ffc765 glow | box 1.1 1.3 1.52 .8 .8 .06 #ffc765 glow | box 1.2 3.8 -.6 .5 1.4 .5 #3a3230
lamp -6 .4 -12.5 #ffb65c 9
snow .5
fog .25 #21384f
sound wind quiet
sound glass E5 - - - B4 - - - every 5 quiet` },
  { id: 'own:lanterns', title: "The lantern river", text: `place The lantern river
sky #0a0610 #2a1424 #7a3a2c #140a10
moon 25 30 #ffd8b0 1.2
clouds .8 #3a2028 .3
light #ff8a3c by smooth(12, 0, h)*smooth(-10, 50, a)*smooth(80, 20, a)*.35
light #ffb060 by smooth(8, 0, h)*smooth(-60, -20, a)*smooth(10, -20, a)*.18
fog .38 #4a2420
land #2a1c18 #3e2e22
  bend = x + 3*sin(z*.05)
  bank = smooth(5, 10, abs(bend))
  hills = smooth(30, 60, len(x, z))*(4 + 4*noise(x*.04, z*.04))
  height = -4.5 + 4*bank + .3*noise(x*.3, z*.3) + hills
  paint #1f3a22 by smooth(1, 3, y)*(slope < .6)
  paint #5a3a24 by smooth(.9, .5, abs(abs(bend) - 7.5))*(y < 1)
sea #1a0e12 -2.2 .35
thing market 12 0 -26 size 1.3 on land turn -20
  box 0 -1 0 9 .3 4 #4a2e1c | cone -4 -3 1.8 -4 -1 1.8 .15 .15 #3a2414 | cone 4 -3 1.8 4 -1 1.8 .15 .15 #3a2414 | cone 0 -3 1.8 0 -1 1.8 .15 .15 #3a2414 | box 0 .6 -1 8 3 2 #6b3a22 | box -2.5 .3 .4 2.6 1.6 .1 #ffb860 glow | box 1.5 .3 .4 2.2 1.6 .1 #ffc070 glow | box 0 3.2 -1 6 1.6 1.8 #5a2e1c | box 0 3.2 -.05 4 .8 .1 #ffd080 glow | sheet -5.5 2.2 1.8 5.5 2.2 1.8 0 3.4 -1 #241418 | sheet -5.5 2.2 -3.4 5.5 2.2 -3.4 0 3.4 -1 #241418 | sheet -4 4 1 4 4 1 0 5.2 -1 #241418 | sheet -4 4 -3 4 4 -3 0 5.2 -1 #241418 | cone -5.5 2.2 1.8 -6.2 2.7 2.2 .12 .02 #241418 | cone 5.5 2.2 1.8 6.2 2.7 2.2 .12 .02 #241418 | ball -3.5 1.7 2 .35 .35 .45 #ff4a2a glow | ball -1 1.7 2 .35 .35 .45 #ff7a2a glow | ball 1.5 1.7 2 .35 .35 .45 #ff4a2a glow | ball 4 1.7 2 .35 .35 .45 #ffa040 glow | box 3 -.3 1.2 1.6 .6 1 #8a5030 | box -3.5 -.4 1.2 1.2 .5 .9 #7a4a2a
lamp 12 2 -23 #ff9a50 14
lamp -9 1.5 -18 #ff8040 10
many stall 14 from 10 to 40 size .8 1.2 on land
  box 0 .6 0 2 1.2 1.4 #5a3220 | box 0 .7 .72 1.6 .8 .05 #ffb050 glow | sheet -1.4 1.3 1 1.4 1.3 1 0 2 -.6 #2a1418 | ball .9 1.5 1 .25 .25 .3 #ff5a30 glow
many lantern 40 from 7 to 45 on land high 2.4 3.6
  cone 0 .4 0 0 .9 0 .01 .01 #222 | ball 0 0 0 .28 .28 .36 #ff6a30 glow | ring 0 .32 0 .14 .03 flat #2a1410
  x += .08*y*sin(t*1.3 + i*30)
many boat 12 from 6 to 40 size .9 1.4 on sea
  sheet -1.6 .3 0 1.6 .3 0 2 .5 .3 -2 .5 .3 #3a2418 mirror | box 0 .1 0 3.4 .3 .9 #2e1c12 | sheet -.8 .5 .5 .8 .5 .5 0 1.4 0 #6a4020 | sheet -.8 .5 -.5 .8 .5 -.5 0 1.4 0 #6a4020 | cone 1.5 .5 0 1.5 1.3 0 .03 .03 #222 | ball 1.5 1.4 0 .18 .18 .24 #ffa040 glow
  x += 1.5*sin(t*.08 + i*20)
  y += .06*sin(t*1.1 + i*9)
many float 30 from 5 to 35 on sea size .6 1
  ball 0 .1 0 .15 .1 .15 #ffc060 glow
  z += 2*sin(t*.05 + i*12)
  y += .03*sin(t*2 + i*40)
rain .6 #c8a088
fireflies .15 #ffb060
eye
  turn = 4*sin(t*.04)
  rise = .2*sin(t*.07)
sound stream soft
sound crickets quiet` },
  { id: 'own:whale', title: "The whale is dreaming of land", text: `place The whale is dreaming of land
sky #0b3a5a #12285a #3b3f7a #0a1430
moon 28 62 #d8f0ff 3
stars .35
light #9fdcff by smooth(.55, 1, noise(a*.08, h*.08, t*.08))*smooth(45, 85, h)*.35
light #6fb8e0 by smooth(.88, 1, sin(a*.22 + t*.03))*smooth(-5, 70, h)*.22
light #b49cff by smooth(30, 0, len(a + 40, h - 25))*.25
fog .38 #1e3466
land #2c3450 #4a5a7a
  far = smooth(8, 30, len(x, z))
  dune = 2.4*noise(x*.05, z*.05) + 1.8
  height = -2.6 + far*dune + .12*sin(x*1.1 + 3*noise(x*.1, z*.1))
  paint #3d6a62 by smooth(.35, .7, slope)
  paint #6a6290 by smooth(1.5, 3.5, y)
  light #7fe8ff by smooth(.9, 1, noise(x*.35, z*.35))*.7
  light #ffb0e8 by smooth(.93, 1, noise(x*.5 + 9, z*.5))*.5
thing whale 14 7 -32 turn 78
  ball 0 0 0 2.8 2.5 7 #26365a | ball 0 .3 -5 2.6 2.3 3.6 #2a3c62 | ball 0 -1 -2 2.2 1.5 6 #a4b4d2 | cone 0 .2 5 0 .6 12 2 .45 #26365a | sheet 0 .6 11.5 4.6 .9 13.6 3.4 .6 12 #26365a mirror | sheet 1.8 -1.2 -3 5.2 -2.8 -.4 2 -1.4 -.8 #2a3c62 mirror | ball 2.3 0 -6.2 .28 #eaf6ff glow mirror | ring 0 2.55 -3.6 .35 .1 flat #18223c | ball .9 2.3 -1 .16 #bfe8ff glow mirror | ball 1.4 2 1.5 .14 #d8c4ff glow mirror | ball .6 2.1 3.5 .12 #bfe8ff glow mirror | ball 0 1.4 7 .12 #ffd2f0 glow | tube .05 0 -1.6 -8 0 -2.2 -6 0 -2.3 -3 #8090b4 mirror
  y += .6*sin(t*.3) + (z > 4 ? (z - 4)*.1*sin(t*.8 - z*.2) : 0)
lamp 14 6 -36 #bfe0ff 14
thing remembered -9 3.5 -22 size 1.1
  ball 0 -1 0 2.6 1.4 2.6 #3e4a3a | cone 0 -1.6 0 0 -4.5 0 1.8 0 #2c3040 | box 0 .7 0 2 1.4 1.6 #d8ccb8 | sheet -1.15 1.4 -.9 1.15 1.4 -.9 0 2.4 -.9 #7a3a40 | sheet -1.15 1.4 .9 1.15 1.4 .9 0 2.4 .9 #7a3a40 | sheet -1.15 1.4 -.9 -1.15 1.4 .9 0 2.4 .9 0 2.4 -.9 #6a3036 mirror | box .4 .7 .81 .5 .5 .05 #ffd27a glow | box -.5 .5 .81 .4 .8 .05 #5a3a2a | cone 1.8 .1 -.6 1.8 2.8 -.6 .5 0 #3e6a4a | tube .08 1.8 0 -.6 1.8 .4 -.6
  y += .3*sin(t*.4)
lamp -8.6 4.2 -21 #ffcf80 6
many kelp 70 from 6 to 40 size 1 2.2 on land
  tube .1 0 0 0 .3 2 0 -.2 4 0 .25 6 0 #2f6a52 | ball .25 6 0 .25 #6ac890 glow
  x += y*.08*sin(t*.5 + i*30)
many jelly 28 from 6 to 38 size .6 1.2 high 0 12
  ball 0 0 0 .6 .4 .6 #c8a0ff glow | cone 0 0 0 0 -1.3 0 .35 0 #e8d0ff glow | cone .2 0 0 .3 -1.6 0 .05 0 #b0d8ff glow mirror
  y += 1.4*sin(t*.35 + i*30)
  x += .3*sin(t*.2 + i*12)
many fish 60 from 8 to 30 size .4 .7 high 1 6
  sheet 0 0 -.4 .12 .15 .3 0 0 .4 #ffd27a glow mirror
  x += 7*sin(t*.18 + i*2)
  z += 2*cos(t*.18 + i*2)
bubbles .5 #cfeaff
dust .2 #a0c8ff
eye
  turn = 4*sin(t*.05)
  tilt = 5 + 2*sin(t*.07)
  rise = .3*sin(t*.1)
sound pad C2 G2 | A1 E2 quiet
sound glass G4 - - D5 - - every 6 quiet` },
  { id: 'own:station', title: "The platform at evening", text: `place The platform at evening
sky #34456f #e39a66 #f6cf93 #7a5f4a
sun -34 4 #ffb36b 3
clouds .4 #f2a67c .12
stars .1
fog .25 #eebb82
land #6b6a3a #a58d49
  far = smooth(16, 55, len(x, z))
  height = -2.5 + far*(3*noise(x*.03, z*.03) + 2)
  paint #4b443d by step(abs(x + 1.5), 2.3)*(1 - far)
  paint #c9a43f by far*step(0, sin(z*.35 + x*.1))
  paint #8a7a45 by smooth(.2, .5, slope)
sea #000000 -30 0
thing platform 0 0 0 on land
  box 6 .4 -22 5 .8 80 #8c8478 | box 3.55 .8 -22 .12 .06 80 #e8e0c8 | tube .05 -2.2 .15 10 -2.2 .15 -85 #6b6258 | tube .05 -.8 .15 10 -.8 .15 -85 #6b6258
thing station 13 0 -24 on land
  box 0 2 0 6 4 14 #a8623f | sheet -3.5 3.9 -7.5 0 5.4 -7.5 0 5.4 7.5 -3.5 3.9 7.5 #4a3a38 mirror | box 1.4 5.8 3 .7 1.6 .7 #8a4a34 | sheet -3 3.4 -7 -7.5 3 -7 -7.5 3 7 -3 3.4 7 #3d4a46 | cone -7.2 .8 -6 -7.2 3.1 -6 .12 .12 #2e3a36 | cone -7.2 .8 0 -7.2 3.1 0 .12 .12 #2e3a36 | cone -7.2 .8 6 -7.2 3.1 6 .12 .12 #2e3a36 | box -3.03 1.8 -4.5 .05 1.2 1.2 #ffd27a glow | box -3.03 1.8 4.5 .05 1.2 1.2 #ffd27a glow | box -3.03 1.3 0 .05 2.2 1.1 #3a2a22 | ball -3.2 4.4 0 .55 #f4ecd6 glow | box -3.3 4.4 0 .05 .06 .4 #222 | box -3.3 4.55 0 .05 .35 .06 #222
thing bench 7.2 .8 -10 turn 90 on land
  box 0 .5 0 1.8 .1 .5 #6a4a2e | box 0 .9 -.25 1.8 .5 .06 #6a4a2e | box -.8 .22 0 .08 .45 .4 #2e2a28 | box .8 .22 0 .08 .45 .4 #2e2a28 | box 1.4 .2 .2 .5 .4 .2 #5a3a22 | box 1.4 .42 .2 .3 .05 .05 #c9a24a
thing lamppost 4.4 .8 -8 on land
  tube .05 0 0 0 0 3.2 0 #2a2a2a | cone 0 3.2 0 0 3.6 0 .45 .12 #2a3a30 | ball 0 3.1 0 .22 #ffe2a0 glow
thing lamppost2 4.4 .8 -30 on land
  tube .05 0 0 0 0 3.2 0 #2a2a2a | cone 0 3.2 0 0 3.6 0 .45 .12 #2a3a30 | ball 0 3.1 0 .22 #ffe2a0 glow
thing signal -5 0 -42 on land
  tube .08 0 0 0 0 6 0 #3a3a3a | box .5 5.6 0 1.4 .25 .08 #b5392f | ball 0 4.6 0 .22 #ff6a3a glow
thing tower -26 0 -62 on land
  tube .2 -2 0 -2 -2 7 -2 #4a3a30 | tube .2 2 0 -2 2 7 -2 #4a3a30 | tube .2 -2 0 2 -2 7 2 #4a3a30 | tube .2 2 0 2 2 7 2 #4a3a30 | cone 0 7 0 0 10 0 3 3 #6a4a38 | cone 0 10 0 0 11.5 0 3.2 0 #3a2a28
lamp 9.5 -.7 -28 #ffcf80 9
lamp 9.5 -.7 -19 #ffcf80 9
lamp 4.4 1.3 -8 #ffd9a0 10
lamp 4.4 1.3 -30 #ffd9a0 10
many poplar 40 from 28 to 80 size 3 6 on land
  cone 0 0 0 0 5 0 .7 .1 #3f5a30 | cone 0 -.5 0 0 .6 0 .12 .12 #3a2a22
many shrub 60 from 8 to 50 size .6 1.2 on land
  ball 0 .3 0 .8 .5 .8 #6b7a3a | ball .5 .2 .2 .5 #7a8a42
many swallow 8 from 6 to 30 size .3 .5 high 2 8
  sheet 0 0 -.2 1.2 .05 0 0 0 .2 #1a1a22 mirror
  x += 6*sin(t*.4 + i*9)
  y += 1.2*sin(t*1.2 + i*20)
  z += 4*cos(t*.4 + i*9)
dust .25 #ffd9a0
fireflies .25 #ffe9a0
eye
  turn = 2*sin(t*.05)
  rise = .1*sin(t*.07)
sound crickets quiet
sound wind quiet` },
  { id: 'own:library', title: "The infinite reading room", text: `place The infinite reading room
sky #120a06 #3b2212 #d28f4c #2a170b
sun -40 28 #ffc98a 3
stars 0
clouds .15 #7a4a2a .05
light #ffc47a by step(abs(a+40), 7)*step(abs(h-34), 16)*.6
light #ffc47a by step(abs(a-45), 5)*step(abs(h-30), 14)*.45
paint #1c0e06 by step(.7, abs(sin(a*3)))*step(10, h)*.6
fog .38 #a8682f
land #4a2a16 #7a4a28
  height = -2.4 + .03*noise(x*.5, z*.5)
  paint #6a3d20 by mod(floor(x/2) + floor(z/2), 2)
  paint #7a2630 by step(abs(x), 1.8)*step(-60, z)
  paint #c9a05a by step(abs(abs(x) - 1.8), .12)*step(-60, z)
thing desk 5 0 -13 size 1.1 turn -20 on land
  box 0 1.5 0 4 .2 2 #5a3217 | box -1.8 .7 -.8 .25 1.4 .25 #3d2210 | box 1.8 .7 -.8 .25 1.4 .25 #3d2210 | box -1.8 .7 .8 .25 1.4 .25 #3d2210 | box 1.8 .7 .8 .25 1.4 .25 #3d2210 | box -.4 1.65 .2 1.2 .1 .8 #e8d9b0 | box -.4 1.72 .2 1.1 .03 .7 #f2e6c4 | box 1.2 1.8 .4 .9 .3 .6 #8a2f2a | box 1.2 2.05 .4 .8 .2 .55 #2f4a5a | cone -1.4 1.6 -.5 -1.4 2.4 -.5 .2 .05 #2f5a3a | cone -1.4 2.4 -.5 -1.4 2.9 -.5 .5 .1 #2f7a4a | ball -1.4 2.5 -.5 .18 #ffd08a glow
lamp 5 1.5 -13 #ffb860 12
thing chair 2.8 0 -11 size 1 turn 40 on land
  box 0 .9 0 1.2 .12 1.2 #6b2a24 | box 0 1.7 -.55 1.2 1.6 .12 #6b2a24 | box -.5 .45 -.5 .12 .9 .12 #3d2210 | box .5 .45 -.5 .12 .9 .12 #3d2210 | box -.5 .45 .5 .12 .9 .12 #3d2210 | box .5 .45 .5 .12 .9 .12 #3d2210
many shelf 110 from 7 to 85 size 1.1 1.6 on land
  box 0 2.5 0 3 5 .3 #2a170b | box -1.55 2.5 .4 .15 5 1 #4a2a14 | box 1.55 2.5 .4 .15 5 1 #4a2a14 | box 0 .1 .4 3 .2 1 #4a2a14 | box 0 1.4 .4 3 .12 1 #4a2a14 | box 0 2.7 .4 3 .12 1 #4a2a14 | box 0 4 .4 3 .12 1 #4a2a14 | box 0 5.05 .4 3.3 .2 1.1 #5a3319 | box -.7 .85 .4 1.2 .95 .7 #8a2f2a | box .7 .85 .4 1.1 .9 .7 #2f4a5a | box -.3 2.1 .4 2.2 .9 .7 #a8742f | box .6 3.4 .4 1.6 .9 .7 #3f5a3a | box -.6 3.35 .4 1.2 .8 .7 #6a4a7a | box 0 4.6 .4 2.6 .7 .7 #b0874a | ball 0 5.5 .5 .12 #ffd08a glow
many arch 7 from 8 to 84 size 1 1 on land
  ring 0 7 0 9 .5 #4a2a14 | ring 0 7 0 8.3 .15 #c9a05a glow
many floatbook 36 from 4 to 40 size .4 .7 high 2 9
  box 0 0 0 .8 .1 .55 #8a3a2a | box 0 .09 .03 .7 .08 .48 #f2e6c4 | box -.38 .04 0 .06 .16 .55 #5a2018
  y += .6*sin(t*.3 + i*30)
  x += .8*sin(t*.2 + i*11)
  turn y t*6 + i*90
dust .5 #ffd9a0
fireflies .15 #ffcf7a
go 0 -.3
eye
  turn = 3*sin(t*.03)
  rise = .15*sin(t*.05)
sound hum quiet
sound glass A4 - - E5 - every 7 quiet` },
];
