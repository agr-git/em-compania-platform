"use client";

import { useActionState } from "react";
import { solicitarRecuperacion, type RecuperarState } from "@/features/auth/actions";

export function RecuperarForm() {
  const [state, action, pending] = useActionState<RecuperarState | null, FormData>(
    solicitarRecuperacion,
    null,
  );

  if (state?.ok) {
    return (
      <div className="flex flex-col gap-3 rounded-md border border-brand-border bg-brand-surface p-4 text-sm">
        <p className="font-medium">Revisa tu correo 📬</p>
        <p className="text-neutral-600 dark:text-neutral-400">
          Si el correo está registrado, te enviamos un enlace para restablecer tu contraseña.
          El enlace vence pronto; si no llega, revisa spam o vuelve a intentarlo.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium text-neutral-700 dark:text-neutral-300">Correo</span>
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="tu-correo@emcompania.test"
          className="rounded-md border border-neutral-300 px-3 py-2 outline-none focus:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:focus:border-neutral-100"
        />
      </label>

      {state?.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}

      <button type="submit" disabled={pending} className="btn-funky px-5 py-2.5">
        {pending ? "Enviando…" : "Enviarme el enlace"}
      </button>
    </form>
  );
}
