/**
 * Clase base para todos los popups.
 *
 * Funciona con tus cuatro familias de popup (popup, popup-agenda, popup-post,
 * popup-story): la PRIMERA clase del elemento raíz es el "bloque" y de ahí se
 * derivan "<bloque>_open" y "<bloque>_close".
 *
 * Opciones:
 *   onClose: función que se ejecuta cada vez que el popup se cierra
 *            (por la X, Escape, clic en el fondo o close()).
 */
export default class Popup {
  constructor(selector, { onClose } = {}) {
    this._element = document.querySelector(selector);
    if (!this._element) {
      throw new Error(`Popup: no se encontró el elemento "${selector}"`);
    }

    const block = this._element.classList[0];
    this._openClass = `${block}_open`;
    this._closeButton = this._element.querySelector(`.${block}_close`);
    this._onClose = onClose;

    this._handleEscClose = this._handleEscClose.bind(this);
  }

  get isOpen() {
    return this._element.classList.contains(this._openClass);
  }

  open() {
    this._element.classList.add(this._openClass);
    document.addEventListener("keydown", this._handleEscClose);
  }

  close() {
    this._element.classList.remove(this._openClass);
    document.removeEventListener("keydown", this._handleEscClose);
    this._onClose?.();
  }

  _handleEscClose(evt) {
    if (evt.key === "Escape") this.close();
  }

  setEventListeners() {
    this._closeButton?.addEventListener("click", () => this.close());

    // Clic en el fondo oscuro (el propio elemento raíz), no dentro del contenido
    this._element.addEventListener("mousedown", (evt) => {
      if (evt.target === this._element) this.close();
    });
  }
}