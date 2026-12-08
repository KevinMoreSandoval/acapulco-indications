import type { UserFormValues } from "../types/user";

export function validateUser(values: UserFormValues) {
  const errors: Partial<Record<keyof UserFormValues, string>> = {};
  if (!values.firstName.trim() || values.firstName.length > 255) errors.firstName = "Ingresa nombres de hasta 255 caracteres.";
  if (!values.lastName.trim() || values.lastName.length > 255) errors.lastName = "Ingresa apellidos de hasta 255 caracteres.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim()) || values.email.length > 150) errors.email = "Ingresa un correo electrónico válido.";
  return errors;
}
