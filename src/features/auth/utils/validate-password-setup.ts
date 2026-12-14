export function validatePasswordSetup(password: string, confirmation: string) {
  if (!password.trim() || password.length < 12 || password.length > 128) return "La contraseña debe tener entre 12 y 128 caracteres.";
  if (password !== confirmation) return "Las contraseñas no coinciden.";
  return "";
}
