(function (global) {
  'use strict';

  const Panic5 = (global.Panic5 = global.Panic5 || {});

  const INK = '#181425';

  function roundRect(ctx, x, y, w, h, r = 12, fill = '#fff', stroke = INK, lineWidth = 4) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();

    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke && lineWidth > 0) {
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function circle(ctx, x, y, r, fill = '#fff', stroke = INK, lineWidth = 4) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke && lineWidth > 0) {
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function text(ctx, str, x, y, opts = {}) {
    const {
      size = 28,
      color = '#ffffff',
      stroke = INK,
      strokeWidth = 5,
      align = 'center',
      baseline = 'middle',
      weight = '900',
    } = opts;
    ctx.save();
    ctx.font = `${weight} ${size}px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    if (stroke && strokeWidth > 0) {
      ctx.lineWidth = strokeWidth;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = stroke;
      ctx.strokeText(str, x, y);
    }
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
    ctx.restore();
  }

  function drawShacho(ctx, x, y, scale = 1, expr = 'smug') {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Ears
    circle(ctx, -56, 4, 15, '#ffcc99');
    circle(ctx, 56, 4, 15, '#ffcc99');

    // Head
    roundRect(ctx, -55, -56, 110, 112, 42, '#ffd6a5');

    // Hair sides
    circle(ctx, -46, -24, 16, '#3a2e39');
    circle(ctx, 46, -24, 16, '#3a2e39');

    // Shiny forehead highlight
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(-18, -36, 16, 7, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Sunglasses / Eyes
    if (expr === 'shock') {
      circle(ctx, -20, -8, 13, '#fff');
      circle(ctx, 20, -8, 13, '#fff');
      circle(ctx, -20, -8, 4, INK, null, 0);
      circle(ctx, 20, -8, 4, INK, null, 0);
    } else {
      roundRect(ctx, -44, -20, 38, 22, 6, '#181425', '#fee761', 3);
      roundRect(ctx, 6, -20, 38, 22, 6, '#181425', '#fee761', 3);
      ctx.strokeStyle = '#fee761';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-6, -10);
      ctx.lineTo(6, -10);
      ctx.stroke();
    }

    // Big red nose
    circle(ctx, 0, 12, 13, '#ff5964');

    // Mustache
    ctx.fillStyle = '#3a2e39';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 22);
    ctx.quadraticCurveTo(-24, 14, -36, 30);
    ctx.quadraticCurveTo(-16, 36, 0, 27);
    ctx.quadraticCurveTo(16, 36, 36, 30);
    ctx.quadraticCurveTo(24, 14, 0, 22);
    ctx.fill();
    ctx.stroke();

    // Mouth
    if (expr === 'happy') {
      ctx.fillStyle = '#e43b44';
      ctx.beginPath();
      ctx.arc(0, 33, 14, 0, Math.PI);
      ctx.fill();
      ctx.stroke();
    } else if (expr === 'shock') {
      circle(ctx, 0, 40, 10, '#e43b44');
    } else {
      ctx.beginPath();
      ctx.moveTo(-12, 38);
      ctx.quadraticCurveTo(0, 44, 14, 35);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawGridBg(ctx, w, h, colorA = '#fef3c7', colorB = '#fde68a', size = 48) {
    ctx.fillStyle = colorA;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = colorB;
    for (let y = 0; y < h; y += size) {
      for (let x = 0; x < w; x += size) {
        if (((x / size + y / size) | 0) % 2 === 0) {
          ctx.fillRect(x, y, size, size);
        }
      }
    }
  }

  class ParticleSystem {
    constructor() {
      this.items = [];
    }

    burst(x, y, color = '#fee761', count = 14, speed = 220) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = speed * (0.5 + Math.random() * 0.7);
        this.items.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 40,
          size: 5 + Math.random() * 6,
          color,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7,
        });
      }
    }

    update(dt) {
      for (let i = this.items.length - 1; i >= 0; i--) {
        const p = this.items[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 420 * dt;
        p.life -= dt;
        if (p.life <= 0) {
          this.items.splice(i, 1);
        }
      }
    }

    draw(ctx) {
      for (const p of this.items) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        ctx.strokeRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        ctx.restore();
      }
    }
  }

  Panic5.draw = {
    INK,
    roundRect,
    circle,
    text,
    drawShacho,
    drawGridBg,
    ParticleSystem,
  };
})(window);
