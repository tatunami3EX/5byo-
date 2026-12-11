(function (global) {
  'use strict';

  const Panic5 = (global.Panic5 = global.Panic5 || {});

  class InputManager {
    constructor(canvas, width = 800, height = 600) {
      this.canvas = canvas;
      this.width = width;
      this.height = height;

      this.pointerX = width / 2;
      this.pointerY = height / 2;
      this.pointerActive = false;
      this.controlMode = 'pointer';
      this.pointerDown = false;
      this.pointerJustPressed = false;
      this.pointerJustReleased = false;

      this.keysDown = new Set();
      this.keysJustPressed = new Set();
      this.keysJustReleased = new Set();

      this._bindEvents();
    }

    _toCanvasCoords(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return { x: this.pointerX, y: this.pointerY };
      const x = ((clientX - rect.left) / rect.width) * this.width;
      const y = ((clientY - rect.top) / rect.height) * this.height;
      return {
        x: Math.max(0, Math.min(this.width, x)),
        y: Math.max(0, Math.min(this.height, y)),
      };
    }

    _bindEvents() {
      this.canvas.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        Panic5.audio.init();
        const pos = this._toCanvasCoords(e.clientX, e.clientY);
        this.pointerX = pos.x;
        this.pointerY = pos.y;
        this.pointerActive = true;
        this.controlMode = 'pointer';
        if (!this.pointerDown) {
          this.pointerJustPressed = true;
        }
        this.pointerDown = true;
      });

      global.addEventListener('pointermove', (e) => {
        const pos = this._toCanvasCoords(e.clientX, e.clientY);
        if (Math.abs(pos.x - this.pointerX) > 0.5 || Math.abs(pos.y - this.pointerY) > 0.5) {
          this.controlMode = 'pointer';
        }
        this.pointerX = pos.x;
        this.pointerY = pos.y;
        this.pointerActive = true;
      });

      const handleUp = (e) => {
        if (this.pointerDown) {
          this.pointerJustReleased = true;
        }
        this.pointerDown = false;
        if (e && typeof e.clientX === 'number') {
          const pos = this._toCanvasCoords(e.clientX, e.clientY);
          this.pointerX = pos.x;
          this.pointerY = pos.y;
        }
      };

      global.addEventListener('pointerup', handleUp);
      global.addEventListener('pointercancel', handleUp);

      global.addEventListener('keydown', (e) => {
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
          e.preventDefault();
        }
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(e.code)) {
          this.controlMode = 'keyboard';
        }
        Panic5.audio.init();
        if (!this.keysDown.has(e.code)) {
          this.keysJustPressed.add(e.code);
        }
        this.keysDown.add(e.code);
      });

      global.addEventListener('keyup', (e) => {
        this.keysDown.delete(e.code);
        this.keysJustReleased.add(e.code);
      });

      global.addEventListener('blur', () => {
        this.clearAll();
      });
    }

    isKeyDown(code) {
      return this.keysDown.has(code);
    }

    wasKeyPressed(code) {
      return this.keysJustPressed.has(code);
    }

    get actionJustPressed() {
      return (
        this.pointerJustPressed ||
        this.keysJustPressed.has('Space') ||
        this.keysJustPressed.has('Enter')
      );
    }

    get actionDown() {
      return (
        this.pointerDown ||
        this.keysDown.has('Space') ||
        this.keysDown.has('Enter')
      );
    }

    get actionJustReleased() {
      return (
        this.pointerJustReleased ||
        this.keysJustReleased.has('Space') ||
        this.keysJustReleased.has('Enter')
      );
    }

    get moveX() {
      let dir = 0;
      if (this.keysDown.has('ArrowLeft') || this.keysDown.has('KeyA')) dir -= 1;
      if (this.keysDown.has('ArrowRight') || this.keysDown.has('KeyD')) dir += 1;
      return dir;
    }

    followHorizontal(curX, dt, keySpeed, minX, maxX) {
      const moveDir = this.moveX;
      let nextX = curX;
      if (moveDir !== 0) {
        this.controlMode = 'keyboard';
        nextX += moveDir * keySpeed * dt;
      } else if (this.pointerActive && this.controlMode === 'pointer') {
        nextX = this.pointerX;
      }
      return Math.max(minX, Math.min(maxX, nextX));
    }

    endFrame() {
      this.pointerJustPressed = false;
      this.pointerJustReleased = false;
      this.keysJustPressed.clear();
      this.keysJustReleased.clear();
    }

    clearAll() {
      this.pointerDown = false;
      this.pointerJustPressed = false;
      this.pointerJustReleased = false;
      this.keysDown.clear();
      this.keysJustPressed.clear();
      this.keysJustReleased.clear();
    }

    clearJustEvents() {
      this.pointerJustPressed = false;
      this.pointerJustReleased = false;
      this.keysJustPressed.clear();
      this.keysJustReleased.clear();
    }
  }

  Panic5.InputManager = InputManager;
})(window);
