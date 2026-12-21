import { requireAdmin } from "@/lib/admin/session";
import { ArrowRight, Mail, ShieldCheck, LockKeyhole } from "lucide-react";
import s from "@/components/admin/Panel.module.css";
export default async function Account() {
  const { email } = await requireAdmin();
  return (
    <>
      <h1>Mi cuenta</h1>
      <section className={s.card}>
        <h2>Acceso al panel</h2>
        <div className={s.identity}>
          <Mail aria-hidden />
          <div>
            <span>Correo electrónico</span>
            <strong>{email}</strong>
          </div>
        </div>
        <div className={s.identity}>
          <ShieldCheck aria-hidden />
          <div>
            <span>Rol</span>
            <strong>Administrador</strong>
          </div>
        </div>
        <div className={s.identity}>
          <LockKeyhole aria-hidden />
          <div>
            <span>Seguridad</span>
            <a href="/admin/recuperar">
              Restablecer contraseña <ArrowRight size={16} aria-hidden />
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
