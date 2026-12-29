/* Message court en bas de l'écran et grand écran rouge (record, note de séance). */
import { esc } from '../core/utils.js';
import { $, EASE_OUT, reducedMotion } from './dom.js';

let toastTimer = 0;

/* Avec action, le message garde un bouton 6 s ; sinon il disparaît après 2,8 s. */
export function toast(text, action, onAction) {
  const box = $('#toast');
  box.innerHTML = `<span>${esc(text)}</span>`;
  if (action) {
    const button = document.createElement('button');
    button.textContent = action;
    button.onclick = () => {
      box.classList.remove('on');
      onAction();
    };
    box.appendChild(button);
  }
  box.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('on'), action ? 6000 : 2800);
}

/* Grand écran plein ; la promesse est tenue quand il commence à disparaître. */
export function wipe(big, text, small, hold = 1300) {
  const box = $('#wipe');
  $('b', box).textContent = big;
  $('p', box).textContent = text;
  $('span', box).textContent = small || '';
  box.getAnimations().forEach((anim) => anim.cancel());
  if (reducedMotion()) {
    toast(`${text} : ${big}`);
    return Promise.resolve();
  }
  const origin = 'at 40% calc(100% - 50px)';
  box.style.visibility = 'visible';
  box.animate(
    [
      {
        clipPath: `circle(0px ${origin})`,
      },
      {
        clipPath: `circle(150% ${origin})`,
      },
    ],
    {
      duration: 520,
      easing: 'cubic-bezier(.77,0,.175,1)',
      fill: 'forwards',
    },
  );
  $('b', box).animate(
    [
      {
        transform: 'scale(.9)',
        opacity: 0,
      },
      {
        transform: 'none',
        opacity: 1,
      },
    ],
    {
      duration: 380,
      delay: 220,
      easing: EASE_OUT,
      fill: 'backwards',
    },
  );
  return new Promise((resolve) =>
    setTimeout(() => {
      box
        .animate(
          [
            {
              opacity: 1,
            },
            {
              opacity: 0,
            },
          ],
          {
            duration: 260,
            easing: 'ease',
            fill: 'forwards',
          },
        )
        .finished.then(
          () => {
            box.style.visibility = '';
            box.getAnimations().forEach((anim) => anim.cancel());
          },
          () => {},
        );
      resolve();
    }, 520 + hold),
  );
}
