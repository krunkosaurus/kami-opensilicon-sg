(() => {
  const board = document.querySelector(".qr-board");
  const signal = document.querySelector(".qr-signal");
  const context = board?.getContext("2d");
  const glow = signal?.getContext("2d");
  if (!context || !glow || getComputedStyle(board).position !== "absolute") return;
  const frame = board.parentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  board.hidden = false;
  signal.hidden = false;

  // Each trace gives its position on the die, its 45° bend, its reach,
  // and whether it is a coloured trace or an end of the signal path.
  const top = [
    [.10, -.19, .88], [.16, -.16, .70], [.22, -.12, .55],
    [.39, -.06, .68], [.47, 0, .93, "input"], [.55, .08, .72],
    [.77, .12, .56], [.83, .16, .73], [.89, .19, .87],
  ];
  const side = [
    [.13, -.19, .82], [.20, -.15, .64], [.28, -.10, .89, true],
    [.46, -.09, .62], [.53, .06, .86], [.62, .12, .72],
    [.74, .11, .59], [.81, .17, .92], [.88, .19, .74, "output"],
  ];
  const bottom = [
    [.06, -.21, .55], [.115, -.14, .41], [.17, -.09, .57, true],
    [.82, .10, .56], [.88, .15, .41], [.94, .21, .55],
  ];
  const travelTime = 5100;
  const cycleTime = 14000;
  let drawing;
  let motionFrame = 0;
  let timer = 0;

  function stroke(ctx, points, width, colour, lift = 0) {
    ctx.beginPath();
    points.forEach(([x, y], index) => {
      if (!index) ctx.moveTo(x, y + lift);
      else ctx.lineTo(x, y + lift);
    });
    ctx.lineWidth = width;
    ctx.strokeStyle = colour;
    ctx.stroke();
  }

  function via(x, y, radius, coloured) {
    const rings = [
      [y + 1, radius + 1, "#eee8dd"],
      [y, radius, coloured ? "#935c80" : "#aaa092"],
      [y, radius * .43, coloured ? "#542f48" : "#776a5f"],
    ];
    for (const [vertical, size, colour] of rings) {
      context.beginPath();
      context.arc(x, vertical, size, 0, Math.PI * 2);
      context.fillStyle = colour;
      context.fill();
    }
  }

  function turn(x, y, radius, startAngle, endAngle) {
    return Array.from({ length: 5 }, (_, step) => {
      const angle = startAngle + (endAngle - startAngle) * step / 4;
      return [x + radius * Math.cos(angle), y + radius * Math.sin(angle)];
    });
  }

  function signalPath(input, output, base, end, offset, radius) {
    const left = base - offset;
    const right = end + offset;
    const upper = left;
    const lower = right;
    const points = [
      ...input.slice(1).reverse(),
      [input[0][0], upper],
      ...turn(left + radius, upper + radius, radius, -Math.PI / 2, -Math.PI),
      ...turn(left + radius, lower - radius, radius, Math.PI, Math.PI / 2),
      ...turn(right - radius, lower - radius, radius, Math.PI / 2, 0),
      [right, output[0][1]],
      ...output.slice(1),
    ];
    let length = 0;
    const segments = [];
    for (let index = 1; index < points.length; index++) {
      const [x, y] = points[index - 1];
      const [nextX, nextY] = points[index];
      const dx = nextX - x;
      const dy = nextY - y;
      const size = Math.hypot(dx, dy);
      if (size < .01) continue;
      segments.push({ x, y, dx, dy, size, start: length });
      length += size;
    }
    return { segments, length };
  }

  function setCanvas(canvas, ctx, width, height, density) {
    canvas.width = Math.ceil(width * density);
    canvas.height = Math.ceil(height * density);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  }

  function drawBoard() {
    const qrSize = frame.clientWidth;
    const width = board.clientWidth;
    const height = board.clientHeight;
    if (!qrSize || !width || !height) return;
    const reach = (width - qrSize) / 2;
    const base = reach;
    const end = reach + qrSize;
    const density = Math.min(devicePixelRatio || 1, 1.6);

    setCanvas(board, context, width, height, density);
    setCanvas(signal, glow, width, height, density);
    context.lineCap = "square";
    context.lineJoin = "miter";
    glow.lineCap = "round";
    glow.lineJoin = "round";

    const trackWidth = Math.max(1.35, qrSize * .0048);
    const viaRadius = Math.max(2.5, qrSize * .0068);
    const edges = [
      [top, (along, out) => [base + along, base - out]],
      [side, (along, out) => [end + out, base + along]],
      [bottom, (along, out) => [base + along, end + out]],
      [side, (along, out) => [base - out, end - along]],
    ];

    let input, output;
    for (const [tracks, alongEdge] of edges) {
      for (const [position, bend, length, trace] of tracks) {
        const lane = position * qrSize;
        const offset = bend * reach;
        const elbow = reach * Math.min(.31, length - Math.abs(bend) - .06);
        const points = [
          alongEdge(lane, 0),
          alongEdge(lane, elbow),
          alongEdge(lane + offset, elbow + Math.abs(offset)),
          alongEdge(lane + offset, reach * length),
        ];
        stroke(context, points, trackWidth * 1.38, "#f4eee4", Math.max(.9, trackWidth * .44));
        stroke(context, points, trace ? trackWidth * 1.25 : trackWidth, trace ? "#84486f" : "#877d72");
        via(...points.at(-1), viaRadius, trace);
        if (alongEdge === edges[0][1] && trace === "input") input = points;
        if (alongEdge === edges[1][1] && trace === "output") output = points;
      }
    }

    const rail = getComputedStyle(frame, "::after");
    const thickness = Number.parseFloat(rail.paddingTop);
    const offset = -Number.parseFloat(rail.top) - thickness / 2;
    const radius = Math.max(.4, Number.parseFloat(rail.borderTopLeftRadius) - thickness / 2);
    drawing = { width, height, thickness, ...signalPath(input, output, base, end, offset, radius) };
  }

  function section(from, to, width, colour) {
    if (to <= from) return;
    const points = [];
    for (const segment of drawing.segments) {
      const { x, y, dx, dy, size, start } = segment;
      if (from >= start + size || to <= start) continue;
      const a = Math.max(0, (from - start) / size);
      const b = Math.min(1, (to - start) / size);
      if (!points.length) points.push([x + a * dx, y + a * dy]);
      points.push([x + b * dx, y + b * dy]);
    }
    if (points.length) stroke(glow, points, width, colour);
  }

  function illuminate(progress) {
    const { length, thickness, width, height } = drawing;
    glow.clearRect(0, 0, width, height);
    const wake = length * .075;
    const head = progress * (length + wake);
    const steps = 8;
    for (let index = 0; index < steps; index++) {
      const strength = (index + 1) / steps;
      const from = Math.max(0, head - wake + wake * index / steps);
      const to = Math.min(length, head - wake + wake * strength);
      const alpha = .88 * strength * strength;
      section(from, to, thickness * .86, `rgba(183,127,169,${alpha})`);
    }
  }

  function startPulse() {
    const started = performance.now();
    function tick(now) {
      if (!drawing) return;
      const progress = Math.min(1, (now - started) / travelTime);
      illuminate(progress);
      if (progress < 1) motionFrame = requestAnimationFrame(tick);
      else timer = setTimeout(startPulse, cycleTime - travelTime);
    }
    motionFrame = requestAnimationFrame(tick);
  }

  function setMotion() {
    clearTimeout(timer);
    cancelAnimationFrame(motionFrame);
    if (drawing) glow.clearRect(0, 0, drawing.width, drawing.height);
    if (!still.matches && !document.hidden) timer = setTimeout(startPulse, 1700);
  }

  drawBoard();
  new ResizeObserver(drawBoard).observe(frame);
  still.addEventListener("change", setMotion);
  document.addEventListener("visibilitychange", setMotion);
  setMotion();
})();
