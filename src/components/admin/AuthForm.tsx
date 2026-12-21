"use client";
import { useActionState, useState } from "react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  Mail,
} from "lucide-react";
import { signIn, sendRecovery, resetPassword } from "@/app/admin/actions";
import s from "./Auth.module.css";

function Password({
  label,
  field = "password",
  reset = false,
}: {
  label: string;
  field?: string;
  reset?: boolean;
}) {
  const [show, setShow] = useState(false);
  const Icon = show ? EyeOff : Eye;
  return (
    <div>
      <div className={s.row}>
        <label htmlFor={field}>{label}</label>
        {!reset && <a href="/admin/recuperar">¿Olvidaste tu contraseña?</a>}
      </div>
      <div className={s.field}>
        <LockKeyhole size={19} aria-hidden />
        <input
          name={field}
          id={field}
          type={show ? "text" : "password"}
          placeholder={reset ? "Mínimo 12 caracteres" : "Tu contraseña"}
          autoComplete={reset ? "new-password" : "current-password"}
          minLength={reset ? 12 : 1}
          maxLength={reset ? 128 : 1024}
          required
        />
        <button
          type="button"
          aria-label={(show ? "Ocultar " : "Mostrar ") + label.toLowerCase()}
          aria-controls={field}
          onClick={() => setShow(!show)}
        >
          <Icon size={19} aria-hidden />
        </button>
      </div>
    </div>
  );
}
const actions = { login: signIn, recover: sendRecovery, reset: resetPassword };
const submit = {
  login: "Entrar al panel",
  recover: "Enviar enlace",
  reset: "Guardar contraseña",
};
export function AuthForm({ mode }: { mode: keyof typeof actions }) {
  const [message, action, busy] = useActionState(actions[mode], "");
  const [email, setEmail] = useState("");
  return (
    <form className={s.form} action={action} aria-busy={busy}>
      {mode !== "reset" && (
        <div>
          <label htmlFor="email">Correo electrónico</label>
          <div className={s.field}>
            <Mail size={19} aria-hidden />
            <input
              name="email"
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@correo.com"
              autoComplete={mode === "login" ? "username" : "email"}
              maxLength={254}
              required
            />
          </div>
        </div>
      )}
      {mode === "login" && <Password label="Contraseña" />}
      {mode === "reset" && (
        <>
          <Password label="Nueva contraseña" reset />
          <Password label="Confirmar contraseña" field="confirm" reset />
        </>
      )}
      {message && (
        <p role="alert" className={s.error}>
          {message}
        </p>
      )}
      <button className={s.submit} disabled={busy}>
        {busy ? (
          <>
            <LoaderCircle size={20} className="motion-safe:animate-spin" aria-hidden />
            Procesando…
          </>
        ) : (
          <>
            {submit[mode]}
            {mode === "reset" ? (
              <KeyRound size={18} aria-hidden />
            ) : (
              <ArrowRight size={20} aria-hidden />
            )}
          </>
        )}
      </button>
    </form>
  );
}
