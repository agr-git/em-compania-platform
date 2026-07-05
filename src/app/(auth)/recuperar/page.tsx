import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { branding } from "@/lib/branding";
import { RecuperarForm } from "./recuperar-form";

export default async function RecuperarPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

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
          Recuperar contraseña
        </h1>
        <p className="text-sm text-neutral-500">
          Escribe tu correo y te enviaremos un enlace para crear una contraseña nueva. Tu rol y
          permisos no cambian.
        </p>
      </div>

      {error === "enlace" && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
          El enlace no es válido o ya expiró. Solicita uno nuevo.
        </p>
      )}

      <RecuperarForm />

      <p className="text-xs text-neutral-400">
        <Link href="/login" className="underline hover:text-neutral-600">
          ← Volver al inicio de sesión
        </Link>
      </p>
    </main>
  );
}
