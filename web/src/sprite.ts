import sprite from './sprite.svg?raw';

/** Put the shared drawings in the page, so any <use href="#cs-…"> can show them. */
export function addSprite(): void {
  const symbols = document.createElement('div');
  symbols.hidden = true;
  symbols.innerHTML = sprite;
  document.body.prepend(symbols);
}
