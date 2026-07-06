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

  // Desactivación en vivo: si el admin desactiva a un usuario con sesión abierta,
  // este es el único punto que corta el acceso de inmediato (los guards de layout
  // y `getCurrentProfile` no pueden cerrar sesión durante el render de un RSC).
  // El login y la recuperación ya bloquean por su cuenta; aquí cubrimos la sesión viva.
  if (user && !isPublicApi && !isPublicQuote && !isAuthCallback) {
    const { data: perfil } = await supabase.from("profiles").select("activo").eq("id", user.id).single();
    if (perfil && perfil.activo === false) {
      await supabase.auth.signOut();
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.search = "";
      url.searchParams.set("inactivo", "1");
      const res = NextResponse.redirect(url);
      // signOut() dejó las cookies de auth expiradas en supabaseResponse; las copiamos
      // a la respuesta de redirect para que el navegador realmente pierda la sesión.
      supabaseResponse.cookies.getAll().forEach((c) => res.cookies.set(c));
      return res;
    }
  }

  if (user && isAuthRoute) {
    // La raíz enruta por rol.
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
