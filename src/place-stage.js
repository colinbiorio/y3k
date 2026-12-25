// A PLACE, DRAWN (place.mjs reads it): real depth around the body, not a picture
// behind it. A dome of sky, land and water as sheets with height, things as
// solids set down once or by the hundred, weather in the air, and one light over
// all of it, so what is far goes into the colour of the sky it stands against.
//
// EVERY PIECE IS ITS OWN PROGRAM, and comes and goes by itself. So a place can be
// seen being made, sky first; when a few lines change, only those pieces fade
// into the new ones and the rest never blinks; and colours, sun, fog and weather
// are numbers, which slide. Nothing is put in the scene before the card has its
// program ready (`warm`), for a program made on the frame it is first used holds
// that frame.
import * as THREE from 'three';
import { EXPR_LIB } from './holo.mjs';
import { eyeAt, landUp, WEATHERS } from './place.mjs';
import { bearingTo, createWalk, footing, headed, readWalk, shorter, standBefore } from './walk.mjs';

const HOUSE = 0.8, SET = 0.3;      // how far a place's light goes down for a film; SET: one that goes about in it is seen in it, so noon stays noon
const SKY_R = 92, FAR = 88, D = Math.PI / 180;
const COARSE = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
const rgb = (hex) => new THREE.Vector3(...[1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255));
const bearing = (a, h, out = new THREE.Vector3()) => out.set(Math.sin(a * D) * Math.cos(h * D), Math.sin(h * D), -Math.cos(a * D) * Math.cos(h * D));
const num = (v) => { const s = String(+(+v).toPrecision(7)); return /[.e]/.test(s) ? s : s + '.0'; };
const vec = (hex) => `vec3(${rgb(hex).toArray().map(num).join(',')})`;

// ---- what every piece knows -------------------------------------------------
const COMMON = /* glsl */`
precision highp float; precision highp int;
uniform float uT, uBright, uVoice, uTap, uFogN, uCloudN, uCloudT, uFlash, uSeaY, uSwell, uOctCap;
uniform vec2 uMist; uniform vec3 uTop, uMid, uLow, uUnder, uSun, uSunC, uMoon, uMoonC, uMistC, uFogC, uCloudC, uSeaC, uOrb, uEye;
uniform vec2 uGo, uWalk, uSunS, uMoonS;   // uGo: all the ground that has gone by. uWalk: the part of it that somebody walked
 uniform float uGlare, uHouse;   // glareOf(): a bright place may be brighter, since the glow leaves it alone
uniform vec4 uLamp[4]; uniform vec3 uLampC[4];
${EXPR_LIB}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);ivec3 c=ivec3(i);
  return mix(mix(mix(hCell(c),hCell(c+ivec3(1,0,0)),f.x),mix(hCell(c+ivec3(0,1,0)),hCell(c+ivec3(1,1,0)),f.x),f.y),
             mix(mix(hCell(c+ivec3(0,0,1)),hCell(c+ivec3(1,0,1)),f.x),mix(hCell(c+ivec3(0,1,1)),hCell(c+ivec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p,int oct){float s=0.0,a=0.5;for(int i=0;i<6;i++){if(i>=oct)break;if(float(i)>=uOctCap){s+=a*(1.0-exp2(float(i-oct)));break;}s+=a*n3(p);p=p*2.03+vec3(7.3,3.1,5.7);a*=0.5;}return s;}
// the sky with nothing on it: what the far of everything goes into, and what water holds
vec3 skyBase(vec3 d){
  float h=d.y; vec3 c=mix(uLow,uMid,smoothstep(0.0,0.30,h)); c=mix(c,uTop,smoothstep(0.22,0.95,h)); c=mix(c,uUnder,smoothstep(0.0,-0.4,h));
  float s=max(dot(d,uSun),0.0),low=1.0-smoothstep(0.05,0.6,abs(uSun.y));
  c+=uSunC*uSunS.y*(pow(s,6.0)*0.10+pow(s,60.0)*0.22);
  c+=uSunC*uSunS.y*low*0.16*pow(max(dot(normalize(vec3(d.x,0.0,d.z)),normalize(vec3(uSun.x,0.0,uSun.z)+1e-4)),0.0),3.0)*exp(-abs(h)*7.0);
  c+=uMoonC*uMoonS.y*(pow(max(dot(d,uMoon),0.0),40.0)*0.16);
  return c;}
vec4 cloudAt(vec3 d,int oct){
  if(uCloudN<0.01||d.y<0.005) return vec4(0.0);
  vec2 p=d.xz/(d.y+0.14)*1.25+uGo*0.02+vec2(uCloudT,uCloudT*0.35); float thr=mix(0.70,0.27,uCloudN);
  float f=fb(vec3(p,uCloudT*0.4),oct),cov=smoothstep(thr,thr+0.2,f);
  vec2 to=normalize(uSun.xz-d.xz*0.6+1e-3)*0.22; float lit=clamp((f-fb(vec3(p+to,uCloudT*0.4),max(oct-2,2)))*2.6+0.45,0.0,1.0);
  float s=max(dot(d,uSun),0.0);
  vec3 c=mix(mix(uMid,uCloudC,0.35)*0.62,uCloudC,lit)+uSunC*uSunS.y*(0.10*lit+0.45*pow(s,10.0)*(1.0-cov*0.6)); c+=uFlash*0.5;
  return vec4(c,cov*smoothstep(0.005,0.16,d.y)*0.95);}
// Mist that lies: everything under a height, thinner and thicker as it drifts, with the light coming through it. How much
// of the way from the eye is inside it is worked out, so it fills a valley, spills over a ridge and is a sea from above.
vec3 misted(vec3 c,vec3 v){
  if(uMist.x<0.01) return c; float r=length(v),y0=uEye.y,y1=y0+v.y,cross=y0>uMist.y?clamp((y0-uMist.y)/max(y0-y1,1e-3),0.0,1.0):0.0;
  vec3 at=uEye+v*cross; float far=r*cross; vec2 q=(at.xz+uGo)*0.17+vec2(uT*0.02,uT*0.008); float z=uT*0.03;
  float w=n3(vec3(q*0.7,z+5.0)); q+=vec2(w,1.0-w)*0.9; float f=fb(vec3(q,z),5),b=1.0-abs(2.0*fb(vec3(q*1.9+7.0,z*1.5),3)-1.0);
  vec2 to=normalize(uSun.xz+vec2(1e-3,0.0))*0.35; float g=clamp((f-fb(vec3(q+to,z),3))*3.2+0.5,0.0,1.0);
  float soft=1.0-smoothstep(12.0,60.0,far),top=uMist.y+(f-0.45)*3.4*soft;
  float in0=max(top-y0,0.0),in1=max(top-y1,0.0),path=r*((in0>0.0&&in1>0.0)?1.0:max(in0,in1)/max(abs(y1-y0),1e-3)); if(path<=0.0) return c;
  float k=1.0-exp(-min(path,60.0)*uMist.x*uMist.x*0.9*mix(0.7,0.1+2.0*f*f*2.0,soft)),s=max(dot(v/r,uSun),0.0),up=clamp(uSunS.y*smoothstep(-0.25,0.15,uSun.y)+uMoonS.y*0.5+0.35,0.0,1.0);
  vec3 m=uMistC*mix(0.86,0.50+0.34*b+0.30*g,soft*0.9)*(0.55+0.45*up)+uSunC*uSunS.y*(pow(s,5.0)*0.22+0.10*g*soft*up);
  m=mix(m,skyBase(normalize(vec3(v.x,0.02*r,v.z))),0.75*smoothstep(25.0,85.0,far));
  return mix(c,m,k*0.97);}
vec3 fogged(vec3 c,vec3 v,float extra){
  float r=length(v); vec3 d=v/max(r,1e-3); float k=1.0-exp(-pow(r*(0.006+0.075*uFogN*uFogN),1.4)); k=max(k,smoothstep(${num(FAR * 0.55)},${num(FAR)},r)); k=clamp(k+extra,0.0,1.0);
  vec3 to=skyBase(normalize(vec3(d.x,max(d.y,0.0)*0.6,d.z))); to=mix(to,uFogC,smoothstep(0.0,0.6,uFogN)*0.75); return mix(misted(c,v),to,k);}
vec3 lit(vec3 base,vec3 N,vec3 P,float sh){
  float sunUp=uSunS.y*smoothstep(-0.10,0.12,uSun.y); vec3 L=sunUp>0.02?uSun:uMoon,Lc=sunUp>0.02?uSunC*sunUp:uMoonC*uMoonS.y*0.55;
  vec3 amb=mix(mix(uUnder,uLow,0.6),mix(uMid,uTop,0.35),N.y*0.5+0.5)*0.85+0.05;
  vec3 c=base*(amb+Lc*max(dot(N,normalize(L+vec3(0.0,0.12,0.0))),0.0)*0.95*sh+uFlash*0.6);
  for(int i=0;i<4;i++){ if(uLamp[i].w<=0.0) continue; vec3 l=uLamp[i].xyz-P; float r=length(l); c+=base*uLampC[i]*(0.25+0.75*max(dot(N,l/max(r,1e-3)),0.0))*0.85*exp(-3.2*r*r/(uLamp[i].w*uLamp[i].w)); }
  float ro=length(P); c+=base*uOrb*(0.35+0.65*max(dot(N,-P/max(ro,1e-3)),0.0))*0.9/(1.0+ro*ro*0.10);
  return c;}
float dith(vec2 p){return hHash(uint(p.x)*1973u+uint(p.y)*9277u);}
// Light that would burn out bends over instead, and keeps its colour: past here the glow (body.js bloom) does the rest.
vec4 done(vec3 c,float a){ c=max(c,0.0); float m=max(c.r,max(c.g,c.b)); float n=0.58+0.07*uGlare; if(m>n){ float k=n+(0.27-0.04*uGlare)*(1.0-exp(-(m-n)/0.6)); c=mix(c*(k/m),vec3(k),0.45*smoothstep(1.0,3.0,m)); } return vec4(pow(max(c,0.0),vec3(2.2))*uBright*(1.0-uHouse),a);}`;
const END = '\n  #include <colorspace_fragment>\n}';
const FADE = 'if(uFade<0.999&&dith(gl_FragCoord.xy)>uFade) discard;';

// ---- the sky ------------------------------------------------------------------
const skyFrag = (p) => `${COMMON}
varying vec3 vDir; uniform float uFade,uStars; uniform vec2 uAur; uniform vec3 uAurC,uAurD;
vec3 stars(vec3 d,float k,float thr,float size){vec3 q=d*k,i=floor(q),f=fract(q);uvec3 u=uvec3(ivec3(i));uint s=(u.x*73856093u)^(u.y*19349663u)^(u.z*83492791u);float h=hHash(s);if(h<thr)return vec3(0.0);
  float m=(h-thr)/(1.0-thr);vec3 c=vec3(hHash(s+11u),hHash(s+23u),hHash(s+37u))*0.6+0.2;float g=smoothstep(size*(0.5+m),0.0,length(f-c));
  return mix(vec3(1.0,0.85,0.7),vec3(0.75,0.86,1.0),hHash(s+51u))*g*(0.35+1.5*m*m)*(0.82+0.18*sin(uT*(0.6+m)+h*900.0));}
vec3 aurora(vec3 d){ if(uAur.x<0.01||d.y<0.02) return vec3(0.0); vec2 p=d.xz/(d.y+0.22); float w=n3(vec3(p*0.7,uT*0.03))*2.4;
  float a=pow(1.0-abs(2.0*n3(vec3(p.x*0.45+w,p.y*1.1+w*0.6,uT*0.05))-1.0),7.0),b=pow(1.0-abs(2.0*n3(vec3(p.x*0.6-w,p.y*0.8+9.0,uT*0.04))-1.0),9.0);
  float ray=0.55+0.45*n3(vec3(p.x*7.0+w*3.0,p.y*1.5,uT*0.25)),up=smoothstep(0.03,0.22,d.y)*(1.0-smoothstep(0.55,0.95,d.y));
  return (uAurC*a+uAurD*b*0.8)*ray*up*uAur.x*1.1;}
void main(){
  vec3 d=normalize(vDir),c=skyBase(d); vec4 cl=cloudAt(d,5); float up=smoothstep(-0.01,0.08,d.y);
  if(uStars>0.01){ float dark=1.0-smoothstep(0.25,0.75,max(c.r,max(c.g,c.b))); c+=(stars(d,190.0,1.0-0.030*uStars,0.10)*0.9+stars(d,75.0,1.0-0.014*uStars,0.12)*1.5+stars(d,34.0,1.0-0.004*uStars,0.10)*2.0)*dark*up*(1.0-cl.a); }
  c+=aurora(d)*(1.0-cl.a*0.7);
  float vH=asin(clamp(d.y,-1.0,1.0))*57.29578,vA=atan(d.x,-d.z)*57.29578;
  ${p.paints.map((q) => `{float b=clamp(${q.code},0.0,1.0); if(b>0.0) c=${q.add ? `c+${vec(q.c)}*b` : `mix(c,${vec(q.c)},b)`};}`).join('\n  ')}
  // the sun and the moon stand behind the clouds; and however large a sun is said to be, it is brighter than the sky it is in
  float s=dot(d,uSun),r=cos(uSunS.x*0.035); c=mix(c,max(uSunC*(0.72+1.18/max(1.0,uSunS.x*uSunS.x*0.6))+0.25/max(1.0,uSunS.x*uSunS.x),c+uSunC*0.32),smoothstep(r-0.0016*uSunS.x,r+0.0004,s)*clamp(uSunS.y,0.0,1.0)*smoothstep(-0.035,-0.005,d.y));
  if(uMoonS.y>0.01){ float R=uMoonS.x*0.042; vec3 X=normalize(cross(uMoon,vec3(0.0,1.0,0.001))),Y=cross(X,uMoon); vec2 q=vec2(dot(d,X),dot(d,Y))/R; float l=length(q);
    if(l<1.06&&dot(d,uMoon)>0.0){ float z=sqrt(max(0.0,1.0-l*l)); vec3 n=vec3(q,z); float seas=smoothstep(0.42,0.62,fb(n*2.1+4.0,4)),day=smoothstep(-0.12,0.5,dot(n,normalize(vec3(-0.55,0.35,0.7))));
      c=mix(c,uMoonC*(0.62+0.45*fb(n*7.0,3)-0.28*seas)*(0.06+day),smoothstep(1.03,0.97,l)*clamp(uMoonS.y,0.0,1.0)*up); } }
  c=mix(c,cl.rgb,cl.a); c+=uFlash*(0.10+0.25*smoothstep(0.6,0.0,abs(d.y-0.2)));
  c=mix(c,uFogC,smoothstep(0.0,0.7,uFogN)*0.75*exp(-max(d.y,0.0)*mix(9.0,1.6,uFogN)));
  c=misted(c,d*90.0); c+=(dith(gl_FragCoord.xy)-0.5)/160.0;
  gl_FragColor=done(c,uFade);${END}`;
const SKY_VERT = 'varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }';

// ---- the land -------------------------------------------------------------------
const landAt = (l) => `float landH(vec2 q,out float gBad){float px=q.x,pz=q.y;gBad=0.0;${l.vars.join('')}float h=${l.h || '-2.0'};return abs(h)<200.0?clamp(h,-40.0,60.0):-2.0;}`;
const landVert = (l) => `${COMMON}
${landAt(l)}
varying vec3 vP,vN;
void main(){ vec2 q=position.xz; float b,e=0.05+length(q)*0.012,h=landH(q+uGo,b);
  vN=normalize(vec3(h-landH(q+uGo+vec2(e,0.0),b),e,h-landH(q+uGo+vec2(0.0,e),b))); vP=vec3(q.x,h,q.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.0); }`;
const landFrag = (l) => `${COMMON}
varying vec3 vP,vN; uniform float uFade;
void main(){ ${FADE}
  vec2 at=vP.xz+uGo; float r=length(vP-uEye),near=1.0-smoothstep(8.0,45.0,r); vec3 N=normalize(vN);
  float g1=fb(vec3(at*0.9,vP.y*0.9),4),g2=n3(vec3(at*7.0,vP.y*7.0)); N=normalize(N+near*0.55*vec3(g1-n3(vec3(at*0.9+0.31,vP.y))*0.94,0.0,g1-n3(vec3(at.yx*0.9+4.2,vP.y))*0.94));
  float px=at.x,pz=at.y,py=vP.y,ps=clamp((1.0-vN.y)*2.2,0.0,1.0); ${l.vars.join('')}
  vec3 c=${l.c2 ? `mix(${vec(l.c)},${vec(l.c2)},smoothstep(-2.5,7.0,vP.y+(g1-0.5)*3.0))` : vec(l.c)}; c*=0.80+0.40*g1+0.16*(g2-0.5)*near;
  vec3 add=vec3(0.0); ${l.paints.map((q) => `{float b=clamp(${q.code},0.0,1.0);${q.add ? `add+=${vec(q.c)}*b` : `c=mix(c,${vec(q.c)},b)`};}`).join('')}
  c=lit(c,N,vP,1.0); c+=add; float ring=length(vP.xz)-uTap*0.0; c+=c*0.8*uTap*exp(-pow((ring-(1.0-uTap)*26.0)*0.5,2.0));
  if(uSwell>=0.0){ float wet=vP.y-uSeaY; c*=mix(0.55,1.0,smoothstep(0.0,0.5,wet)); }
  gl_FragColor=done(fogged(c,vP-uEye,0.0),1.0);${END}`;

// ---- the water --------------------------------------------------------------------
const seaVert = `${COMMON}
varying vec3 vP; float wave(vec2 q){return uSwell*(0.42*sin(q.x*0.21+q.y*0.34+uT*0.8)+0.26*sin(q.x*-0.42+q.y*0.27+uT*1.05+1.7)+0.14*sin(q.x*0.75+q.y*0.66+uT*1.5+4.0));}
void main(){ vec2 q=position.xz; vP=vec3(q.x,uSeaY+wave(q+uGo),q.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.0); }`;
const seaFrag = (l) => `${COMMON}
varying vec3 vP; uniform float uFade; ${l ? landAt(l) : ''}
vec2 slope(vec2 q){ vec2 s=uSwell*(0.42*cos(q.x*0.21+q.y*0.34+uT*0.8)*vec2(0.21,0.34)+0.26*cos(q.x*-0.42+q.y*0.27+uT*1.05+1.7)*vec2(-0.42,0.27)+0.14*cos(q.x*0.75+q.y*0.66+uT*1.5+4.0)*vec2(0.75,0.66)); return s; }
void main(){ ${FADE}
  vec2 q=vP.xz+uGo; vec3 v=vP-uEye; float r=length(v); vec3 d=v/r; float near=exp(-r*0.045);
  float a=n3(vec3(q*0.9+vec2(uT*0.35,uT*0.2),uT*0.35)),b=n3(vec3(q*2.3-vec2(uT*0.5,-uT*0.3),uT*0.5)),k=n3(vec3(q.yx*0.9+17.0,uT*0.35)),m=n3(vec3(q.yx*2.3+31.0,uT*0.5));
  vec2 s=slope(q)+(vec2(a-0.5,k-0.5)*0.34+vec2(b-0.5,m-0.5)*0.22)*(0.18+0.6*min(uSwell,1.2))*(0.25+0.75*near); s+=normalize(vP.xz+1e-3)*uTap*0.35*sin(length(vP.xz)*2.2-(1.0-uTap)*22.0)*exp(-length(vP.xz)*0.09);
  vec3 N=normalize(vec3(-s.x,1.0,-s.y)),R=reflect(d,N); R.y=abs(R.y)+0.01; R=normalize(R);
  float f=0.03+0.97*pow(1.0-clamp(dot(-d,N),0.0,1.0),5.0); vec3 sk=skyBase(R); vec4 cl=cloudAt(R,2); sk=mix(sk,cl.rgb,cl.a*0.8);
  vec3 c=mix(lit(uSeaC,N,vP,1.0)*0.9,sk,clamp(f*0.95+0.04,0.0,1.0));
  float g=max(dot(R,uSun),0.0); c+=uSunC*uSunS.y*(pow(g,260.0)*1.5+pow(g,30.0)*0.16); c+=uMoonC*uMoonS.y*(pow(max(dot(R,uMoon),0.0),180.0)*0.7);
  float foam=smoothstep(0.62,0.85,a*0.6+b*0.5)*smoothstep(0.55,1.7,uSwell)*0.5;
  ${l ? 'float bad,deep=vP.y-landH(q,bad); foam=max(foam,(1.0-smoothstep(0.0,0.55,deep))*smoothstep(0.25,0.7,b*0.7+a*0.5+0.12*sin(deep*9.0-uT*1.3))*0.75); c=mix(c,c*0.75+uSeaC*0.45,1.0-smoothstep(0.0,2.2,deep));' : ''}
  c=mix(c,mix(uLow,vec3(1.0),0.55),foam*(0.35+0.65*near));
  gl_FragColor=done(fogged(c,v,0.0),1.0);${END}`;

// ---- a thing --------------------------------------------------------------------------
const thingVert = (o, l) => `${COMMON}
${l ? landAt(l) : ''}
attribute vec3 aColor; attribute float aGlow; attribute vec4 iAt; attribute vec3 iHow; uniform float uFade,uWrap,uNear,uSolid;
varying vec3 vP,vN,vC; varying float vG,vFoot,vIn;
void main(){ float iId=iHow.z,bad=0.0; vec3 P=position,N=normal; vFoot=position.y;
  ${o.moves.map((m) => (m.set ? `${m.set}=${m.code};` : `{float w=${m.code}*1.0; P=hTurn${m.turn}(P,w,vec3(${m.at.map(num).join(',')})); N=hTurn${m.turn}(N,w,vec3(0.0));}`)).join('\n  ')}
  if(!(dot(P,P)<1e5)) P=position;
  vec3 at=iAt.xyz; float size=iAt.w; ${o.kind === 'many' ? 'if(uWrap>0.0){ at.xz=mod(at.xz-uGo+uWrap,2.0*uWrap)-uWrap; float r=length(at.xz); size*=smoothstep(uWrap,uWrap*0.86,r)*smoothstep(uNear*0.6,uNear,r); }' : 'if(uWrap>0.0) at.xz=mod(at.xz-uGo+uWrap,2.0*uWrap)-uWrap;'} if(uWrap<=0.0) at.xz-=uWalk;
  ${o.on === 1 ? (l ? 'at.y+=landH(at.xz+uGo,bad)-0.12;' : 'at.y-=2.0;') : o.on === 2 ? 'at.y+=uSeaY+uSwell*(0.42*sin((at.x+uGo.x)*0.21+(at.z+uGo.y)*0.34+uT*0.8)+0.26*sin((at.x+uGo.x)*-0.42+(at.z+uGo.y)*0.27+uT*1.05+1.7));' : ''}
  ${o.on === 1 && o.kind === 'many' ? 'if(uSwell>=0.0&&at.y<uSeaY) size=0.0;' : ''}
  vIn=uSolid>0.0?smoothstep(uSolid*size*1.25,uSolid*size*0.8,length(uEye.xz-at.xz))*smoothstep(0.5,2.0,length(uWalk)):0.0;   // walked into: it lets them see out
  float c=cos(iHow.x),s=sin(iHow.x),grow=mix(0.55,1.0,smoothstep(0.0,1.0,uFade)); P*=size*vec3(1.0,grow,1.0);
  vP=at+vec3(c*P.x+s*P.z,P.y,c*P.z-s*P.x); vN=vec3(c*N.x+s*N.z,N.y,c*N.z-s*N.x); vC=aColor*(1.0+(iHow.y-0.5)*0.35); vG=aGlow; gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.0); }`;
const THING_FRAG = `${COMMON}
varying vec3 vP,vN,vC; varying float vG,vFoot,vIn; uniform float uFade;
void main(){ ${FADE} if(vIn>0.0&&dith(gl_FragCoord.xy+17.0)<vIn) discard;
  vec3 v=vP-uEye,N=normalize(vN); if(length(v)<0.5+1.3*dith(gl_FragCoord.xy)) discard; if(!gl_FrontFacing) N=-N;   // walked up to, a wall opens before the eye is in it
  float near=1.0-smoothstep(6.0,30.0,length(v));
  vec3 c=vC*(0.93+0.14*mix(0.5,n3(vP*5.0+vec3(uGo.x,0.0,uGo.y)*5.0),near)); c=lit(c,N,vP,0.55+0.45*smoothstep(-0.1,1.2,vFoot));
  c+=skyBase(normalize(reflect(v,N)))*0.16*pow(1.0-max(dot(-normalize(v),N),0.0),3.0);
  c=mix(c,vC*1.45+0.10,vG); gl_FragColor=done(fogged(c,v,-0.35*vG),1.0);${END}`;

// ---- the weather -------------------------------------------------------------------------
const W = {   // how it falls: speed · sway · size of one · how bright · how soft · drift
  snow: [-0.9, 0.35, 0.075, 0.9, 1, 0.1], rain: [-15, 0, 0.42, 0.34, 2, 1.6], embers: [0.9, 0.5, 0.055, 1.5, 0, 0.3], petals: [-0.5, 0.6, 0.12, 0.95, 3, 0.5], leaves: [-0.7, 0.9, 0.18, 0.95, 3, 0.7],
  dust: [0.04, 0.25, 0.035, 0.6, 1, 0.15], fireflies: [0.03, 0.9, 0.075, 1.5, 0, 0], bubbles: [0.7, 0.35, 0.10, 0.75, 4, 0], ash: [-0.35, 0.4, 0.06, 0.8, 1, 0.2] };
const WEATHER_VERT = `${COMMON}
attribute vec4 aSeed; uniform vec2 uAhead; uniform vec4 uHow; uniform float uSizeW,uAmount,uPx,uLowW; varying float vK,vS;
void main(){ const float R=13.0; vec3 p=(aSeed.xyz*2.0-1.0)*R; float ph=aSeed.w*40.0; p.y+=uT*uHow.x*(0.7+0.6*aSeed.w); p.x+=uT*uHow.w*(0.6+0.8*aSeed.w)-uGo.x-uAhead.x; p.z-=uGo.y+uAhead.y;
  p.x+=uHow.y*sin(uT*(0.5+aSeed.w)+ph); p.z+=uHow.y*cos(uT*(0.4+aSeed.y)+ph*1.3); if(uLowW>0.5) p.y+=0.5*sin(uT*0.7+ph);
  p=mod(p+R,2.0*R)-R; if(uLowW>0.5) p.y=-2.6+(p.y+R)*0.16; vec2 mid=abs(p.xz); p.xz+=uAhead; vec4 q=modelViewMatrix*vec4(p,1.0); gl_Position=projectionMatrix*q;
  float edge=1.0-smoothstep(9.0,13.0,max(max(mid.x,mid.y),abs(p.y))); vS=aSeed.w; vK=edge*step(aSeed.w,uAmount)*smoothstep(0.6,2.0,-q.z)*(uLowW>0.5?pow(0.5+0.5*sin(uT*(0.9+aSeed.y)+ph),3.0):1.0);
  gl_PointSize=min(uPx*uSizeW*(0.6+0.9*aSeed.y)/max(-q.z,0.4),90.0); if(vK<0.01) gl_Position=vec4(2.0,2.0,2.0,1.0); }`;
const weatherFrag = (kind) => `${COMMON}
varying float vK,vS; uniform vec3 uC; uniform float uLit,uFade;
void main(){ vec2 q=gl_PointCoord*2.0-1.0; float a;
  ${kind === 2 ? 'a=(1.0-smoothstep(0.02,0.07,abs(q.x-q.y*-0.10)))*(1.0-smoothstep(0.3,1.0,abs(q.y)));' : kind === 3 ? 'float w=uT*(1.0+vS*2.0)+vS*50.0; vec2 u=vec2(cos(w)*q.x-sin(w)*q.y,sin(w)*q.x+cos(w)*q.y); u.y/=0.35+0.6*abs(sin(w*0.7)); a=1.0-smoothstep(0.55,0.8,length(u));'
    : kind === 4 ? 'float l=length(q); a=(1.0-smoothstep(0.8,0.95,l))*(0.12+0.9*smoothstep(0.55,0.85,l)+(1.0-smoothstep(0.0,0.25,length(q-vec2(-0.35,-0.4)))));' : kind === 0 ? 'float l=length(q); a=(1.0-smoothstep(0.05,0.35,l))+0.35*(1.0-smoothstep(0.1,1.0,l));' : 'a=1.0-smoothstep(0.15,0.95,length(q));'}
  vec3 c=uC*uLit; ${kind === 0 ? '' : 'c*=0.45+0.75*clamp(max(uLow.g,uMid.g)+uSunS.y*0.35,0.0,1.0);'} gl_FragColor=done(c,clamp(a*vK*uFade,0.0,1.0)*${kind === 2 ? '0.45' : '1.0'});${END}`;

// ---- solids ---------------------------------------------------------------------------------
// The parts of a thing as one skin: positions, which way each faces, a colour, and whether it glows.
function solid(parts) {
  const pos = [], nor = [], col = [], glow = [], index = [];
  const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const add = (g, p, flip = null) => {
    const P = g.attributes.position, N = g.attributes.normal, at = pos.length / 3, c = p.c ? rgb(p.c) : new THREE.Vector3(0.75, 0.75, 0.78), s = flip === 'z' ? [1, 1, -1] : flip ? [-1, 1, 1] : [1, 1, 1];
    for (let i = 0; i < P.count; i++) { pos.push(P.getX(i) * s[0], P.getY(i) * s[1], P.getZ(i) * s[2]); nor.push(N.getX(i) * s[0], N.getY(i) * s[1], N.getZ(i) * s[2]); col.push(c.x, c.y, c.z); glow.push(p.glow ? 1 : 0); }
    const I = g.index ? g.index.array : Array.from({ length: P.count }, (_, i) => i);
    for (let i = 0; i < I.length; i += 3) index.push(at + I[i], at + I[i + (flip ? 2 : 1)], at + I[i + (flip ? 1 : 2)]);
  };
  for (const p of parts) {
    const n = p.n; let g = null, mid = [n[0], n[1], n[2]];
    if (p.k === 'ball') { g = new THREE.SphereGeometry(1, 18, 12); g.scale(n[3], n[4], n[5]); }
    else if (p.k === 'box') g = new THREE.BoxGeometry(n[3], n[4], n[5]);
    else if (p.k === 'cone') {
      const a = new THREE.Vector3(n[0], n[1], n[2]), b = new THREE.Vector3(n[3], n[4], n[5]), d = b.clone().sub(a), l = d.length() || 0.01;
      g = new THREE.CylinderGeometry(n[7], n[6], l, 14, 1); g.applyQuaternion(q.setFromUnitVectors(up, d.normalize())); mid = a.add(b).multiplyScalar(0.5).toArray();
    } else if (p.k === 'ring') g = new THREE.TorusGeometry(n[3], n[4], 8, 30);
    else if (p.k === 'tube') { const pts = []; for (let i = 1; i + 2 < n.length; i += 3) pts.push(new THREE.Vector3(n[i], n[i + 1], n[i + 2])); if (pts.length < 2) continue; g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.min(40, pts.length * 6), n[0], 7); mid = [0, 0, 0]; }
    else if (p.k === 'sheet') {
      const pts = []; for (let i = 0; i + 2 < n.length; i += 3) pts.push([n[i], n[i + 1], n[i + 2]]); if (pts.length < 3) continue;
      const f = []; for (let i = 1; i < pts.length - 1; i++) f.push(...pts[0], ...pts[i], ...pts[i + 1]);
      g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(f, 3)); g.computeVertexNormals(); mid = [0, 0, 0];
    }
    if (!g) continue;
    if (p.lay === 'flat' && p.k === 'ring') g.rotateX(Math.PI / 2); else if (p.lay === 'side' && p.k === 'ring') g.rotateY(Math.PI / 2);
    if (p.turn) { g.rotateX(p.turn[0] * D); g.rotateY(p.turn[1] * D); g.rotateZ(p.turn[2] * D); }
    g.translate(...mid); add(g, p); if (p.m) add(g, p, p.m === 'z' ? 'z' : 'x'); g.dispose();
  }
  return { pos, nor, col, glow, index };
}
/** Is there something in the very middle of it, near the ground, as in a tree and not in an arch? An arch is walked under. */
const middled = (parts) => parts.some(({ k, n }) => (k === 'box' ? Math.abs(n[0]) < n[3] / 2 && Math.abs(n[2]) < n[5] / 2 && n[1] - n[4] / 2 < 1.5 : k === 'ball' ? Math.hypot(n[0], n[2]) < Math.max(n[3], n[5]) && n[1] - n[4] < 1.5 : k === 'cone' ? Math.min(n[1], n[4]) < 1.5 && Math.min(Math.hypot(n[0], n[2]) - n[6], Math.hypot(n[3], n[5]) - n[7]) < 0 : false));
// Rings of points round the middle, close together near and far apart far away.
function sheet(rings, turns) {
  const pos = [], index = [];
  for (let r = 0; r <= rings; r++) { const R = r ? 0.35 * Math.pow((FAR + 3) / 0.35, (r - 1) / (rings - 1)) : 0; for (let k = 0; k < turns; k++) { const a = ((k + (r % 2) * 0.5) / turns) * Math.PI * 2; pos.push(Math.sin(a) * R, 0, -Math.cos(a) * R); } }
  for (let r = 0; r < rings; r++) for (let k = 0; k < turns; k++) { const a = r * turns + k, b = r * turns + ((k + 1) % turns), c = a + turns, d = b + turns; index.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); return g;
}
const seeded = (s) => { let a = s | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const hashOf = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h | 0; };

const lightOf = (hex) => { const c = [1, 3, 5].map((k) => (parseInt(hex.slice(k, k + 2), 16) / 255) ** 2.2); return c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722; };

/** How far a place's sky and fog are into what the body's glow (body.js bloom) would take for light, 0 to 1. A wide sky
 *  that bright was glowed over by itself until all of it was white (24 Dec 2026, a photo's pale morning): in such a place
 *  the glow begins above what done() lets through, so the sky keeps its colour and the body still shines. */
export function glareOf(place) {
  const lum = (hex) => { const c = [1, 3, 5].map((k) => (parseInt(hex.slice(k, k + 2), 16) / 255) ** 2.2); return c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722; };
  if (!place) return 0; const most = Math.max(...place.sky.slice(0, 3).map(lum), place.fog?.c ? lum(place.fog.c) : 0, (place.clouds?.n || 0) > 0.25 ? lum(place.clouds.c || '#c8ccd8') : 0);
  return Math.max(0, Math.min(1, (most - 0.24) / 0.1));
}

/** How much of the whole sky is bright: noon and not a sunset, where what shines still shines. */
export function noonOf(place) {
  if (!place) return 0; const lum = lightOf;
  const v = Math.max(0, Math.min(1, (place.sky.slice(0, 3).reduce((n, c) => n + lum(c), 0) / 3 - 0.24) / 0.2)); return v * v * (3 - 2 * v);
}

/** How far the light meter of a film (holo.mjs rehearsing) is left out: it turns a crowd down that would glow over, and before a bright sky nothing glows, it only goes black. */
export function dayOf(place) { if (!place) return 0; const v = Math.max(0, Math.min(1, (place.sky.slice(0, 3).reduce((n, c) => n + lightOf(c), 0) / 3 - 0.1) / 0.15)); return v * v * (3 - 2 * v); }

export function createPlaceStage({ octCap, still = () => false, warm = null }) {
  const group = new THREE.Group(), V = () => new THREE.Vector3();
  // Every number a place slides between, and what the one that is on wants of it.
  const u = { uT: { value: 0 }, uBright: { value: 1 }, uVoice: { value: 0 }, uTap: { value: 0 }, uFogN: { value: 0 }, uCloudN: { value: 0 }, uCloudT: { value: 0 }, uFlash: { value: 0 }, uSeaY: { value: -2 }, uSwell: { value: -1 }, uOctCap: octCap || { value: 99 },
    uTop: { value: V() }, uMid: { value: V() }, uLow: { value: V() }, uUnder: { value: V() }, uSun: { value: bearing(0, 20) }, uSunC: { value: V() }, uMoon: { value: bearing(30, 40) }, uMoonC: { value: V() }, uFogC: { value: V() }, uMistC: { value: V() }, uMist: { value: new THREE.Vector2(0, -3) }, uCloudC: { value: V() }, uSeaC: { value: V() }, uOrb: { value: new THREE.Vector3(0.3, 0.3, 0.32) }, uEye: { value: new THREE.Vector3(0, 0, 5) },
    uGo: { value: new THREE.Vector2() }, uWalk: { value: new THREE.Vector2() }, uAhead: { value: new THREE.Vector2(0, -5) }, uGlare: { value: 0 }, uHouse: { value: 0 }, uSunS: { value: new THREE.Vector2(1, 0) }, uMoonS: { value: new THREE.Vector2(1, 0) }, uLamp: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) }, uLampC: { value: [0, 1, 2, 3].map(V) },
    uStars: { value: 0 }, uAur: { value: new THREE.Vector2() }, uAurC: { value: V() }, uAurD: { value: V() } };
  let want = null, place = null, first = true, order = 0, tapAt = -100, level = 0, nextFlash = 0, flashAt = -100, cloudV = 0.3, amountAt = {};
  const parts = new Map(), leaving = new Set();      // what stands here, by what it was made from; and what is fading away
  const walk = createWalk(), flown = new THREE.Vector2(), lampS = [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)), stands = new Map(), under = new THREE.Vector3(); let round = false;   // where they have walked; what stands there, by name
  const goV = new THREE.Vector2(), local = new THREE.Vector3(), inv = new THREE.Matrix4();

  function material(vertex, fragment, more = {}, opts = {}) {
    return new THREE.ShaderMaterial({ uniforms: { ...u, uFade: { value: 0 }, ...more }, vertexShader: vertex, fragmentShader: fragment, fog: false, ...opts });
  }
  const mesh = (g, m, order_ = 0) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order_; return o; };

  function skyPart(p) { const m = material(SKY_VERT, skyFrag(p), {}, { side: THREE.BackSide, depthWrite: false, transparent: true }), o = mesh(new THREE.SphereGeometry(1, 48, 32), m); o.scale.setScalar(SKY_R); return o; }
  const landPart = (l) => mesh(sheet(COARSE ? 70 : 110, COARSE ? 130 : 220), material(landVert(l), landFrag(l), {}, { side: THREE.DoubleSide }));
  const seaPart = (l) => mesh(sheet(COARSE ? 50 : 80, COARSE ? 90 : 150), material(seaVert, seaFrag(l), {}, { side: THREE.DoubleSide }));
  function thingPart(o, l) {
    const s = solid(o.parts), g = new THREE.InstancedBufferGeometry(); let wide = 0, tall = 0; for (let i = 0; i < s.pos.length; i += 3) { wide = Math.max(wide, Math.hypot(s.pos[i], s.pos[i + 2])); tall = Math.max(tall, s.pos[i + 1]); }
    for (const [name, a, k] of [['position', s.pos, 3], ['normal', s.nor, 3], ['aColor', s.col, 3], ['aGlow', s.glow, 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, k));
    g.setIndex(s.index);
    const at = [], how = [], R = seeded(hashOf(o.name)), many = o.kind === 'many', n = many ? Math.round(o.n * (COARSE ? 0.6 : 1)) : 1;
    // a place was seen one way, so what is scattered was put where the eye looks. The rest of the round is there for whoever turns.
    const all = many && !want?.go ? Math.round(n * 360 / 164) : n;
    for (let i = 0; i < all; i++) {
      if (!many) { at.push(...o.at, o.size[0]); how.push((o.turn ?? 0) * D, 0.5, 0); continue; }
      const size = o.size[0] + (o.size[1] - o.size[0]) * Math.pow(R(), 1.3), y = o.up ? o.up[0] + (o.up[1] - o.up[0]) * R() : 0;
      // where the eye looks, and evenly over the ground there; for a place that goes by, everywhere
      if (want?.go) at.push((R() * 2 - 1) * o.to, y, (R() * 2 - 1) * o.to, size);
      else { const a = (i < n ? (R() * 2 - 1) * 82 : 82 + R() * 196) * D, r = Math.sqrt(o.from * o.from + (o.to * o.to - o.from * o.from) * R()); at.push(Math.sin(a) * r, y, -Math.cos(a) * r, size); }
      how.push(o.turn === null ? R() * Math.PI * 2 : o.turn * D, R(), i < n ? (i + 0.5) / n : R());
    }
    stands.set(o.name, { at, wide: Math.min(14, wide), tall: Math.min(40, tall), many, to: o.to });
    g.setAttribute('iAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute('iHow', new THREE.InstancedBufferAttribute(new Float32Array(how), 3)); g.instanceCount = round ? all : n; g.userData.all = all;
    return mesh(g, material(thingVert(o, l), THING_FRAG, { uWrap: { value: want?.go ? (many ? o.to : FAR) : 0 }, uNear: { value: many ? o.from : 0 }, uSolid: { value: many && middled(o.parts) ? Math.min(14, wide) : 0 } }, { side: THREE.DoubleSide }));
  }
  function weatherPart(kind) {
    const n = Math.round((kind === 'rain' ? 2600 : /fireflies|bubbles/.test(kind) ? 260 : /petals|leaves/.test(kind) ? 700 : 1700) * (COARSE ? 0.45 : 1)), w = W[kind], seeds = new Float32Array(n * 4), R = seeded(hashOf(kind));
    for (let i = 0; i < seeds.length; i++) seeds[i] = R();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
    const o = new THREE.Points(g, material(WEATHER_VERT, weatherFrag(w[4]), { uHow: { value: new THREE.Vector4(w[0], w[1], 0, w[5]) }, uSizeW: { value: w[2] }, uLit: { value: w[3] }, uAmount: { value: 0 }, uPx: { value: 900 }, uLowW: { value: kind === 'fireflies' ? 1 : 0 }, uC: { value: rgb('#ffffff') } }, { transparent: true, depthWrite: false }));
    o.frustumCulled = false; o.renderOrder = 1; o.userData.weather = kind; return o;
  }

  // What a place is made of: a name for each piece that says all it was made from, so the same piece is never made twice.
  function pieces(p) {
    const l = p.land, land = l ? l.vars.join('') + (l.h || '') : '', out = new Map();
    out.set('sky|' + p.paints.map((q) => q.src).join('|'), () => skyPart(p));
    if (l) out.set('land|' + [l.c, l.c2, land, ...l.paints.map((q) => q.src)].join('|'), () => landPart(l));
    if (p.sea) out.set('sea|' + land, () => seaPart(l));
    for (const o of p.things) out.set('thing|' + o.src.join('|') + (o.on === 1 ? land : '') + (p.go ? '|goes' : ''), () => thingPart(o, o.on === 1 ? l : null));
    for (const k of WEATHERS) if (p.weather[k]) out.set('weather|' + k, () => weatherPart(k));
    return out;
  }
  function come(key, make, now) {
    let obj; try { obj = make(); } catch (e) { console.warn('[place]', e?.message || e); return; }
    const it = { key, obj, fade: 0, ready: false, gone: false, slow: key.startsWith('sky') ? 1.6 : 2.2 }; obj.userData.part = it;
    if (key.startsWith('sky')) obj.renderOrder = -2 + Math.min(0.9, (order += 1) * 0.001);
    parts.set(key, it);
    const on = () => { if (it.gone && !leaving.has(it)) return free(it); it.ready = true; group.add(obj); if (now) { it.fade = 1; obj.material.uniforms.uFade.value = 1; } };
    let w = null; try { w = warm ? warm(obj) : null; } catch { w = null; }
    it.warming = w;
    if (w && !now) Promise.resolve(w).then(on, on); else on();
  }
  // …and never while its program is still being made: three asks the material how that is going (compileAsync), and one
  // thrown away has no program to ask about, which is an error on every frame after.
  function free(it) { group.remove(it.obj); const away = () => { it.obj.geometry.dispose(); it.obj.material.dispose(); }; if (it.warming) Promise.resolve(it.warming).then(away, away); else away(); }

  const goal = (p) => ({ uGlare: glareOf(p), uTop: rgb(p.sky[0]), uMid: rgb(p.sky[1]), uLow: rgb(p.sky[2]), uUnder: rgb(p.sky[3]), uSunC: rgb(p.sun?.c || '#fff0d0'), uMoonC: rgb(p.moon?.c || '#dfe6f5'), uFogC: rgb(p.fog?.c || p.sky[2]), uMistC: rgb(p.mist?.c || p.sky[2]), uMist: new THREE.Vector2(p.mist?.n || 0, p.mist?.y ?? -3), uCloudC: rgb(p.clouds?.c || '#c8ccd8'), uSeaC: rgb(p.sea?.c || '#12384a'),
    uSun: bearing(p.sun?.a ?? 0, p.sun?.h ?? -20), uMoon: bearing(p.moon?.a ?? 30, p.moon?.h ?? 40), uSunS: new THREE.Vector2(p.sun?.size || 1, p.sun ? 1 : 0), uMoonS: new THREE.Vector2(p.moon?.size || 1, p.moon ? 1 : 0),
    uFogN: p.fog?.n || 0, uCloudN: p.clouds?.n || 0, uSeaY: p.sea?.y ?? -2, uSwell: p.sea ? p.sea.swell : -1, uStars: p.stars, uAur: new THREE.Vector2(p.aurora?.n || 0, 0), uAurC: rgb(p.aurora?.c || '#6dffb8'), uAurD: rgb(p.aurora?.c2 || '#8a6dff') });
  let stageSet = false, film = false, aim = null, lift = null, over = 0, since = 0; const ROUND = [[0, 0], [1.2, 0], [-1.2, 0], [0, -2], [0, 1.2]];
  /** This place is to be here now. at once: as it is, for a page that has just opened or a room that has just been entered. */
  function show(p, now = false) {
    // somewhere else begins where it was written from: what the last one had flown (`go`) is not carried into its hills
    if (!place || place.title !== p.title) { flown.set(0, 0); u.uGo.value.set(0, 0); walk.reset(); lift = null; } since = 0; for (const k of [...stands.keys()]) if (!p.things.some((o) => o.name === k)) stands.delete(k);
    place = p; want = p; aim = goal(p);
    // a light that was not there comes up where it is, and does not travel from wherever the last one was
    if (u.uSunS.value.y < 0.02) u.uSun.value.copy(aim.uSun); if (u.uMoonS.value.y < 0.02) u.uMoon.value.copy(aim.uMoon);
    if (u.uSwell.value < 0 && aim.uSwell >= 0) { u.uSwell.value = 0; u.uSeaY.value = aim.uSeaY; }
    const next = pieces(p);
    for (const [key, it] of parts) if (!next.has(key)) { parts.delete(key); it.gone = true; if (now || !it.ready) free(it); else leaving.add(it); }
    for (const [key, make] of next) if (!parts.has(key)) come(key, make, now);
    cloudV = p.clouds?.v ?? cloudV; goV.set(...(p.go || [0, 0]));
    for (let i = 0; i < 4; i++) { const l = p.lamps[i], at = lampS[i]; if (l) { if (at.w <= 0) at.set(...l.at, 0.01); u.uLampC.value[i].copy(rgb(l.c)); } }
    if (now || first) { settle(1); amountAt = Object.fromEntries(Object.entries(p.weather).map(([k, w]) => [k, w.n])); }
    first = false;
  }
  function settle(k) {
    for (const [name, to] of Object.entries(aim)) { const v = u[name]; if (typeof to === 'number') v.value += (to - v.value) * k; else v.value.lerp(to, k); }
    u.uSun.value.normalize(); u.uMoon.value.normalize();
    for (let i = 0; i < 4; i++) { const l = place.lamps[i], at = lampS[i], w = l ? l.reach : 0; if (l) { at.x += (l.at[0] - at.x) * k; at.y += (l.at[1] - at.y) * k; at.z += (l.at[2] - at.z) * k; } at.w += (w - at.w) * k; if (at.w < 0.02) at.w = 0; }
  }
  function tick(dt, t, camera, px) {
    if (!place) return;
    u.uT.value = t; u.uCloudT.value += dt * cloudV * 0.05;
    settle(1 - Math.exp(-dt * 1.1));
    u.uHouse.value += ((film ? (stageSet ? SET : HOUSE) * glareOf(place) : 0) - u.uHouse.value) * (1 - Math.exp(-dt * 1.4));
    if (!still()) { flown.x += goV.x * dt; flown.y += goV.y * dt; }
    walk.tick(dt); u.uWalk.value.set(walk.x, walk.z); u.uGo.value.copy(flown).add(u.uWalk.value);
    for (let i = 0; i < 4; i++) u.uLamp.value[i].set(lampS[i].x - walk.x, lampS[i].y, lampS[i].z - walk.z, lampS[i].w);
    if (walk.out && !round) { round = true; for (const it of [...parts.values(), ...leaving]) { const g = it.obj.geometry; if (g.userData.all) g.instanceCount = g.userData.all; } }
    level += (0 - level) * Math.min(1, dt * 3); u.uVoice.value += (level - u.uVoice.value) * Math.min(1, dt * 8);
    u.uTap.value = Math.max(0, 1 - (t - tapAt) / 2.4);
    // Lightning: one soft swell of light, and never another within five seconds.
    if (place.lightning > 0.01 && !still()) { if (!nextFlash) nextFlash = t + 3 + Math.random() * 6; else if (t > nextFlash) { flashAt = t; nextFlash = t + 5 + Math.random() * 16 * (1.2 - place.lightning); } } else nextFlash = 0;
    const f = t - flashAt; u.uFlash.value = f < 0 || f > 1.6 ? 0 : 0.55 * Math.min(1, f / 0.12) * Math.exp(-Math.max(0, f - 0.12) * 3.2);
    for (const it of [...parts.values(), ...leaving]) {
      if (!it.ready) continue;
      const m = it.obj.material.uniforms;
      // a sky that goes stays whole underneath until the new one is over it; and weather comes and goes by how much there is
      const under = it.gone && it.key.startsWith('sky') && [...parts.values()].some((o) => o.key.startsWith('sky') && o.fade < 1);
      it.fade = Math.max(0, Math.min(1, it.fade + (under ? 0 : (it.gone ? -1 : 1) * dt / it.slow))); m.uFade.value = it.fade * it.fade * (3 - 2 * it.fade);
      if (it.obj.userData.weather) { const k = it.obj.userData.weather, w = place.weather[k]; amountAt[k] = (amountAt[k] || 0) + ((w?.n || 0) - (amountAt[k] || 0)) * Math.min(1, dt * 0.9); m.uAmount.value = amountAt[k]; m.uPx.value = px; if (w) m.uC.value.lerp(rgb(w.c), Math.min(1, dt * 2 + (it.fade < 0.1 ? 1 : 0))); }
      if (it.gone && it.fade <= 0) { leaving.delete(it); free(it); }
    }
    const e = still() ? { turn: 0, tilt: 0, rise: 0, x: 0, z: 0 } : eyeAt(place.eye, t, u.uVoice.value, u.uTap.value);
    const stand = (up) => { group.rotation.set((e.tilt + walk.pitch) * D, (e.turn + walk.yaw) * D, 0, 'XYZ'); group.position.set(-e.x, -e.rise - up, -e.z).applyEuler(group.rotation); group.updateMatrixWorld(); };
    const h = headed(e.turn + walk.yaw); u.uAhead.value.set(h.x * 5, h.z * 5); stand(0);
    // THE EYE IS NEVER IN THE GROUND (24 Dec 2026: a road from a photo stood over us, and its sky under). Where the land is
    // higher than it, here or a little ahead of a way flown, the eye goes up over it, as a hand holds a bird over a hill.
    if (camera && (place.land || walk.out) && (lift === null || t - since > (walk.going ? 0.03 : 0.1) || t < since)) {
      since = t; inv.copy(group.matrixWorld).invert(); local.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inv); let top = -40;
      for (const [ax, az] of ROUND) for (const s of goV.lengthSq() > 0 ? [0, 0.8] : [0]) top = Math.max(top, landUp(place.land, local.x + u.uGo.value.x + ax + goV.x * s, local.z + u.uGo.value.y + az + goV.y * s, t));
      over = Math.max(0, Math.min(60, top + 0.9 - local.y));
      // and somebody who walks goes over the ground as the place was written to be stood in: up a hill, and down again
      if (walk.far > 0.05 && !goV.lengthSq()) { const g = (a, b) => Math.max(place.land ? landUp(place.land, a, b, t) : -40, place.sea ? place.sea.y : -40), here = Math.max(g(walk.x, walk.z), g(walk.x + h.x * 1.3, walk.z + h.z * 1.3)); if (here > -40) over = Math.max(-34, Math.min(60, Math.max(footing(g(0, 0), here), top + 0.9 - local.y))); }
      if (lift === null) lift = over;
    } else if (!place.land && !walk.out) over = 0;
    lift += (over - (lift || 0)) * (1 - Math.exp(-dt * (over > lift ? 3 : walk.far > 0.05 ? 2 : 0.8)));
    if (Math.abs(lift) > 0.001) stand(lift);
    if (camera) { inv.copy(group.matrixWorld).invert(); local.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inv); u.uEye.value.copy(local); for (const it of [...parts.values(), ...leaving]) if (it.key.startsWith('sky')) it.obj.position.copy(local); }
  }
  // ---- a film that is seen from somewhere of its own (holo.mjs eyeAt) ----------------------------------------------------
  // The motes are turned and carried until the place they are looked at from is where the person sits. So is all this, by the
  // same turning: a dragon goes round the lighthouse that is there. After the film has been worked out for this frame, not before.
  const F = new THREE.Matrix4(), base = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1); let turned = false;
  // While a film goes about in it, the place stands square, by its own numbers: its own slow sway and the step up over a rise come
  // out, over a second. A lamp a film lit at the top of a lighthouse hung in the air a street away from it (25 Dec 2026).
  const sq = { q: new THREE.Quaternion(), p: new THREE.Vector3(), go: 0, t: 0 }, E3 = new THREE.Euler();
  function seenFrom(pose, seat, camera) {
    if (!place || !pose) { turned = false; sq.go = 0; return; }
    if (!turned) { turned = true; sq.t = u.uT.value; }
    sq.go = Math.min(1, sq.go + Math.max(0, Math.min(0.1, u.uT.value - sq.t))); sq.t = u.uT.value;
    const g = sq.go * sq.go * (3 - 2 * sq.go); sq.q.setFromEuler(E3.set(walk.pitch * D, walk.yaw * D, 0, 'XYZ')); sq.p.set(0, 0, 0);
    group.quaternion.slerp(sq.q, g); group.position.lerp(sq.p, g);
    group.updateMatrix(); base.copy(group.matrix);
    // straight back to where they sit, and before that turned about the eye
    F.makeRotationFromQuaternion(pose.q); const e = pose.at.clone().applyQuaternion(pose.q); F.setPosition(-e.x, -e.y, seat - e.z);
    base.premultiply(F); base.decompose(group.position, group.quaternion, group.scale); group.scale.copy(ONE); group.updateMatrixWorld();
    if (camera) { inv.copy(group.matrixWorld).invert(); local.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inv); u.uEye.value.copy(local); const d = new THREE.Vector3(0, 0, -1).transformDirection(inv); u.uAhead.value.set(d.x * 5, d.z * 5); for (const it of [...parts.values(), ...leaving]) if (it.key.startsWith('sky')) it.obj.position.copy(local); }
  }
  // WHAT IS BEHIND A FILM (25 Dec 2026). A gold boat before a gold dawn could not be seen. So the place is drawn a second time, alone and
  // no larger than a stamp, a few times a second, and each mote looks up there how bright it is behind itself (body.js, FRAG).
  let stamp = null, stamps = 0;
  /** → the picture of it, or null when nothing here is bright enough to lose a mote in. */
  function behind(renderer, camera) {
    if (!place || Math.max(...place.sky.slice(0, 3).map(lightOf), lightOf(place.fog?.c || '#000000')) < 0.05) { stamps = 0; return null; }
    stamp ||= new THREE.WebGLRenderTarget(96, 64, { type: THREE.HalfFloatType, depthBuffer: true, stencilBuffer: false, generateMipmaps: false });
    if (stamps++ % 6 === 0) { const was = renderer.getRenderTarget(), auto = renderer.autoClear; renderer.autoClear = true; renderer.setRenderTarget(stamp); try { renderer.render(group, camera); } finally { renderer.setRenderTarget(was); renderer.autoClear = auto; } }
    return stamp.texture;
  }
  /** How low an eye may be at a point of the room, or null where there is no ground to be under. */
  const lowAt = (x, y, z) => { if (!place || (!place.land && !place.sea)) return -1e3; const n = (lift || 0) * (1 - sq.go); const g = (a, b) => Math.max(place.land ? landUp(place.land, a + u.uGo.value.x, b + u.uGo.value.y, u.uT.value) : -40, place.sea ? place.sea.y : -40); let top = -40; for (const [ax, az] of ROUND) top = Math.max(top, g(x + ax, z + az)); return top - n + 0.6; };
  // ---- going about in it (walk.mjs) -----------------------------------------------------------------------------------
  /** Where a line from the eye through that point meets the ground or the water, in the place's own numbers; or null for the sky. */
  function groundAt(ray) {
    if (!place) return null; inv.copy(group.matrixWorld).invert(); const o = ray.origin.clone().applyMatrix4(inv), d = ray.direction.clone().transformDirection(inv);
    for (let r = 1, was = 0; r < 76; was = r, r += 0.35 + r * 0.05) {
      const a = o.x + d.x * r, b = o.z + d.z * r, y = o.y + d.y * r, g = Math.max(place.land ? landUp(place.land, a + u.uGo.value.x, b + u.uGo.value.y, u.uT.value) : -40, place.sea ? place.sea.y : -40);
      if (y <= g) { const m = (r + was) / 2; return { x: o.x + d.x * m + walk.x, z: o.z + d.z * m + walk.z }; }
    }
    return null;
  }
  /** What is called that, the nearest of them, or null. */
  function find(name) {
    const w = String(name).toLowerCase(), key = [...stands.keys()].find((k) => k.toLowerCase() === w) || [...stands.keys()].find((k) => k.toLowerCase().replace(/s$/, '') === w.replace(/s$/, '')) || w.split('-').map((v) => [...stands.keys()].find((k) => k.toLowerCase() === v)).find(Boolean);
    const s = key && stands.get(key); if (!s) return null; let best = null;
    // in a place that goes by, a thing comes round again: where it is now, as the card has it
    const goes = !!place.go, w2 = s.many && s.to ? s.to : FAR, by = (v, gone, on) => (goes ? ((((v - gone + w2) % (2 * w2)) + 2 * w2) % (2 * w2)) - w2 + on : v);
    for (let i = 0; i < s.at.length; i += 4) { const x = by(s.at[i], u.uGo.value.x, walk.x), z = by(s.at[i + 2], u.uGo.value.y, walk.z), r = Math.hypot(x - walk.x, z - walk.z); if ((goes || Math.hypot(x, z) < 76) && (!best || r < best.away)) best = { name: key, x, z, r: s.wide * s.at[i + 3], tall: s.tall * s.at[i + 3], away: r }; }
    return best;
  }
  const roam = {
    get out() { return !!place && walk.out; }, get going() { return walk.out && walk.going; }, look: (a, b) => walk.look(a, b), step: (n) => walk.step(n), hold: (a, b) => walk.hold(a, b),
    /** A double tap: there, stopping a little short of it. On the sky, a way off in that direction. */
    toward(ray) {
      if (!place) return false; const at = groundAt(ray); let gx, gz;
      if (at) { const dx = at.x - walk.x, dz = at.z - walk.z, d = Math.hypot(dx, dz) || 1, k = Math.max(0, d - 2.5) / d; gx = walk.x + dx * k; gz = walk.z + dz * k; walk.to(gx, gz, d > 4 ? bearingTo(dx, dz) : null, still()); }
      else { inv.copy(group.matrixWorld).invert(); const d = ray.direction.clone().transformDirection(inv), l = Math.hypot(d.x, d.z) || 1; walk.to(walk.x + d.x / l * 14, walk.z + d.z / l * 14, bearingTo(d.x, d.z), still()); }
      return true;
    },
    /** A line of its AI's, or a person's: `walk lighthouse`. → was there anywhere to go? */
    say(line, wide = 30) {
      const w = place && readWalk(line); if (!w) return false;
      if (w.back) { walk.to(0, 0, 0, still()); return true; } if (w.turn) { walk.look(w.turn, 0); return true; } if (w.on) { const n = headed(walk.yaw); walk.to(walk.x + n.x * w.on, walk.z + n.z * w.on, walk.yaw, still()); return true; }
      const s = find(w.to); if (!s) return false;
      if (goV.length() > 2.5) { walk.look(shorter(walk.yaw, bearingTo(s.x - walk.x, s.z - walk.z)), 0); return true; }    // too fast to be walked to: they turn to it
      s.x -= goV.x * 3; s.z -= goV.y * 3; const p = standBefore(walk, s, wide); walk.to(p.x, p.z, p.look, still()); return true;
    },
    /** Where they stand, in few words from the place itself: what is near, and how far they have come. null: where it was written from. */
    get where() {
      if (!place || !walk.out) return null; let near = null; for (const [name, s] of stands) if (!s.many) { const f = find(name); if (f && f.away < f.r + 16 && (!near || f.away - f.r < near.away - near.r)) near = f; }
      return { far: Math.round(walk.far), near: near ? near.name : null };
    },
  };
  return {
    group, u, show, tick, roam, seenFrom, behind, lowAt, strike: () => { if (!still() && u.uT.value - flashAt > 1.4) flashAt = u.uT.value; }, asWritten: (camera, see) => { if (!place || !walk.out) return see(); const was = lift, o = over; return walk.asWritten(() => { lift = null; tick(0, u.uT.value, camera, 900); try { return see(); } finally { lift = was; over = o; } }); }, get place() { return place; }, get moving() { return leaving.size > 0 || [...parts.values()].some((o) => !o.ready || o.fade < 1); },
    /** A hologram is on: a bright place goes down as a theatre does, and comes back up after it. */
    house(on, set) { film = on; stageSet = !!set; }, get glare() { return glareOf(place) * (1 - u.uHouse.value / HOUSE); },
    tap(t) { tapAt = t; }, hear(v) { if (Number.isFinite(v)) level = Math.max(level, Math.min(1, v)); }, glow(c) { u.uOrb.value.set(c.r, c.g, c.b); },
    clear() { for (const it of [...parts.values(), ...leaving]) { it.gone = true; if (it.ready) free(it); } parts.clear(); leaving.clear(); first = true; place = null; },
  };
}
