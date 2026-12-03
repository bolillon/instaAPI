/**
 * Cliente para tu MockAPI.
 * Recursos esperados:
 *   /users  -> un registro con id 1: { username, bio }
 *   /cards  -> { title, link, likes, comments, liked }
 * (MockAPI conserva los campos que no envías al hacer PUT.)
 */
export default class Api {
  constructor({ baseUrl, headers = { "Content-Type": "application/json" } }) {
    this._baseUrl = baseUrl.replace(/\/+$/, "");
    this._headers = headers;
  }

  _request(endpoint, options = {}) {
    return fetch(`${this._baseUrl}${endpoint}`, {
      headers: this._headers,
      ...options,
    }).then((res) => {
      if (!res.ok) {
        return Promise.reject(new Error(`Error ${res.status}: ${res.statusText}`));
      }
      return res.json();
    });
  }

  getUserInfo() {
    return this._request("/users/1");
  }

  updateUserInfo(data) {
    return this._request("/users/1", { method: "PUT", body: JSON.stringify(data) });
  }

  getCards() {
    return this._request("/cards");
  }

  addCard(data) {
    return this._request("/cards", { method: "POST", body: JSON.stringify(data) });
  }

  updateCard(id, changes) {
    return this._request(`/cards/${id}`, { method: "PUT", body: JSON.stringify(changes) });
  }

  deleteCard(id) {
    return this._request(`/cards/${id}`, { method: "DELETE" });
  }
}