import Api from "./utils/Api.js";
import Card from "./components/Card.js";
import Popup from "./components/Popup.js";
import UserInfo from "./components/UserInfo.js";
import FormValidator from "./components/FormValidator.js";

// ⚠️ Pon aquí la URL base de TU MockAPI (termina en /api/v1, sin "/" al final)
const API_URL = "https://6af32263d2377d6c370491ae.mockapi.io/api/v1";

const api = new Api({ baseUrl: API_URL });
const userInfo = new UserInfo({
  usernameSelector: ".profile_username_text",
  bioSelector: ".profile_bio",
  postCountSelector: ".profile_stats_posts",
  avatarSelector: ".profile_avatar",
});

// --- Utilidades ---------------------------------------------------------

// Deshabilita el botón y cambia su texto mientras dura la petición.
async function withLoading(button, loadingText, request) {
  const originalText = button.textContent;
  button.disabled = true;
  button.textContent = loadingText;
  try {
    return await request();
  } finally {
    button.disabled = false;
    button.textContent = originalText;
  }
}

// Convierte la imagen elegida en un texto (data URL) reducido, para poder
// guardarla en MockAPI. Una URL de tipo blob: solo existe en esta pestaña.
function fileToDataUrl(file, maxSize = 600, quality = 0.7) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// --- Popup de mensajes / confirmaciones (#popup-confirm) -----------------
const popupConfirmEl = document.querySelector("#popup-confirm");
const popupConfirmTitle = popupConfirmEl.querySelector(".popup_tittle");
const popupConfirmMessage = popupConfirmEl.querySelector(".popup-confirm_message");
const popupConfirmAccept = popupConfirmEl.querySelector(".popup-confirm_accept");

let confirmAction = null;
let confirmLoadingText = "Procesando...";

const popupConfirm = new Popup("#popup-confirm", {
  onClose: () => {
    confirmAction = null;
  },
});

// Sirve para avisos (sin action) y para confirmar acciones (con action).
function showDialog({ title, message, acceptText = "Aceptar", action = null, loadingText }) {
  popupConfirmTitle.textContent = title;
  popupConfirmMessage.textContent = message;
  popupConfirmAccept.textContent = acceptText;
  confirmAction = action;
  confirmLoadingText = loadingText ?? "Procesando...";
  popupConfirm.open();
}

popupConfirmAccept.addEventListener("click", async () => {
  if (!confirmAction) {
    popupConfirm.close();
    return;
  }
  try {
    await withLoading(popupConfirmAccept, confirmLoadingText, confirmAction);
    popupConfirm.close();
  } catch (err) {
    console.error(err);
    popupConfirmMessage.textContent = "No se pudo completar la acción. Inténtalo de nuevo.";
  }
});

// --- Tarjetas ---------------------------------------------------------------
const cardContainer = document.querySelector(".card_container");
const cards = []; // instancias de Card, en el mismo orden que la cuadrícula

function addCard(data) {
  const card = new Card(data, "#card-template", {
    handleCardClick: (c) => openPost(cards.indexOf(c)),
    handleLikeClick: (c) => setLike(c, !c.data.liked),
    handleDoubleClick: (c) => setLike(c, true),
  });
  cards.push(card);
  cardContainer.append(card.generate());
  userInfo.setPostCount(cards.length);
}

// Único lugar donde cambia un like: actualiza dato, tarjeta, visor y API.
async function setLike(card, liked) {
  const { likes, liked: wasLiked } = card.data;
  if (liked === wasLiked) return;

  const changes = { liked, likes: Math.max(0, likes + (liked ? 1 : -1)) };
  card.update(changes); // la interfaz responde al instante
  refreshViewerIfShowing(card);

  try {
    await api.updateCard(card.id, changes);
  } catch (err) {
    console.error(err);
    card.update({ liked: wasLiked, likes }); // si falla, se revierte
    refreshViewerIfShowing(card);
  }
}

// --- Visor de publicación ---------------------------------------------------
const popupPostEl = document.querySelector("#popup-post");
const popupPostImage = popupPostEl.querySelector(".popup-post_image");
const popupPostUsername = popupPostEl.querySelector(".popup-post_username");
const popupPostCaption = popupPostEl.querySelector(".popup-post_caption");
const popupPostLikesCount = popupPostEl.querySelector(".popup-post_likes_count");
const popupPostLikeButton = popupPostEl.querySelector(".popup-post_like_button");
const popupPostNavPrev = popupPostEl.querySelector(".popup-post_nav--prev");
const popupPostNavNext = popupPostEl.querySelector(".popup-post_nav--next");
const popupPostMenuWrapper = popupPostEl.querySelector(".popup-post_menu_wrapper");
const popupPostMenuButton = popupPostEl.querySelector(".popup-post_menu_button");
const popupPostMenu = popupPostEl.querySelector(".popup-post_menu");
const popupPostMenuDelete = popupPostEl.querySelector(".popup-post_menu_delete");

const popupPost = new Popup("#popup-post");
let currentPostIndex = null;

function renderPost() {
  const { title, link, likes, liked } = cards[currentPostIndex].data;

  popupPostImage.src = link;
  popupPostImage.alt = title;
  popupPostUsername.textContent = userInfo.getUserInfo().username;
  popupPostCaption.textContent = title;
  popupPostLikesCount.textContent = `${likes} Me gusta`;
  popupPostLikeButton.classList.toggle("popup-post_like_button--liked", liked);
  popupPostMenu.classList.remove("popup-post_menu--open");
  popupPostNavPrev.hidden = currentPostIndex === 0;
  popupPostNavNext.hidden = currentPostIndex === cards.length - 1;
}

function refreshViewerIfShowing(card) {
  if (popupPost.isOpen && cards[currentPostIndex] === card) renderPost();
}

function openPost(index) {
  currentPostIndex = index;
  renderPost();
  popupPost.open();
}

function goToPost(step) {
  const next = currentPostIndex + step;
  if (next < 0 || next >= cards.length) return;
  currentPostIndex = next;
  renderPost();
}

popupPostNavPrev.addEventListener("click", () => goToPost(-1));
popupPostNavNext.addEventListener("click", () => goToPost(1));

document.addEventListener("keydown", (e) => {
  if (!popupPost.isOpen || popupConfirm.isOpen) return;
  if (e.key === "ArrowLeft") goToPost(-1);
  if (e.key === "ArrowRight") goToPost(1);
});

popupPostLikeButton.addEventListener("click", () => {
  const card = cards[currentPostIndex];
  setLike(card, !card.data.liked);
});

popupPostMenuButton.addEventListener("click", () => {
  popupPostMenu.classList.toggle("popup-post_menu--open");
});

document.addEventListener("click", (e) => {
  if (!popupPostMenuWrapper.contains(e.target)) {
    popupPostMenu.classList.remove("popup-post_menu--open");
  }
});

popupPostMenuDelete.addEventListener("click", () => {
  const card = cards[currentPostIndex];
  popupPostMenu.classList.remove("popup-post_menu--open");

  showDialog({
    title: "Eliminar publicación",
    message: "¿Seguro que quieres eliminar esta publicación? No se puede deshacer.",
    acceptText: "Eliminar",
    loadingText: "Eliminando...",
    action: async () => {
      await api.deleteCard(card.id);
      cards.splice(cards.indexOf(card), 1);
      card.remove();
      userInfo.setPostCount(cards.length);
      popupPost.close();
    },
  });
});

// --- Editar perfil ----------------------------------------------------------
const profileEditButton = document.querySelector(".profile_edit_button");
const editForm = document.querySelector("#edit-profile-form");
const editUsernameInput = document.querySelector("#edit-username");
const editBioInput = document.querySelector("#edit-bio");
const editSubmit = editForm.querySelector(".form_button");
const editError = editForm.querySelector(".form_error");
const editAvatarUrlInput = document.querySelector("#edit-avatar-url");
const editAvatarFileInput = document.querySelector("#edit-avatar-file");
const AVATAR_PLACEHOLDER = "Pega una URL o sube un archivo";
let pendingAvatar = "";

function resetAvatarFields() {
  pendingAvatar = "";
  editAvatarUrlInput.value = "";
  editAvatarFileInput.value = "";
  editAvatarUrlInput.placeholder = AVATAR_PLACEHOLDER;
}

// Comprueba que la imagen realmente carga antes de guardarla
function canLoadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = src;
  });
}

editAvatarFileInput.addEventListener("change", async () => {
  const file = editAvatarFileInput.files[0];
  if (!file) return;
  try {
    pendingAvatar = await fileToDataUrl(file, 300);
    editAvatarUrlInput.value = "";
    editAvatarUrlInput.placeholder = `Archivo: ${file.name}`;
    editError.textContent = "";
  } catch (err) {
    console.error(err);
    editError.textContent = "No se pudo leer esa imagen.";
  }
});

editAvatarUrlInput.addEventListener("input", () => {
  pendingAvatar = editAvatarUrlInput.value.trim();
  editAvatarFileInput.value = "";
  editAvatarUrlInput.placeholder = AVATAR_PLACEHOLDER;
});

const editValidator = new FormValidator(editForm);
editValidator.enableValidation();


const popupEdit = new Popup("#popup-edit", {
  onClose: () => {
    editError.textContent = "";
    resetAvatarFields();
  },
});

profileEditButton.addEventListener("click", () => {
  const { username, bio } = userInfo.getUserInfo();
  editUsernameInput.value = username;
  editBioInput.value = bio;
  resetAvatarFields();
  popupEdit.open();
});

editForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const username = editUsernameInput.value.trim();
  const bio = editBioInput.value.trim();
  if (!username) {
    editError.textContent = "El nombre de usuario no puede estar vacío.";
    return;
  }

  editError.textContent = "";

    const current = userInfo.getUserInfo();
  const data = {};

  if (username !== current.username) data.username = username;
  if (bio !== current.bio) data.bio = bio;

  if (pendingAvatar && pendingAvatar !== current.avatar) {
    if (!(await canLoadImage(pendingAvatar))) {
      editError.textContent = "No se pudo cargar esa imagen. Revisa la URL.";
      return;
    }
    data.avatar = pendingAvatar;
  }

  // Si no cambió nada, no se llama a la API
  if (Object.keys(data).length === 0) {
    popupEdit.close();
    return;
  }

  try {
    const updated = await withLoading(editSubmit, "Guardando...", () =>
      api.updateUserInfo(data)
    );
    userInfo.setUserInfo(updated);
    popupEdit.close();
  } catch (err) {
    console.error(err);
    editError.textContent = "No se pudo guardar. Inténtalo de nuevo.";
  }
});

// --- Configuración y tema ----------------------------------------------------
const settingsOpenButton = document.querySelector(".profile_settings_button");
const settingsForm = document.querySelector("#settings-form");
const settingsInputs = document.querySelectorAll(".settings_input");
const themeToggleInput = document.querySelector("#settings-theme");

const popupSettings = new Popup("#popup-settings");

function applyTheme(isLight) {
  document.body.classList.toggle("theme-light", isLight);
  themeToggleInput.checked = isLight;
  localStorage.setItem("theme", isLight ? "light" : "dark");
}

applyTheme(localStorage.getItem("theme") === "light");
themeToggleInput.addEventListener("change", () => applyTheme(themeToggleInput.checked));

settingsOpenButton.addEventListener("click", () => popupSettings.open());

settingsForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const activas = [...settingsInputs].filter((i) => i.checked).map((i) => i.value);
  popupSettings.close();

  showDialog({
    title: "¡Listo!",
    message: activas.length
      ? `Preferencias guardadas: ${activas.join(", ")}.`
      : "Preferencias guardadas: ninguna opción activada.",
  });
});

// --- Nueva publicación -------------------------------------------------------
const addPostButton = document.querySelector(".profile_tab_action--add");
const addPostForm = document.querySelector("#add-post-form");
const addPostFileInput = document.querySelector("#add-post-file");
const addPostUrlInput = document.querySelector("#add-post-url");
const addPostCaptionInput = document.querySelector("#add-post-caption");
const addPostPreview = document.querySelector("#add-post-preview");
const addPostSubmit = addPostForm.querySelector(".form_button");
const addPostError = addPostForm.querySelector(".form_error");
const addPostValidator = new FormValidator(addPostForm);
addPostValidator.enableValidation();

let pendingImageLink = "";

function showPreview(src) {
  const img = document.createElement("img");
  img.className = "add-post_preview_image";
  img.src = src;
  img.alt = "Vista previa";
  addPostPreview.replaceChildren(img);
}

function resetAddForm() {
  addPostForm.reset();
  const placeholder = document.createElement("span");
  placeholder.className = "add-post_preview_placeholder";
  placeholder.textContent = "La vista previa aparecerá aquí";
  addPostPreview.replaceChildren(placeholder);
  addPostError.textContent = "";
  pendingImageLink = "";
  addPostValidator.resetValidation();
}

const popupAdd = new Popup("#popup-add", { onClose: resetAddForm });

addPostButton.addEventListener("click", () => popupAdd.open());

addPostFileInput.addEventListener("change", async () => {
  const file = addPostFileInput.files[0];
  if (!file) return;

  try {
    pendingImageLink = await fileToDataUrl(file);
    addPostUrlInput.value = "";
    addPostError.textContent = "";
    showPreview(pendingImageLink);
  } catch (err) {
    console.error(err);
    addPostError.textContent = "No se pudo leer esa imagen.";
  }
});

addPostUrlInput.addEventListener("input", () => {
  const value = addPostUrlInput.value.trim();
  if (!value) return;

  pendingImageLink = value;
  addPostFileInput.value = "";
  showPreview(pendingImageLink);
});

addPostForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  if (!pendingImageLink) {
    addPostError.textContent = "Elige una imagen o pega una ruta / URL.";
    return;
  }

  addPostError.textContent = "";
  try {
    const created = await withLoading(addPostSubmit, "Publicando...", () =>
      api.addCard({
        title: addPostCaptionInput.value.trim() || "Nueva publicación",
        link: pendingImageLink,
        likes: 0,
        comments: 0,
        liked: false,
      })
    );
    addCard(created);
    popupAdd.close();
  } catch (err) {
    console.error(err);
    addPostError.textContent = "No se pudo publicar. Inténtalo de nuevo.";
  }
});

// --- Carga inicial desde MockAPI ----------------------------------------------
async function loadInitialData() {
  const [userResult, cardsResult] = await Promise.allSettled([
    api.getUserInfo(),
    api.getCards(),
  ]);

  if (userResult.status === "fulfilled") userInfo.setUserInfo(userResult.value);
  if (cardsResult.status === "fulfilled") cardsResult.value.forEach(addCard);

  if (userResult.status === "rejected" || cardsResult.status === "rejected") {
    console.error(userResult.reason ?? cardsResult.reason);
    showDialog({
      title: "Sin conexión con la API",
      message:
        "No se pudieron cargar todos los datos. Revisa la URL de MockAPI en script.js y que existan los recursos users (con id 1) y cards.",
    });
  }
}

loadInitialData();

// --- Flechas de historias destacadas ------------------------------------------
const highlightsStrip = document.querySelector("#profile-highlights");
const highlightsPrev = document.querySelector(".highlights_nav--prev");
const highlightsNext = document.querySelector(".highlights_nav--next");

const updateHighlightsNav = () => {
  const maxScroll = highlightsStrip.scrollWidth - highlightsStrip.clientWidth;
  highlightsPrev.hidden = highlightsStrip.scrollLeft <= 4;
  highlightsNext.hidden = highlightsStrip.scrollLeft >= maxScroll - 4;
};

highlightsPrev.addEventListener("click", () => {
  highlightsStrip.scrollBy({ left: -200, behavior: "smooth" });
});

highlightsNext.addEventListener("click", () => {
  highlightsStrip.scrollBy({ left: 200, behavior: "smooth" });
});

highlightsStrip.addEventListener("scroll", updateHighlightsNav);
window.addEventListener("resize", updateHighlightsNav);
updateHighlightsNav();

// --- Historias: datos y visor ----------------------------------------------------
const STORY_DURATION = 4000;
const HIGHLIGHT_ORDER = ["siestas", "vet", "spa"];
let storyTimer = null;
let storyContext = null;

const popupStoryEl = document.querySelector("#popup-story");
const popupStoryAvatar = popupStoryEl.querySelector(".popup-story_avatar");
const popupStoryUsername = popupStoryEl.querySelector(".popup-story_username");
const popupStoryImage = popupStoryEl.querySelector(".popup-story_image");
const popupStoryProgress = popupStoryEl.querySelector(".popup-story_progress");
const popupStoryPrevZone = popupStoryEl.querySelector(".popup-story_zone--prev");
const popupStoryNextZone = popupStoryEl.querySelector(".popup-story_zone--next");
const profileStoryTrigger = document.querySelector("#profile-story-trigger");

const stories = {
  profile: { username: "tilin.gato", avatar: "./images/pp_cat.jpg", items: [{ image: "./images/pp_cat.jpg" }] },
  siestas: { username: "tilin.gato", avatar: "./images/pp_cat.jpg", items: [{ image: "./images/pp_cat.jpg" }] },
  vet: { username: "tilin.gato", avatar: "./images/pp_cat.jpg", items: [{ image: "./images/consultageneral.jpg" }] },
  spa: { username: "tilin.gato", avatar: "./images/pp_cat.jpg", items: [{ image: "./images/bañomascota.jpg" }] },
};

// Se ejecuta cada vez que el visor de historias se cierra (X, Escape, fondo o fin)
function finishStory() {
  clearTimeout(storyTimer);
  if (storyContext && storyContext.mode === "profile") {
    profileStoryTrigger.classList.add("story_ring--seen");
  }
  storyContext = null;
}

const popupStory = new Popup("#popup-story", { onClose: finishStory });
const closeStoryViewer = () => popupStory.close();

const buildStoryProgress = (count) => {
  popupStoryProgress.innerHTML = "";
  for (let i = 0; i < count; i++) {
    const bar = document.createElement("div");
    bar.className = "popup-story_progress_bar";
    const fill = document.createElement("div");
    fill.className = "popup-story_progress_fill";
    bar.append(fill);
    popupStoryProgress.append(bar);
  }
};

const loadStoryGroup = (key) => {
  const group = stories[key];
  storyContext.key = key;
  storyContext.items = group.items;
  storyContext.itemIndex = 0;
  popupStoryUsername.textContent = group.username;
  popupStoryAvatar.src = group.avatar;
  buildStoryProgress(group.items.length);
};

const renderStorySlide = () => {
  const { items, itemIndex } = storyContext;
  popupStoryImage.src = items[itemIndex].image;

  const bars = popupStoryProgress.querySelectorAll(".popup-story_progress_fill");
  bars.forEach((fill, i) => {
    fill.style.transition = "none";
    fill.style.width = i < itemIndex ? "100%" : "0%";
  });

  void popupStoryProgress.offsetWidth;

  const currentFill = bars[itemIndex];
  currentFill.style.transition = `width ${STORY_DURATION}ms linear`;
  requestAnimationFrame(() => {
    currentFill.style.width = "100%";
  });

  clearTimeout(storyTimer);
  storyTimer = setTimeout(goToNextSlide, STORY_DURATION);
};

const goToNextSlide = () => {
  if (!storyContext) return;

  if (storyContext.itemIndex < storyContext.items.length - 1) {
    storyContext.itemIndex++;
    renderStorySlide();
    return;
  }

  if (storyContext.mode === "highlight" && storyContext.queueIndex < storyContext.queue.length - 1) {
    storyContext.queueIndex++;
    loadStoryGroup(storyContext.queue[storyContext.queueIndex]);
    renderStorySlide();
    return;
  }

  closeStoryViewer();
};

const goToPrevSlide = () => {
  if (!storyContext) return;

  if (storyContext.itemIndex > 0) {
    storyContext.itemIndex--;
    renderStorySlide();
    return;
  }

  if (storyContext.mode === "highlight" && storyContext.queueIndex > 0) {
    storyContext.queueIndex--;
    loadStoryGroup(storyContext.queue[storyContext.queueIndex]);
    storyContext.itemIndex = storyContext.items.length - 1;
    renderStorySlide();
  }
};

const openStoryViewer = (key) => {
  if (key === "profile") {
    storyContext = { mode: "profile", queue: ["profile"], queueIndex: 0 };
  } else {
    const startIndex = HIGHLIGHT_ORDER.indexOf(key);
    storyContext = { mode: "highlight", queue: HIGHLIGHT_ORDER.slice(startIndex), queueIndex: 0 };
  }

  loadStoryGroup(storyContext.queue[0]);
  renderStorySlide();
  popupStory.open();
};

popupStoryPrevZone.addEventListener("click", goToPrevSlide);
popupStoryNextZone.addEventListener("click", goToNextSlide);

profileStoryTrigger.addEventListener("click", () => openStoryViewer("profile"));

document.querySelectorAll("[data-story]").forEach((el) => {
  el.addEventListener("click", () => openStoryViewer(el.dataset.story));
});

// --- Activar el cierre (X, Escape y clic en el fondo) de cada popup -----------------
[popupConfirm, popupPost, popupEdit, popupSettings, popupAdd, popupStory].forEach((popup) =>
  popup.setEventListeners()
);