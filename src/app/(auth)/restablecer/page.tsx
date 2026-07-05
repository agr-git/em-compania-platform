import { redirect } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { getCurrentProfile } from "@/lib/auth";
import { branding } from "@/lib/branding";
import { RestablecerForm } from "./restablecer-form";

/**
 * Pantalla de nueva contraseña. Se llega con la sesión de recuperación que
 * abrió /auth/confirm (o con una sesión normal, para cambiarla estando dentro).
 * El rol vive en `profiles` y no se modifica: al guardar, cada usuario vuelve
 * a su panel con los mismos permisos (vendedor/contable/administrador).
 */
export default async function RestablecerPage() {
  const perfil = await getCurrentProfile();
  if (!perfil) redirect("/recuperar?error=enlace");

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-8 px-6">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <Logo />
          <span className="text-xs font-medium uppercase tracking-widest text-neutral-500">
            {branding.legalName}
          </span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
          Crea tu contraseña nueva
        </h1>
        <p className="text-sm text-neutral-500">
          Cuenta: <span className="font-medium">{perfil.email}</span> · Rol:{" "}
          <span className="font-medium capitalize">{perfil.rol}</span> (no cambia)
        </p>
      </div>

      <RestablecerForm />
    </main>
  );
}
