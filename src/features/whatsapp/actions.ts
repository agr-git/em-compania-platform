"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ingestarPedidoWhatsapp, type IngestResult } from "./ingest";

/**
 * Prueba el canal WhatsApp sin instalar nada: manda un mensaje de ejemplo por la
 * misma tubería que Kapso y devuelve la cotización borrador creada. Solo admin.
 */
export async function probarCanalWhatsapp(mensaje: string): Promise<IngestResult> {
  await requireAdmin();
  const texto = (mensaje ?? "").trim();
  if (!texto) {
    return { ok: false, error: "Escribe un mensaje de ejemplo.", lineas: [], noEncontrados: [], agotados: [], via: "items" };
  }
  const result = await ingestarPedidoWhatsapp({ mensaje: texto, telefono: "simulador-admin", esPrueba: true });
  revalidatePath("/admin/whatsapp");
  return result;
}

/** Regenera el token del webhook (invalida el anterior). Solo admin. */
export async function regenerarTokenWhatsapp(): Promise<{ ok: boolean; token?: string; error?: string }> {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const token = randomUUID();
  const { error } = await supabase
    .from("whatsapp_config")
    .update({ ingest_token: token, updated_at: new Date().toISOString() })
    .eq("id", 1);
  if (error) return { ok: false, error: "No se pudo regenerar el token." };
  revalidatePath("/admin/whatsapp");
  return { ok: true, token };
}

/** Cambia el vendedor por defecto que revisa las cotizaciones del canal. */
export async function setVendedorWhatsapp(email: string): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("whatsapp_config")
    .update({ vendedor_email: email, updated_at: new Date().toISOString() })
    .eq("id", 1);
  if (error) return { ok: false, error: "No se pudo actualizar el vendedor." };
  revalidatePath("/admin/whatsapp");
  return { ok: true };
}

/** Activa o desactiva el canal (el webhook rechaza si está deshabilitado). */
export async function setCanalHabilitado(habilitado: boolean): Promise<void> {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  await supabase
    .from("whatsapp_config")
    .update({ habilitado, updated_at: new Date().toISOString() })
    .eq("id", 1);
  revalidatePath("/admin/whatsapp");
}
