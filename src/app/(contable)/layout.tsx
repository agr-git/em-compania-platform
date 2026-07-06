import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { NotificacionesBell } from "@/features/orders/components/notificaciones-bell";
import { getCurrentProfile, rutaPorRol } from "@/lib/auth";

export default async function ContableLayout({ children }: { children: React.ReactNode }) {
  const perfil = await getCurrentProfile();
  if (!perfil) redirect("/login");
  if (perfil.rol !== "contable" && perfil.rol !== "administrador") redirect(rutaPorRol(perfil.rol));
  const usuario = `${perfil.nombre_completo} · ${perfil.rol}`;

  // El administrador también entra a /contable (Pedidos). Cuando lo hace, debe
  // conservar su navegación completa; el contable solo ve "Pedidos".
  const nav =
    perfil.rol === "administrador"
      ? [
          { href: "/admin/tablero", label: "Tablero" },
          { href: "/admin", label: "Usuarios" },
          { href: "/admin/clientes", label: "Clientes" },
          { href: "/admin/inventario", label: "Inventario" },
          { href: "/admin/whatsapp", label: "WhatsApp" },
          { href: "/contable", label: "Pedidos" },
        ]
      : [{ href: "/contable", label: "Pedidos" }];

  return (
    <div className="min-h-screen">
      <AppHeader nav={nav} usuario={usuario} extra={<NotificacionesBell />} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
