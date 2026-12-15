// THE ORB, OVER EVERYTHING, WHILE IT USES THIS COMPUTER. Colin, 2026-10-19:
// "your orb as a transparent entity with its own cursor that floats around
// showing what is being accessed / clicked / interacted with ... visually
// appealing to the user in a way that shows what you're doing".
//
// One transparent window over the main display: it never takes a click
// (setIgnoreMouseEvents), never takes focus, sits above full-screen apps, and
// draws a small living orb of light that flies to where the next action will
// land, says in a line what it is about to do, and blooms when it clicks. It is
// shown by the engine's 'computer.action' and hidden by 'computer.stopped' or
// a few quiet seconds after the last step under way has ended (0.3.40: the
// engine says each step's end, 'computer.acted', and the most it can take,
// holdMs; an engine before 0.3.40 says neither, and a step gets a few quiet
// seconds from when it was shown, as before). Esc stops the orb's control
// while it is shown (the shortcut is held only then, and a moment after an Esc
// stop, so a double press is swallowed; Esc belongs to every other app
// otherwise, and the bar offers it only while it truly holds it). While macOS may be asking the person something
// ('computer.asking'), the bar says so, and that the answer is theirs.

const { BrowserWindow, screen, globalShortcut } = require('electron');

const BAR = 'your orb is using this computer · Esc to stop';
// (0.3.40) while an empty keystroke may be waiting on macOS's question: Esc is still the orb's stop (the question never
// gets it), so the question is answered with a click, the person's own
const ASKING_BAR = 'macOS may be asking you something; the answer is yours · Esc to stop';
const QUIET_MS = 8000;   // a few quiet seconds after the last step: the orb goes back into its room
// (0.3.40) after an Esc stop, Esc stays the bar's this long, so a double press never reaches the window in front (on
// macOS's question, Esc is Don't Allow)
const ESC_AFTER_MS = 3000;
const ESC_TAIL = ' · Esc to stop';   // (0.3.40) said only while Esc is truly the bar's
const LATER = (fn, ms) => { const t = setTimeout(fn, ms); return () => clearTimeout(t); };   // later(fn, ms) → cancel()

const PAGE = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;height:100%;background:transparent;overflow:hidden;font:500 13px -apple-system,system-ui,sans-serif}
#orb{position:fixed;left:0;top:0;width:64px;height:64px;margin:-32px 0 0 -32px;pointer-events:none;
  transition:transform .42s cubic-bezier(.22,1,.36,1);will-change:transform}
/* it has to read on a white page as well as a dark one, the way a cursor is
   white outlined in black: a dark halo under the light (seen 2026-10-19, when
   the first version was a ghost on a white window) */
#orb canvas{width:64px;height:64px;filter:drop-shadow(0 0 1.5px rgba(6,8,18,.75)) drop-shadow(0 0 12px rgba(120,140,255,.75))}
#tag{position:fixed;left:0;top:0;transform:translate(36px,-10px);pointer-events:none;white-space:nowrap;
  padding:7px 12px 8px;border-radius:12px;color:#f4f6fb;letter-spacing:.01em;
  background:linear-gradient(168deg,rgba(74,81,92,.82),rgba(19,21,26,.9));
  box-shadow:0 0 0 1px rgba(190,198,208,.42),inset 0 1px 0 rgba(255,255,255,.16),0 14px 34px -12px rgba(0,0,0,.7);
  opacity:0;transition:opacity .2s, transform .42s cubic-bezier(.22,1,.36,1)}
.ring{position:fixed;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;pointer-events:none;
  border:2px solid rgba(140,160,255,.95);box-shadow:0 0 0 1px rgba(6,8,18,.55),inset 0 0 0 1px rgba(6,8,18,.35);animation:bloom .6s ease-out forwards}
@keyframes bloom{to{transform:scale(3.4);opacity:0}}
/* ITS OWN CURSOR (Colin: "your orb as a transparent entity with its own
   cursor"). A target ring centred exactly where the action lands, so the orb
   never covers what it is about to touch: it floats just above and to the
   left, the way a hand hovers near the thing it points at. A ring and not an
   arrow because the computer's own pointer moves to the same spot a moment
   later (computer.mjs posts real mouse events), and two arrows on one point
   read as a glitch; the ring sits around the real pointer instead. */
#cur{position:fixed;left:0;top:0;width:30px;height:30px;margin:-15px 0 0 -15px;pointer-events:none;opacity:0;
  transition:transform .42s cubic-bezier(.22,1,.36,1),opacity .2s;will-change:transform;
  filter:drop-shadow(0 0 1px rgba(6,8,18,.8)) drop-shadow(0 0 7px rgba(140,160,255,.7))}
#bar{position:fixed;left:50%;top:18px;transform:translateX(-50%);padding:6px 14px;border-radius:999px;color:#e8ecf4;
  background:rgba(14,16,22,.78);box-shadow:0 0 0 1px rgba(190,198,208,.35);font-size:12px;letter-spacing:.02em}
</style></head><body>
<div id="bar">${BAR}</div>
<div id="orb"><canvas width="128" height="128"></canvas></div><div id="tag"></div>
<svg id="cur" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="9" fill="none" stroke="#a9b6ff" stroke-width="2"/><path d="M15 1v6M15 23v6M1 15h6M23 15h6" stroke="#e8ecff" stroke-width="2" stroke-linecap="round"/></svg>
<script>
const orb=document.getElementById('orb'), tag=document.getElementById('tag'), cur=document.getElementById('cur'), cv=orb.querySelector('canvas'), g=cv.getContext('2d');
const N=420, pts=[]; for(let i=0;i<N;i++){const u=Math.random()*2-1,a=Math.random()*Math.PI*2,r=Math.sqrt(1-u*u);pts.push([r*Math.cos(a),u,r*Math.sin(a)]);}
let t=0, busy=0;
(function draw(){t+=.016;g.clearRect(0,0,128,128);const R=33+3*Math.sin(t*2)+busy*6;
 const halo=g.createRadialGradient(64,64,R*.35,64,64,R*1.25);halo.addColorStop(0,'rgba(8,10,24,.38)');halo.addColorStop(1,'rgba(8,10,24,0)');g.fillStyle=halo;g.fillRect(0,0,128,128);
 for(const [x,y,z] of pts){const ca=Math.cos(t*.7),sa=Math.sin(t*.7);const X=x*ca-z*sa,Z=x*sa+z*ca;
  const w=1+.12*Math.sin(t*3+y*4);const px=64+X*R*w, py=64+y*R*w, d=(Z+1)/2;
  g.fillStyle='rgba('+(120+120*d|0)+','+(135+105*d|0)+',255,'+(.35+.6*d)+')';g.fillRect(px,py,1.8,1.8);}
 const c=g.createRadialGradient(64,64,0,64,64,15);c.addColorStop(0,'rgba(255,255,255,.95)');c.addColorStop(.6,'rgba(190,200,255,.5)');c.addColorStop(1,'rgba(160,175,255,0)');g.fillStyle=c;g.fillRect(49,49,30,30);
 busy*=.96;requestAnimationFrame(draw);})();
let at=[innerWidth/2, innerHeight/2]; place();
// the ring on the point; the orb hovering up and to the left of it
// (to the right, near the left edge); the line beside the orb
function place(){
  const ox=at[0]<90?34:-34, oy=at[1]<90?34:-30;
  cur.style.transform='translate('+at[0]+'px,'+at[1]+'px)';
  orb.style.transform='translate('+(at[0]+ox)+'px,'+(at[1]+oy)+'px)';
  tag.style.transform='translate('+(at[0]+(ox<0?16:70))+'px,'+(at[1]+oy-14)+'px)';
}
const WORD={move:'moving to',click:'clicking',double:'double-clicking',right:'right-clicking',scroll:'scrolling',type:'typing',key:'pressing'};
const bar=document.getElementById('bar');
window.say=function(s){bar.textContent=s;};
window.show=function(a){
  if(a.x!=null&&a.y!=null){at=[a.x,a.y];place();cur.style.opacity=1;}
  const what=a.label||(a.action==='type'?'“'+a.text+'”':a.action==='key'?a.key:'');
  tag.textContent=(WORD[a.action]||a.action)+(what?' '+what:'');tag.style.opacity=1;busy=1;
  if(['click','double','right'].includes(a.action)){setTimeout(()=>{const r=document.createElement('div');r.className='ring';r.style.left=at[0]+'px';r.style.top=at[1]+'px';document.body.appendChild(r);setTimeout(()=>r.remove(),700);},420);}
};
</script></body></html>`;

function createOrbOverlay({ onStop, later = LATER }) {
  let win = null;
  let quiet = null;          // takes back the quiet seconds' hide
  let escHeld = false;
  let swallow = null;        // (0.3.40) after an Esc stop: takes back the end of the moment Esc is still the bar's
  let shown = false;
  let words = BAR;           // what the bar says (0.3.40)
  const under = new Map();   // (0.3.40) the steps under way: each one's number → takes back its backstop

  function ensure() {
    if (win && !win.isDestroyed()) return win;
    const b = screen.getPrimaryDisplay().bounds;
    win = new BrowserWindow({
      x: b.x, y: b.y, width: b.width, height: b.height,
      transparent: true, frame: false, hasShadow: false, resizable: false, movable: false,
      focusable: false, skipTaskbar: true, alwaysOnTop: true, fullscreenable: false, show: false,
      webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, javascript: true },
    });
    win.setIgnoreMouseEvents(true);
    win.setAlwaysOnTop(true, 'screen-saver');
    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(PAGE));
    win.on('closed', () => { win = null; });
    return win;
  }

  // (0.3.40) Esc is the bar's only when it truly holds it: with another app holding Esc first, register says no, the
  // bar does not offer it, and the next step asks again
  function holdEsc(on) {
    if (on === escHeld) return;
    try {
      if (on) escHeld = globalShortcut.register('Escape', pressed) === true;
      else { escHeld = false; globalShortcut.unregister('Escape'); }
    } catch { escHeld = false; }
  }

  // Esc: the orb's stop, and the bar goes. (0.3.40) Esc stays the bar's a moment more: a second press is swallowed,
  // never the window in front's
  function pressed() {
    if (!shown) return;
    onStop?.();
    swallow?.();
    swallow = later(() => { swallow = null; if (!shown) holdEsc(false); }, ESC_AFTER_MS);
    hide();
  }

  // the words as the bar shows them: "Esc to stop" only while Esc is the bar's (0.3.40)
  const shownWords = () => (escHeld ? words : words.replace(ESC_TAIL, ''));

  // what the bar says, now, or when the page has loaded (0.3.40)
  function say(s) {
    words = s;
    if (win && !win.isDestroyed() && !win.webContents.isLoading()) win.webContents.executeJavaScript(`window.say(${JSON.stringify(shownWords())})`).catch(() => {});
  }

  function show(a) {
    const w = ensure();
    shown = true;
    holdEsc(true);   // (0.3.40) first: the bar offers Esc only if it is its own
    const go = () => {
      if (!shown || w.isDestroyed()) return;   // (0.3.40) stopped while its page loaded: it stays hidden
      w.showInactive();
      w.webContents.executeJavaScript(`window.show(${JSON.stringify({ action: a.action, x: a.x, y: a.y, label: a.label || '', text: a.text || '', key: a.key || '' })})`).catch(() => {});
      w.webContents.executeJavaScript(`window.say(${JSON.stringify(shownWords())})`).catch(() => {});
    };
    if (w.webContents.isLoading()) w.webContents.once('did-finish-load', go); else go();
    quiet?.(); quiet = null;
    // (0.3.40) held while the step is under way: until the engine says its end, or at the latest when it must have
    // ended (holdMs); an engine before 0.3.40 says neither: a few quiet seconds from now, as before
    if (a.id != null && a.holdMs > 0) {
      under.get(a.id)?.();
      under.set(a.id, later(() => ended(a.id), a.holdMs));
    } else quiet = later(hide, QUIET_MS);
  }

  // a step's end, said or at its backstop: with none left under way, a few quiet seconds, then the orb goes back into
  // its room (0.3.40)
  function ended(id) {
    const takeBack = under.get(id);
    if (!takeBack) return;   // let go already: a stop, or the engine gone
    takeBack();
    under.delete(id);
    if (!under.size) { quiet?.(); quiet = later(hide, QUIET_MS); }
  }

  function hide() {
    quiet?.(); quiet = null;
    for (const takeBack of under.values()) takeBack();
    under.clear();
    shown = false;
    if (words !== BAR) say(BAR);   // the next time begins with its own words
    if (!swallow) holdEsc(false);   // (0.3.40) after an Esc stop, still the bar's a moment
    if (win && !win.isDestroyed()) win.hide();
  }

  // the engine's events, as code-host passes them on
  function onEvent(ev) {
    if (ev?.type === 'computer.action') show(ev);
    else if (ev?.type === 'computer.acted') ended(ev.id);
    else if (ev?.type === 'computer.asking') { if (shown) say(ev.on ? ASKING_BAR : BAR); }   // (0.3.40) only on a bar that is up
    else if (ev?.type === 'computer.stopped') hide();
  }

  return { onEvent, hide, destroy: () => { swallow?.(); swallow = null; hide(); if (win && !win.isDestroyed()) win.destroy(); } };
}

module.exports = { createOrbOverlay, PAGE, BAR, ASKING_BAR, QUIET_MS, ESC_AFTER_MS };
