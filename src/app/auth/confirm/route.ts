import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Destino del enlace de recuperación que envía Supabase por correo. Valida el
 * enlace, abre la sesión de recuperación (cookies) y redirige a `next`
 * (/restablecer). Soporta ambos formatos de enlace:
 *  - `token_hash` + `type`: plantilla recomendada ({{ .TokenHash }}), funciona
 *    aunque el usuario abra el correo en otro navegador/dispositivo.
 *  - `code` (PKCE): plantilla por defecto de Supabase ({{ .ConfirmationURL }}),
 *    requiere abrir el enlace en el mismo navegador que lo solicitó.
 * Ver docs/DEPLOYMENT.md §"Recuperación de contraseña".
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");

  // Solo rutas internas: evita que un enlace manipulado redirija a otro dominio.
  const rawNext = searchParams.get("next") ?? "/";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";

  const supabase = await createSupabaseServerClient();

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }

  return NextResponse.redirect(`${origin}/recuperar?error=enlace`);
}
