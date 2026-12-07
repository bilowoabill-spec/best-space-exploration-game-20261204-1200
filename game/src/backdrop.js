// The deep backdrop: a pre-rendered nebula in two parallax layers and three fields of
// stars, all drifting slower than the world so the ship's motion reads against them.
// Everything is procedural; the nebula tiles are painted once at boot onto offscreen
// canvases and then blitted, wrapped, wherever the camera has wandered.

const TILE_W = 1280;
const TILE_H = 800;

const NEBULA_HUES = [
  [36, 96, 128], // deep teal
  [84, 54, 148], // violet
  [18, 122, 112], // sea green
  [52, 64, 150], // indigo
  [150, 84, 44], // ember, used sparingly
];

function paintNebula(random, blobs, alpha) {
  const canvas = document.createElement('canvas');
  canvas.width = TILE_W;
  canvas.height = TILE_H;
  const ctx = canvas.getContext('2d');
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < blobs; i += 1) {
    const hue = NEBULA_HUES[random.chance(0.12) ? 4 : random.int(0, 3)];
    const x = random.range(0, TILE_W);
    const y = random.range(0, TILE_H);
    const r = random.range(120, 420);
    const a = alpha * random.range(0.5, 1.15);
    // Draw wrapped in both axes so the tile seams never show.
    for (const ox of [-TILE_W, 0, TILE_W]) {
      for (const oy of [-TILE_H, 0, TILE_H]) {
        const grad = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        grad.addColorStop(0, `rgba(${hue[0]}, ${hue[1]}, ${hue[2]}, ${a})`);
        grad.addColorStop(0.55, `rgba(${hue[0]}, ${hue[1]}, ${hue[2]}, ${a * 0.38})`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  return canvas;
}

function makeStars(random, count, maxRadius) {
  const colors = ['#ffffff', '#ffffff', '#cfe8ff', '#ffe9c0', '#b8fff2', '#ffc9d8'];
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: random.range(0, TILE_W),
      y: random.range(0, TILE_H),
      r: random.range(0.5, maxRadius),
      color: random.pick(colors),
      phase: random.range(0, Math.PI * 2),
      twinkle: random.range(0.6, 2.2),
      sparkle: random.chance(0.05),
    });
  }
  return stars;
}

export function createBackdrop(random) {
  const nebulaFar = paintNebula(random, 40, 0.13);
  const nebulaNear = paintNebula(random, 26, 0.1);
  const layers = [
    { stars: makeStars(random, 240, 1.1), parallax: 0.06, alpha: 0.55 },
    { stars: makeStars(random, 170, 1.7), parallax: 0.14, alpha: 0.8 },
    { stars: makeStars(random, 90, 2.4), parallax: 0.28, alpha: 1 },
  ];

  function drawNebula(ctx, tile, camera, view, parallax, alpha) {
    const ox = -((camera.x * parallax) % TILE_W);
    const oy = -((camera.y * parallax) % TILE_H);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = 'lighter';
    for (let x = ox - TILE_W; x < view.width; x += TILE_W) {
      for (let y = oy - TILE_H; y < view.height; y += TILE_H) {
        ctx.drawImage(tile, x, y);
      }
    }
    ctx.restore();
  }

  function drawStars(ctx, layer, camera, view, time) {
    const ox = -((camera.x * layer.parallax) % TILE_W);
    const oy = -((camera.y * layer.parallax) % TILE_H);
    for (const star of layer.stars) {
      const tw = 0.72 + 0.28 * Math.sin(time * star.twinkle + star.phase);
      ctx.globalAlpha = layer.alpha * tw;
      ctx.fillStyle = star.color;
      for (let x = star.x + ox - TILE_W; x < view.width; x += TILE_W) {
        if (x < -6) continue;
        for (let y = star.y + oy - TILE_H; y < view.height; y += TILE_H) {
          if (y < -6) continue;
          ctx.beginPath();
          ctx.arc(x, y, star.r, 0, Math.PI * 2);
          ctx.fill();
          if (star.sparkle) {
            const len = star.r * 5.5;
            ctx.globalAlpha = layer.alpha * tw * 0.5;
            ctx.strokeStyle = star.color;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x - len, y);
            ctx.lineTo(x + len, y);
            ctx.moveTo(x, y - len);
            ctx.lineTo(x, y + len);
            ctx.stroke();
            ctx.globalAlpha = layer.alpha * tw;
          }
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  /** Paint the void behind everything, in logical view coordinates. */
  function draw(ctx, camera, view, time) {
    const grad = ctx.createLinearGradient(0, 0, view.width * 0.4, view.height);
    grad.addColorStop(0, '#070b18');
    grad.addColorStop(0.55, '#05070f');
    grad.addColorStop(1, '#0a0d1c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, view.width, view.height);
    drawNebula(ctx, nebulaFar, camera, view, 0.05, 0.85);
    drawStars(ctx, layers[0], camera, view, time);
    drawNebula(ctx, nebulaNear, camera, view, 0.16, 0.7);
    drawStars(ctx, layers[1], camera, view, time);
    drawStars(ctx, layers[2], camera, view, time);
  }

  return { draw };
}
