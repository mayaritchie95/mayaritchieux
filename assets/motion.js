/* Maya Ritchie UX: live 3D and motion layer.
   Built to hold up on real phones:
   - WebGL silk renders at reduced resolution, caps at 30fps on touch devices,
     pauses when off screen or in a background tab, and falls back to the CSS background.
   - 3D card tilt uses only transforms (GPU), pointer on desktop, scroll position on touch.
   - Everything is skipped for people who ask their device for reduced motion. */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && matchMedia('(pointer: fine)').matches;
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  /* ---------- 1. Liquid gold silk (WebGL) behind royal heroes ---------- */
  var FRAG = [
    'precision mediump float;',
    'uniform vec2 r;uniform float t;uniform vec2 m;',
    'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
    ' return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
    'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}',
    'void main(){',
    ' vec2 uv=gl_FragCoord.xy/r;vec2 p=uv*vec2(r.x/r.y,1.)*1.6;',
    ' p+=(m-.5)*.18;',
    ' float q=fbm(p+vec2(t*.035,-t*.02));',
    ' float w=fbm(p*1.3+q*1.6+vec2(-t*.025,t*.03));',
    ' float folds=sin((p.x*1.2+p.y*.6)*3.+w*6.2-t*.12);',
    ' float sheen=pow(smoothstep(.6,1.,folds*.5+.5),4.);',
    ' vec3 royal=vec3(.137,.078,.29),deep=vec3(.07,.035,.16),gold=vec3(.89,.76,.45);',
    ' vec3 c=mix(deep,royal,smoothstep(.15,.85,w));',
    ' c+=gold*sheen*.42*smoothstep(.1,.9,uv.x+.25);',
    ' c+=gold*.06*smoothstep(.6,1.,q);',
    ' c*=1.-.35*length(uv-vec2(.25,.6));',
    ' gl_FragColor=vec4(c,1.);}'
  ].join('\n');
  var VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

  function silk(host) {
    var cv = document.createElement('canvas');
    cv.className = 'silk'; cv.setAttribute('aria-hidden', 'true');
    var gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return;
    var sh = function (type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
    var vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var uR = gl.getUniformLocation(pr, 'r'), uT = gl.getUniformLocation(pr, 't'), uM = gl.getUniformLocation(pr, 'm');
    host.insertBefore(cv, host.firstChild); host.classList.add('has-silk');

    var scale = fine ? 0.6 : 0.4;          // render below screen resolution, then let CSS scale it up
    var minGap = fine ? 0 : 1000 / 30;     // 30fps cap on phones and tablets
    var mx = .5, my = .5, tx = .5, ty = .5, visible = true, last = 0, start = performance.now(), raf = 0;
    var size = function () {
      var w = host.clientWidth, h = host.clientHeight;
      cv.width = Math.max(1, Math.round(w * scale)); cv.height = Math.max(1, Math.round(h * scale));
      gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(uR, cv.width, cv.height);
    };
    var draw = function (now) {
      raf = 0;
      if (!visible || document.hidden) return;
      if (now - last >= minGap) {
        last = now; mx += (tx - mx) * .05; my += (ty - my) * .05;
        gl.uniform1f(uT, (now - start) / 1000); gl.uniform2f(uM, mx, my);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    var go = function () { if (!raf) raf = requestAnimationFrame(draw); };
    size(); requestAnimationFrame(function (n) { cv.classList.add('on'); draw(n); });
    addEventListener('resize', function () { size(); go(); }, { passive: true });
    if (fine) host.addEventListener('pointermove', function (e) { var r = host.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = 1 - (e.clientY - r.top) / r.height; }, { passive: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) go(); }).observe(host);
    document.addEventListener('visibilitychange', go);
    /* release the context when leaving the page so back/forward never hits Safari's context limit */
    addEventListener('pagehide', function () { cancelAnimationFrame(raf); var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); });
    addEventListener('pageshow', function (e) { if (e.persisted) { cv.remove(); host.classList.remove('has-silk'); silk(host); } }, { once: true });
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); cancelAnimationFrame(raf); cv.remove(); host.classList.remove('has-silk'); });
  }
  /* one live WebGL context per page on phones (Safari keeps a low cap and a tight GPU memory budget) */
  /* heroes get the full 3D scene (scene3d.js); the silk alone dresses the closing call to action on desktop */
  /* the shared live layer (scene3d.js) now paints the silk behind every purple section */

  if (reduce) return;

  /* ---------- 2. Paper-poster 3D tilt with glare ---------- */
  var cards = $$('.hub-card, .plan, .pkg, .pain, .res, .tile, .gl-item');
  cards.forEach(function (c) { c.classList.add('t3d'); if (!c.querySelector('.glare')) { var g = document.createElement('span'); g.className = 'glare'; g.setAttribute('aria-hidden', 'true'); c.appendChild(g); } });

  if (fine) {
    cards.forEach(function (c) {
      var raf = 0, e0;
      var apply = function () {
        raf = 0; var r = c.getBoundingClientRect(), x = (e0.clientX - r.left) / r.width, y = (e0.clientY - r.top) / r.height;
        c.style.setProperty('--ry', ((x - .5) * 9).toFixed(2) + 'deg'); c.style.setProperty('--rx', ((.5 - y) * 7).toFixed(2) + 'deg');
        c.style.setProperty('--gx', (x * 100).toFixed(1) + '%'); c.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
      };
      c.addEventListener('pointermove', function (e) { e0 = e; if (!raf) raf = requestAnimationFrame(apply); });
      c.addEventListener('pointerenter', function () { c.classList.add('tilting'); });
      c.addEventListener('pointerleave', function () { c.classList.remove('tilting'); c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
    });
  } else {
    /* phones: cards settle from a gentle 3D lean into place as they scroll in */
    var ticking = false;
    var lean = function () {
      ticking = false; var vh = innerHeight;
      cards.forEach(function (c) {
        var r = c.getBoundingClientRect();
        if (r.bottom < -50 || r.top > vh + 50) return;
        var p = Math.min(1, Math.max(-1, (r.top + r.height / 2 - vh / 2) / (vh / 2)));
        c.style.setProperty('--rx', (p * 7).toFixed(2) + 'deg');
        c.style.setProperty('--gy', (50 + p * 40).toFixed(1) + '%');
      });
    };
    addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(lean); } }, { passive: true });
    lean();
  }

  /* ---------- 3. Work showcase: 3D page-turn between projects, swipe on phones ---------- */
  var stage = document.getElementById('stage'), frame = document.getElementById('frame');
  var tabs = $$('.proj');
  if (stage && frame && tabs.length) {
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        frame.classList.remove('turn'); void frame.offsetWidth; frame.classList.add('turn');
        if (!fine) {
          var L = t.parentNode; L.scrollLeft = t.offsetLeft - L.offsetLeft - (L.clientWidth - t.offsetWidth) / 2;
          var r = stage.getBoundingClientRect();
          if (r.top < 70 || r.top > innerHeight * .45) window.scrollBy({ top: r.top - 150, behavior: 'smooth' });
        }
      });
    });
    var sx = 0, sy = 0;
    stage.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return;
      var cur = tabs.findIndex(function (t) { return t.getAttribute('aria-selected') === 'true'; });
      var nx = (cur + (dx < 0 ? 1 : -1) + tabs.length) % tabs.length;
      tabs[nx].click();
    }, { passive: true });
  }

  /* ---------- 4. Headlines rise in with a 3D fold as they enter ---------- */
  if ('IntersectionObserver' in window) {
    var heads = $$('main h2');
    heads.forEach(function (h) { h.classList.add('fold'); });
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    heads.forEach(function (h) { io.observe(h); });
  }
})();
