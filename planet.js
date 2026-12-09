"use strict";

// The planet is a procedural sphere. Its terrain is generated once, then
// sampled at a changing longitude as the planet turns.
function makePlanetTexture(width, height) {
  const texture = new Uint8ClampedArray(width * height * 3);

  function lattice(x, y, period) {
    x = ((x % period) + period) % period;
    let value = Math.imul(x + 107, 374761393) ^ Math.imul(y + 391, 668265263);
    value = Math.imul(value ^ (value >>> 13), 1274126177);
    return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
  }

  function noise(u, v, frequency) {
    const x = u * frequency;
    const y = v * frequency;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    let a = x - ix;
    let b = y - iy;
    a = a * a * (3 - 2 * a);
    b = b * b * (3 - 2 * b);
    const top = lattice(ix, iy, frequency) * (1 - a) + lattice(ix + 1, iy, frequency) * a;
    const bottom = lattice(ix, iy + 1, frequency) * (1 - a) + lattice(ix + 1, iy + 1, frequency) * a;
    return top * (1 - b) + bottom * b;
  }

  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const offset = y * width * 3 + x * 3;
      const e = noise(u, v * .56, 7) * .56 + noise(u, v, 15) * .23
        + noise(u, v, 39) * .12 + noise(u, v, 81) * .06 + noise(u, v, 180) * .03;
      const detail = noise(u, v, 222);
      const ice = Math.max(0, (Math.abs(v - .5) - .37) * 8);
      const hills = Math.max(0, e - .53);
      const cloudWarp = noise(u, v, 9) * .09;
      const cloud = Math.max(0, noise(u + cloudWarp, v * 1.7 + cloudWarp, 15) * .61
        + noise(u, v * 2.2, 46) * .27 + detail * .12 - .59) * 2.35;
      let red = 19 + e * 30 + detail * 9;
      let green = 56 + e * 47 + detail * 12;
      let blue = 73 + e * 45 + detail * 15;

      if (e > .52) {
        const coast = Math.max(0, 1 - (e - .52) * 74);
        red = 72 + hills * 310 + detail * 28 + coast * 25 + ice * 69;
        green = 103 + hills * 170 + detail * 30 + coast * 24 + ice * 64;
        blue = 72 + hills * 93 + detail * 18 + coast * 18 + ice * 75;
      }

      texture[offset] = red + (216 - red) * cloud;
      texture[offset + 1] = green + (234 - green) * cloud;
      texture[offset + 2] = blue + (227 - blue) * cloud;
    }
  }
  return texture;
}

function visibleAnimation(target, reduce, paint) {
  let visible = true;
  let frame = 0;
  let last = 0;

  function tick(now) {
    if (now - last > 32) {
      paint(now);
      last = now;
    }
    frame = requestAnimationFrame(tick);
  }

  function update() {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden) return;
    if (reduce.matches) paint(0);
    else frame = requestAnimationFrame(tick);
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }).observe(target);
  }
  document.addEventListener("visibilitychange", update);
  reduce.addEventListener("change", update);
  paint(0);
  update();
}

function startPlanet(canvas, hero, reduce) {
  const context = canvas.getContext("2d");
  if (!context) return;

  const size = canvas.width;
  const textureWidth = 768;
  const textureHeight = 384;
  const texture = makePlanetTexture(textureWidth, textureHeight);
  const image = context.createImageData(size, size);
  const points = [];
  const tau = Math.PI * 2;
  const tilt = -.21;
  const sine = Math.sin(tilt);
  const cosine = Math.cos(tilt);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x + .5 - size / 2) / (size / 2);
      const ny = (size / 2 - y - .5) / (size / 2);
      const length = nx * nx + ny * ny;
      if (length >= 1) continue;
      const nz = Math.sqrt(1 - length);
      const ax = nx * cosine + ny * sine;
      const ay = ny * cosine - nx * sine;
      const latitude = .5 - Math.asin(ay) / Math.PI;
      const longitude = .5 + Math.atan2(ax, nz) / tau;
      const sunshine = Math.max(0, -.59 * nx + .46 * ny + .64 * nz);
      points.push({
        offset: (y * size + x) * 4,
        row: Math.min(textureHeight - 1, Math.floor(latitude * textureHeight)) * textureWidth,
        column: Math.floor(longitude * textureWidth),
        intensity: .16 + sunshine * 1.01,
        rim: (1 - nz) ** 3.6 * (.19 + sunshine * .54),
        specular: Math.max(0, -.39 * nx + .27 * ny + .88 * nz) ** 18 * 16,
        alpha: Math.min(255, (1 - Math.sqrt(length)) * size * 128),
      });
    }
  }

  visibleAnimation(hero, reduce, (now) => {
    const spin = Math.floor((.18 + now * .000021 + (reduce.matches ? 0 : window.scrollY * .00065)) * textureWidth) % textureWidth;
    for (const pixel of points) {
      const { offset, row, column, intensity, rim, specular, alpha } = pixel;
      const color = (row + (column + spin) % textureWidth) * 3;
      image.data[offset] = texture[color] * intensity + rim * 90 + specular;
      image.data[offset + 1] = texture[color + 1] * intensity + rim * 200 + specular;
      image.data[offset + 2] = texture[color + 2] * intensity + rim * 190 + specular;
      image.data[offset + 3] = alpha;
    }
    context.putImageData(image, 0, 0);
  });
}

function startTunnel(canvas, frame, reduce, cameraPosition) {
  const context = canvas.getContext("2d");
  if (!context) return;

  const stars = Array.from({ length: 96 }, (_, index) => {
    const angle = index * 2.399963;
    return { angle, depth: (index * .5372) % 1, brightness: .23 + (index % 6) * .11 };
  });
  let width = 1;
  let height = 1;

  function fit() {
    const density = Math.min(window.devicePixelRatio || 1, 1.5);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.max(1, Math.round(width * density));
    canvas.height = Math.max(1, Math.round(height * density));
    context.setTransform(density, 0, 0, density, 0, 0);
    draw(0);
  }

  function draw(now) {
    const camera = cameraPosition();
    const light = document.documentElement.dataset.theme === "light";
    const velocity = now * .000022 + camera.depth;
    const radius = Math.max(width, height) * 1.08;
    const cx = camera.x || width / 2;
    const cy = camera.y || height / 2;
    const contrast = light ? camera.screen : 1;
    const colors = [
      [40, 62, 154, 85, 86, 101],
      [31, 65, 180, 67, 68, 75],
      [103, 65, 161, 89, 70, 94],
      [140, 82, 23, 109, 112, 105],
    ].map(([r, g, b, red, green, blue]) =>
      [r + contrast * red, g + contrast * green, b + contrast * blue].map(Math.round).join(",") + ",");
    const starlight = colors[0];
    context.clearRect(0, 0, width, height);

    for (const star of stars) {
      const depth = (star.depth + velocity) % 1;
      const distance = depth ** 2 * radius;
      const x = cx + Math.cos(star.angle) * distance;
      const y = cy + Math.sin(star.angle) * distance;
      context.fillStyle = "rgba(" + starlight + star.brightness * depth + ")";
      context.fillRect(x, y, 1 + depth * 1.9, 1 + depth * 1.9);
    }

    for (let ring = 0; ring < 14; ring++) {
      const depth = ((ring + velocity * 9) % 14) / 14;
      const scale = depth ** 2 * radius + 8;
      const turn = depth * .8 + .28 + Math.sin(now * .0003) * .14;
      context.beginPath();
      for (let side = 0; side < 6; side++) {
        const angle = (Math.PI / 3) * side + turn;
        const x = cx + Math.cos(angle) * scale;
        const y = cy + Math.sin(angle) * scale;
        if (side === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.closePath();
      context.lineWidth = 1 + depth * 3.5;
      const colorIndex = [0, 2, 1, 3, 0, 2, 3][ring % 7];
      const accented = colorIndex !== 0;
      const intensity = Math.sin(depth * Math.PI) * (accented ? .81 : .54);
      context.strokeStyle = "rgba(" + colors[colorIndex] + intensity + ")";
      if (accented) {
        context.shadowColor = context.strokeStyle;
        context.shadowBlur = 15;
      }
      context.stroke();
      context.shadowBlur = 0;
    }
  }

  if ("ResizeObserver" in window) {
    new ResizeObserver(fit).observe(frame);
  } else {
    window.addEventListener("resize", fit);
  }
  fit();
  visibleAnimation(frame, reduce, draw);
}
