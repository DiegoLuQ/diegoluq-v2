import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOGO_PNG_PATH = path.join(__dirname, '..', 'frontend', 'assets', 'favicon-dl.png');

const COLORES = {
  navy: '#081430',
  slateDark: '#0F172A',
  slateMuted: '#475569',
  slateLight: '#64748B',
  border: '#E2E8F0',
  bgSoft: '#F8FAFC',
  bgAccent: '#EFF6FF',
  blue: '#2563EB',
  sky: '#0EA5E9',
  green: '#059669',
  greenSoft: '#ECFDF5',
  white: '#FFFFFF'
};

function formatearCLP(valor) {
  const num = Number(valor || 0);
  return `$${num.toLocaleString('es-CL')} CLP`;
}

/**
 * Limpia caracteres fuera de Latin-1/Windows-1252 (como emojis) para que
 * la tipografía Helvetica de PDFKit nunca renderice glifos rotos.
 */
function limpiarTexto(texto = '') {
  return String(texto || '')
    .replace(/→/g, '->')
    .replace(/↗/g, '')
    .replace(/✓|✔/g, '-')
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function dibujarFooterEnTodasLasPaginas(doc, fechaTexto) {
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    const pageW = doc.page.width;
    const pageH = doc.page.height;
    const yLinea = pageH - 36;
    const prevBottomMargin = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;

    doc.save();
    doc
      .moveTo(42, yLinea)
      .lineTo(pageW - 42, yLinea)
      .lineWidth(0.75)
      .strokeColor(COLORES.border)
      .stroke();

    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor(COLORES.slateLight)
      .text(
        `diegoluque.cl  ·  Análisis de Planes y Precios  ·  Generado el ${fechaTexto}`,
        42,
        yLinea + 8,
        { width: pageW - 160, lineBreak: false }
      );

    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .fillColor(COLORES.slateMuted)
      .text(
        `Página ${i + 1} de ${range.count}`,
        pageW - 122,
        yLinea + 8,
        { width: 80, align: 'right', lineBreak: false }
      );
    doc.restore();
    doc.page.margins.bottom = prevBottomMargin;
  }
}

/**
 * Genera el Buffer de un PDF corporativo con el análisis completo de los 3 planes comerciales.
 */
export function generarPdfAnalisisPlanes(planes = []) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margins: { top: 40, bottom: 50, left: 42, right: 42 },
        bufferPages: true,
        info: {
          Title: 'Análisis de Planes y Precios - Diego Luque',
          Author: 'Diego Luque (diegoluque.cl)',
          Subject: 'Comparativa de planes comerciales, precios CLP, descuentos y características'
        }
      });

      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const pageW = doc.page.width;
      const contentW = pageW - 84; // 511.28 pt
      const marginL = 42;
      const ahora = new Date();
      const fechaTexto = ahora.toLocaleString('es-CL', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      const planesOrdenados = [...planes].sort((a, b) => Number(a.id) - Number(b.id));
      const planesWeb = planesOrdenados.filter((p) => !p.esSoftware && Number(p.id) <= 3);
      const planesB2b = planesOrdenados.filter((p) => p.esSoftware || Number(p.id) >= 4);

      /* ============================================================
         1. ENCABEZADO CORPORATIVO
         ============================================================ */
      const headerY = 36;
      const headerH = 82;
      doc
        .roundedRect(marginL, headerY, contentW, headerH, 10)
        .fill(COLORES.navy);

      let textStartX = marginL + 18;
      if (fs.existsSync(LOGO_PNG_PATH)) {
        try {
          doc.image(LOGO_PNG_PATH, marginL + 16, headerY + 18, { width: 46, height: 46 });
          textStartX = marginL + 74;
        } catch {
          // Si falla la carga del logo, continuar sin él
        }
      }

      doc
        .font('Helvetica-Bold')
        .fontSize(16)
        .fillColor(COLORES.white)
        .text('Análisis de Planes, Precios y Servicios', textStartX, headerY + 18, {
          width: 315
        });

      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#CBD5E1')
        .text(
          'Diego Luque · Desarrollo Web, Software a Medida y Automatización',
          textStartX,
          headerY + 41,
          { width: 325 }
        );

      doc
        .font('Helvetica')
        .fontSize(8)
        .fillColor('#94A3B8')
        .text('diegoluque.cl  ·  contacto@diegoluque.cl  ·  +56 9 8239 5940', textStartX, headerY + 56, {
          width: 325
        });

      // Bloque derecho fecha
      doc
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .fillColor('#38BDF8')
        .text('REPORTE INTERNO', marginL + contentW - 125, headerY + 22, {
          width: 110,
          align: 'right'
        });

      doc
        .font('Helvetica')
        .fontSize(8)
        .fillColor('#E2E8F0')
        .text(fechaTexto, marginL + contentW - 125, headerY + 35, {
          width: 110,
          align: 'right'
        });

      doc
        .font('Helvetica')
        .fontSize(7.5)
        .fillColor('#94A3B8')
        .text(`${planesWeb.length} Web · ${planesB2b.length} B2B activos`, marginL + contentW - 125, headerY + 50, {
          width: 110,
          align: 'right'
        });

      /* ============================================================
         2. RESUMEN EJECUTIVO DE PRECIOS (4 KPI CARDS - SOLO PLANES WEB)
         ============================================================ */
      let cursorY = headerY + headerH + 18;

      const precios = planesWeb.map((p) => Number(p.precio || 0));
      const minPrecio = precios.length ? Math.min(...precios) : 0;
      const maxPrecio = precios.length ? Math.max(...precios) : 0;
      const avgPrecio = precios.length
        ? Math.round(precios.reduce((acc, v) => acc + v, 0) / precios.length)
        : 0;
      const planBase = planesWeb.find((p) => Number(p.precio) === minPrecio) || planesWeb[0];
      const planTop = planesWeb.find((p) => Number(p.precio) === maxPrecio) || planesWeb[planesWeb.length - 1];
      const planDestacado =
        planesWeb.find((p) => p.estiloTarjeta === 'featured' || p.estiloTarjeta === 'recommended') ||
        planesWeb[1] ||
        planesWeb[0];
      const conDescuento = planesWeb.filter((p) => Boolean(p.tieneDescuento)).length;

      const kpis = [
        {
          label: 'PLAN DE ENTRADA',
          value: formatearCLP(minPrecio),
          sub: limpiarTexto(planBase?.nombre || '-'),
          accent: COLORES.slateDark
        },
        {
          label: 'PLAN DESTACADO',
          value: formatearCLP(planDestacado?.precio || 0),
          sub: limpiarTexto(planDestacado?.nombre || '-'),
          accent: COLORES.blue
        },
        {
          label: 'PLAN SUPERIOR',
          value: formatearCLP(maxPrecio),
          sub: limpiarTexto(planTop?.nombre || '-'),
          accent: COLORES.slateDark
        },
        {
          label: 'TICKET PROMEDIO',
          value: formatearCLP(avgPrecio),
          sub: conDescuento > 0 ? `${conDescuento} plan(es) con oferta` : 'Sin ofertas activas',
          accent: conDescuento > 0 ? COLORES.green : COLORES.slateMuted
        }
      ];

      const gap = 10;
      const kpiW = (contentW - gap * 3) / 4;
      const kpiH = 56;

      kpis.forEach((kpi, idx) => {
        const x = marginL + idx * (kpiW + gap);
        doc
          .roundedRect(x, cursorY, kpiW, kpiH, 6)
          .fillAndStroke(COLORES.bgSoft, COLORES.border);

        doc
          .font('Helvetica-Bold')
          .fontSize(7)
          .fillColor(COLORES.slateLight)
          .text(kpi.label, x + 9, cursorY + 9, { width: kpiW - 18 });

        doc
          .font('Helvetica-Bold')
          .fontSize(11)
          .fillColor(kpi.accent)
          .text(kpi.value, x + 9, cursorY + 21, { width: kpiW - 18 });

        doc
          .font('Helvetica')
          .fontSize(7.5)
          .fillColor(COLORES.slateMuted)
          .text(kpi.sub, x + 9, cursorY + 38, {
            width: kpiW - 18,
            ellipsis: true,
            lineBreak: false
          });
      });

      cursorY += kpiH + 18;

      /* ============================================================
         3. TABLA COMPARATIVA RAPIDA
         ============================================================ */
      doc
        .font('Helvetica-Bold')
        .fontSize(11.5)
        .fillColor(COLORES.slateDark)
        .text('1. Matriz Comparativa de Planes', marginL, cursorY);
      cursorY += 18;

      const cols = [
        { key: 'nombre', title: 'Plan', w: 112, align: 'left' },
        { key: 'etiqueta', title: 'Tipo / Cinta', w: 74, align: 'left' },
        { key: 'precio', title: 'Precio Final', w: 84, align: 'right' },
        { key: 'oferta', title: 'Oferta / Antes', w: 82, align: 'left' },
        { key: 'badge', title: 'Subtítulo / Incluye', w: 119, align: 'left' },
        { key: 'items', title: 'Ítems', w: 40, align: 'center' }
      ];

      const rowHeaderH = 24;
      doc.rect(marginL, cursorY, contentW, rowHeaderH).fill(COLORES.slateDark);

      let colX = marginL;
      cols.forEach((c) => {
        doc
          .font('Helvetica-Bold')
          .fontSize(7.8)
          .fillColor(COLORES.white)
          .text(c.title, colX + 6, cursorY + 8, { width: c.w - 12, align: c.align });
        colX += c.w;
      });
      cursorY += rowHeaderH;

      planesOrdenados.forEach((plan, idx) => {
        const esB2b = Boolean(plan.esSoftware || Number(plan.id) >= 4);
        const esRec = !esB2b && (plan.estiloTarjeta === 'featured' || plan.estiloTarjeta === 'recommended');
        const rowH = 32;
        const fillRow = esRec ? COLORES.bgAccent : idx % 2 === 1 ? COLORES.bgSoft : COLORES.white;

        doc.rect(marginL, cursorY, contentW, rowH).fill(fillRow);
        doc
          .moveTo(marginL, cursorY + rowH)
          .lineTo(marginL + contentW, cursorY + rowH)
          .lineWidth(0.6)
          .strokeColor(COLORES.border)
          .stroke();

        const prefijo = limpiarTexto(plan.prefijoPrecio);
        const precioTxt = esB2b
          ? 'A cotizar'
          : prefijo
          ? `${prefijo} ${formatearCLP(plan.precio)}`
          : formatearCLP(plan.precio);
        const tipoTxt = esB2b ? 'Solución B2B' : 'Sitio Web';
        const cintaTxt = limpiarTexto(plan.badgeSuperior);
        const etiquetaCompleta = cintaTxt ? `${tipoTxt}\n(${cintaTxt})` : tipoTxt;

        let ofertaTxt = esB2b ? 'Según alcance' : 'Precio regular';
        if (!esB2b && plan.tieneDescuento) {
          const et = limpiarTexto(plan.etiquetaDescuento || 'Oferta');
          const ant = plan.precioAnterior ? `Antes: ${formatearCLP(plan.precioAnterior)}` : '';
          ofertaTxt = ant ? `${et}\n${ant}` : et;
        }

        const valores = {
          nombre: `#${plan.id} ${limpiarTexto(plan.nombre)}`,
          etiqueta: etiquetaCompleta,
          precio: precioTxt,
          oferta: ofertaTxt,
          badge: limpiarTexto(plan.subtituloBadge || '—'),
          items: String((plan.caracteristicas || []).length)
        };

        let cx = marginL;
        cols.forEach((c) => {
          const isBold = c.key === 'nombre' || c.key === 'precio';
          const color =
            c.key === 'precio'
              ? esB2b
                ? COLORES.green
                : esRec
                ? COLORES.blue
                : COLORES.slateDark
              : c.key === 'oferta' && !esB2b && plan.tieneDescuento
              ? COLORES.green
              : COLORES.slateDark;

          doc
            .font(isBold ? 'Helvetica-Bold' : 'Helvetica')
            .fontSize(7.8)
            .fillColor(color)
            .text(valores[c.key], cx + 6, cursorY + 6, {
              width: c.w - 12,
              align: c.align,
              height: rowH - 8
            });
          cx += c.w;
        });

        cursorY += rowH;
      });

      cursorY += 14;

      /* ============================================================
         4. ANALISIS DE ESCALERA DE VALOR (SOLO PLANES WEB) Y HOSTING
         ============================================================ */
      if (planesWeb.length >= 2) {
        const boxH = 66;
        doc
          .roundedRect(marginL, cursorY, contentW, boxH, 6)
          .fillAndStroke(COLORES.bgSoft, COLORES.border);
        doc.rect(marginL, cursorY, 4, boxH).fill(COLORES.blue);

        doc
          .font('Helvetica-Bold')
          .fontSize(8.5)
          .fillColor(COLORES.slateDark)
          .text('Escalera de Precios Web y Política de Hosting', marginL + 14, cursorY + 9);

        const p1 = planesWeb[0];
        const p2 = planesWeb[1];
        const p3 = planesWeb[2];

        const diff12 = Number(p2.precio || 0) - Number(p1.precio || 0);
        const pct12 = p1.precio > 0 ? Math.round((diff12 / p1.precio) * 100) : 0;
        let lineaBrechas = `Salto Normal -> Pro: +${formatearCLP(diff12)} (${pct12 >= 0 ? '+' : ''}${pct12}%)`;

        if (p3) {
          const diff23 = Number(p3.precio || 0) - Number(p2.precio || 0);
          const pct23 = p2.precio > 0 ? Math.round((diff23 / p2.precio) * 100) : 0;
          const diff13 = Number(p3.precio || 0) - Number(p1.precio || 0);
          lineaBrechas += `   |   Salto Pro -> Ultra: +${formatearCLP(diff23)} (${pct23 >= 0 ? '+' : ''}${pct23}%)`;
          doc
            .font('Helvetica')
            .fontSize(8)
            .fillColor(COLORES.slateMuted)
            .text(lineaBrechas, marginL + 14, cursorY + 23, { width: contentW - 24 });

          const totalItems = planesOrdenados.reduce((acc, p) => acc + (p.caracteristicas?.length || 0), 0);
          doc
            .font('Helvetica')
            .fontSize(8)
            .fillColor(COLORES.slateMuted)
            .text(
              `Amplitud Web (Normal a Ultra): ${formatearCLP(diff13)}   |   Total ítems en catálogo (7 planes): ${totalItems}`,
              marginL + 14,
              cursorY + 36,
              { width: contentW - 24 }
            );
        } else {
          doc
            .font('Helvetica')
            .fontSize(8)
            .fillColor(COLORES.slateMuted)
            .text(lineaBrechas, marginL + 14, cursorY + 23, { width: contentW - 24 });
        }

        doc
          .font('Helvetica-Bold')
          .fontSize(8)
          .fillColor(COLORES.blue)
          .text(
            'Política de Hosting: 1er año de hosting gratis incluido. Desde el 2° año: $70.000 CLP anuales.',
            marginL + 14,
            cursorY + 49,
            { width: contentW - 24 }
          );

        cursorY += boxH + 18;
      }

      /* ============================================================
         5. DETALLE COMPLETO DE PLANES WEB (PRECIO FIJO)
         ============================================================ */
      const maxPageY = doc.page.height - 54;
      if (cursorY + 60 > maxPageY) {
        doc.addPage();
        cursorY = 42;
      }

      doc
        .font('Helvetica-Bold')
        .fontSize(11.5)
        .fillColor(COLORES.slateDark)
        .text('2. Detalle Completo de Planes Web (Normal · Pro · Ultra)', marginL, cursorY);
      cursorY += 18;

      const dibujarTarjetaPlan = (plan, esB2b) => {
        const caracteristicas = (plan.caracteristicas || []).map((c) => limpiarTexto(c)).filter(Boolean);
        const esRec = !esB2b && (plan.estiloTarjeta === 'featured' || plan.estiloTarjeta === 'recommended');

        doc.font('Helvetica').fontSize(8.5);
        let alturaLista = 0;
        const alturasItems = caracteristicas.map((feat) => {
          const h = Math.max(13, doc.heightOfString(feat, { width: contentW - 44 }) + 4);
          alturaLista += h;
          return h;
        });

        const cardHeaderH = 48;
        const metaRowH = 22;
        const cardH = cardHeaderH + metaRowH + alturaLista + 18;

        if (cursorY + cardH > maxPageY) {
          doc.addPage();
          cursorY = 42;
        }

        const borderCol = esRec ? COLORES.blue : esB2b ? '#A7F3D0' : COLORES.border;
        const headerFill = esRec ? COLORES.bgAccent : esB2b ? COLORES.greenSoft : COLORES.bgSoft;

        doc
          .roundedRect(marginL, cursorY, contentW, cardH, 8)
          .fillAndStroke(COLORES.white, borderCol);

        doc
          .save()
          .roundedRect(marginL, cursorY, contentW, cardHeaderH, 8)
          .fill(headerFill)
          .restore();

        doc
          .moveTo(marginL, cursorY + cardHeaderH)
          .lineTo(marginL + contentW, cursorY + cardHeaderH)
          .lineWidth(0.75)
          .strokeColor(esRec ? '#BFDBFE' : esB2b ? '#A7F3D0' : COLORES.border)
          .stroke();

        const cinta = limpiarTexto(plan.badgeSuperior);
        const subtituloHeader = `${esB2b ? 'Solución B2B' : 'Plan Web'} #${plan.id}${
          cinta ? `  ·  ${cinta.toUpperCase()}` : ''
        }`;

        doc
          .font('Helvetica-Bold')
          .fontSize(7.5)
          .fillColor(esRec ? COLORES.blue : esB2b ? COLORES.green : COLORES.slateLight)
          .text(subtituloHeader, marginL + 14, cursorY + 10, { width: 310 });

        doc
          .font('Helvetica-Bold')
          .fontSize(12)
          .fillColor(COLORES.slateDark)
          .text(limpiarTexto(plan.nombre), marginL + 14, cursorY + 23, { width: 320 });

        const pref = limpiarTexto(plan.prefijoPrecio);
        const precioDisplay = esB2b
          ? 'A cotizar'
          : pref
          ? `${pref} ${formatearCLP(plan.precio)}`
          : formatearCLP(plan.precio);

        doc
          .font('Helvetica-Bold')
          .fontSize(13)
          .fillColor(esB2b ? COLORES.green : esRec ? COLORES.blue : COLORES.slateDark)
          .text(precioDisplay, marginL + contentW - 190, cursorY + 11, {
            width: 176,
            align: 'right'
          });

        if (esB2b) {
          doc
            .font('Helvetica')
            .fontSize(7.8)
            .fillColor(COLORES.slateMuted)
            .text(pref || 'Evaluación técnica personalizada', marginL + contentW - 210, cursorY + 29, {
              width: 196,
              align: 'right'
            });
        } else if (plan.tieneDescuento) {
          const etOferta = limpiarTexto(plan.etiquetaDescuento || 'OFERTA');
          const antTxt = plan.precioAnterior ? `Antes ${formatearCLP(plan.precioAnterior)}  ·  ` : '';
          doc
            .font('Helvetica-Bold')
            .fontSize(7.8)
            .fillColor(COLORES.green)
            .text(`${antTxt}${etOferta}`, marginL + contentW - 220, cursorY + 29, {
              width: 206,
              align: 'right'
            });
        } else {
          doc
            .font('Helvetica')
            .fontSize(7.8)
            .fillColor(COLORES.slateLight)
            .text('Precio vigente sin descuento', marginL + contentW - 190, cursorY + 29, {
              width: 176,
              align: 'right'
            });
        }

        const metaY = cursorY + cardHeaderH + 7;
        const subBadge = limpiarTexto(plan.subtituloBadge || 'Sin descripción breve');
        const textoBtn = limpiarTexto(plan.textoBoton || 'Cotizar');

        doc
          .font('Helvetica-Bold')
          .fontSize(7.8)
          .fillColor(COLORES.slateMuted)
          .text(esB2b ? 'Enfoque: ' : 'Incluye: ', marginL + 14, metaY, { continued: true })
          .font('Helvetica')
          .fillColor(COLORES.slateDark)
          .text(subBadge, { continued: true })
          .font('Helvetica-Bold')
          .fillColor(COLORES.slateMuted)
          .text('   |   Botón CTA: ', { continued: true })
          .font('Helvetica')
          .fillColor(COLORES.blue)
          .text(`"${textoBtn}"`);

        let itemY = cursorY + cardHeaderH + metaRowH + 4;
        caracteristicas.forEach((feat, idx) => {
          doc
            .circle(marginL + 19, itemY + 4.5, 2.3)
            .fill(esRec ? COLORES.blue : COLORES.green);

          doc
            .font('Helvetica')
            .fontSize(8.5)
            .fillColor(COLORES.slateDark)
            .text(feat, marginL + 28, itemY, { width: contentW - 44 });

          itemY += alturasItems[idx];
        });

        cursorY += cardH + 14;
      };

      planesWeb.forEach((plan) => dibujarTarjetaPlan(plan, false));

      /* ============================================================
         6. SOLUCIONES EMPRESARIALES B2B (A COTIZAR)
         ============================================================ */
      if (planesB2b.length > 0) {
        if (cursorY + 90 > maxPageY) {
          doc.addPage();
          cursorY = 42;
        } else {
          cursorY += 6;
        }

        doc
          .font('Helvetica-Bold')
          .fontSize(11.5)
          .fillColor(COLORES.slateDark)
          .text('3. Soluciones Empresariales, ERP, Intermediarios e IA (A Cotizar)', marginL, cursorY);
        cursorY += 18;

        planesB2b.forEach((plan) => dibujarTarjetaPlan(plan, true));
      }

      // Estampar footer en todas las páginas
      dibujarFooterEnTodasLasPaginas(doc, fechaTexto);

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
