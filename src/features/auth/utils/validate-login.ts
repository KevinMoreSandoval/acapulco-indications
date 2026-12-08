import type { LoginErrors, LoginValues } from "../types/login";

export const LOGIN_EMAIL_MAX_LENGTH = 150;
export const LOGIN_PASSWORD_MAX_LENGTH = 128;

export function validateLogin(values: LoginValues): LoginErrors {
  const errors: LoginErrors = {};
  const email = values.email.trim();

  if (!email) {
    errors.email = "Ingresa tu correo electrónico.";
  } else if (email.length > LOGIN_EMAIL_MAX_LENGTH) {
    errors.email = "El correo debe tener como máximo 150 caracteres.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      || email.startsWith(".") || email.includes("..") || email.includes(".@")) {
    errors.email = "Ingresa un correo electrónico válido.";
  }

  if (!values.password.trim()) {
    errors.password = "Ingresa tu contraseña.";
  } else if (values.password.length > LOGIN_PASSWORD_MAX_LENGTH) {
    errors.password = "La contraseña debe tener como máximo 128 caracteres.";
  }

  return errors;
}
