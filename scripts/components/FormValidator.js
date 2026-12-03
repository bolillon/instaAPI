export default class FormValidator {
  constructor(form) {
    // El formulario que vamos a vigilar
    this._form = form;

    // Los campos de texto del formulario (ignoramos el de archivo)
    this._inputs = [...form.querySelectorAll("input:not([type=file])")];

    // El botón de enviar y el párrafo donde sale el error
    this._submit = form.querySelector(".form_button");
    this._error = form.querySelector(".form_error");
  }

  // ¿Todos los campos cumplen sus reglas?
  _isValid() {
    return this._inputs.every((input) => input.validity.valid);
  }

  // Enciende el botón si todo está bien, lo apaga si no
  _toggleButton() {
    this._submit.disabled = !this._isValid();
  }

  // Muestra el mensaje del primer campo que esté mal
  _showError() {
    const invalid = this._inputs.find((input) => !input.validity.valid);
    this._error.textContent = invalid ? invalid.validationMessage : "";
  }

  // Limpia el error y revisa el botón (se usa al abrir o cerrar el popup)
  resetValidation() {
    this._error.textContent = "";
    this._toggleButton();
  }

  // Empieza a vigilar: cada vez que escribes, revisa
  enableValidation() {
    this._inputs.forEach((input) => {
      input.addEventListener("input", () => {
        this._showError();
        this._toggleButton();
      });
    });
    this._toggleButton();
  }
}