-- =============================================================================
-- Cliente "Canal WhatsApp": destino de las cotizaciones que entran por Kapso.
-- La ingesta (route + simulador del admin) crea las cotizaciones a nombre de
-- este cliente; sin él, responde "Cliente 'Canal WhatsApp' no configurado".
-- Idempotente: no duplica si ya existe (la tabla no tiene UNIQUE en `nombre`).
-- =============================================================================

insert into clientes (nombre, descuento_default, activo)
select 'Canal WhatsApp', 0, true
where not exists (select 1 from clientes where nombre = 'Canal WhatsApp');
