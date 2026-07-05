"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { rutaPorRol } from "@/lib/auth";
import { publicEnv } from "@/lib/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export interface LoginState {
  error?: string;
}

export async function login(_prev: LoginState | null, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: "Correo o contraseña inválidos." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return { error: "Credenciales incorrectas." };
  }

  // Ruteo por rol: vendedor → catálogo; contable/admin → panel de pedidos.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  let destino = "/catalogo";
  if (user) {
    const { data: prof } = await supabase
      .from("profiles")
      .select("rol, activo")
      .eq("id", user.id)
      .single();
    if (prof && prof.activo === false) {
      await supabase.auth.signOut();
      return { error: "Usuario inactivo. Contacta al administrador." };
    }
    if (prof?.rol) destino = rutaPorRol(prof.rol as string);
  }
  redirect(destino);
}

export async function logout() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}

// ─── Recuperación de contraseña ─────────────────────────────────────────────
// Flujo: /recuperar (pide el correo) → Supabase envía el enlace → /auth/confirm
// (valida el enlace y abre la sesión de recuperación) → /restablecer (nueva
// contraseña) → panel según el rol. El rol vive en `profiles` y no se toca:
// el usuario conserva exactamente los mismos permisos.

const recuperarSchema = z.object({ email: z.string().email() });

export interface RecuperarState {
  ok?: boolean;
  error?: string;
}

export async function solicitarRecuperacion(
  _prev: RecuperarState | null,
  formData: FormData,
): Promise<RecuperarState> {
  const parsed = recuperarSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { error: "Escribe un correo válido." };
  }

  // El enlace debe volver al MISMO despliegue que lo pidió (prod o preview).
  const origin = (await headers()).get("origin") ?? publicEnv.appUrl;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/confirm?next=/restablecer`,
  });

  if (error && error.code === "over_email_send_rate_limit") {
    return { error: "Demasiados intentos. Espera unos minutos y vuelve a probar." };
  }
  // Respuesta genérica aunque el correo no exista: no revelamos qué cuentas
  // hay registradas (prevención de enumeración de usuarios).
  return { ok: true };
}

const passwordSchema = z
  .object({
    password: z.string().min(8, "La contraseña debe tener mínimo 8 caracteres."),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, {
    message: "Las contraseñas no coinciden.",
    path: ["confirm"],
  });

export interface RestablecerState {
  error?: string;
}

export async function actualizarPassword(
  _prev: RestablecerState | null,
  formData: FormData,
): Promise<RestablecerState> {
  const parsed = passwordSchema.safeParse({
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Contraseña inválida." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "El enlace expiró o la sesión no es válida. Solicita uno nuevo." };
  }

  // Mismo bloqueo que el login: la recuperación no reactiva usuarios desactivados.
  const { data: prof } = await supabase
    .from("profiles")
    .select("rol, activo")
    .eq("id", user.id)
    .single();
  if (prof && prof.activo === false) {
    await supabase.auth.signOut();
    return { error: "Usuario inactivo. Contacta al administrador." };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return {
      error:
        error.code === "same_password"
          ? "La nueva contraseña no puede ser igual a la anterior."
          : "No se pudo actualizar la contraseña. Intenta de nuevo.",
    };
  }

  // El rol no cambió: vendedor→catálogo, contable→contable, admin→admin.
  redirect(prof?.rol ? rutaPorRol(prof.rol as string) : "/");
}
