/**
 * Una publicación de la cuadrícula.
 * El estado (likes, liked) vive en los DATOS, no en el DOM, y update()
 * lo refleja en la tarjeta. Así el visor, el overlay y la API usan lo mismo.
 */
export default class Card {
  constructor(
    data,
    templateSelector,
    { handleCardClick, handleLikeClick, handleDoubleClick } = {}
  ) {
    this._data = { likes: 0, comments: 0, liked: false, ...data };
    this._templateSelector = templateSelector;
    this._handleCardClick = handleCardClick;
    this._handleLikeClick = handleLikeClick;
    this._handleDoubleClick = handleDoubleClick;
    this._clickTimer = null;
    this._heartTimer = null;
  }

  get id() {
    return this._data.id;
  }

  get data() {
    return { ...this._data };
  }

  generate() {
    this._element = document
      .querySelector(this._templateSelector)
      .content.querySelector(".card")
      .cloneNode(true);

    this._image = this._element.querySelector(".card_image");
    this._heart = this._element.querySelector(".card_heart");
    this._likeButton = this._element.querySelector(".card_like_button");
    this._overlayLikes = this._element.querySelector(".card_overlay_likes");
    this._overlayComments = this._element.querySelector(".card_overlay_comments");

    this._image.src = this._data.link;
    this._image.alt = this._data.title;

    this._renderState();
    this._setEventListeners();
    return this._element;
  }

  update(changes) {
    Object.assign(this._data, changes);
    this._renderState();
  }

  remove() {
    clearTimeout(this._clickTimer);
    clearTimeout(this._heartTimer);
    this._element.remove();
    this._element = null;
  }

  _renderState() {
    const { likes, comments, liked } = this._data;
    this._overlayLikes.textContent = likes;
    this._overlayComments.textContent = comments;
    this._element.classList.toggle("card_liked", liked);
    this._likeButton.setAttribute("aria-pressed", liked);
  }

  _showHeart() {
    this._heart.classList.add("card_heart--visible");
    clearTimeout(this._heartTimer);
    this._heartTimer = setTimeout(() => {
      this._heart.classList.remove("card_heart--visible");
    }, 700);
  }

  _setEventListeners() {
    // Clic simple: abrir la publicación (con retraso para distinguirlo del doble clic)
    this._image.addEventListener("click", () => {
      if (this._clickTimer) return;
      this._clickTimer = setTimeout(() => {
        this._clickTimer = null;
        this._handleCardClick?.(this);
      }, 200);
    });

    // Doble clic: corazón animado y like (si todavía no lo tenía)
    this._image.addEventListener("dblclick", () => {
      clearTimeout(this._clickTimer);
      this._clickTimer = null;
      this._showHeart();
      if (!this._data.liked) this._handleDoubleClick?.(this);
    });

    // Botón de like
    this._likeButton.addEventListener("click", () => {
      this._handleLikeClick?.(this);
    });
  }
}