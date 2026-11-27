const canvas = document.querySelector("#signal-canvas");
const context = canvas.getContext("2d");
const total = 767;
const positives = new Set(Array.from({ length: 37 }, (_, index) => ((index * 193 + 616) % total)));

function draw() {
  const { width, height } = canvas.getBoundingClientRect();
  if (!context || !width || !height) return;
  const density = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  context.setTransform(density, 0, 0, density, 0, 0);

  context.lineWidth = 1;
  context.strokeStyle = "#b1d7b713";
  const grid = 25;
  for (let x = 21; x < width - 18; x += grid) {
    context.beginPath();
    context.moveTo(x + .5, 53);
    context.lineTo(x + .5, height - 51);
    context.stroke();
  }
  for (let y = 55; y < height - 43; y += grid) {
    context.beginPath();
    context.moveTo(21, y + .5);
    context.lineTo(width - 21, y + .5);
    context.stroke();
  }

  const orbit = [];
  const loops = 24;
  const aspect = width < 450 ? .96 : 1;
  for (let i = 0; i < total; i++) {
    const loop = Math.floor(i / 32);
    const theta = (i % 32) * Math.PI / 16;
    const latitude = (loop / (loops - 1) - .5) * Math.PI * .96;
    const radial = Math.cos(latitude) * (1 + .075 * Math.sin(3 * theta + 1.4 * latitude));
    const x = radial * Math.cos(theta);
    const z = radial * Math.sin(theta);
    const y = Math.sin(latitude);
    const screenX = x * .88 + y * .43;
    const screenY = y * .72 - x * .34 - z * .48;
    orbit.push({
      x: width * .57 + screenX * width * .39 * aspect,
      y: height * .492 + screenY * height * .32,
      z,
      stroke: positives.has(i),
    });
  }

  context.strokeStyle = "#98dfb71c";
  for (let loop = 0; loop < loops; loop++) {
    context.beginPath();
    const ring = orbit.slice(loop * 32, (loop + 1) * 32);
    context.moveTo(ring[0].x, ring[0].y);
    for (const point of ring.slice(1)) context.lineTo(point.x, point.y);
    if (ring.length === 32) context.closePath();
    context.stroke();
  }

  const ordered = orbit.sort((a, b) => Number(a.stroke) - Number(b.stroke) || a.z - b.z);
  for (const point of ordered) {
    const depth = (point.z + 1) / 2;
    const size = (point.stroke ? 1.7 : .9) + depth * (point.stroke ? .8 : .95);
    context.fillStyle = point.stroke ? "#f8ca87" : `rgba(152,230,188,${.36 + depth * .57})`;
    context.beginPath();
    context.arc(point.x, point.y, size, 0, Math.PI * 2);
    context.fill();
  }
}

new ResizeObserver(draw).observe(canvas);
draw();
