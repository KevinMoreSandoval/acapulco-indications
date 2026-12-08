"use client";

import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { login } from "../actions";
import type { LoginErrors, LoginField, LoginValues } from "../types/login";
import { validateLogin } from "../utils/validate-login";

export function useLoginForm() {
  const router = useRouter();
  const submitting = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [values, setValues] = useState<LoginValues>({ email: "", password: "" });
  const [errors, setErrors] = useState<LoginErrors>({});
  const [touched, setTouched] = useState<Partial<Record<LoginField, boolean>>>({});
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isCapsLockOn, setIsCapsLockOn] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [notice, setNotice] = useState("");

  function changeField(field: LoginField, value: string) {
    const nextValues = { ...values, [field]: value };
    setValues(nextValues);
    setNotice("");
    if (touched[field]) {
      setErrors(previous => ({ ...previous, [field]: validateLogin(nextValues)[field] }));
    }
  }

  function blurField(field: LoginField) {
    const nextValues = field === "email" ? { ...values, email: values.email.trim() } : values;
    if (field === "email") setValues(nextValues);
    if (field === "password") setIsCapsLockOn(false);
    setTouched(previous => ({ ...previous, [field]: true }));
    setErrors(previous => ({ ...previous, [field]: validateLogin(nextValues)[field] }));
  }

  function checkCapsLock(event: KeyboardEvent<HTMLInputElement>) {
    setIsCapsLockOn(event.getModifierState("CapsLock"));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const nextValues = { ...values, email: values.email.trim() };
    const nextErrors = validateLogin(nextValues);
    setValues(nextValues);
    setErrors(nextErrors);
    setTouched({ email: true, password: true });
    setSubmitAttempted(true);
    setNotice("");

    const firstInvalidField = nextErrors.email ? "email" : nextErrors.password ? "password" : undefined;
    if (firstInvalidField) {
      const input = event.currentTarget.elements.namedItem(firstInvalidField);
      if (input instanceof HTMLInputElement) input.focus();
      return;
    }

    submitting.current = true;
    setIsSubmitting(true);
    try {
      const result = await login(nextValues);
      if ("error" in result) {
        setNotice(result.error);
      } else {
        setValues(previous => ({ ...previous, password: "" }));
        router.replace(result.destination);
        router.refresh();
      }
    } catch {
      setNotice("No se pudo iniciar sesión. Revisa tu conexión e intenta nuevamente.");
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  }

  function showRecoveryNotice() {
    setNotice("Para recuperar tu contraseña, comunícate con ADARK Solutions.");
  }

  return {
    values, errors, notice, isPasswordVisible, isCapsLockOn, isSubmitting,
    isSubmitDisabled: isSubmitting || Object.keys(validateLogin(values)).length > 0,
    showValidationSummary: submitAttempted && Boolean(errors.email || errors.password),
    changeField, blurField, checkCapsLock, handleSubmit, showRecoveryNotice,
    togglePasswordVisibility: () => setIsPasswordVisible(previous => !previous),
  };
}
