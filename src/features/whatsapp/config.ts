import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Lectura de la configuración del canal WhatsApp (tabla singleton `whatsapp_config`).
 * Acepta cualquier cliente Supabase: service_role (route de ingesta) o el cliente
 * de servidor con sesión de admin (panel). Cae a env vars si la fila no existe
 * todavía (robustez ante una BD sin migrar).
 */
export interface WhatsappConfig {
  ingestToken: string;
  vendedorEmail: string;
  habilitado: boolean;
}

export async function getWhatsappConfig(sb: SupabaseClient): Promise<WhatsappConfig> {
  const { data } = await sb
    .from("whatsapp_config")
    .select("ingest_token, vendedor_email, habilitado")
    .eq("id", 1)
    .maybeSingle();

  return {
    ingestToken: (data?.ingest_token as string) || process.env.WHATSAPP_INGEST_TOKEN || "",
    vendedorEmail:
      (data?.vendedor_email as string) || process.env.WHATSAPP_VENDEDOR_EMAIL || "vendedor@emcompania.test",
    habilitado: data?.habilitado ?? true,
  };
}
