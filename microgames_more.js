(function (global) {
  'use strict';

  const Panic5 = (global.Panic5 = global.Panic5 || {});
  Panic5.games = Panic5.games || [];

  // 11. みがけ！ (Scrub dirty teeth clean)
  Panic5.games.push({
    id: 'brushTeeth',
    prompt: 'みがけ！',
    controlHint: '↔️ マウスを左右に動かす / 矢印キー',
    baseDuration: 4.8,
    winOnTimeout: false,
    init(api) {
      const count = 3 + api.level * 2; // 5, 7, 9 spots
      const spots = [];
      for (let i = 0; i < count; i++) {
        spots.push({
          x: 250 + (i / (count - 1)) * 300,
          y: i % 2 === 0 ? 275 : 335,
          hp: 2,
        });
      }
      return {
        bx: 400,
        by: 305,
        lastX: 400,
        spots,
      };
    },
    update(dt, input, api, state) {
      if (api.isFinished()) return;

      const moveDir = input.moveX;
      if (moveDir !== 0) {
        state.bx += moveDir * 680 * dt;
      } else if (input.pointerActive && input.controlMode === 'pointer') {
        state.bx = input.pointerX;
        state.by = input.pointerY;
      }
      state.bx = Math.max(180, Math.min(620, state.bx));
      state.by = Math.max(220, Math.min(390, state.by));

      const moved = Math.abs(state.bx - state.lastX);
      state.lastX = state.bx;

      if (moved > 3 || moveDir !== 0) {
        for (const sp of state.spots) {
          if (sp.hp <= 0) continue;
          const dx = sp.x - state.bx;
          const dy = sp.y - state.by;
          if (dx * dx + dy * dy < 68 * 68) {
            sp.hp -= dt * 14 * Math.min(2.0, api.speed);
            if (sp.hp <= 0) {
              api.audio.playSfx('pop');
              api.particles.burst(sp.x, sp.y, '#ffffff', 8, 160);
            }
          }
        }
        if (state.spots.every((s) => s.hp <= 0)) {
          api.audio.playSfx('coin');
          api.win('ピッカピカ！');
        }
      }
    },
    draw(ctx, api, state) {
      const D = Panic5.draw;
      D.drawGridBg(ctx, 800, 600, '#fce7f3', '#fbcfe8', 50);

      // Giant Shacho mouth
      D.roundRect(ctx, 180, 175, 440, 260, 90, '#e43b44', D.INK, 6);
      // Upper and lower teeth
      D.roundRect(ctx, 215, 225, 370, 72, 20, '#ffffff', D.INK, 4);
      D.roundRect(ctx, 215, 312, 370, 72, 20, '#ffffff', D.INK, 4);

      // Dirt spots
      for (const sp of state.spots) {
        if (sp.hp <= 0) {
          D.text(ctx, '✨', sp.x, sp.y, { size: 22, strokeWidth: 0 });
        } else {
          D.circle(ctx, sp.x, sp.y, 14 + sp.hp * 4, '#a16207', D.INK, 2);
        }
      }

      // Toothbrush
      ctx.save();
      ctx.translate(state.bx, state.by);
      D.roundRect(ctx, -18, -14, 150, 18, 8, '#0095e9', D.INK, 3);
      D.roundRect(ctx, -36, -26, 46, 22, 6, '#ffffff', D.INK, 3);
      ctx.restore();
    },
  });

  // 12. モグラたたき！ (Whack-a-mole)
  Panic5.games.push({
    id: 'whackMole',
    prompt: 'モグラたたき！',
    controlHint: '👆 クリック / タップ',
    baseDuration: 5.0,
    winOnTimeout: false,
    init(api) {
      const holes = [];
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 3; c++) {
          holes.push({
            x: 200 + c * 200,
            y: 250 + r * 170,
            up: false,
            timer: Math.random() * 0.35,
            bonked: 0,
          });
        }
      }
      // Guarantee moles pop immediately
      holes[1].up = true;
      holes[1].timer = 1.2;
      holes[4].up = true;
      holes[4].timer = 1.3;
      if (api.level >= 4) {
        holes[0].up = true;
        holes[0].timer = 1.1;
      }
      return {
        holes,
        whacked: 0,
        target: 2 + api.level, // 3, 4, 5, 6
      };
    },
    update(dt, input, api, state) {
      if (api.isFinished()) return;

      const spd = Math.min(2.1, api.speed);
      for (const h of state.holes) {
        if (h.bonked > 0) h.bonked -= dt;
        h.timer -= dt * spd;
        if (h.timer <= 0) {
          h.up = !h.up;
          h.timer = h.up ? 0.75 + Math.random() * 0.55 : 0.25 + Math.random() * 0.55;
        }
      }

      // Ensure at least one mole is up so high speeds aren't starved
      if (state.holes.every((h) => !h.up)) {
        const pick = state.holes[Math.floor(Math.random() * state.holes.length)];
        pick.up = true;
        pick.timer = 0.9;
      }

      if (input.pointerJustPressed) {
        for (const h of state.holes) {
          if (!h.up) continue;
          const dx = input.pointerX - h.x;
          const dy = input.pointerY - (h.y - 24);
          if (dx * dx + dy * dy <= 62 * 62) {
            h.up = false;
            h.bonked = 0.25;
            h.timer = 0.5;
            state.whacked++;
            api.audio.playSfx('hit');
            api.particles.burst(h.x, h.y - 25, '#fee761', 12, 220);
            api.shake(5);
            if (state.whacked >= state.target) {
              api.win('ボコボコ！！');
            }
            break;
          }
        }
      }
    },
    draw(ctx, api, state) {
      const D = Panic5.draw;
      D.drawGridBg(ctx, 800, 600, '#dcfce7', '#bbf7d0', 50);

      D.roundRect(ctx, 20, 20, 190, 48, 12, '#181425', '#fee761', 3);
      D.text(ctx, `🔨 ${state.whacked} / ${state.target}`, 115, 45, { size: 24, color: '#fee761' });

      for (const h of state.holes) {
        // Hole ellipse
        ctx.fillStyle = '#3f2e21';
        ctx.strokeStyle = D.INK;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(h.x, h.y + 16, 62, 24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (h.up) {
          D.roundRect(ctx, h.x - 36, h.y - 54, 72, 68, 30, '#b45309', D.INK, 4);
          D.circle(ctx, h.x - 12, h.y - 28, 5, D.INK, null, 0);
          D.circle(ctx, h.x + 12, h.y - 28, 5, D.INK, null, 0);
          D.circle(ctx, h.x, h.y - 16, 9, '#ff5964', D.INK, 2);
        } else if (h.bonked > 0) {
          D.text(ctx, '★', h.x, h.y - 24, { size: 36, color: '#fee761' });
        }
      }
    },
  });

  // 13. とべ！ (Jump over rolling barrels)
  Panic5.games.push({
    id: 'jumpBarrels',
    prompt: 'とべ！',
    controlHint: '👆 クリック / スペース',
    baseDuration: 4.8,
    winOnTimeout: true,
    init(api) {
      const spd = Math.min(2.2, api.speed);
      const count = api.level >= 4 ? 3 : api.level >= 2 ? 2 : 1;
      const vx = -(370 + api.level * 55) * spd;
      const spacing = Math.abs(vx) * (0.88 / Math.min(1.8, 1 + (spd - 1) * 0.55));
      const barrels = [];
      for (let i = 0; i < count; i++) {
        barrels.push({
          x: 780 + i * spacing,
          y: 446,
          r: 30,
          vx,
          rot: 0,
        });
      }
      return {
        px: 200,
        py: 446,
        vy: 0,
        grounded: true,
        barrels,
      };
    },
    update(dt, input, api, state) {
      if (api.isFinished()) return;

      const spd = Math.min(2.2, api.speed);
      if (input.actionJustPressed && state.grounded) {
        state.vy = -720 * Math.min(1.45, 1 + (spd - 1) * 0.4);
        state.grounded = false;
        api.audio.playSfx('pop');
      }

      if (!state.grounded) {
        const grav = 1950 * Math.min(2.1, 1 + (spd - 1) * 0.9);
        state.py += state.vy * dt;
        state.vy += grav * dt;
        if (state.py >= 446) {
          state.py = 446;
          state.vy = 0;
          state.grounded = true;
        }
      }

      for (const b of state.barrels) {
        b.x += b.vx * dt;
        b.rot -= dt * 8;
        const dx = b.x - state.px;
        const dy = b.y - state.py;
        if (dx * dx + dy * dy < (b.r + 24 - 6) ** 2) {
          api.audio.playSfx('boom');
          api.particles.burst(state.px, state.py, '#e43b44', 18, 250);
          api.shake(10);
          api.lose('ぶつかった！');
          return;
        }
      }
    },
    draw(ctx, api, state) {
      const D = Panic5.draw;
      D.drawGridBg(ctx, 800, 600, '#ffedd5', '#fed7aa', 50);

      // Ground
      D.roundRect(ctx, -10, 476, 820, 140, 0, '#63c74d', D.INK, 5);

      // Barrels
      for (const b of state.barrels) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        D.circle(ctx, 0, 0, b.r, '#b45309', D.INK, 4);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-20, 0);
        ctx.lineTo(20, 0);
        ctx.stroke();
        ctx.restore();
      }

      // Runner
      D.circle(ctx, state.px, state.py, 28, '#0095e9', D.INK, 4);
      D.circle(ctx, state.px + 10, state.py - 6, 5, '#fff', D.INK, 2);
    },
  });

  // 14. ちょうどでとめろ！ (Pour drink into green zone)
  Panic5.games.push({
    id: 'pourCoffee',
    prompt: 'ちょうどでとめろ！',
    controlHint: '👆 長押しで注ぐ（緑で離す！）',
    baseDuration: 4.8,
    winOnTimeout: false,
    init(api) {
      const bandH = Math.max(0.11, 0.25 - (api.level - 1) * 0.045);
      const minLevel = 0.62;
      return {
        level: 0,
        minLevel,
        maxLevel: minLevel + bandH,
        pouring: false,
        hasStarted: false,
      };
    },
    update(dt, input, api, state) {
      if (api.isFinished()) return;

      const fillRate = 0.58 * Math.min(2.3, api.speed);
      if (input.actionDown) {
        state.pouring = true;
        state.hasStarted = true;
        state.level += fillRate * dt;
        if (Math.random() < 0.35) api.audio.playSfx('tick');
        if (state.level >= 0.99) {
          api.audio.playSfx('boom');
          api.particles.burst(400, 260, '#92400e', 18, 220);
          api.shake(8);
          api.lose('あふれた！！');
          return;
        }
      } else {
        if (state.pouring) {
          state.pouring = false;
          if (state.level >= state.minLevel && state.level <= state.maxLevel) {
            api.audio.playSfx('coin');
            api.particles.burst(400, 300, '#63c74d', 18, 240);
            api.win('ゴクゴク最高！');
          }
        }
      }
    },
    draw(ctx, api, state) {
      const D = Panic5.draw;
      D.drawGridBg(ctx, 800, 600, '#fef3c7', '#fde68a', 50);

      // Mug
      const mx = 310, my = 210, mw = 180, mh = 260;
      D.roundRect(ctx, mx + mw - 10, my + 55, 55, 110, 20, null, D.INK, 12);
      D.roundRect(ctx, mx, my, mw, mh, 16, '#ffffff', D.INK, 5);

      // Liquid
      const liqH = Math.min(1, state.level) * (mh - 14);
      if (liqH > 0) {
        D.roundRect(ctx, mx + 7, my + mh - 7 - liqH, mw - 14, liqH, 8, '#78350f', null, 0);
      }

      // Target Green Zone
      const yTop = my + mh - 7 - state.maxLevel * (mh - 14);
      const yBot = my + mh - 7 - state.minLevel * (mh - 14);
      D.roundRect(ctx, mx - 8, yTop, mw + 16, yBot - yTop, 6, 'rgba(99, 199, 77, 0.35)', '#15803d', 4);
      D.text(ctx, 'ココ！', mx + mw + 68, (yTop + yBot) / 2, { size: 24, color: '#15803d', stroke: '#fff', strokeWidth: 4 });

      // Pitcher stream
      if (state.pouring) {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(390, 90, 20, my + mh - 7 - liqH - 90);
      }
      D.roundRect(ctx, 355, 45, 90, 55, 14, '#e2e8f0', D.INK, 4);
    },
  });

  // 15. ニセモノはどれ！ (Spot the impostor Shacho)
  Panic5.games.push({
    id: 'findImpostor',
    prompt: 'ニセモノはどれ！',
    controlHint: '👆 クリック / タップ',
    baseDuration: 4.8,
    winOnTimeout: false,
    init(api) {
      const cols = api.level >= 4 ? 4 : api.level === 1 ? 2 : 3;
      const rows = api.level >= 3 ? 3 : 2;
      const total = cols * rows;
      const impostorIdx = Math.floor(Math.random() * total);
      const items = [];
      const gapX = cols === 4 ? 165 : 190;
      const gapY = rows === 3 ? 145 : 185;
      const startX = 400 - ((cols - 1) * gapX) / 2;
      const startY = 300 - ((rows - 1) * gapY) / 2;

      for (let i = 0; i < total; i++) {
        const r = Math.floor(i / cols);
        const c = i % cols;
        items.push({
          x: startX + c * gapX,
          y: startY + r * gapY,
          isImpostor: i === impostorIdx,
          scale: cols === 4 ? 0.65 : rows === 3 ? 0.72 : 0.9,
        });
      }
      return { items };
    },
    update(dt, input, api, state) {
      if (api.isFinished() || !input.pointerJustPressed) return;
      for (const it of state.items) {
        const dx = input.pointerX - it.x;
        const dy = input.pointerY - it.y;
        if (dx * dx + dy * dy <= 68 * 68) {
          if (it.isImpostor) {
            api.audio.playSfx('coin');
            api.particles.burst(it.x, it.y, '#63c74d', 18, 250);
            api.win('ハッケン！！');
          } else {
            api.audio.playSfx('hit');
            api.shake(8);
            api.lose('ホンモノだ！！');
          }
          return;
        }
      }
    },
    draw(ctx, api, state) {
      const D = Panic5.draw;
      D.drawGridBg(ctx, 800, 600, '#e0e7ff', '#c7d2fe', 50);

      for (const it of state.items) {
        if (it.isImpostor) {
          ctx.save();
          ctx.translate(it.x, it.y);
          ctx.scale(it.scale, it.scale);
          // Green alien impostor Shacho
          D.roundRect(ctx, -55, -56, 110, 112, 42, '#86efac', D.INK, 4);
          D.circle(ctx, -20, -10, 12, '#fff', D.INK, 3);
          D.circle(ctx, 20, -10, 12, '#fff', D.INK, 3);
          D.circle(ctx, -20, -10, 4, D.INK, null, 0);
          D.circle(ctx, 20, -10, 4, D.INK, null, 0);
          D.circle(ctx, 0, 14, 13, '#0095e9', D.INK, 3);
          D.text(ctx, '👽', 0, -68, { size: 28, strokeWidth: 0 });
          ctx.restore();
        } else {
          D.drawShacho(ctx, it.x, it.y, it.scale, 'smug');
        }
      }
    },
  });

  // 16. シュート！ (Shoot basketball into moving hoop)
  Panic5.games.push({
    id: 'shootBasket',
    prompt: 'シュート！',
    controlHint: '👆 クリック / スペース',
    baseDuration: 5.0,
    winOnTimeout: false,
    init(api) {
      return {
        hoopX: 400,
        hoopDir: Math.random() < 0.5 ? 1 : -1,
        hoopSpd: (130 + api.level * 70) * Math.min(2.1, api.speed),
        ballX: 400,
        ballY: 485,
        flying: false,
        ballVy: -980 * Math.min(1.6, 1 + (api.speed - 1) * 0.35),
      };
    },
    update(dt, input, api, state) {
      if (api.isFinished()) return;

      state.hoopX += state.hoopDir * state.hoopSpd * dt;
      if (state.hoopX > 660) {
        state.hoopX = 660;
        state.hoopDir = -1;
      } else if (state.hoopX < 140) {
        state.hoopX = 140;
        state.hoopDir = 1;
      }

      if (!state.flying && input.actionJustPressed) {
        state.flying = true;
        api.audio.playSfx('pop');
      }

      if (state.flying) {
        state.ballY += state.ballVy * dt;
        if (Math.abs(state.ballY - 140) < 30 && Math.abs(state.ballX - state.hoopX) < 58) {
          api.audio.playSfx('coin');
          api.particles.burst(state.hoopX, 140, '#fee761', 20, 260);
          api.win('ナイスシュート！');
          return;
        }
        if (state.ballY < -40) {
          // Fast reset so player can retry if time remains
          state.flying = false;
          state.ballY = 485;
          api.audio.playSfx('hit');
        }
      }
    },
    draw(ctx, api, state) {
      const D = Panic5.draw;
      D.drawGridBg(ctx, 800, 600, '#fff7ed', '#ffedd5', 50);

      // Backboard & Hoop
      D.roundRect(ctx, state.hoopX - 74, 60, 148, 90, 10, '#ffffff', D.INK, 5);
      D.roundRect(ctx, state.hoopX - 36, 86, 72, 46, 4, null, '#e43b44', 4);
      D.roundRect(ctx, state.hoopX - 54, 140, 108, 12, 6, '#f97316', D.INK, 4);

      // Ball
      D.circle(ctx, state.ballX, state.ballY, 34, '#f97316', D.INK, 4);
      ctx.strokeStyle = D.INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(state.ballX - 34, state.ballY);
      ctx.lineTo(state.ballX + 34, state.ballY);
      ctx.moveTo(state.ballX, state.ballY - 34);
      ctx.lineTo(state.ballX, state.ballY + 34);
      ctx.stroke();
    },
  });

  // 17. なんひき？ (Count the sheep!)
  Panic5.games.push({
    id: 'countItems',
    prompt: 'なんびき？',
    controlHint: '👆 数字をクリック / タップ',
    baseDuration: 5.0,
    winOnTimeout: false,
    init(api) {
      const count = 2 + Math.floor(Math.random() * (2 + api.level)); // 2..7
      const cols = count > 6 ? 4 : 3;
      const gapX = count > 6 ? 185 : 240;
      const startX = count > 6 ? 120 : 150;
      const sheep = [];
      for (let i = 0; i < count; i++) {
        sheep.push({
          x: startX + (i % cols) * gapX + (Math.random() - 0.5) * 38,
          y: 155 + Math.floor(i / cols) * 130 + (Math.random() - 0.5) * 25,
          phase: Math.random() * 6,
        });
      }
      const choices = new Set([count]);
      while (choices.size < 3) {
        const delta = Math.random() < 0.5 ? -1 : 1;
        const cand = Math.max(1, count + delta * (1 + Math.floor(Math.random() * 2)));
        choices.add(cand);
      }
      const arr = Array.from(choices).sort((a, b) => a - b);
      return { count, sheep, choices: arr };
    },
    update(dt, input, api, state) {
      if (api.isFinished()) return;
      for (const s of state.sheep) s.phase += dt * 7;

      if (!input.pointerJustPressed) return;
      for (let i = 0; i < 3; i++) {
        const bx = 175 + i * 165;
        const by = 415;
        if (input.pointerX >= bx && input.pointerX <= bx + 120 && input.pointerY >= by && input.pointerY <= by + 95) {
          if (state.choices[i] === state.count) {
            api.audio.playSfx('coin');
            api.particles.burst(bx + 60, by + 48, '#63c74d', 16, 230);
            api.win('せいかい！');
          } else {
            api.audio.playSfx('hit');
            api.shake(8);
            api.lose('ちがう！');
          }
          return;
        }
      }
    },
    draw(ctx, api, state) {
      const D = Panic5.draw;
      D.drawGridBg(ctx, 800, 600, '#dcfce7', '#bbf7d0', 50);

      for (const s of state.sheep) {
        const bob = Math.abs(Math.sin(s.phase)) * 10;
        D.text(ctx, '🐑', s.x, s.y - bob, { size: 68, strokeWidth: 0 });
      }

      for (let i = 0; i < 3; i++) {
        const bx = 175 + i * 165;
        const by = 415;
        D.roundRect(ctx, bx, by, 120, 95, 18, '#ffffff', D.INK, 5);
        D.text(ctx, String(state.choices[i]), bx + 60, by + 48, { size: 46, color: D.INK, strokeWidth: 0 });
      }
    },
  });

  // 18. させ！ (Align plug and plug into socket)
  Panic5.games.push({
    id: 'plugIn',
    prompt: 'させ！',
    controlHint: '👆 クリック / スペース',
    baseDuration: 4.8,
    winOnTimeout: false,
    init(api) {
      const socketY = 170 + Math.random() * 220;
      return {
        plugY: 120,
        dir: 1,
        spd: (290 + api.level * 75) * Math.min(2.2, api.speed),
        socketY,
        tol: Math.max(28, 56 - (api.level - 1) * 9),
        plugged: false,
      };
    },
    update(dt, input, api, state) {
      if (api.isFinished() || state.plugged) return;

      state.plugY += state.dir * state.spd * dt;
      if (state.plugY > 450) {
        state.plugY = 450;
        state.dir = -1;
      } else if (state.plugY < 110) {
        state.plugY = 110;
        state.dir = 1;
      }

      if (input.actionJustPressed) {
        state.plugged = true;
        if (Math.abs(state.plugY - state.socketY) <= state.tol) {
          api.audio.playSfx('coin');
          api.particles.burst(595, state.socketY, '#fee761', 18, 250);
          api.shake(6);
          api.win('カチッ！！');
        } else {
          api.audio.playSfx('hit');
          api.shake(8);
          api.lose('ズレた！！');
        }
      }
    },
    draw(ctx, api, state) {
      const D = Panic5.draw;
      D.drawGridBg(ctx, 800, 600, '#fef9c3', '#fef08a', 50);

      // Wall Socket on right
      D.roundRect(ctx, 590, state.socketY - 62, 110, 124, 16, '#ffffff', D.INK, 5);
      D.roundRect(ctx, 615, state.socketY - 24, 14, 28, 4, D.INK, null, 0);
      D.roundRect(ctx, 645, state.socketY - 24, 14, 28, 4, D.INK, null, 0);
      // Alignment guide
      D.roundRect(ctx, 578, state.socketY - state.tol, 14, state.tol * 2, 6, '#63c74d', D.INK, 2);

      // Plug on left
      const px = state.plugged && api.isFinished() ? 520 : 210;
      ctx.strokeStyle = D.INK;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(0, state.plugY);
      ctx.lineTo(px, state.plugY);
      ctx.stroke();

      D.roundRect(ctx, px, state.plugY - 34, 80, 68, 12, '#262b44', D.INK, 4);
      D.roundRect(ctx, px + 80, state.plugY - 18, 36, 10, 3, '#cbd5e1', D.INK, 3);
      D.roundRect(ctx, px + 80, state.plugY + 8, 36, 10, 3, '#cbd5e1', D.INK, 3);
    },
  });

  // 19. まもれ！ (Soccer Goalkeeper)
  Panic5.games.push({
    id: 'goalKeeper',
    prompt: 'まもれ！',
    controlHint: '↔️ マウス / 矢印キー',
    baseDuration: 5.0,
    winOnTimeout: true,
    init(api) {
      return {
        kx: 400,
        ky: 465,
        kw: 135,
        balls: [],
        spawnTimer: 0.18,
        spawnInterval: Math.max(0.55, 1.15 - (api.level - 1) * 0.16) / Math.min(1.9, api.speed),
      };
    },
    update(dt, input, api, state) {
      if (api.isFinished()) return;

      const keySpd = 560 * Math.min(1.7, 1 + (api.speed - 1) * 0.25);
      state.kx = input.followHorizontal(state.kx, dt, keySpd, 150, 650);

      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0 && api.timeLeft > 0.75) {
        state.spawnTimer = state.spawnInterval;
        const dropX = 175 + Math.random() * 450;
        const vy = (280 + api.level * 40) * Math.min(1.8, api.speed);
        state.balls.push({
          x: dropX,
          y: 70,
          vx: 0,
          vy,
          warn: 0.36 / Math.min(1.6, api.speed),
        });
      }

      for (let i = state.balls.length - 1; i >= 0; i--) {
        const b = state.balls[i];
        if (b.warn > 0) {
          b.warn -= dt;
          continue;
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        // Keeper block
        if (Math.abs(b.x - state.kx) < state.kw * 0.58 && Math.abs(b.y - state.ky) < 36) {
          state.balls.splice(i, 1);
          api.audio.playSfx('hit');
          api.particles.burst(b.x, b.y, '#fee761', 12, 220);
          api.shake(4);
          continue;
        }

        // Goal line
        if (b.y > 515 && b.x > 110 && b.x < 690) {
          api.audio.playSfx('boom');
          api.shake(10);
          api.lose('ゴールされた！！');
          return;
        }
      }
    },
    draw(ctx, api, state) {
      const D = Panic5.draw;
      D.drawGridBg(ctx, 800, 600, '#15803d', '#166534', 60);

      // Goal Net at bottom
      D.roundRect(ctx, 110, 495, 580, 90, 8, 'rgba(255,255,255,0.22)', '#ffffff', 6);

      // Balls
      for (const b of state.balls) {
        if (b.warn > 0) {
          ctx.save();
          ctx.setLineDash([8, 8]);
          ctx.strokeStyle = 'rgba(254, 231, 97, 0.65)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(b.x, b.y + 24);
          ctx.lineTo(b.x, 495);
          ctx.stroke();
          ctx.restore();
          D.circle(ctx, b.x, b.y, 24, '#fee761', D.INK, 3);
          D.text(ctx, '!', b.x, b.y + 2, { size: 28, color: '#e43b44' });
        } else {
          D.text(ctx, '⚽', b.x, b.y, { size: 46, strokeWidth: 0 });
        }
      }

      // Keeper
      D.roundRect(ctx, state.kx - state.kw / 2, state.ky - 20, state.kw, 40, 14, '#fee761', D.INK, 4);
      D.drawShacho(ctx, state.kx, state.ky - 4, 0.38, 'shock');
    },
  });

  // 20. むきをおせ！ (Directional reflex sequence)
  Panic5.games.push({
    id: 'arrowMatch',
    prompt: 'むきをおせ！',
    controlHint: '⌨️ 矢印キー / 👆 ボタン',
    baseDuration: 4.8,
    winOnTimeout: false,
    init(api) {
      const dirs = [
        { id: 'up', icon: '⬆️', keys: ['ArrowUp', 'KeyW'], x: 400, y: 345 },
        { id: 'left', icon: '⬅️', keys: ['ArrowLeft', 'KeyA'], x: 255, y: 445 },
        { id: 'down', icon: '⬇️', keys: ['ArrowDown', 'KeyS'], x: 400, y: 445 },
        { id: 'right', icon: '➡️', keys: ['ArrowRight', 'KeyD'], x: 545, y: 445 },
      ];
      const seqLen = api.level; // 1, 2, 3
      const seq = [];
      for (let i = 0; i < seqLen; i++) {
        seq.push(dirs[Math.floor(Math.random() * dirs.length)]);
      }
      return { dirs, seq, idx: 0 };
    },
    update(dt, input, api, state) {
      if (api.isFinished()) return;

      let chosen = null;
      for (const d of state.dirs) {
        if (d.keys.some((k) => input.wasKeyPressed(k))) {
          chosen = d;
          break;
        }
      }

      if (!chosen && input.pointerJustPressed) {
        for (const d of state.dirs) {
          if (Math.abs(input.pointerX - d.x) <= 62 && Math.abs(input.pointerY - d.y) <= 44) {
            chosen = d;
            break;
          }
        }
      }

      if (!chosen) return;

      const target = state.seq[state.idx];
      if (chosen.id === target.id) {
        state.idx++;
        api.audio.playSfx('coin');
        api.particles.burst(chosen.x, chosen.y, '#63c74d', 14, 220);
        if (state.idx >= state.seq.length) {
          api.win('バッチリ！！');
        }
      } else {
        api.audio.playSfx('hit');
        api.shake(8);
        api.lose('ギャク！！');
      }
    },
    draw(ctx, api, state) {
      const D = Panic5.draw;
      D.drawGridBg(ctx, 800, 600, '#e0f2fe', '#bae6fd', 50);

      // Sequence display at top
      const boxW = 120;
      const gap = 22;
      const totalW = state.seq.length * boxW + (state.seq.length - 1) * gap;
      const startX = (800 - totalW) / 2;

      for (let i = 0; i < state.seq.length; i++) {
        const bx = startX + i * (boxW + gap);
        const done = i < state.idx;
        const active = i === state.idx;
        const bg = done ? '#86efac' : active ? '#fee761' : '#ffffff';
        D.roundRect(ctx, bx, 105, boxW, 120, 20, bg, D.INK, active ? 6 : 4);
        D.text(ctx, done ? '⭕' : state.seq[i].icon, bx + boxW / 2, 165, { size: 64, strokeWidth: 0 });
      }

      // 4 Directional Pads
      for (const d of state.dirs) {
        D.roundRect(ctx, d.x - 60, d.y - 42, 120, 84, 16, '#ffffff', D.INK, 5);
        D.text(ctx, d.icon, d.x, d.y, { size: 46, strokeWidth: 0 });
      }
    },
  });
})(window);
