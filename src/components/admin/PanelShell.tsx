"use client";
import { AdminBrand } from "./AdminBrand";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { useFormStatus } from "react-dom";
import {
  LayoutDashboard,
  Images,
  TicketPercent,
  PanelsTopLeft,
  Settings2,
  Truck,
  Music2,
  CupSoda,
  Shapes,
  CalendarRange,
  CircleUserRound,
  ArrowUpRight,
  X,
  LogOut,
  Menu,
  Store,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
import { signOut } from "@/app/admin/actions";
import s from "./Panel.module.css";

function ConfirmExit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      {pending ? "Cerrando…" : "Cerrar sesión"}
    </button>
  );
}

export function PanelShell({ email, children }: { email: string; children: React.ReactNode }) {
  const drawer = useRef<HTMLDialogElement>(null);
  const exit = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  function nav() {
    return (
      <div className={s.nav}>
        <AdminBrand className={s.brand} />
        <nav aria-label="Administración">
          <p>Panel</p>
          <a href="/admin" aria-current={path === "/admin" ? "page" : undefined}>
            <LayoutDashboard />
            Resumen
          </a>
          <a
            href="/admin/productos"
            aria-current={path === "/admin/productos" ? "page" : undefined}
          >
            <CupSoda />
            Productos
          </a>
          <a
            href="/admin/categorias"
            aria-current={path === "/admin/categorias" ? "page" : undefined}
          >
            <Shapes />
            Categorías
          </a>
          <a
            href="/admin/temporadas"
            aria-current={path === "/admin/temporadas" ? "page" : undefined}
          >
            <CalendarRange />
            Temporadas
          </a>
          {(
            [
              ["multimedia", "Multimedia", Images],
              ["promociones", "Promociones", TicketPercent],
              ["inicio", "Portada", PanelsTopLeft],
              ["negocio", "Negocio", Settings2],
              ["servicio", "Entregas", Truck],
              ["musica", "Música", Music2],
            ] as const
          ).map(([id, label, Icon]) => (
            <a
              key={id}
              href={"/admin/" + id}
              aria-current={path === "/admin/" + id ? "page" : undefined}
            >
              <Icon />
              {label}
            </a>
          ))}
          <a href="/admin/cuenta" aria-current={path === "/admin/cuenta" ? "page" : undefined}>
            <CircleUserRound />
            Mi cuenta
          </a>
          <p>Tienda</p>
          <a href="/" target="_blank" rel="noopener">
            <Store />
            Ver sitio web
            <ArrowUpRight />
          </a>
          <a href="/menu" target="_blank" rel="noopener">
            <ExternalLink />
            Menú público
            <ArrowUpRight />
          </a>
        </nav>
        <div className={s.logout}>
          <button
            type="button"
            onClick={() => {
              drawer.current?.close();
              exit.current?.showModal();
            }}
          >
            <LogOut />
            Cerrar sesión
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className={s.panel}>
      <aside className={s.rail}>{nav()}</aside>
      <dialog ref={drawer} className={s.drawer} aria-label="Navegación del panel">
        <button
          className={s.close}
          onClick={() => drawer.current?.close()}
          aria-label="Cerrar navegación"
        >
          <X />
        </button>
        {nav()}
      </dialog>
      <dialog className={s.modal} ref={exit} aria-labelledby="exit-heading">
        <h2 id="exit-heading">¿Cerrar sesión?</h2>
        <p>Para volver al panel tendrás que iniciar sesión de nuevo.</p>
        <form action={signOut}>
          <button type="button" onClick={() => exit.current?.close()}>
            Cancelar
          </button>
          <ConfirmExit />
        </form>
      </dialog>
      <div className={s.workspace}>
        <header className={s.top}>
          <button
            className={s.hamburger}
            aria-label="Abrir navegación"
            aria-haspopup="dialog"
            onClick={() => drawer.current?.showModal()}
          >
            <Menu />
          </button>
          <span className={s.context}>
            <ShieldCheck size={20} />
            Panel administrativo
          </span>
          <a href="/admin/cuenta" className={s.profile}>
            <span aria-hidden>{email[0].toUpperCase()}</span>
            <b className="sr-only">Ver mi cuenta</b>
            <div>
              <strong>Administrador</strong>
              <small>{email}</small>
            </div>
          </a>
        </header>
        <main className={s.main}>{children}</main>
      </div>
    </div>
  );
}
