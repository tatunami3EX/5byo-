(function (global) {
  'use strict';

  const Panic5 = (global.Panic5 = global.Panic5 || {});

  const WIDTH = 800;
  const HEIGHT = 600;
  const MAX_LIVES = 4;
  const MAX_SPEED = 4.0;
  const STORAGE_KEY = 'panic5_highscore';

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // DOM elements
  const hudSpeed = document.getElementById('hud-speed');
  const hudLevel = document.getElementById('hud-level');
  const hudLives = document.getElementById('hud-lives');
  const hudPracticeTag = document.getElementById('hud-practice-tag');
  const hudScoreWrap = document.getElementById('hud-score-wrap');
  const hudScore = document.getElementById('hud-score');
  const btnMute = document.getElementById('btn-mute');

  const timerWrap = document.getElementById('timer-bar-wrap');
  const fuseFill = document.getElementById('fuse-fill');
  const timerSec = document.getElementById('timer-sec');

  const promptOverlay = document.getElementById('prompt-overlay');
  const promptControl = document.getElementById('prompt-control');
  const promptText = document.getElementById('prompt-text');

  const transitionOverlay = document.getElementById('transition-overlay');
  const trRound = document.getElementById('transition-round');
  const trLives = document.getElementById('transition-lives');
  const trSub = document.getElementById('transition-sub');

  const bannerOverlay = document.getElementById('banner-overlay');
  const bannerCard = document.getElementById('banner-card');
  const bannerMain = document.getElementById('banner-main');
  const bannerSub = document.getElementById('banner-sub');

  const titleOverlay = document.getElementById('title-overlay');
  const titleHighscore = document.getElementById('title-highscore');
  const btnStart = document.getElementById('btn-start');
  const btnPractice = document.getElementById('btn-practice');

  const practiceOverlay = document.getElementById('practice-overlay');
  const practiceGrid = document.getElementById('practice-grid');
  const btnPracticeBack = document.getElementById('btn-practice-back');
  const btnPracticeAbort = document.getElementById('btn-practice-abort');

  const practiceResultOverlay = document.getElementById('practice-result-overlay');
  const prBadge = document.getElementById('pr-badge');
  const prGameName = document.getElementById('pr-game-name');
  const prSub = document.getElementById('pr-sub');
  const btnPracticeRetry = document.getElementById('btn-practice-retry');
  const btnPracticeList = document.getElementById('btn-practice-list');

  const gameoverOverlay = document.getElementById('gameover-overlay');
  const goComment = document.getElementById('go-comment');
  const goScore = document.getElementById('go-score');
  const goMaxSpeed = document.getElementById('go-maxspeed');
  const goHighscore = document.getElementById('go-highscore');
  const goNewRecord = document.getElementById('go-newrecord');
  const btnRetry = document.getElementById('btn-retry');
  const btnGoTitle = document.getElementById('btn-go-title');

  const input = new Panic5.InputManager(canvas, WIDTH, HEIGHT);
  const particles = new Panic5.draw.ParticleSystem();

  const engine = {
    mode: 'TITLE', // TITLE | TRANSITION | PROMPT | PLAYING | RESULT | BANNER | GAME_OVER
    stateTimer: 0,
    round: 0,
    gamesPlayed: 0,
    score: 0,
    lives: MAX_LIVES,
    speed: 1.0,
    maxSpeed: 1.0,
    level: 1,
    highScore: loadHighScore(),

    deck: [],
    lastGameId: null,
    currentGame: null,
    isBossRound: false,
    gameState: null,
    api: null,

    outcome: 'pending',
    outcomeMsg: '',
    finishHoldTimer: 0,
    shakeMag: 0,
    lastTickSec: -1,
    pendingNextAction: null,
    titleTime: 0,
    gameOverLock: 0,

    isPractice: false,
    practiceTarget: null,
    practiceLevel: 1,
    practiceSpeed: 1.0,
    practiceLock: 0,
  };

  function loadHighScore() {
    try {
      return parseInt(localStorage.getItem(STORAGE_KEY) || '0', 10) || 0;
    } catch (_) {
      return 0;
    }
  }

  function saveHighScore(val) {
    try {
      localStorage.setItem(STORAGE_KEY, String(val));
    } catch (_) {
      // ignore storage errors
    }
  }

  function formatSpeed(s) {
    return s.toFixed(2).replace(/0$/, '').replace(/\.$/, '.0');
  }

  function updateHud() {
    hudSpeed.textContent = `x${formatSpeed(engine.speed)}`;
    hudLevel.textContent = `Lv.${engine.level}`;
    hudLevel.classList.toggle('is-lv4', engine.level >= 4);
    hudScore.textContent = String(engine.score);

    if (engine.isPractice) {
      hudScoreWrap.classList.add('hidden');
      hudLives.classList.add('hidden');
      hudPracticeTag.classList.remove('hidden');
    } else {
      hudScoreWrap.classList.remove('hidden');
      hudLives.classList.remove('hidden');
      hudPracticeTag.classList.add('hidden');
    }

    let heartsHtml = '';
    for (let i = 0; i < MAX_LIVES; i++) {
      const cls = i < engine.lives ? 'life-heart' : 'life-heart lost';
      heartsHtml += `<span class="${cls}">❤️</span>`;
    }
    hudLives.innerHTML = heartsHtml;
  }

  function hideAllOverlays() {
    timerWrap.classList.add('hidden');
    promptOverlay.classList.add('hidden');
    transitionOverlay.classList.add('hidden');
    bannerOverlay.classList.add('hidden');
    titleOverlay.classList.add('hidden');
    practiceOverlay.classList.add('hidden');
    practiceResultOverlay.classList.add('hidden');
    gameoverOverlay.classList.add('hidden');
  }

  function refillDeck() {
    const pool = Panic5.games.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    if (pool.length > 1 && pool[0].id === engine.lastGameId) {
      [pool[0], pool[pool.length - 1]] = [pool[pool.length - 1], pool[0]];
    }
    engine.deck = pool;
  }

  function pickNextGame(isBoss) {
    if (isBoss) {
      return Panic5.bossGame;
    }
    if (engine.deck.length === 0) {
      refillDeck();
    }
    const g = engine.deck.shift();
    engine.lastGameId = g.id;
    return g;
  }

  function startRun() {
    Panic5.audio.init();
    engine.isPractice = false;
    engine.practiceTarget = null;
    btnPracticeAbort.classList.add('hidden');
    engine.round = 0;
    engine.gamesPlayed = 0;
    engine.score = 0;
    engine.lives = MAX_LIVES;
    engine.speed = 1.0;
    engine.maxSpeed = 1.0;
    engine.level = 1;
    engine.deck = [];
    engine.lastGameId = null;
    engine.pendingNextAction = null;
    updateHud();
    beginRound(false);
  }

  function returnToTitle() {
    engine.isPractice = false;
    engine.practiceTarget = null;
    engine.score = 0;
    engine.lives = MAX_LIVES;
    engine.speed = 1.0;
    engine.level = 1;
    btnPracticeAbort.classList.add('hidden');
    updateHud();
    hideAllOverlays();
    titleOverlay.classList.remove('hidden');
    engine.mode = 'TITLE';
  }

  function openPracticeMenu() {
    Panic5.audio.init();
    engine.isPractice = true;
    engine.score = 0;
    engine.level = engine.practiceLevel;
    engine.speed = engine.practiceSpeed;
    btnPracticeAbort.classList.add('hidden');
    updateHud();
    hideAllOverlays();
    practiceOverlay.classList.remove('hidden');
    engine.mode = 'PRACTICE_MENU';
  }

  function startPracticeGame(gameObj, isBoss) {
    Panic5.audio.init();
    engine.isPractice = true;
    engine.practiceTarget = gameObj;
    engine.isBossRound = isBoss;
    engine.currentGame = gameObj;
    engine.level = engine.practiceLevel;
    engine.speed = engine.practiceSpeed;
    engine.lives = MAX_LIVES;
    btnPracticeAbort.classList.remove('hidden');
    updateHud();
    enterPrompt();
  }

  function buildPracticeGrid() {
    practiceGrid.innerHTML = '';
    Panic5.games.forEach((g, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'practice-card';
      card.innerHTML = `
        <span class="pc-num">#${String(idx + 1).padStart(2, '0')}</span>
        <span class="pc-name">${g.prompt}</span>
        <span class="pc-hint">${g.controlHint}</span>
      `;
      card.addEventListener('click', () => startPracticeGame(g, false));
      practiceGrid.appendChild(card);
    });

    const boss = Panic5.bossGame;
    const bossCard = document.createElement('button');
    bossCard.type = 'button';
    bossCard.className = 'practice-card is-boss';
    bossCard.innerHTML = `
      <span class="pc-num">BOSS</span>
      <span class="pc-name">${boss.prompt}</span>
      <span class="pc-hint">${boss.controlHint}</span>
    `;
    bossCard.addEventListener('click', () => startPracticeGame(boss, true));
    practiceGrid.appendChild(bossCard);
  }

  function beginRound(isBoss) {
    engine.round++;
    engine.isBossRound = isBoss;
    engine.level = engine.round <= 6 ? 1 : engine.round <= 20 ? 2 : engine.round <= 53 ? 3 : 4;
    engine.currentGame = pickNextGame(isBoss);
    updateHud();

    hideAllOverlays();
    transitionOverlay.classList.remove('hidden');
    trRound.textContent = isBoss ? `BOSS STAGE!` : `STAGE ${engine.round}`;
    trLives.textContent = '❤️'.repeat(engine.lives) + '🖤'.repeat(MAX_LIVES - engine.lives);
    trSub.textContent = isBoss ? 'シャチョーロボあらわる！' : 'つぎのゲーム！';

    engine.mode = 'TRANSITION';
    engine.stateTimer = isBoss ? 1.15 : Math.max(0.38, 1.05 / Math.min(2.8, engine.speed));
    Panic5.audio.playTransition(engine.speed);
  }

  function enterPrompt() {
    const g = engine.currentGame;
    const duration = engine.isBossRound
      ? g.baseDuration / Math.min(1.8, 1 + (engine.speed - 1) * 0.27)
      : g.baseDuration / Math.min(2.6, 1 + (engine.speed - 1) * 0.53);

    engine.outcome = 'pending';
    engine.outcomeMsg = '';
    engine.finishHoldTimer = 0;
    engine.shakeMag = 0;
    engine.lastTickSec = -1;
    particles.items = [];

    engine.api = {
      width: WIDTH,
      height: HEIGHT,
      level: engine.level,
      speed: engine.speed,
      duration,
      timeLeft: duration,
      elapsed: 0,
      particles,
      audio: Panic5.audio,
      win(msg = 'クリア！') {
        if (engine.outcome !== 'pending') return;
        engine.outcome = 'win';
        engine.outcomeMsg = msg;
        engine.finishHoldTimer = 0.55;
      },
      lose(msg = 'しっぱい！') {
        if (engine.outcome !== 'pending') return;
        engine.outcome = 'lose';
        engine.outcomeMsg = msg;
        engine.finishHoldTimer = 0.55;
      },
      shake(mag = 8) {
        engine.shakeMag = Math.max(engine.shakeMag, mag);
      },
      isFinished() {
        return engine.outcome !== 'pending';
      },
    };

    engine.gameState = g.init(engine.api);

    hideAllOverlays();
    promptOverlay.classList.remove('hidden');
    promptControl.textContent = g.controlHint;
    promptText.textContent = g.prompt;

    engine.mode = 'PROMPT';
    engine.stateTimer = Math.max(0.35, 0.85 / Math.min(2.4, engine.speed));
    Panic5.audio.playPrompt();
  }

  function enterPlaying() {
    hideAllOverlays();
    timerWrap.classList.remove('hidden');
    input.clearJustEvents();
    Panic5.audio.resetBeat();
    engine.mode = 'PLAYING';
  }

  function enterResult() {
    hideAllOverlays();
    const won = engine.outcome === 'win';
    let subMsg = engine.outcomeMsg || (won ? 'ナイス！' : 'ドンマイ！');

    if (engine.isPractice) {
      if (won) {
        Panic5.audio.playWin();
      } else {
        Panic5.audio.playLose();
      }
      updateHud();

      prBadge.className = `pr-badge ${won ? '' : 'is-lose'}`;
      prBadge.textContent = won ? 'CLEAR!!' : 'MISS...';
      prGameName.textContent = engine.currentGame ? engine.currentGame.prompt : '';
      prSub.textContent = subMsg;
      practiceResultOverlay.classList.remove('hidden');
      engine.mode = 'PRACTICE_RESULT';
      engine.practiceLock = 0.35;
      return;
    }

    if (won) {
      engine.score++;
      if (engine.isBossRound && engine.lives < MAX_LIVES) {
        engine.lives++;
        subMsg = `${subMsg} (ライフ +1❤️)`;
      }
      Panic5.audio.playWin();
    } else {
      engine.lives = Math.max(0, engine.lives - 1);
      Panic5.audio.playLose();
    }

    if (!engine.isBossRound) {
      engine.gamesPlayed++;
    }

    updateHud();

    bannerCard.className = `banner-card ${won ? '' : 'is-lose'}`;
    bannerMain.textContent = won ? 'CLEAR!!' : 'MISS...';
    bannerSub.textContent = subMsg;
    bannerOverlay.classList.remove('hidden');

    engine.mode = 'RESULT';
    engine.stateTimer = 0.95;
  }

  function advanceAfterResult() {
    if (engine.lives <= 0) {
      enterGameOver();
      return;
    }

    // Once max speed (4.0x) is reached, boss battles appear randomly (25%, consecutive allowed!)
    if (engine.speed >= MAX_SPEED) {
      if (Math.random() < 0.25) {
        showBanner('BOSS WARNING!', 'シャチョーロボが せまってくる！', 'is-boss', 0.9, () => {
          beginRound(true);
        });
        Panic5.audio.playBossIntro();
        return;
      }
      beginRound(false);
      return;
    }

    // Every 12 normal games -> Boss!
    if (!engine.isBossRound && engine.gamesPlayed > 0 && engine.gamesPlayed % 12 === 0) {
      showBanner('BOSS WARNING!', 'シャチョーロボが せまってくる！', 'is-boss', 1.35, () => {
        beginRound(true);
      });
      Panic5.audio.playBossIntro();
      return;
    }

    // Every 6 normal games -> Speed Up!
    if (!engine.isBossRound && engine.gamesPlayed > 0 && engine.gamesPlayed % 6 === 0 && engine.speed < MAX_SPEED) {
      engine.speed = Math.min(MAX_SPEED, Math.round((engine.speed + 0.25) * 100) / 100);
      engine.maxSpeed = Math.max(engine.maxSpeed, engine.speed);
      updateHud();
      showBanner('SPEED UP!', `スピード x${formatSpeed(engine.speed)} にアップ！`, 'is-speed', 1.1, () => {
        beginRound(false);
      });
      Panic5.audio.playSpeedUp();
      return;
    }

    // After boss clear, gently bump speed too
    if (engine.isBossRound && engine.speed < MAX_SPEED) {
      engine.speed = Math.min(MAX_SPEED, Math.round((engine.speed + 0.25) * 100) / 100);
      engine.maxSpeed = Math.max(engine.maxSpeed, engine.speed);
      updateHud();
    }

    beginRound(false);
  }

  function showBanner(main, sub, cls, duration, onDone) {
    hideAllOverlays();
    bannerCard.className = `banner-card ${cls}`;
    bannerMain.textContent = main;
    bannerSub.textContent = sub;
    bannerOverlay.classList.remove('hidden');
    engine.mode = 'BANNER';
    engine.stateTimer = duration;
    engine.pendingNextAction = onDone;
  }

  function enterGameOver() {
    hideAllOverlays();
    Panic5.audio.playGameOver();

    const isNew = engine.score > engine.highScore;
    if (isNew) {
      engine.highScore = engine.score;
      saveHighScore(engine.highScore);
    }

    let comment = 'シャチョー「まあまあだな！」';
    if (engine.score === 0) comment = 'シャチョー「0点はさすがにクビ！」';
    else if (engine.score < 5) comment = 'シャチョー「もっと気合い入れろ！」';
    else if (engine.score < 12) comment = 'シャチョー「なかなかやるじゃん！」';
    else if (engine.score < 25) comment = 'シャチョー「お前、エース社員だな！」';
    else comment = 'シャチョー「社長の座をゆずろう…！」';

    goComment.textContent = comment;
    goScore.textContent = String(engine.score);
    goMaxSpeed.textContent = `x${formatSpeed(engine.maxSpeed)}`;
    goHighscore.textContent = String(engine.highScore);
    titleHighscore.textContent = String(engine.highScore);

    if (isNew && engine.score > 0) {
      goNewRecord.classList.remove('hidden');
    } else {
      goNewRecord.classList.add('hidden');
    }

    gameoverOverlay.classList.remove('hidden');
    engine.mode = 'GAME_OVER';
    engine.gameOverLock = 0.6;
  }

  function drawTitleBg(dt) {
    engine.titleTime += dt;
    const D = Panic5.draw;
    D.drawGridBg(ctx, WIDTH, HEIGHT, '#262b44', '#1f2338', 50);
    const bounce = Math.abs(Math.sin(engine.titleTime * 3.5)) * 18;
    D.drawShacho(ctx, 130, 480 - bounce, 0.9, 'happy');
    D.drawShacho(ctx, 670, 480 - bounce, 0.9, 'smug');
  }

  function updateTimerUi() {
    if (!engine.api) return;
    const ratio = Math.max(0, engine.api.timeLeft / engine.api.duration);
    fuseFill.style.transform = `scaleX(${ratio})`;
    timerSec.textContent = Math.max(0, engine.api.timeLeft).toFixed(1);
  }

  function renderCurrentGame() {
    if (!engine.currentGame || !engine.gameState) return;
    ctx.save();
    if (engine.shakeMag > 0.2) {
      const sx = (Math.random() - 0.5) * engine.shakeMag * 2;
      const sy = (Math.random() - 0.5) * engine.shakeMag * 2;
      ctx.translate(sx, sy);
    }
    engine.currentGame.draw(ctx, engine.api, engine.gameState);
    particles.draw(ctx);
    ctx.restore();
  }

  let lastTs = performance.now();

  function loop(ts) {
    const rawDt = (ts - lastTs) / 1000;
    lastTs = ts;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    if (engine.shakeMag > 0) {
      engine.shakeMag = Math.max(0, engine.shakeMag - dt * 36);
    }

    switch (engine.mode) {
      case 'TITLE':
        drawTitleBg(dt);
        if (input.wasKeyPressed('Space') || input.wasKeyPressed('Enter')) {
          startRun();
        }
        break;

      case 'TRANSITION':
        Panic5.draw.drawGridBg(ctx, WIDTH, HEIGHT, '#1e2238', '#181425', 50);
        engine.stateTimer -= dt;
        if (engine.stateTimer <= 0) {
          enterPrompt();
        }
        break;

      case 'PROMPT':
        if (engine.isPractice && input.wasKeyPressed('Escape')) {
          openPracticeMenu();
          break;
        }
        renderCurrentGame();
        engine.stateTimer -= dt;
        if (engine.stateTimer <= 0) {
          enterPlaying();
        }
        break;

      case 'PLAYING': {
        if (engine.isPractice && input.wasKeyPressed('Escape')) {
          openPracticeMenu();
          break;
        }
        const api = engine.api;
        if (engine.outcome === 'pending') {
          api.elapsed += dt;
          api.timeLeft = Math.max(0, api.timeLeft - dt);

          const secInt = Math.ceil(api.timeLeft);
          if (secInt <= 3 && secInt >= 1 && secInt !== engine.lastTickSec) {
            engine.lastTickSec = secInt;
            Panic5.audio.playSfx('tick');
          }

          Panic5.audio.updateBeat(dt, engine.speed, engine.isBossRound);
          engine.currentGame.update(dt, input, api, engine.gameState);

          if (api.timeLeft <= 0 && engine.outcome === 'pending') {
            if (engine.currentGame.winOnTimeout) {
              api.win('クリア！');
            } else {
              api.lose('タイムアップ！');
            }
          }
        } else {
          engine.finishHoldTimer -= dt;
          if (engine.finishHoldTimer <= 0) {
            enterResult();
          }
        }
        particles.update(dt);
        updateTimerUi();
        renderCurrentGame();
        break;
      }

      case 'RESULT':
        particles.update(dt);
        renderCurrentGame();
        engine.stateTimer -= dt;
        if (engine.stateTimer <= 0) {
          advanceAfterResult();
        }
        break;

      case 'BANNER':
        Panic5.draw.drawGridBg(ctx, WIDTH, HEIGHT, '#1e2238', '#181425', 50);
        engine.stateTimer -= dt;
        if (engine.stateTimer <= 0 && engine.pendingNextAction) {
          const fn = engine.pendingNextAction;
          engine.pendingNextAction = null;
          fn();
        }
        break;

      case 'PRACTICE_MENU':
        drawTitleBg(dt);
        if (input.wasKeyPressed('Escape')) {
          returnToTitle();
        }
        break;

      case 'PRACTICE_RESULT':
        renderCurrentGame();
        if (engine.practiceLock > 0) {
          engine.practiceLock -= dt;
        } else if (input.wasKeyPressed('Space') || input.wasKeyPressed('Enter')) {
          if (engine.practiceTarget) {
            startPracticeGame(engine.practiceTarget, engine.isBossRound);
          }
        } else if (input.wasKeyPressed('Escape')) {
          openPracticeMenu();
        }
        break;

      case 'GAME_OVER':
        drawTitleBg(dt);
        if (engine.gameOverLock > 0) {
          engine.gameOverLock -= dt;
        } else if (input.wasKeyPressed('Space') || input.wasKeyPressed('Enter')) {
          startRun();
        }
        break;
    }

    input.endFrame();
    requestAnimationFrame(loop);
  }

  // Practice Settings Pills
  practiceOverlay.querySelectorAll('[data-lv]').forEach((btn) => {
    btn.addEventListener('click', () => {
      engine.practiceLevel = parseInt(btn.getAttribute('data-lv'), 10) || 1;
      practiceOverlay.querySelectorAll('[data-lv]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  practiceOverlay.querySelectorAll('[data-spd]').forEach((btn) => {
    btn.addEventListener('click', () => {
      engine.practiceSpeed = parseFloat(btn.getAttribute('data-spd')) || 1.0;
      practiceOverlay.querySelectorAll('[data-spd]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  // UI Button Listeners
  btnStart.addEventListener('click', startRun);
  btnRetry.addEventListener('click', startRun);
  btnGoTitle.addEventListener('click', returnToTitle);
  btnPractice.addEventListener('click', openPracticeMenu);
  btnPracticeBack.addEventListener('click', returnToTitle);
  btnPracticeAbort.addEventListener('click', openPracticeMenu);
  btnPracticeList.addEventListener('click', openPracticeMenu);
  btnPracticeRetry.addEventListener('click', () => {
    if (engine.practiceTarget) {
      startPracticeGame(engine.practiceTarget, engine.isBossRound);
    }
  });
  btnMute.addEventListener('click', () => {
    Panic5.audio.init();
    const nextMuted = !Panic5.audio.isMuted();
    Panic5.audio.setMuted(nextMuted);
    btnMute.textContent = nextMuted ? '🔇' : '🔊';
  });

  // Init HUD & Practice Grid
  buildPracticeGrid();
  titleHighscore.textContent = String(engine.highScore);
  updateHud();
  requestAnimationFrame(loop);
})(window);
