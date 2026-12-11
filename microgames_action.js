(function (global) {
  'use strict';

  const Panic5 = (global.Panic5 = global.Panic5 || {});
  Panic5.games = Panic5.games || [];

  // 1. ぬけ！ (Timing pluck)
  Panic5.games.push({
    id: 'pullHige',
    prompt: 'ぬけ！',
    controlHint: '👆 クリック / スペース（光ったら！）',
    baseDuration: 4.8,
    winOnTimeout: false,
    init(api) {
      const cycleDur = Math.max(0.78, 1.45 - (api.level - 1) * 0.2) / Math.min(2.4, api.speed);
      const windowDur = Math.max(0.24, 0.56 - (api.level - 1) * 0.09) / Math.min(1.8, 1 + (api.speed - 1) * 0.35);
      return {
        timer: 0,
        cycleDur,
        windowDur,
        plucked: false,
        failed: false,
        hairAngle: 0,
      };
    },
    update(dt, input, api, state) {
      if (api.isFinished()) return;
      state.timer += dt;

      // Cycle: starts with calm wait so player sees it, then enters sweet spot near 0.72 of cycle
      const phase = (state.timer % state.cycleDur) / state.cycleDur;
      const inZone = phase >= 0.58 && phase <= 0.58 + state.windowDur / state.cycleDur;
      state.inZone = inZone;
      state.phase = phase;
      state.hairAngle = Math.sin(state.timer * 18) * (inZone ? 0.25 : 0.08);

      if (input.actionJustPressed) {
        if (inZone) {
          state.plucked = true;
          api.audio.playSfx('pluck');
          api.particles.burst(400, 360, '#fee761', 18, 280);
          api.shake(8);
          api.win('スポーン！');
        } else {
          state.failed = true;
          api.audio.playSfx('hit');
          api.shake(6);
          api.lose('タイミングちがい！');
        }
      }
    },
    draw(ctx, api, state) {
      const D = Panic5.draw;
      D.drawGridBg(ctx, 800, 600, '#ffe4e6', '#fecdd3', 50);

      // Giant Shacho face zoomed in
      const shakeX = state.inZone ? (Math.random() - 0.5) * 6 : 0;
      D.drawShacho(ctx, 400 + shakeX, 240, 2.2, state.plucked ? 'shock' : 'smug');

      // Nose / chin target hair
      ctx.save();
      ctx.translate(400, 355);
      ctx.rotate(state.hairAngle);

      if (!state.plucked) {
        const hairColor = state.inZone ? '#ff2a55' : '#2d1e2f';
        ctx.strokeStyle = hairColor;
        ctx.lineWidth = state.inZone ? 14 : 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.quadraticCurveTo(18, 50, -6, 115);
        ctx.stroke();

        // Glow ring when in sweet spot
        if (state.inZone) {
          D.circle(ctx, 0, 55, 58, 'rgba(254, 231, 97, 0.35)', '#fee761', 5);
          D.text(ctx, 'イマ！！', 0, 145, { size: 40, color: '#fee761' });
        } else {
          D.text(ctx, 'マテ...', 0, 145, { size: 28, color: '#ffffff' });
        }
      } else {
        // Plucked hair flying away
        ctx.translate(0, -120);
        ctx.strokeStyle = '#fee761';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(25, 45, 5, 95);
        ctx.stroke();
      }
      ctx.restore();

      // Timing indicator bar at top
      D.roundRect(ctx, 220, 44, 360, 26, 13, '#181425', '#fff', 3);
      const zoneStart = 220 + 0.58 * 360;
      const zoneW = (state.windowDur / state.cycleDur) * 360;
      D.roundRect(ctx, zoneStart, 47, zoneW, 20, 8, '#63c74d', null, 0);
      const markerX = 220 + state.phase * 360;
      D.circle(ctx, markerX, 57, 13, state.inZone ? '#fee761' : '#ffffff', '#181425', 3);
    },
  });

  // 2. よけろ！ (Dodge falling tubs)
  Panic5.games.push({
    id: 'dodgeTubs',
    prompt: 'よけろ！',
    controlHint: '↔️ マウス / 矢印キー',
    baseDuration: 4.8,
    winOnTimeout: true,
    init(api) {
      return {
        px: 400,
        py: 505,
        pr: 24,
        hazards: [],
        spawnTimer: 0.25,
        spawnInterval: Math.max(0.22, 0.56 - (api.level - 1) * 0.11) / Math.min(2.4, api.speed),
        hit: false,
        facing: 1,
      };
    },
    update(dt, input, api, state) {
      if (api.isFinished()) return;

      const keySpd = 460 * Math.min(1.7, 1 + (api.speed - 1) * 0.25);
      const prevX = state.px;
      state.px = input.followHorizontal(state.px, dt, keySpd, 46, 754);
      if (Math.abs(state.px - prevX) > 1) {
        state.facing = state.px > prevX ? 1 : -1;
      }

      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        state.spawnTimer = state.spawnInterval;
        const count = api.level >= 4 ? (Math.random() < 0.6 ? 2 : 1) : api.level === 3 && Math.random() < 0.4 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          const tx = i === 0 && Math.random() < 0.55
            ? Math.max(50, Math.min(750, state.px + (Math.random() - 0.5) * 140))
            : 50 + Math.random() * 700;
          state.hazards.push({
            x: tx,
            y: -30,
            vy: (350 + api.level * 55) * Math.min(2.3, api.speed),
            r: 30,
            warn: 0.36,
            kind: Math.random() < 0.5 ? 'tub' : 'pot',
            rot: 0,
          });
        }
      }

      for (const h of state.hazards) {
        if (h.warn > 0) {
          h.warn -= dt;
        } else {
          h.y += h.vy * dt;
          h.rot += dt * 3;
          const dx = h.x - state.px;
          const dy = h.y - state.py;
          if (dx * dx + dy * dy < (h.r + state.pr - 8) ** 2) {
            state.hit = true;
            api.audio.playSfx('boom');
            api.particles.burst(state.px, state.py, '#e43b44', 18, 260);
            api.shake(12);
            api.lose('ゴツン！');
            return;
          }
        }
      }
      state.hazards = state.hazards.filter((h) => h.y < 660);
    },
    draw(ctx, api, state) {
      const D = Panic5.draw;
      D.drawGridBg(ctx, 800, 600, '#dbeafe', '#bfdbfe', 50);

      // Floor
      D.roundRect(ctx, -10, 540, 820, 80, 0, '#63c74d', D.INK, 5);

      // Hazards & Warnings
      for (const h of state.hazards) {
        if (h.warn > 0) {
          D.circle(ctx, h.x, 42, 22, '#fee761', D.INK, 3);
          D.text(ctx, '!', h.x, 43, { size: 28, color: '#e43b44' });
        } else {
          ctx.save();
          ctx.translate(h.x, h.y);
          ctx.rotate(Math.sin(h.rot) * 0.15);
          if (h.kind === 'tub') {
            D.roundRect(ctx, -34, -20, 68, 38, 8, '#cbd5e1', D.INK, 4);
            D.roundRect(ctx, -38, -24, 76, 12, 5, '#e2e8f0', D.INK, 3);
          } else {
            D.roundRect(ctx, -24, -24, 48, 48, 8, '#d97706', D.INK, 4);
            D.circle(ctx, 0, -24, 16, '#63c74d', D.INK, 3);
          }
          ctx.restore();
        }
      }

      // Player character
      ctx.save();
      ctx.translate(state.px, state.py);
      D.circle(ctx, 0, 0, 26, state.hit ? '#e43b44' : '#fee761', D.INK, 4);
      D.circle(ctx, state.facing * 8 - 6, -5, 4, D.INK, null, 0);
      D.circle(ctx, state.facing * 8 + 8, -5, 4, D.INK, null, 0);
      if (state.hit) {
        D.text(ctx, '★', 0, -40, { size: 34, color: '#fee761' });
      }
      ctx.restore();
    },
  });

  // 3. たたけ！ (Swat flies)
  Panic5.games.push({
    id: 'swatFlies',
    prompt: 'たたけ！',
    controlHint: '👆 クリック / タップ',
    baseDuration: 5.0,
    winOnTimeout: false,
    init(api) {
      const count = api.level + 1; // 2, 3, 4 flies
      const flies = [];
      for (let i = 0; i < count; i++) {
        flies.push({
          x: 160 + Math.random() * 480,
          y: 130 + Math.random() * 320,
          ang: Math.random() * Math.PI * 2,
          spd: (170 + api.level * 45) * Math.min(2.1, api.speed),
          alive: true,
          wing: Math.random() * 10,
        });
      }
      return {
        flies,
        swatAnim: 0,
        swatX: 400,
        swatY: 300,
      };
    },
    update(dt, input, api, state) {
      if (api.isFinished()) return;

      if (state.swatAnim > 0) state.swatAnim = Math.max(0, state.swatAnim - dt * 5);

      for (const f of state.flies) {
        if (!f.alive) continue;
        f.wing += dt * 40;
        f.ang += (Math.random() - 0.5) * 5 * dt;
        f.x += Math.cos(f.ang) * f.spd * dt;
        f.y += Math.sin(f.ang) * f.spd * dt;
        if (f.x < 70 || f.x > 730) {
          f.ang = Math.PI - f.ang;
          f.x = Math.max(70, Math.min(730, f.x));
        }
        if (f.y < 80 || f.y > 490) {
          f.ang = -f.ang;
          f.y = Math.max(80, Math.min(490, f.y));
        }
      }

      if (input.pointerJustPressed) {
        state.swatAnim = 1;
        state.swatX = input.pointerX;
        state.swatY = input.pointerY;
        let hitAny = false;
        for (const f of state.flies) {
          if (!f.alive) continue;
          const dx = f.x - input.pointerX;
          const dy = f.y - input.pointerY;
          if (dx * dx + dy * dy <= 56 * 56) {
            f.alive = false;
            hitAny = true;
            api.particles.burst(f.x, f.y, '#63c74d', 12, 220);
          }
        }
        if (hitAny) {
          api.audio.playSfx('hit');
          api.shake(5);
        } else {
          api.audio.playSfx('snip');
        }

        if (state.flies.every((f) => !f.alive)) {
          api.win('ペチッ！');
        }
      }
    },
    draw(ctx, api, state) {
      const D = Panic5.draw;
      D.drawGridBg(ctx, 800, 600, '#ecfccb', '#d9f99d', 50);

      for (const f of state.flies) {
        ctx.save();
        ctx.translate(f.x, f.y);
        if (!f.alive) {
          D.text(ctx, '✕', 0, 0, { size: 36, color: '#e43b44' });
        } else {
          const wY = Math.sin(f.wing) * 6;
          D.circle(ctx, -10, -10 + wY, 10, 'rgba(255,255,255,0.85)', D.INK, 2);
          D.circle(ctx, 10, -10 - wY, 10, 'rgba(255,255,255,0.85)', D.INK, 2);
          D.circle(ctx, 0, 0, 14, '#262b44', D.INK, 3);
          D.circle(ctx, -5, -4, 4, '#e43b44', null, 0);
          D.circle(ctx, 5, -4, 4, '#e43b44', null, 0);
        }
        ctx.restore();
      }

      // Swatter feedback
      if (state.swatAnim > 0) {
        ctx.save();
        ctx.translate(state.swatX, state.swatY);
        const s = 0.8 + state.swatAnim * 0.4;
        ctx.scale(s, s);
        D.roundRect(ctx, -42, -42, 84, 84, 14, 'rgba(247, 118, 34, 0.55)', '#e43b44', 4);
        ctx.restore();
      }
    },
  });

  // 4. ふくらませ！ (Mash to inflate balloon)
  Panic5.games.push({
    id: 'inflateBalloon',
    prompt: 'ふくらませ！',
    controlHint: '👆 連打 / スペース連打',
    baseDuration: 4.8,
    winOnTimeout: false,
    init(api) {
      const target = 6 + api.level * 2; // 8, 10, 12 taps
      return {
        count: 0,
        target,
        pumpOffset: 0,
        popped: false,
      };
    },
    update(dt, input, api, state) {
      if (api.isFinished()) return;
      state.pumpOffset = Math.max(0, state.pumpOffset - dt * 120);

      if (input.actionJustPressed) {
        state.count++;
        state.pumpOffset = 22;
        api.audio.playSfx('pop');
        if (state.count >= state.target) {
          state.popped = true;
          api.audio.playSfx('boom');
          api.particles.burst(400, 260, '#ff5964', 26, 340);
          api.particles.burst(400, 260, '#fee761', 20, 260);
          api.shake(10);
          api.win('パーン！！');
        }
      }
    },
    draw(ctx, api, state) {
      const D = Panic5.draw;
      D.drawGridBg(ctx, 800, 600, '#fef9c3', '#fef08a', 50);

      const ratio = Math.min(1, state.count / state.target);
      const targetRadius = 175;
      const curRadius = 38 + ratio * (targetRadius - 38);

      // Dashed target circle
      ctx.save();
      ctx.setLineDash([12, 10]);
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#e43b44';
      ctx.beginPath();
      ctx.arc(400, 250, targetRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      D.text(ctx, 'ココまで！', 595, 130, { size: 22, color: '#e43b44' });

      // Pump
      D.roundRect(ctx, 370, 445, 60, 90, 10, '#0095e9', D.INK, 4);
      D.roundRect(ctx, 355, 420 + state.pumpOffset, 90, 20, 8, '#fee761', D.INK, 4);

      if (!state.popped) {
        const stretch = Math.sin(state.pumpOffset * 0.2) * 8;
        ctx.save();
        ctx.translate(400, 250);
        ctx.scale(1 + stretch * 0.008, 1 - stretch * 0.008);
        D.circle(ctx, 0, 0, curRadius, '#ff5964', D.INK, 5);
        // Shine
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.ellipse(-curRadius * 0.35, -curRadius * 0.35, curRadius * 0.22, curRadius * 0.12, -0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    },
  });

  // 5. うけとめろ！ (Catch money, avoid bombs)
  Panic5.games.push({
    id: 'catchMoney',
    prompt: 'うけとめろ！',
    controlHint: '↔️ マウス / 矢印キー',
    baseDuration: 5.2,
    winOnTimeout: false,
    init(api) {
      const target = 1 + api.level; // 2, 3, 4
      return {
        bx: 400,
        by: 495,
        bw: 120,
        caught: 0,
        target,
        items: [],
        spawnTimer: 0.05,
        spawnCount: 0,
        lastWasBomb: false,
      };
    },
    update(dt, input, api, state) {
      if (api.isFinished()) return;

      const keySpd = 520 * Math.min(1.7, 1 + (api.speed - 1) * 0.25);
      state.bx = input.followHorizontal(state.bx, dt, keySpd, 70, 730);

      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        state.spawnTimer = Math.max(0.18, 0.44 - api.level * 0.045) / Math.min(2.3, api.speed);
        state.spawnCount++;
        const allowBomb = state.spawnCount >= 2 && !state.lastWasBomb;
        const isBomb = allowBomb && Math.random() < (0.22 + api.level * 0.04);
        state.lastWasBomb = isBomb;
        state.items.push({
          x: 85 + Math.random() * 630,
          y: -30,
          vy: (320 + api.level * 48) * Math.min(2.3, api.speed),
          type: isBomb ? 'bomb' : 'bill',
          sway: Math.random() * Math.PI * 2,
        });
      }

      for (let i = state.items.length - 1; i >= 0; i--) {
        const it = state.items[i];
        it.y += it.vy * dt;
        it.sway += dt * 4;
        if (it.type === 'bill') {
          it.x += Math.sin(it.sway) * 40 * dt;
        }

        if (Math.abs(it.x - state.bx) < state.bw * 0.56 && Math.abs(it.y - state.by) < 34) {
          state.items.splice(i, 1);
          if (it.type === 'bomb') {
            api.audio.playSfx('boom');
            api.particles.burst(state.bx, state.by, '#e43b44', 20, 280);
            api.shake(12);
            api.lose('ボカン！！');
            return;
          } else {
            state.caught++;
            api.audio.playSfx('coin');
            api.particles.burst(state.bx, state.by - 20, '#fee761', 10, 180);
            if (state.caught >= state.target) {
              api.win('ウハウハ！');
              return;
            }
          }
        } else if (it.y > 640) {
          state.items.splice(i, 1);
        }
      }
    },
    draw(ctx, api, state) {
      const D = Panic5.draw;
      D.drawGridBg(ctx, 800, 600, '#dcfce7', '#bbf7d0', 50);

      // Score goal counter
      D.roundRect(ctx, 20, 20, 190, 48, 12, '#181425', '#fee761', 3);
      D.text(ctx, `💴 ${state.caught} / ${state.target}`, 115, 45, { size: 24, color: '#fee761' });

      for (const it of state.items) {
        ctx.save();
        ctx.translate(it.x, it.y);
        if (it.type === 'bomb') {
          D.circle(ctx, 0, 0, 22, '#181425', '#fff', 3);
          D.text(ctx, '💣', 0, 2, { size: 30, strokeWidth: 0 });
        } else {
          ctx.rotate(Math.sin(it.sway) * 0.2);
          D.roundRect(ctx, -30, -16, 60, 32, 6, '#86efac', D.INK, 3);
          D.text(ctx, '¥10000', 0, 1, { size: 13, color: '#14532d', strokeWidth: 0 });
        }
        ctx.restore();
      }

      // Briefcase basket
      D.roundRect(ctx, state.bx - state.bw / 2, state.by - 18, state.bw, 44, 10, '#92400e', D.INK, 4);
      D.roundRect(ctx, state.bx - 24, state.by - 30, 48, 14, 6, '#f59e0b', D.INK, 3);
    },
  });
})(window);
