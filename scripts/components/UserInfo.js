/**
 * Maneja los datos del perfil que se ven en pantalla.
 * Usa un <span> para el nombre de usuario, así la insignia de verificado
 * (el SVG dentro del <h2>) no se borra al editar.
 */
export default class UserInfo {
  constructor({ usernameSelector, bioSelector, postCountSelector }) {
    this._usernameEl = document.querySelector(usernameSelector);
    this._bioEl = document.querySelector(bioSelector);
    this._postCountEl = document.querySelector(postCountSelector);
  }

  getUserInfo() {
    return {
      username: this._usernameEl.textContent.trim(),
      bio: this._bioEl.textContent.trim(),
    };
  }

  setUserInfo({ username, bio }) {
    if (username !== undefined) this._usernameEl.textContent = username;
    if (bio !== undefined) this._bioEl.textContent = bio;
  }

  setPostCount(count) {
    this._postCountEl.textContent = count;
  }
}