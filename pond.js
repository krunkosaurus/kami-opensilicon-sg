(() => {
  const canvas = document.querySelector(".pond");
  const context = canvas?.getContext("2d");
  if (!context || getComputedStyle(canvas).position !== "absolute") return;
  canvas.hidden = false;

  const poster = canvas.parentElement;
  const intro = poster.querySelector(".intro");
  const scan = poster.querySelector(".scan");
  const footer = poster.querySelector(".foot");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const tau = 2 * Math.PI;
  const fish = [
    { x: .26, phase: .8, speed: .147, scale: .99, interval: 15, first: 2.2, ink: "#946180", shadowInk: "#754760" },
    { x: .74, phase: 2.5, speed: -.127, scale: .79, interval: 19, first: 6.2, ink: "#bf8274", shadowInk: "#a06b60" },
    { x: .52, phase: 1.2, speed: -.147, scale: 1.08, interval: 17, first: 10.2, ink: "#b68363", shadowInk: "#935b56" },
  ];

  let scene;
  let previous = 0;
  let elapsed = 0;
  let frame = 0;
  const drops = [];

  function polygon(points, fill, stroke) {
    context.beginPath();
    for (const [index, [x, y]] of points.entries()) {
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.closePath();
    if (fill) {
      context.fillStyle = fill;
      context.fill();
    }
    if (stroke) {
      context.strokeStyle = stroke;
      context.stroke();
    }
  }

  function crease(points, colour) {
    context.beginPath();
    context.moveTo(...points[0]);
    for (const point of points.slice(1)) context.lineTo(...point);
    context.strokeStyle = colour;
    context.stroke();
  }

  function swim(koi, index, seconds) {
    const lane = index === 2 ? scene.lower : scene.upper;
    const phase = koi.phase + seconds * koi.speed;
    const xRange = scene.width * (scene.mobile ? .23 : index === 2 ? .2 : .115);
    const x = (scene.mobile ? index === 2 ? .56 : .53 : koi.x) * scene.width + Math.cos(phase) * xRange;
    const y = lane.y + Math.sin(phase) * lane.arc + Math.sin(1.3 * phase + index) * lane.arc * .12;
    const dx = -xRange * Math.sin(phase) * koi.speed;
    const dy = lane.arc * (Math.cos(phase) + .156 * Math.cos(1.3 * phase + index)) * koi.speed;
    const tilt = Math.atan2(dy, dx);
    const size = lane.size * koi.scale;
    const relativeTouch = (seconds - koi.first) % koi.interval;
    const brushing = seconds >= koi.first && relativeTouch < .85
      ? Math.sin(Math.PI * relativeTouch / .85) : 0;
    return { x, y, tilt, size: size * (1 + .055 * brushing), brushing };
  }

  function drawKoi(koi, pose, seconds, index) {
    const { x, y, tilt, size, brushing } = pose;
    const flutter = Math.sin(seconds * 2.6 + index * 1.9);
    const tail = .09 * flutter;
    context.save();
    context.translate(x, y);
    context.rotate(tilt);
    context.scale(size, size);
    context.lineJoin = "round";
    context.lineWidth = .0065;

    // The reflected silhouette sits just below the folds and softens their edge.
    context.save();
    context.translate(-.018, .09);
    polygon([[-.99, -.2 + tail], [-.47, -.05], [.21, -.23], [.61, -.095], [.67, .06],
      [.26, .24], [-.47, .11], [-1.01, .29 + tail], [-.77, .06 + tail]], "rgba(62,49,57,.105)");
    context.restore();

    const seam = [-.47, tail * .38];
    const fork = [-.79, tail];
    const topTail = [-1.02, -.24 + tail];
    const bottomTail = [-1.025, .29 + tail];
    polygon([seam, topTail, [-.85, -.055 + tail], fork], "#f7f2e9", "rgba(89,72,82,.32)");
    polygon([seam, fork, bottomTail, [-.72, .18 + tail]], "#d7c5c9", "rgba(89,72,82,.32)");
    polygon([seam, [-.85, -.055 + tail], fork], "#d8cccf");
    polygon([fork, bottomTail, [-.81, .13 + tail]], "#ebe0dd");

    const ridge = [.27, -.022];
    const snout = [.66, -.005];
    const shoulder = [.34, -.181];
    const belly = [.37, .185];
    const upper = [-.12, -.147];
    const lower = [-.11, .156];
    const finDrift = flutter * .027;
    polygon([[.18, -.108], [-.05, -.33 + finDrift], [-.30, -.25 + finDrift], [-.18, -.065]], "#d8cbd0", "rgba(99,74,87,.4)");
    polygon([[.08, .103], [-.105, .39 - finDrift], [-.35, .3 - finDrift], [-.205, .113]], "#f2e9df", "rgba(99,74,87,.36)");
    polygon([[.08, .103], [-.105, .39 - finDrift], [-.233, .246 - finDrift]], "#d7c7cc");

    polygon([seam, upper, shoulder, ridge], "#f9f4eb", "rgba(96,82,81,.30)");
    polygon([shoulder, [.55, -.11], snout, ridge], "#fff9ef", "rgba(96,82,81,.28)");
    polygon([seam, ridge, belly, lower], "#e8dbd6", "rgba(96,82,81,.30)");
    polygon([ridge, snout, [.56, .111], belly], "#f0e3db", "rgba(96,82,81,.29)");

    polygon([[.34, -.165], [.48, -.133], [.42, -.028], [.29, -.022], [.22, -.094]], koi.ink);
    polygon([[.29, -.022], [.42, -.028], [.44, .069], [.315, .145], [.238, .069]], koi.shadowInk);
    polygon([[-.252, -.12], [-.12, -.145], [.002, -.121], [-.066, -.019], [-.205, -.028]], koi.ink);
    polygon([[-.205, -.028], [-.066, -.019], [-.106, .078], [-.238, .082], [-.302, .028]], koi.shadowInk);

    crease([seam, ridge, snout], "rgba(255,252,239,.82)");
    crease([upper, [-.19, -.31 + finDrift]], "rgba(255,252,239,.55)");
    crease([lower, [-.20, .305 - finDrift]], "rgba(159,126,125,.56)");
    crease([[.48, -.132], [.427, -.035]], "rgba(246,232,220,.32)");

    context.fillStyle = "#51404b";
    for (const [eyeX, eyeY] of [[.531, -.055], [.537, .055]]) {
      context.beginPath();
      context.arc(eyeX, eyeY, .016, 0, tau);
      context.fill();
    }
    if (brushing) {
      context.globalAlpha = brushing * .62;
      crease([[.57, -.055], [.655, -.007], [.57, .05]], "#fff9ef");
    }
    context.restore();
  }

  function drawSurface(seconds) {
    const { width, height } = scene;
    const scale = Math.min(width, height);
    for (let band = 0; band < 5; band++) {
      const y = height * (.04 + band * .205);
      const swing = Math.sin(seconds * .13 + band * 1.7) * scale * .042;
      const light = context.createLinearGradient(0, y, width, y + swing);
      light.addColorStop(0, "rgba(255,251,239,0)");
      light.addColorStop(.37, "rgba(255,251,239,.23)");
      light.addColorStop(.73, "rgba(255,251,239,.105)");
      light.addColorStop(1, "rgba(255,251,239,0)");
      context.lineWidth = Math.max(1, scale * (.0015 + band * .00028));
      context.strokeStyle = light;
      context.beginPath();
      context.moveTo(0, y + swing);
      context.bezierCurveTo(width * .32, y + scale * .16 + swing, width * .64, y - scale * .12 - swing, width, y + swing);
      context.stroke();
    }
  }

  function drawDrop(drop, seconds) {
    const age = seconds - drop.born;
    const { x, y, size } = drop;

    if (age < .59) {
      const arc = Math.sin(Math.PI * age / .59);
      context.save();
      context.translate(x + size * age * .16, y - size * arc * .47);
      context.rotate(.28);
      context.beginPath();
      context.moveTo(0, -size * .128);
      context.bezierCurveTo(size * .009, -size * .04, size * .066, size * .005, size * .057, size * .06);
      context.bezierCurveTo(size * .035, size * .118, -size * .073, size * .106, -size * .066, size * .05);
      context.bezierCurveTo(-size * .062, .005 * size, -size * .018, -.074 * size, 0, -.128 * size);
      context.fillStyle = "rgba(255,252,241,.9)";
      context.strokeStyle = "rgba(109,77,102,.56)";
      context.lineWidth = Math.max(1, size * .012);
      context.fill();
      context.stroke();
      context.restore();
    }

    for (let ring = 0; ring < 3; ring++) {
      const progress = (age - .44 - ring * .23) / 1.8;
      if (progress < 0 || progress >= 1) continue;
      const radius = size * (.06 + 1.3 * progress);
      const strength = (1 - progress) ** 1.5 * (1 - ring * .16);
      context.lineWidth = Math.max(.8, size * .014 * (1 - progress * .7));
      for (const [offset, colour] of [[0, `rgba(102,64,91,${strength * .52})`], [-.013, `rgba(255,252,239,${strength * .91})`]]) {
        context.beginPath();
        context.ellipse(x, y + size * offset, radius, radius * .56, -.14, 0, tau);
        context.strokeStyle = colour;
        context.stroke();
      }
    }
  }

  function paint() {
    context.clearRect(0, 0, scene.width, scene.height);
    drawSurface(elapsed);
    fish.forEach((koi, index) => {
      if (scene.mobile && index === 1) return;
      const pose = swim(koi, index, elapsed);
      if (!still.matches && elapsed >= koi.next) {
        drops.push({
          x: pose.x + Math.cos(pose.tilt) * pose.size * .66,
          y: pose.y + Math.sin(pose.tilt) * pose.size * .66,
          born: elapsed, size: pose.size,
        });
        koi.next += koi.interval;
      }
      drawKoi(koi, pose, elapsed, index);
    });
    while (drops.length && elapsed - drops[0].born > 2.72) drops.shift();
    drops.forEach((drop) => drawDrop(drop, elapsed));
  }

  function measure() {
    const bounds = poster.getBoundingClientRect();
    const width = bounds.width;
    const height = bounds.height;
    if (!width || !height) return;
    const textBounds = intro.getBoundingClientRect();
    const scanBounds = scan.getBoundingClientRect();
    const upperEnd = Math.min(textBounds.top, scanBounds.top) - bounds.top;
    const lowerStart = Math.max(textBounds.bottom, scanBounds.bottom) - bounds.top;
    const lowerEnd = footer.getBoundingClientRect().top - bounds.top;
    const lowerRoom = Math.max(0, lowerEnd - lowerStart);
    const mobile = width <= 720;
    const maxSize = Math.min(width * (mobile ? .2 : .115), height * .115, 278);
    scene = {
      width, height, mobile,
      upper: { y: upperEnd * .51, arc: upperEnd * .19, size: Math.min(maxSize, upperEnd * .9) },
      lower: { y: lowerStart + lowerRoom * .48, arc: lowerRoom * .17, size: Math.min(maxSize, lowerRoom * .83) },
    };
    const density = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(3800000 / (width * height)));
    canvas.width = Math.ceil(width * density);
    canvas.height = Math.ceil(height * density);
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    drops.length = 0;
    paint();
  }

  function animate(now) {
    elapsed += previous ? Math.min((now - previous) / 1000, .06) : 0;
    previous = now;
    paint();
    frame = requestAnimationFrame(animate);
  }

  function setMotion() {
    cancelAnimationFrame(frame);
    frame = 0;
    previous = 0;
    drops.length = 0;
    if (still.matches || document.hidden) {
      if (scene) paint();
      return;
    }
    if (scene) frame = requestAnimationFrame(animate);
  }

  fish.forEach((koi) => { koi.next = koi.first; });
  measure();
  new ResizeObserver(measure).observe(poster);
  still.addEventListener("change", setMotion);
  document.addEventListener("visibilitychange", setMotion);
  setMotion();
})();
