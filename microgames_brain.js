(function (global) {
  'use strict';

  const Panic5 = (global.Panic5 = global.Panic5 || {});
  Panic5.games = Panic5.games || [];

  // 6. とめろ！ (Stop the train in the green zone)
  Panic5.games.push({
    id: 'stopTrain',
    prompt: 'とめろ！',
    controlHint: '👆 クリック / スペース',
    baseDuration: 4.5,
    winOnTimeout: false,
    init(api) {
      const zoneW = Math.max(68, 165 - (api.level - 1) * 32);
      const zoneX = 430 + Math.random() * (640 - zoneW - 430);
      return {
        tx: -120,
        vx: (370 + api.level * 95) * Math.min(2.2, api.speed),
        stopped: false,
        zoneX,
        zoneW,
      };
    },
    update(dt, input, api, state) {
      if (api.isFinished()) return;

      if (!state.stopped) {
        state.tx += state.vx * dt;
        if (input.actionJustPressed) {
          state.stopped = true;
          api.audio.playSfx('snip');
          api.shake(5);
          const inZone = state.tx >= state.zoneX && state.tx <= state.zoneX + state.zoneW;
          if (inZone) {
            api.particles.burst(state.tx, 355, '#63c74d', 18, 250);
            api.win('ピタリ！！');
          } else {
            api.audio.playSfx('hit');
            api.lose('ズレた！');
          }
          return;
        }
        if (state.tx > 860) {
          api.lose('通りすぎた！');
        }
      }
    },
    draw(ctx, api, state) {
      const D = Panic5.draw;
      D.drawGridBg(ctx, 800, 600, '#e0f2fe', '#bae6fd', 50);

      // Station platform & rails
      D.roundRect(ctx, 0, 395, 800, 210, 0, '#94a3b8', D.INK, 5);
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 395, 800, 14);

      // Target Stop Zone
      D.roundRect(ctx, state.zoneX, 240, state.zoneW, 155, 12, 'rgba(99, 199, 77, 0.35)', '#15803d', 4);
      D.text(ctx, 'STOP', state.zoneX + state.zoneW / 2, 215, { size: 26, color: '#63c74d' });

      // Train
      ctx.save();
      ctx.translate(state.tx, 345);
      D.roundRect(ctx, -65, -42, 130, 74, 16, '#fee761', D.INK, 4);
      D.roundRect(ctx, -45, -28, 34, 24, 5, '#38bdf8', D.INK, 3);
      D.roundRect(ctx, 5, -28, 38, 24, 5, '#38bdf8', D.INK, 3);
      D.circle(ctx, -38, 38, 12, '#334155', D.INK, 3);
      D.circle(ctx, 38, 38, 12, '#334155', D.INK, 3);
      // Center marker arrow
      D.circle(ctx, 0, 16, 7, '#e43b44', '#fff', 2);
      ctx.restore();
    },
  });

  // 7. かくせ！ (Hide embarrassing items before door opens)
  Panic5.games.push({
    id: 'hideTest',
    prompt: 'かくせ！',
    controlHint: '👆 クリック / タップ',
    baseDuration: 5.0,
    winOnTimeout: false,
    init(api) {
      const count = 2 + api.level; // 3, 4, 5, 6 items
      const labels = ['0点テスト', 'ヒミツ日記', 'マンガ', 'ゲーム機', 'おやつ', 'ラブレター'];
      const items = [];
      for (let i = 0; i < count; i++) {
        items.push({
          x: 110 + (i % 3) * 195 + (Math.random() - 0.5) * 45,
          y: 235 + Math.floor(i / 3) * 145 + (Math.random() - 0.5) * 35,
          label: labels[i % labels.length],
          hidden: false,
        });
      }
      return { items };
    },
    update(dt, input, api, state) {
      if (api.isFinished()) return;

      if (input.pointerJustPressed) {
        for (const it of state.items) {
          if (it.hidden) continue;
          if (Math.abs(input.pointerX - it.x) < 70 && Math.abs(input.pointerY - it.y) < 48) {
            it.hidden = true;
            api.audio.playSfx('pop');
            api.particles.burst(it.x, it.y, '#fee761', 10, 200);
            break;
          }
        }
        if (state.items.every((it) => it.hidden)) {
          api.win('セーフ！！');
        }
      }
    },
    draw(ctx, api, state) {
      const D = Panic5.draw;
      D.drawGridBg(ctx, 800, 600, '#fef3c7', '#fde68a', 55);

      // Door slowly opening on right
      const openRatio = Math.min(1, api.elapsed / api.duration);
      D.roundRect(ctx, 645, 75, 130, 390, 8, '#181425', D.INK, 5);
      // Peeking Shacho behind door
      if (openRatio > 0.25) {
        D.drawShacho(ctx, 695, 210, 0.72, 'shock');
      }
      const doorW = Math.max(18, 130 * (1 - openRatio * 0.85));
      D.roundRect(ctx, 645, 75, doorW, 390, 8, '#b45309', D.INK, 5);
      D.text(ctx, 'ガチャ…', 705, 52, { size: 22, color: '#e43b44' });

      // Items to hide
      for (const it of state.items) {
        if (it.hidden) continue;
        D.roundRect(ctx, it.x - 62, it.y - 36, 124, 72, 12, '#ffffff', D.INK, 4);
        D.text(ctx, it.label, it.x, it.y, { size: 19, color: '#e43b44', strokeWidth: 0 });
      }
    },
  });

  // 8. だるまさん！ (Hold to run, release before Shacho looks)
  Panic5.games.push({
    id: 'darumaStop',
    prompt: 'だるまさん！',
    controlHint: '👆 長押しで走る（！で離す）',
    baseDuration: 5.5,
    winOnTimeout: false,
    init(api) {
      return {
        rx: 95,
        goalX: 660,
        runSpeed: (205 + api.level * 15) * Math.min(2.3, api.speed),
        mode: 'safe', // safe -> warn -> look -> safe
        modeTimer: 1.05,
        caught: false,
        running: false,
      };
    },
    update(dt, input, api, state) {
      if (api.isFinished()) return;

      const spdScale = Math.min(2.2, api.speed);
      state.modeTimer -= dt;
      if (state.modeTimer <= 0) {
        if (state.mode === 'safe') {
          state.mode = 'warn';
          state.modeTimer = Math.max(0.32, 0.62 - api.level * 0.06) / spdScale;
          api.audio.playSfx('warn');
        } else if (state.mode === 'warn') {
          state.mode = 'look';
          state.modeTimer = Math.max(0.4, 0.78 - api.level * 0.06) / spdScale;
        } else {
          state.mode = 'safe';
          state.modeTimer = (0.85 + Math.random() * 0.4) / spdScale;
        }
      }

      state.running = input.actionDown;
      if (state.running) {
        if (state.mode === 'look') {
          state.caught = true;
          api.audio.playSfx('boom');
          api.shake(10);
          api.lose('動いたな！！');
          return;
        }
        state.rx += state.runSpeed * dt;
        if (state.rx >= state.goalX) {
          api.audio.playSfx('coin');
          api.particles.burst(state.goalX, 420, '#fee761', 20, 260);
          api.win('タッチ！！');
        }
      }
    },
    draw(ctx, api, state) {
      const D = Panic5.draw;
      D.drawGridBg(ctx, 800, 600, '#ede9fe', '#ddd6fe', 50);

      // Ground
      D.roundRect(ctx, -10, 480, 820, 130, 0, '#63c74d', D.INK, 5);

      // Goal Flag
      ctx.strokeStyle = D.INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(state.goalX, 480);
      ctx.lineTo(state.goalX, 340);
      ctx.stroke();
      D.roundRect(ctx, state.goalX, 342, 54, 34, 4, '#e43b44', D.INK, 3);

      // Shacho watcher
      if (state.mode === 'look') {
        D.drawShacho(ctx, 720, 415, 1.0, 'shock');
        D.text(ctx, 'ミテルゾ！', 640, 260, { size: 32, color: '#e43b44' });
        // Red vision cone
        ctx.fillStyle = 'rgba(228, 59, 68, 0.18)';
        ctx.beginPath();
        ctx.moveTo(670, 405);
        ctx.lineTo(40, 320);
        ctx.lineTo(40, 480);
        ctx.closePath();
        ctx.fill();
      } else {
        // Facing away (back of head)
        D.circle(ctx, 720, 415, 52, '#ffd6a5', D.INK, 4);
        D.circle(ctx, 720, 410, 48, '#3a2e39', D.INK, 3);
        if (state.mode === 'warn') {
          D.circle(ctx, 720, 315, 30, '#fee761', D.INK, 4);
          D.text(ctx, '!', 720, 317, { size: 36, color: '#e43b44' });
        }
      }

      // Runner
      const bob = state.running ? Math.abs(Math.sin(api.elapsed * 22)) * 12 : 0;
      D.circle(ctx, state.rx, 445 - bob, 28, state.caught ? '#e43b44' : '#0095e9', D.INK, 4);
      D.circle(ctx, state.rx + 10, 440 - bob, 5, '#fff', D.INK, 2);
    },
  });

  // 9. えらべ！ (Quick choice puzzle)
  Panic5.games.push({
    id: 'pickCorrect',
    prompt: 'えらべ！',
    controlHint: '👆 クリック / タップ',
    baseDuration: 4.8,
    winOnTimeout: false,
    init(api) {
      const mode = Math.floor(Math.random() * 3); // 0: color, 1: RPS, 2: biggest
      let question = '';
      let options = [];

      if (mode === 0) {
        const colors = [
          { name: 'あか', hex: '#e43b44' },
          { name: 'あお', hex: '#0095e9' },
          { name: 'みどり', hex: '#63c74d' },
          { name: 'きいろ', hex: '#fee761' },
          { name: 'むらさき', hex: '#9333ea' },
        ];
        const pool = colors.slice(0, api.level + 1);
        const ans = pool[Math.floor(Math.random() * pool.length)];
        const trapColor = api.level >= 2 ? pool[Math.floor(Math.random() * pool.length)].hex : ans.hex;
        question = `「${ans.name}」をおせ！`;
        options = pool.map((c) => ({
          label: '',
          bg: c.hex,
          textColor: '#fff',
          correct: c.name === ans.name,
        }));
        return { question, questionColor: trapColor, options };
      } else if (mode === 1) {
        const hands = [
          { label: '✊', beats: '✌️' },
          { label: '✌️', beats: '🖐️' },
          { label: '🖐️', beats: '✊' },
        ];
        const enemy = hands[Math.floor(Math.random() * 3)];
        const winMode = api.level === 1 || Math.random() < 0.65;
        question = winMode ? `${enemy.label} に かて！` : `${enemy.label} に まけろ！`;
        options = hands.map((h) => ({
          label: h.label,
          bg: '#fff',
          textColor: '#181425',
          correct: winMode ? h.beats === enemy.label : enemy.beats === h.label,
        }));
        return { question, questionColor: '#fee761', options };
      } else {
        const count = api.level + 1;
        const nums = new Set();
        while (nums.size < count) nums.add(10 + Math.floor(Math.random() * 89));
        const arr = Array.from(nums);
        const maxVal = Math.max(...arr);
        question = 'いちばん おおきいの！';
        options = arr.map((n) => ({
          label: String(n),
          bg: '#ffffff',
          textColor: '#181425',
          correct: n === maxVal,
        }));
        return { question, questionColor: '#fee761', options };
      }
    },
    update(dt, input, api, state) {
      if (api.isFinished()) return;
      if (!input.pointerJustPressed) return;

      const count = state.options.length;
      const w = count >= 5 ? 118 : 140;
      const gap = count >= 5 ? 18 : 24;
      const totalW = count * w + (count - 1) * gap;
      const startX = (800 - totalW) / 2;

      for (let i = 0; i < count; i++) {
        const x = startX + i * (w + gap);
        const y = 300;
        if (input.pointerX >= x && input.pointerX <= x + w && input.pointerY >= y && input.pointerY <= y + 140) {
          if (state.options[i].correct) {
            api.audio.playSfx('coin');
            api.particles.burst(x + w / 2, y + 70, '#63c74d', 16, 240);
            api.win('せいかい！');
          } else {
            api.audio.playSfx('hit');
            api.shake(8);
            api.lose('ちがう！！');
          }
          return;
        }
      }
    },
    draw(ctx, api, state) {
      const D = Panic5.draw;
      D.drawGridBg(ctx, 800, 600, '#312e81', '#1e1b4b', 50);

      D.roundRect(ctx, 110, 95, 580, 110, 20, '#181425', '#fff', 4);
      D.text(ctx, state.question, 400, 150, { size: 42, color: state.questionColor });

      const count = state.options.length;
      const w = count >= 5 ? 118 : 140;
      const gap = count >= 5 ? 18 : 24;
      const totalW = count * w + (count - 1) * gap;
      const startX = (800 - totalW) / 2;

      for (let i = 0; i < count; i++) {
        const opt = state.options[i];
        const x = startX + i * (w + gap);
        D.roundRect(ctx, x, 300, w, 140, 20, opt.bg, D.INK, 5);
        D.text(ctx, opt.label, x + w / 2, 370, { size: count >= 5 ? 42 : 48, color: opt.textColor, strokeWidth: 0 });
      }
    },
  });

  // 10. きれ！ (Cut the wire on mark)
  Panic5.games.push({
    id: 'cutWire',
    prompt: 'きれ！',
    controlHint: '👆 クリック / スペース',
    baseDuration: 4.8,
    winOnTimeout: false,
    init(api) {
      const targetW = Math.max(46, 96 - (api.level - 1) * 16);
      const targetX = 240 + Math.random() * 320;
      return {
        sx: 120,
        dir: 1,
        spd: (420 + api.level * 110) * Math.min(2.3, api.speed),
        targetX,
        targetW,
        cut: false,
      };
    },
    update(dt, input, api, state) {
      if (api.isFinished()) return;

      state.sx += state.dir * state.spd * dt;
      if (state.sx > 680) {
        state.sx = 680;
        state.dir = -1;
      } else if (state.sx < 120) {
        state.sx = 120;
        state.dir = 1;
      }

      if (input.actionJustPressed) {
        state.cut = true;
        api.audio.playSfx('snip');
        if (Math.abs(state.sx - state.targetX) <= state.targetW / 2 + 8) {
          api.particles.burst(state.sx, 310, '#63c74d', 18, 250);
          api.win('チョキン！');
        } else {
          api.audio.playSfx('boom');
          api.particles.burst(400, 310, '#e43b44', 24, 300);
          api.shake(12);
          api.lose('ドカーン！！');
        }
      }
    },
    draw(ctx, api, state) {
      const D = Panic5.draw;
      D.drawGridBg(ctx, 800, 600, '#fff1f2', '#ffe4e6', 50);

      // Bomb posts
      D.roundRect(ctx, 40, 250, 90, 120, 16, '#262b44', D.INK, 5);
      D.roundRect(ctx, 670, 250, 90, 120, 16, '#262b44', D.INK, 5);

      // Wire
      if (!state.cut) {
        ctx.strokeStyle = '#e43b44';
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(130, 310);
        ctx.lineTo(670, 310);
        ctx.stroke();
      } else {
        ctx.strokeStyle = '#e43b44';
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(130, 310);
        ctx.lineTo(state.sx - 20, 330);
        ctx.moveTo(state.sx + 20, 330);
        ctx.lineTo(670, 310);
        ctx.stroke();
      }

      // Target Cut Zone
      D.roundRect(
        ctx,
        state.targetX - state.targetW / 2,
        286,
        state.targetW,
        48,
        8,
        'rgba(99, 199, 77, 0.45)',
        '#15803d',
        4
      );
      D.text(ctx, 'ココ！', state.targetX, 258, { size: 22, color: '#15803d', stroke: '#fff', strokeWidth: 4 });

      // Scissors
      ctx.save();
      ctx.translate(state.sx, 390);
      D.text(ctx, '✂️', 0, -24, { size: 64, strokeWidth: 0 });
      ctx.restore();
    },
  });
})(window);
