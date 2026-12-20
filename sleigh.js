const sleigh = (() => {
  const canvas = document.getElementById('sleigh');
  const ctx = canvas.getContext('2d');
  const sprites = new Image();
  sprites.src = 'img/sleigh.png';
  let frame;

  function stop() {
    cancelAnimationFrame(frame);
    canvas.hidden = true;
  }

  function paint(figure) {
    const { x, y, angle, size, deer } = figure;
    const side = sprites.naturalHeight;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.shadowColor = '#ffefbd';
    ctx.shadowBlur = size * .065;
    ctx.drawImage(sprites, deer ? side : 0, 0, side, side, -size / 2, -size / 2, size, size);
    ctx.restore();
  }

  function harness(a, b) {
    const x = a.x + (a.deer ? .2 : .41) * a.size;
    const y = a.y + a.angle * (x - a.x);
    const end = b.x + b.size * .04;
    for (const sag of [.17, .27]) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo((x + end) / 2, (y + b.y) / 2 + b.size * sag, end, b.y + b.size * .05);
      ctx.strokeStyle = sag === .17 ? '#932e16' : '#dc972c';
      ctx.lineWidth = Math.max(1.3, b.size * .019);
      ctx.stroke();
    }
  }

  function fly() {
    stop();
    if (!ctx || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    canvas.hidden = false;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = w * scale;
    canvas.height = h * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const size = Math.min(w * .24, h * .26, 184);
    const distance = w + 3.6 * size;
    const duration = 3400;
    const sparks = Array.from({ length: 170 }, (_, i) => ({
      born: duration * (.12 + i / 210),
      offset: Math.random() - .5,
      radius: size * (.012 + Math.random() * .028)
    }));

    // Sample one flight path at each harness point so the team leads the sleigh uphill.
    function figure(t, index) {
      const progress = t / duration;
      const x = distance * (progress + .035 * Math.sin(2 * Math.PI * progress))
        + size * (index * 1.04 - 2.8);
      const u = x / w;
      const beat = t / 108 + index * 1.6;
      const y = h * (.71 - .43 * u - .08 * Math.sin(2 * Math.PI * u))
        + size * Math.sin(beat) * (index ? .055 : .018);
      const slope = Math.atan((-.43 - .5 * Math.cos(2 * Math.PI * u)) * h / w);
      const angle = slope * .36 + Math.cos(beat) * (index ? .08 : .025);
      return { x, y, angle, size: size * (index ? .81 : 1), deer: index > 0 };
    }

    for (const spark of sparks) spark.origin = figure(spark.born, 0);
    let start;
    function draw(now) {
      if (!sprites.complete) {
        frame = requestAnimationFrame(draw);
        return;
      }
      if (!sprites.naturalWidth) return stop();
      start ??= now;
      const t = now - start;
      if (t > duration + 700) return stop();
      ctx.clearRect(0, 0, w, h);
      for (const spark of sparks) {
        const age = (t - spark.born) / 900;
        if (age < 0 || age > 1) continue;
        const origin = spark.origin;
        const x = origin.x - size * (.32 + .3 * age);
        const y = origin.y + size * (.36 + age * (.24 + spark.offset));
        const r = spark.radius * (1 - age);
        ctx.globalAlpha = (1 - age) * (.8 + .2 * Math.cos(age * 20));
        ctx.fillStyle = spark.offset > 0 ? '#ffbc38' : '#fff5bd';
        ctx.beginPath();
        ctx.moveTo(x, y - 2 * r);
        ctx.quadraticCurveTo(x, y, x + 1.5 * r, y);
        ctx.quadraticCurveTo(x, y, x, y + 2 * r);
        ctx.quadraticCurveTo(x, y, x - 1.5 * r, y);
        ctx.quadraticCurveTo(x, y, x, y - 2 * r);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      const team = [0, 1, 2].map(i => figure(t, i));
      team.forEach(paint);
      harness(team[0], team[1]);
      harness(team[1], team[2]);
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
  }
  return { fly, stop };
})();
