(() => {
  const canvas = document.getElementById('snow');
  const context = canvas.getContext('2d');
  if (!context) return;

  const trail = [];
  let flakes = [];
  let width, height, scale;
  let lastTime = 0;
  let frame;

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * density;
    canvas.height = height * density;
    context.setTransform(density, 0, 0, density, 0, 0);
    scale = Math.min(1.35, Math.max(.68, width / 1000));
    const count = Math.min(230, Math.round(width * height / (4000 * scale ** 2)));
    flakes = Array.from({ length: count }, () => {
      const depth = Math.random();
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        radius: (.6 + depth * 2.15) * scale,
        speed: (16 + depth * 32) * scale,
        phase: Math.random() * Math.PI * 2,
        alpha: .14 + Math.random() * .36
      };
    });
    draw(0);
  }

  function dot(x, y, radius, alpha) {
    context.globalAlpha = alpha;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }

  function draw(dt) {
    context.clearRect(0, 0, width, height);
    context.fillStyle = '#ffe8d3';
    for (const f of flakes) {
      f.phase += dt * .9;
      f.y += dt * f.speed;
      f.x += dt * Math.sin(f.phase) * f.speed * .34;
      if (f.y > height + f.radius) {
        f.y = -f.radius;
        f.x = Math.random() * width;
      }
      dot(f.x, f.y, f.radius, f.alpha * (.8 + .2 * Math.cos(f.phase * 2)));
    }
    for (const p of trail) {
      p.life -= dt * 1.65;
      p.y += dt * 26;
      if (p.life > 0) dot(p.x, p.y, 2.2 * scale * p.life, p.life * .92);
    }
    while (trail.length && trail[0].life <= 0) trail.shift();
  }

  function tick(time) {
    draw(Math.min(.05, (time - lastTime) / 1000));
    lastTime = time;
    frame = requestAnimationFrame(tick);
  }

  function updateMotion() {
    cancelAnimationFrame(frame);
    trail.length = 0;
    if (!document.hidden) {
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  canvas.parentElement.addEventListener('pointermove', event => {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const previous = trail.at(-1);
    if (previous && Math.hypot(previous.x - x, previous.y - y) < 7 * scale) return;
    trail.push({ x, y, life: 1 });
  });
  document.addEventListener('visibilitychange', updateMotion);
  new ResizeObserver(resize).observe(canvas);
  updateMotion();
})();
