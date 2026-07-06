"use client";

import { useState, useTransition } from "react";
import {
  probarCanalWhatsapp,
  regenerarTokenWhatsapp,
  setCanalHabilitado,
  setVendedorWhatsapp,
} from "@/features/whatsapp/actions";
import type { IngestResult } from "@/features/whatsapp/ingest";

interface Vendedor {
  email: string;
  nombre_completo: string;
}

interface Props {
  webhookUrl: string;
  ingestToken: string;
  vendedorEmail: string;
  habilitado: boolean;
  vendedores: Vendedor[];
}

function Copiable({ label, valor, mono = true }: { label: string; valor: string; mono?: boolean }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <div>
      <label className="mb-1 block text-xs text-neutral-500">{label}</label>
      <div className="flex gap-2">
        <input
          readOnly
          value={valor}
          className={`min-w-0 flex-1 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs ${mono ? "font-mono" : ""} text-neutral-700`}
        />
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(valor);
            setCopiado(true);
            setTimeout(() => setCopiado(false), 1200);
          }}
          className="rounded-lg border border-neutral-900 px-3 py-2 text-xs font-medium hover:bg-neutral-100 active:scale-95"
        >
          {copiado ? "Copiado" : "Copiar"}
        </button>
      </div>
    </div>
  );
}

export function CanalWhatsappPanel({ webhookUrl, ingestToken, vendedorEmail, habilitado, vendedores }: Props) {
  const [token, setToken] = useState(ingestToken);
  const [activo, setActivo] = useState(habilitado);
  const [mensaje, setMensaje] = useState("2 sellos mecánicos de 7/8 y un capacitor de 40 uF");
  const [resultado, setResultado] = useState<IngestResult | null>(null);
  const [pending, startTransition] = useTransition();

  const probar = () => {
    startTransition(async () => {
      setResultado(await probarCanalWhatsapp(mensaje));
    });
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
      {/* ── Simulador estilo WhatsApp ─────────────────────────────── */}
      <div className="rounded-[26px] bg-neutral-900 p-2.5 shadow-[4px_4px_0_var(--brand-ink)]">
        <div className="overflow-hidden rounded-[20px] bg-[#efe7de]">
          <div className="flex items-center gap-2 bg-[#008069] px-3 py-2.5 text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-xs font-medium text-[#008069]">
              EM
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium leading-tight">E.M. Compañía</div>
              <div className="text-[11px] opacity-85">{activo ? "en línea" : "canal desactivado"}</div>
            </div>
          </div>

          <div className="flex min-h-[240px] flex-col gap-2 px-2.5 py-3">
            <div className="max-w-[85%] self-end rounded-[10px] rounded-br-[2px] bg-[#d9fdd3] px-2.5 py-1.5 text-[13px] text-[#111b21]">
              {mensaje || "…"}
            </div>
            {resultado?.ok && (
              <div className="max-w-[90%] self-start rounded-[10px] bg-white px-2.5 py-2 text-[13px] text-[#111b21]">
                <div className="mb-1 text-[12px] font-medium text-[#008069]">✓ Cotización registrada</div>
                {resultado.lineas.map((l, i) => (
                  <div key={i} className="flex justify-between border-t border-neutral-100 py-0.5">
                    <span className="truncate pr-2">{l.descripcion}</span>
                    <span className="text-neutral-500">× {l.cantidad}</span>
                  </div>
                ))}
                <div className="mt-1 text-[11.5px] text-neutral-500">Un asesor confirma el total por aquí.</div>
              </div>
            )}
            {resultado && !resultado.ok && (
              <div className="max-w-[90%] self-start rounded-[10px] bg-white px-2.5 py-2 text-[13px] text-red-600">
                {resultado.error}
                {resultado.noEncontrados.length > 0 && (
                  <div className="mt-1 text-[11.5px] text-neutral-500">No reconocidos: {resultado.noEncontrados.join(", ")}</div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 bg-[#f0f2f5] px-2.5 py-2">
            <input
              value={mensaje}
              onChange={(e) => setMensaje(e.target.value)}
              placeholder="Escribe un mensaje…"
              className="min-w-0 flex-1 rounded-full bg-white px-3 py-1.5 text-[12.5px] text-neutral-800 outline-none"
            />
            <button
              type="button"
              onClick={probar}
              disabled={pending || !activo}
              className="rounded-full bg-[#008069] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
            >
              {pending ? "…" : "Enviar"}
            </button>
          </div>
        </div>
      </div>

      {/* ── Configuración + resultado ─────────────────────────────── */}
      <div className="flex flex-col gap-4">
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-medium">Webhook para Kapso</h3>
            <label className="flex items-center gap-2 text-xs text-neutral-500">
              <input
                type="checkbox"
                checked={activo}
                onChange={(e) => {
                  const v = e.target.checked;
                  setActivo(v);
                  startTransition(() => setCanalHabilitado(v));
                }}
              />
              {activo ? "Activo" : "Inactivo"}
            </label>
          </div>
          <div className="flex flex-col gap-3">
            <Copiable label="URL del webhook" valor={webhookUrl} />
            <div>
              <Copiable label="Token de ingesta" valor={token} />
              <button
                type="button"
                onClick={() =>
                  startTransition(async () => {
                    const r = await regenerarTokenWhatsapp();
                    if (r.ok && r.token) setToken(r.token);
                  })
                }
                className="mt-2 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-500 hover:bg-neutral-50"
              >
                Regenerar token
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <label className="mb-1 block text-sm font-medium">Vendedor por defecto</label>
          <p className="mb-2 text-xs text-neutral-500">Recibe y revisa las cotizaciones que llegan por WhatsApp.</p>
          <select
            defaultValue={vendedorEmail}
            onChange={(e) => startTransition(() => void setVendedorWhatsapp(e.target.value))}
            className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm"
          >
            {vendedores.map((v) => (
              <option key={v.email} value={v.email}>
                {v.nombre_completo} · {v.email}
              </option>
            ))}
          </select>
        </div>

        {resultado?.ok && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm">
            <div className="font-medium text-emerald-800">
              Cotización borrador {resultado.numero} creada
              <span className="ml-2 rounded-full bg-white px-2 py-0.5 text-xs font-normal text-neutral-500">
                vía {resultado.via === "llm" ? "LLM (Haiku)" : resultado.via === "parser" ? "parser" : "ítems"}
              </span>
            </div>
            <p className="mt-1 text-xs text-emerald-700">
              Total ${resultado.total?.toLocaleString("es-CO")} · la búsqueda dual resolvió {resultado.lineas.length}{" "}
              producto(s). El vendedor la revisa y la convierte en pedido.
            </p>
          </div>
        )}

        {resultado?.ok && resultado.agotados.length > 0 && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm">
            <div className="font-medium text-amber-800">
              ⚠ {resultado.agotados.length} ítem(s) sin stock suficiente
            </div>
            <ul className="mt-1 space-y-0.5 text-xs text-amber-700">
              {resultado.agotados.map((a, i) => (
                <li key={i}>
                  {a.descripcion} — pides {a.pedida}, hay {a.disponible}
                </li>
              ))}
            </ul>
            <p className="mt-1 text-xs text-amber-700">
              Quedan en la cotización (es una oferta), pero el pedido se bloqueará hasta reabastecer.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
