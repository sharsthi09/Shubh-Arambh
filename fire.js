// Fire embers rising across the whole site
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var canvas = document.createElement('canvas');
  canvas.className = 'fire-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  var ctx = canvas.getContext('2d');
  var w, h, embers = [];

  // one pre-drawn glow, reused for every ember (cheap on phones)
  var glow = document.createElement('canvas');
  glow.width = glow.height = 32;
  var g = glow.getContext('2d');
  var grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,240,190,1)');
  grad.addColorStop(0.25, 'rgba(255,170,50,0.9)');
  grad.addColorStop(1, 'rgba(255,80,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);

  function make(anywhere) {
    return {
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : h + 20,
      size: 4 + Math.random() * 9,
      speed: 25 + Math.random() * 60,   // px per second
      phase: Math.random() * 6.28,
      age: 0,
      life: 4 + Math.random() * 8       // seconds
    };
  }

  function resize() {
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    var count = w < 760 ? 35 : 80;      // change these for more or fewer particles
    if (embers.length !== count) {
      embers = [];
      for (var i = 0; i < count; i++) embers.push(make(true));
    }
  }

  var last = performance.now();
  function frame(now) {
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < embers.length; i++) {
      var e = embers[i];
      e.age += dt;
      e.y -= e.speed * dt;
      e.x += Math.sin(e.age * 2 + e.phase) * 18 * dt;
      if (e.age > e.life || e.y < -20) { embers[i] = make(false); continue; }
      var fade = Math.min(e.age, 1) * (1 - e.age / e.life);
      ctx.globalAlpha = fade * (0.75 + 0.25 * Math.sin(e.age * 9 + e.phase));
      ctx.drawImage(glow, e.x - e.size / 2, e.y - e.size / 2, e.size, e.size);
    }
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
})();