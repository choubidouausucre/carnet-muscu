/* Réglette à faire glisser du doigt pour la charge, les répétitions, la durée ou le poids. */
import { clamp, esc, fmt } from '../core/utils.js';
import { $, reducedMotion } from './dom.js';
import { haptic } from './haptics.js';

export const Dial = class {
  constructor(el, opts) {
    this.el = el;
    this.o = opts;
    this.gap = opts.gap || 13;
    this.raf = 0;
    el.className = 'dial';
    el.tabIndex = 0;
    el.setAttribute('role', 'slider');
    el.setAttribute('aria-label', opts.label);
    el.innerHTML = `<b class="val"></b><span class="unit">${esc(opts.unit)}</span><canvas></canvas>`;
    this.txt = $('.val', el);
    this.cv = $('canvas', el);
    this.cx = this.cv.getContext('2d');
    this.setup(opts);
    this.measure();
    this.bind();
  }
  setup(opts) {
    Object.assign(this.o, opts);
    const { value, step, min = 0 } = this.o;
    const start = value ?? min;
    const index = Math.floor((start - min) / step + 0.000001);
    this.base = Math.round((start - index * step) * 1000) / 1000;
    this.n = Math.ceil((this.o.max - this.base) / step);
    this.p = index;
    this.k = null;
    this.sync(true);
  }
  get value() {
    return Math.round((this.base + clamp(Math.round(this.p), 0, this.n) * this.o.step) * 1000) / 1000;
  }
  measure() {
    const width = this.cv.clientWidth;
    if (!width) {
      return;
    }
    const ratio = Math.min(3, devicePixelRatio || 1);
    this.w = width;
    this.cv.width = width * ratio;
    this.cv.height = 56 * ratio;
    this.cx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const style = getComputedStyle(this.el);
    this.ink = style.getPropertyValue('--fg').trim();
    this.soft = style.getPropertyValue('--fg3').trim();
    this.font = style.fontFamily;
    this.draw();
  }
  draw() {
    const { cx: ctx, w: width, gap, p: pos } = this;
    if (!width) {
      return;
    }
    ctx.clearRect(0, 0, width, 56);
    ctx.textAlign = 'center';
    ctx.font = `550 12.5px ${this.font}`;
    const major = this.o.major;
    const from = Math.max(0, Math.floor(pos - width / 2 / gap));
    const to = Math.min(this.n, Math.ceil(pos + width / 2 / gap));
    for (let i = from; i <= to; i++) {
      const x = width / 2 + (i - pos) * gap;
      const value = Math.round((this.base + i * this.o.step) * 1000) / 1000;
      const strong = Math.abs(value / major - Math.round(value / major)) < 0.000001;
      const nearEdge = 1 - Math.min(1, Math.abs(x - width / 2) / (width / 2));
      ctx.globalAlpha = Math.min(1, nearEdge * 1.7);
      ctx.fillStyle = strong ? this.ink : this.soft;
      const length = strong ? 22 : 12;
      ctx.fillRect(x - 1, 15 - length / 2, 2, length);
      if (strong) {
        ctx.fillStyle = this.soft;
        ctx.fillText(fmt(value, 2), x, 50);
      }
    }
    ctx.globalAlpha = 1;
  }
  sync(silent) {
    const value = this.value;
    if (value === this.k) {
      return;
    }
    this.k = value;
    const text = fmt(value, 2);
    this.txt.textContent = text;
    this.txt.classList.toggle('long', text.length > 3);
    this.el.setAttribute('aria-valuenow', value);
    this.el.setAttribute('aria-valuetext', `${text} ${this.o.unit}`);
    if (!silent) {
      haptic(1, 6);
      this.o.onChange(value);
    }
  }
  move(pos) {
    this.p = pos;
    this.draw();
    this.sync(false);
  }
  to(target, velocity = 0) {
    cancelAnimationFrame(this.raf);
    target = clamp(target, 0, this.n);
    if (reducedMotion()) {
      this.move(target);
      return;
    }
    let pos = this.p;
    let v = velocity;
    let last = performance.now();
    const stiffness = 15;
    const frame = (now) => {
      let dt = Math.min(0.032, (now - last) / 1000);
      for (last = now; dt > 0;) {
        const h = Math.min(dt, 0.004);
        v += (stiffness * stiffness * (target - pos) - 2 * stiffness * v) * h;
        pos += v * h;
        dt -= h;
      }
      if (Math.abs(target - pos) < 0.01 && Math.abs(v) < 0.1) {
        this.move(target);
        this.raf = 0;
        return;
      }
      this.move(pos);
      this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
  }
  bind() {
    const { el, gap } = this;
    let pointer = null;
    let startX;
    let startPos;
    let trail;
    let dragged;
    el.addEventListener('pointerdown', (ev) => {
      if (ev.target.tagName !== 'INPUT') {
        pointer = ev.pointerId;
        startX = ev.clientX;
        cancelAnimationFrame(this.raf);
        startPos = this.p;
        trail = [[ev.timeStamp, ev.clientX]];
        dragged = false;
      }
    });
    el.addEventListener('pointermove', (ev) => {
      if (ev.pointerId !== pointer) {
        return;
      }
      const dx = ev.clientX - startX;
      if (!dragged) {
        if (Math.abs(dx) < 5) {
          return;
        }
        dragged = true;
        startX = ev.clientX;
        el.setPointerCapture(pointer);
        return;
      }
      trail.push([ev.timeStamp, ev.clientX]);
      if (trail.length > 6) {
        trail.shift();
      }
      let pos = startPos - dx / gap;
      if (pos < 0) {
        pos *= 0.25;
      } else if (pos > this.n) {
        pos = this.n + (pos - this.n) * 0.25;
      }
      this.move(pos);
    });
    const release = (ev) => {
      if (ev.pointerId !== pointer) {
        return;
      }
      pointer = null;
      if (!dragged) {
        this.to(Math.round(this.p));
        return;
      }
      const first = trail[0];
      const last = trail[trail.length - 1];
      const speed =
        last[0] > first[0] && ev.timeStamp - last[0] < 80
          ? ((-(last[1] - first[1]) / (last[0] - first[0])) * 1000) / gap
          : 0;
      this.to(Math.round(this.p + speed * 0.16), speed);
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('click', (ev) => {
      if (dragged || ev.target.tagName === 'INPUT') return;
      if (ev.target === this.cv) {
        const box = this.cv.getBoundingClientRect();
        this.to(Math.round(this.p + (ev.clientX - box.left - box.width / 2) / gap));
      } else {
        this.type();
      }
    });
    el.addEventListener('keydown', (ev) => {
      const direction = {
        ArrowRight: 1,
        ArrowUp: 1,
        ArrowLeft: -1,
        ArrowDown: -1,
      }[ev.key];
      if (direction && ev.target === el) {
        ev.preventDefault();
        this.move(clamp(Math.round(this.p) + direction, 0, this.n));
      }
    });
  }
  type() {
    const input = document.createElement('input');
    input.inputMode = 'decimal';
    input.enterKeyHint = 'done';
    input.value = fmt(this.value, 2);
    input.setAttribute('aria-label', this.o.label);
    this.el.appendChild(input);
    input.focus();
    input.select();
    const commit = () => {
      if (!input.isConnected) {
        return;
      }
      const value = parseFloat(input.value.replace(/\s/g, '').replace(',', '.'));
      input.remove();
      if (value >= 0 && value <= this.o.max) {
        this.setup({
          value,
        });
        this.draw();
        this.o.onChange(this.value);
      }
    };
    input.addEventListener('blur', commit);
    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        input.blur();
      }
    });
  }
  stop() {
    cancelAnimationFrame(this.raf);
  }
};
