"use client";

import { Eye, EyeOff, LogIn } from "lucide-react";
import { DSAFormField } from "@/shared/components";
import { useLoginForm } from "../../hooks/use-login-form";
import { LOGIN_EMAIL_MAX_LENGTH, LOGIN_PASSWORD_MAX_LENGTH } from "../../utils/validate-login";
import styles from "./login-form.module.css";

export default function LoginForm() {
  const {
    values, errors, notice, isPasswordVisible, isCapsLockOn, showValidationSummary, isSubmitDisabled, isSubmitting,
    changeField, blurField, checkCapsLock, handleSubmit, showRecoveryNotice, togglePasswordVisibility,
  } = useLoginForm();

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate aria-busy={isSubmitting}>
      {showValidationSummary && (
        <p className={styles.validationSummary} role="alert">
          Revisa los campos señalados para continuar.
        </p>
      )}
      <DSAFormField
        id="login-email"
        name="email"
        label="Correo electrónico"
        type="email"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={LOGIN_EMAIL_MAX_LENGTH}
        placeholder="Ej. nombre@correo.com"
        required
        value={values.email}
        error={errors.email}
        onChange={event => changeField("email", event.target.value)}
        onBlur={() => blurField("email")}
      />
      <div className={styles.passwordField}>
        <DSAFormField
          id="login-password"
          name="password"
          label="Contraseña"
          type={isPasswordVisible ? "text" : "password"}
          autoComplete="current-password"
          maxLength={LOGIN_PASSWORD_MAX_LENGTH}
          aria-describedby={isCapsLockOn ? "login-caps-lock" : undefined}
          required
          value={values.password}
          error={errors.password}
          onChange={event => changeField("password", event.target.value)}
          onBlur={() => blurField("password")}
          onKeyDown={checkCapsLock}
          onKeyUp={checkCapsLock}
          trailingAction={
            <button
              className={styles.passwordToggle}
              type="button"
              aria-label={isPasswordVisible ? "Ocultar contraseña" : "Mostrar contraseña"}
              aria-pressed={isPasswordVisible}
              aria-controls="login-password"
              onClick={togglePasswordVisibility}
            >
              {isPasswordVisible ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
            </button>
          }
        />
        {isCapsLockOn && (
          <p className={styles.capsLock} id="login-caps-lock" role="status">
            Bloq Mayús está activado.
          </p>
        )}
      </div>
      <button className={styles.forgotPassword} type="button" onClick={showRecoveryNotice}>
        Olvidé mi contraseña
      </button>
      <button className={styles.submit} type="submit" disabled={isSubmitDisabled}>
        <LogIn size={20} aria-hidden="true" />
        {isSubmitting ? "Iniciando sesión…" : "Iniciar sesión"}
      </button>
      <div className={styles.status} role="status" aria-live="polite" aria-atomic="true">
        {notice && <p className={styles.notice}>{notice}</p>}
      </div>
    </form>
  );
}
