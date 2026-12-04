export default class UserInfo {
  constructor({ usernameSelector, bioSelector, postCountSelector, avatarSelector }) {
    this._usernameEl = document.querySelector(usernameSelector);
    this._bioEl = document.querySelector(bioSelector);
    this._postCountEl = document.querySelector(postCountSelector);
    this._avatarEl = document.querySelector(avatarSelector);
  }

  getUserInfo() {
    return {
      username: this._usernameEl.textContent.trim(),
      bio: this._bioEl.textContent.trim(),
      avatar: this._avatarEl.getAttribute("src"),
    };
  }

  setUserInfo({ username, bio, avatar }) {
    if (username !== undefined) this._usernameEl.textContent = username;
    if (bio !== undefined) this._bioEl.textContent = bio;
    if (avatar) this._avatarEl.src = avatar;
  }

  setPostCount(count) {
    this._postCountEl.textContent = count;
  }
}