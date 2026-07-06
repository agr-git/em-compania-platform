import { NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * Catálogo de E.M. Compañía en PDF, generado en vivo desde `productos` + `inventario`.
 * Público de solo-lectura (el middleware deja pasar /api/catalogo): lo descarga el
 * agente de WhatsApp (Kapso) con `send_media`. Sin cache: cada llamado refleja el
 * catálogo y las existencias del momento (marca "Agotado" lo que no tiene stock).
 */
export const dynamic = "force-dynamic";

// pdf-lib usa WinAnsi: limpiamos caracteres fuera de Latin-1 y comillas/guiones "bonitos".
function safe(s: string): string {
  return (s ?? "")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/[^\x00-\xFF]/g, "");
}

function money(n: number): string {
  return "$" + Math.round(n).toLocaleString("es-CO");
}

export async function GET() {
  const sb = createSupabaseAdminClient();
  const { data: productos, error } = await sb
    .from("productos")
    .select("id, codigo_contable, descripcion, categoria, unidad, precio_lista")
    .eq("activo", true)
    .order("categoria")
    .order("codigo_contable");

  if (error) {
    return NextResponse.json({ error: "No se pudo leer el catálogo." }, { status: 500 });
  }

  // Existencias por producto (sumadas entre bodegas) para marcar agotados.
  const ids = (productos ?? []).map((p) => p.id as string);
  const disponible = new Map<string, number>();
  if (ids.length > 0) {
    const { data: inv } = await sb.from("inventario").select("producto_id, cantidad_disponible").in("producto_id", ids);
    for (const r of inv ?? []) {
      const id = r.producto_id as string;
      disponible.set(id, (disponible.get(id) ?? 0) + Number(r.cantidad_disponible));
    }
  }

  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const W = 612;
  const H = 792;
  const M = 50;
  const rowH = 15;
  const ink = rgb(0.09, 0.09, 0.09);
  const muted = rgb(0.45, 0.42, 0.38);
  const brand = rgb(0.88, 0.43, 0.23); // terracota E.M.
  const rojo = rgb(0.8, 0.2, 0.2);

  const xCod = M;
  const xDesc = M + 72;
  const xEstado = 392;
  const xUnidad = 452;
  const xPrecioRight = W - M;

  let page = doc.addPage([W, H]);
  let y = H - M;

  const encabezadoTabla = () => {
    page.drawText("Código", { x: xCod, y, size: 9, font: bold, color: muted });
    page.drawText("Descripción", { x: xDesc, y, size: 9, font: bold, color: muted });
    page.drawText("Estado", { x: xEstado, y, size: 9, font: bold, color: muted });
    page.drawText("Unidad", { x: xUnidad, y, size: 9, font: bold, color: muted });
    page.drawText("Precio", { x: xPrecioRight - 40, y, size: 9, font: bold, color: muted });
    y -= rowH;
    page.drawLine({ start: { x: M, y: y + 4 }, end: { x: W - M, y: y + 4 }, thickness: 0.5, color: muted });
    y -= 4;
  };

  const nuevaPagina = () => {
    page = doc.addPage([W, H]);
    y = H - M;
    encabezadoTabla();
  };

  // Título
  page.drawText("Catálogo E.M. Compañía", { x: M, y: y - 6, size: 20, font: bold, color: brand });
  y -= 30;
  page.drawText("Sellos mecánicos · Capacitores · Refrigeración", { x: M, y, size: 11, font, color: muted });
  y -= 28;
  encabezadoTabla();

  let categoriaActual = "";
  for (const p of productos ?? []) {
    if (y < M + rowH * 2) nuevaPagina();

    const cat = safe(String(p.categoria || ""));
    if (cat !== categoriaActual) {
      categoriaActual = cat;
      y -= 6;
      if (y < M + rowH) nuevaPagina();
      page.drawText(cat.toUpperCase(), { x: M, y, size: 10, font: bold, color: brand });
      y -= rowH;
    }

    const agotado = (disponible.get(p.id as string) ?? 0) <= 0;
    let desc = safe(String(p.descripcion || ""));
    if (desc.length > 52) desc = desc.slice(0, 50) + "...";
    const precio = money(Number(p.precio_lista));

    page.drawText(safe(String(p.codigo_contable || "")), { x: xCod, y, size: 9, font, color: ink });
    page.drawText(desc, { x: xDesc, y, size: 9, font, color: agotado ? muted : ink });
    if (agotado) page.drawText("Agotado", { x: xEstado, y, size: 9, font: bold, color: rojo });
    page.drawText(safe(String(p.unidad || "UND")), { x: xUnidad, y, size: 9, font, color: muted });
    const pw = font.widthOfTextAtSize(precio, 9);
    page.drawText(precio, { x: xPrecioRight - pw, y, size: 9, font, color: ink });
    y -= rowH;
  }

  // Pie en la última página
  page.drawText(
    `${(productos ?? []).length} productos · "Agotado" = sin existencias al momento de generar · precios sujetos a cambios`,
    { x: M, y: M - 20, size: 8, font, color: muted },
  );

  const bytes = await doc.save();
  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="catalogo-em-compania.pdf"',
      "Cache-Control": "no-store",
    },
  });
}
