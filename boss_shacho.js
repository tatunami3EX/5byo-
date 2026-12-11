(function (global) {
  'use strict';

  const Panic5 = (global.Panic5 = global.Panic5 || {});

  Panic5.bossGame = {
    id: 'bossShachoRobo',
    prompt: 'たおせ！シャチョーロボ',
    controlHint: '↔️ 移動 ＋ 👆/スペース でショット！',
    baseDuration: 15.0,
    winOnTimeout: false,
    init(api) {
      const maxHp = 2 + api.level; // Lv1: 3, Lv2: 4, Lv3: 5, Lv4: 6
      return {
        px: 400,
        py: 505,
        pHp: api.level >= 4 ? 3 : 2,
        invuln: 0,
        fireCd: 0,
        shots: [],
        enemies: [],
        bossX: 400,
        bossY: 135,
        bossDir: 1,
        bossHp: maxHp,
        bossMaxHp: maxHp,
        bossFlash: 0,
        attackTimer: 0.7,
      };
    },
    update(dt, input, api, state) {
      if (api.isFinished()) return;

      if (state.invuln > 0) state.invuln -= dt;
      if (state.bossFlash > 0) state.bossFlash -= dt;
      if (state.fireCd > 0) state.fireCd -= dt;

      // Player movement
      const keySpd = 440 * Math.min(1.6, 1 + (api.speed - 1) * 0.2);
      state.px = input.followHorizontal(state.px, dt, keySpd, 55, 745);

      // Fire upward shot
      if ((input.actionJustPressed || input.actionDown) && state.fireCd <= 0) {
        state.fireCd = 0.24 / Math.min(1.6, 1 + (api.speed - 1) * 0.2);
        state.shots.push({ x: state.px, y: state.py - 28, vy: -640 });
        api.audio.playSfx('laser');
      }

      // Move Boss
      const bossSpd = (140 + api.level * 40) * Math.min(2.0, api.speed);
      state.bossX += state.bossDir * bossSpd * dt;
      if (state.bossX > 650) {
        state.bossX = 650;
        state.bossDir = -1;
      } else if (state.bossX < 150) {
        state.bossX = 150;
        state.bossDir = 1;
      }

      // Boss Attacks
      state.attackTimer -= dt;
      if (state.attackTimer <= 0) {
        state.attackTimer = Math.max(0.34, (0.85 - api.level * 0.1) / Math.min(1.8, api.speed));
        const spreadChance = api.level >= 4 ? 0.65 : api.level >= 2 ? 0.45 : 0;
        const spread = Math.random() < spreadChance ? [-95, 0, 95] : [0];
        for (const vx of spread) {
          state.enemies.push({
            x: state.bossX,
            y: state.bossY + 60,
            vx: vx + (state.px - state.bossX) * 0.28,
            vy: (260 + api.level * 35) * Math.min(1.8, api.speed),
          });
        }
      }

      // Update player shots
      for (let i = state.shots.length - 1; i >= 0; i--) {
        const s = state.shots[i];
        s.y += s.vy * dt;
        if (Math.abs(s.x - state.bossX) < 72 && Math.abs(s.y - state.bossY) < 62) {
          state.shots.splice(i, 1);
          state.bossHp--;
          state.bossFlash = 0.18;
          api.audio.playSfx('hit');
          api.particles.burst(s.x, s.y, '#fee761', 14, 240);
          api.shake(7);
          if (state.bossHp <= 0) {
            api.audio.playSfx('boom');
            api.particles.burst(state.bossX, state.bossY, '#fee761', 30, 360);
            api.particles.burst(state.bossX, state.bossY, '#e43b44', 24, 290);
            api.shake(16);
            api.win('シャチョー撃破！！');
            return;
          }
        } else if (s.y < -30) {
          state.shots.splice(i, 1);
        }
      }

      // Update boss projectiles
      for (let i = state.enemies.length - 1; i >= 0; i--) {
        const e = state.enemies[i];
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        const dx = e.x - state.px;
        const dy = e.y - state.py;
        if (state.invuln <= 0 && dx * dx + dy * dy < 34 * 34) {
          state.enemies.splice(i, 1);
          state.pHp--;
          state.invuln = 1.0;
          api.audio.playSfx('boom');
          api.particles.burst(state.px, state.py, '#e43b44', 16, 220);
          api.shake(10);
          if (state.pHp <= 0) {
            api.lose('やられた！！');
            return;
          }
        } else if (e.y > 640 || e.x < -40 || e.x > 840) {
          state.enemies.splice(i, 1);
        }
      }
    },
    draw(ctx, api, state) {
      const D = Panic5.draw;

      // Space / Cyber Arena background
      ctx.fillStyle = '#140f2d';
      ctx.fillRect(0, 0, 800, 600);
      ctx.strokeStyle = 'rgba(0, 149, 233, 0.2)';
      ctx.lineWidth = 2;
      for (let x = 0; x <= 800; x += 60) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 600);
        ctx.stroke();
      }
      for (let y = 0; y <= 600; y += 60) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(800, y);
        ctx.stroke();
      }

      // Boss HP Bar
      D.roundRect(ctx, 180, 18, 440, 26, 12, '#181425', '#fff', 3);
      const hpW = Math.max(0, (state.bossHp / state.bossMaxHp) * 432);
      if (hpW > 0) {
        D.roundRect(ctx, 184, 22, hpW, 18, 8, '#e43b44', null, 0);
      }
      D.text(ctx, `BOSS HP ${state.bossHp}/${state.bossMaxHp}`, 400, 31, { size: 15, color: '#fff', strokeWidth: 3 });

      // Boss Shacho Robo
      ctx.save();
      ctx.translate(state.bossX, state.bossY);
      D.roundRect(ctx, -84, -56, 168, 112, 24, state.bossFlash > 0 ? '#ffffff' : '#64748b', D.INK, 5);
      D.drawShacho(ctx, 0, 0, 0.85, state.bossFlash > 0 ? 'shock' : 'smug');
      ctx.restore();

      // Shots
      for (const s of state.shots) {
        D.circle(ctx, s.x, s.y, 10, '#fee761', D.INK, 3);
      }

      // Enemy Orbs
      for (const e of state.enemies) {
        D.circle(ctx, e.x, e.y, 16, '#ff2a55', '#fff', 3);
      }

      // Player Ship
      if (state.invuln <= 0 || Math.floor(state.invuln * 16) % 2 === 0) {
        ctx.save();
        ctx.translate(state.px, state.py);
        ctx.fillStyle = '#0095e9';
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, -28);
        ctx.lineTo(26, 22);
        ctx.lineTo(0, 12);
        ctx.lineTo(-26, 22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Player mini shield indicator
      D.text(ctx, `バリア: ${'🛡️'.repeat(Math.max(0, state.pHp))}`, 95, 32, { size: 18, color: '#fee761' });
    },
  };
})(window);
