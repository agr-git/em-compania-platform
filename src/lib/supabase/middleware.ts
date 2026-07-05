/**
 * Refresca la sesión de Supabase en cada request y protege rutas.
 * Sin sesión → /login. Con sesión en /login → /catalogo.
 */
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { publicEnv } from "@/lib/config";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        );
      },
    },
  });

  // IMPORTANTE: no metas lógica entre createServerClient y getUser().
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isAuthRoute = path.startsWith("/login") || path.startsWith("/recuperar");
  // Destino del enlace de recuperación del correo: aún no hay sesión al llegar.
  const isAuthCallback = path.startsWith("/auth/confirm");
  // El canal de WhatsApp se autentica con token propio (no sesión). El catálogo
  // en PDF es público de solo-lectura: lo descarga el agente de WhatsApp (Kapso).
  const isPublicApi = path.startsWith("/api/whatsapp") || path.startsWith("/api/catalogo") || path.startsWith("/api/cron");
  // Cotización pública compartible: el share_token de la URL es la llave de acceso.
  const isPublicQuote = path.startsWith("/c/");

  if (!user && !isAuthRoute && !isAuthCallback && !isPublicApi && !isPublicQuote) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (user && isAuthRoute) {
    // La raíz enruta por rol.
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
