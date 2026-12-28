/* Vibrations. */

let hapticsOn = () => true;

let hapticSwitch = null;

/* Sur iPhone, navigator.vibrate n'existe pas : on bascule un interrupteur caché, qui fait vibrer le téléphone. */
export function initHaptics(enabled) {
  hapticsOn = enabled;
  if (typeof navigator.vibrate == 'function') {
    return;
  }
  hapticSwitch = document.createElement('label');
  hapticSwitch.setAttribute('aria-hidden', 'true');
  hapticSwitch.style.cssText =
    'position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  input.tabIndex = -1;
  hapticSwitch.appendChild(input);
  document.body.appendChild(hapticSwitch);
}

/* times : nombre de vibrations ; ms : durée de chacune (Android seulement). */
export function haptic(times = 1, ms = 10) {
  if (hapticsOn()) {
    if (!hapticSwitch) {
      try {
        navigator.vibrate(
          times === 1
            ? ms
            : Array.from(
                {
                  length: times * 2 - 1,
                },
                (_, i) => (i % 2 ? 80 : ms),
              ),
        );
      } catch {}
      return;
    }
    for (let i = 0; i < times; i++) {
      if (i) {
        setTimeout(() => hapticSwitch.click(), i * 90);
      } else {
        hapticSwitch.click();
      }
    }
  }
}
