-- =============================================================================
-- Canal WhatsApp · configuración administrable desde el panel (A3).
-- Mueve el token de ingesta y el vendedor por defecto de env vars a una tabla
-- singleton, para que el administrador los gestione (regenerar token, cambiar
-- vendedor, activar/desactivar el canal) sin tocar el despliegue.
--   · El route de ingesta lee esta config con service_role (bypassa RLS).
--   · El panel admin la lee/escribe con RLS: solo administrador.
-- Ver docs/WHATSAPP.md y docs/ARCHITECTURE.md §Seguridad.
-- =============================================================================

create table if not exists whatsapp_config (
  id            int primary key default 1 check (id = 1),   -- fila única (singleton)
  ingest_token  uuid not null default gen_random_uuid(),    -- llave del webhook de Kapso
  vendedor_email text not null default 'vendedor@emcompania.test',
  habilitado    boolean not null default true,
  updated_at    timestamptz not null default now()
);

-- Semilla de la fila única.
insert into whatsapp_config (id) values (1) on conflict (id) do nothing;

-- ---------- RLS: solo el administrador ve y edita la config --------------------
alter table whatsapp_config enable row level security;

create policy whatsapp_config_admin_all on whatsapp_config
  for all to authenticated
  using (public.es_admin())
  with check (public.es_admin());
