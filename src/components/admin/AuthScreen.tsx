import { AdminBrand } from "./AdminBrand";
import { ArrowLeft, ShieldCheck, MailCheck } from "lucide-react";
import { DrinkDisplay } from "@/components/home/DrinkDisplay";
import { AuthForm } from "./AuthForm";
import s from "./Auth.module.css";

const pages = {
  login: ["Iniciar sesión", "Ingresa con tu cuenta de administrador."],
  recover: ["Recuperar acceso", "Te enviaremos un enlace para cambiar tu contraseña."],
  sent: [
    "Revisa tu correo",
    "Si tu cuenta existe, recibirás un enlace. Ábrelo en este mismo navegador para continuar.",
  ],
  reset: ["Nueva contraseña", "Elige una contraseña de 12 a 128 caracteres."],
};
const notices = new Map([
  ["salida", "Cerraste tu sesión correctamente."],
  [
    "local",
    "Sesión cerrada en este navegador. No pudimos confirmar el cierre con el servidor.",
  ],
  ["actualizada", "Contraseña actualizada. Ya puedes iniciar sesión."],
  ["error", "No pudimos comprobar tus permisos. Vuelve a intentarlo."],
  ["invalido", "El enlace venció o no es válido. Solicita uno nuevo en este navegador."],
]);

export function AuthScreen({ mode, status }: { mode: keyof typeof pages; status?: string }) {
  const [title, description] = pages[mode];
  const login = mode === "login";
  const message = status && notices.get(status);
  const success = status === "salida" || status === "actualizada";
  return (
    <main className={s.screen}>
      <div className={s.art}>
        <AdminBrand className={s.logo} />
        <div className={s.drinks} aria-hidden>
          <DrinkDisplay />
        </div>
      </div>
      <section className={s.side} aria-labelledby="auth-title">
        <div className={s.box}>
          <p className={s.kicker}>
            <ShieldCheck size={18} aria-hidden /> Panel administrativo
          </p>
          {mode === "sent" && <MailCheck size={44} aria-hidden className="mb-4" />}
          <h1 id="auth-title">{title}</h1>
          <p className={s.subtitle}>{description}</p>
          {message && (
            <p className={success ? s.success : s.error} role={success ? "status" : "alert"}>
              {message}
            </p>
          )}
          {mode !== "sent" && <AuthForm mode={mode} />}
          <a className={s.back} href={login ? "/" : "/admin/acceso"}>
            <ArrowLeft size={17} aria-hidden />
            {login ? "Volver al sitio" : "Volver al inicio de sesión"}
          </a>
        </div>
      </section>
    </main>
  );
}
