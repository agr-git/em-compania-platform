import { CanalWhatsappPanel } from "@/features/whatsapp/components/canal-whatsapp-panel";
import { getWhatsappConfig } from "@/features/whatsapp/config";
import { publicEnv } from "@/lib/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function AdminWhatsappPage() {
  const supabase = await createSupabaseServerClient();
  const config = await getWhatsappConfig(supabase);

  const { data: vendedores } = await supabase
    .from("profiles")
    .select("email, nombre_completo")
    .in("rol", ["vendedor", "administrador"])
    .eq("activo", true)
    .order("nombre_completo");

  const webhookUrl = `${publicEnv.appUrl}/api/whatsapp/pedido`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight">Canal WhatsApp (Kapso)</h1>
        <p className="text-sm text-neutral-500">
          El agente crea cotizaciones borrador que un vendedor revisa. Prueba el flujo aquí mismo, sin instalar nada:
          escribe un mensaje como lo mandaría un cliente y pulsa Enviar.
        </p>
      </div>

      <CanalWhatsappPanel
        webhookUrl={webhookUrl}
        ingestToken={config.ingestToken}
        vendedorEmail={config.vendedorEmail}
        habilitado={config.habilitado}
        vendedores={vendedores ?? []}
      />

      <p className="text-xs text-neutral-400">
        Robustez: el mensaje se interpreta con un parser determinista y, solo si su confianza es baja, se consulta el
        LLM (Claude Haiku) — así no se gastan tokens en mensajes fáciles. El producto siempre se busca en el catálogo
        real (búsqueda dual): nunca entra un producto inventado.
      </p>
    </div>
  );
}
