export default class FormValidator {
  constructor(form) {
    this._form = form;
    this._inputs = [...form.querySelectorAll("input:not([type=file])")];
    this._submit = form.querySelector(".form_button");
    this._error = form.querySelector(".form_error");
  }

  _isValid() {
    return this._inputs.every((input) => input.validity.valid);
  }

  _toggleButton() {
    this._submit.disabled = !this._isValid();
  }

  // Nombre del campo, tomado de su <label>
  _getLabel(input) {
    const label = this._form.querySelector(`label[for="${input.id}"]`);
    return label ? label.textContent.trim() : "Este campo";
  }

  // Mensaje en español según el tipo de error
  _getMessage(input) {
    const name = this._getLabel(input);
    const { validity } = input;

    if (validity.valueMissing) return `${name}: este campo es obligatorio.`;
    if (validity.tooShort) return `${name}: escribe al menos ${input.minLength} caracteres.`;
    if (validity.tooLong) return `${name}: máximo ${input.maxLength} caracteres.`;
    if (validity.typeMismatch) return `${name}: el valor no es válido.`;
    return `${name}: el valor no es válido.`;
  }

  _showError() {
    const invalid = this._inputs.find((input) => !input.validity.valid);
    this._error.textContent = invalid ? this._getMessage(invalid) : "";
  }

  resetValidation() {
    this._error.textContent = "";
    this._toggleButton();
  }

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