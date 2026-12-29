// PDF mínimo: cada hoja es una página A4 con su imagen JPEG. No necesita librerías ni conexión.
// pages = [{jpeg: Uint8Array, w, h (píxeles), landscape}]
// data (opcional, Uint8Array): la pizarra entera dentro del propio PDF, para volver a abrirla y editarla. El trailer dice dónde está.
function makePdf(pages, title, data) {
  const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
  const add = d => { const b = typeof d === 'string' ? enc.encode(d) : d; parts.push(b); len += b.length; };
  const obj = (n, ...body) => { offs[n] = len; add(n + ' 0 obj\n'); body.forEach(add); add('\nendobj\n'); };
  const hex = 'FEFF' + [...Array(title.length).keys()].map(i => title.charCodeAt(i).toString(16).padStart(4, '0')).join('').toUpperCase();
  add('%PDF-1.4\n'); add(new Uint8Array([37, 226, 227, 207, 211, 10]));
  const D = 4 + pages.length * 3; let at = 0;
  obj(1, `<< /Type /Catalog /Pages 2 0 R${data ? ` /PizarraA4 ${D} 0 R` : ''} >>`);
  obj(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => 4 + i * 3 + ' 0 R').join(' ')}] >>`);
  obj(3, `<< /Title <${hex}> /Producer (Pizarra) >>`);
  pages.forEach((p, i) => {
    const n = 4 + i * 3, [w, h] = p.landscape ? [841.89, 595.28] : [595.28, 841.89], c = `q ${w} 0 0 ${h} 0 0 cm /I Do Q`;
    obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /I ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`);
    obj(n + 1, `<< /Length ${c.length} >>\nstream\n${c}\nendstream`);
    obj(n + 2, `<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`, p.jpeg, '\nendstream');
  });
  if (data) { offs[D] = len; add(`${D} 0 obj\n<< /Length ${data.length} >>\nstream\n`); at = len; add(data); add('\nendstream\nendobj\n'); }
  const x = len, N = offs.length;
  add(`xref\n0 ${N}\n0000000000 65535 f \n` + offs.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join(''));
  add(`trailer\n<< /Size ${N} /Root 1 0 R /Info 3 0 R${data ? ` /PizarraA4 [${at} ${data.length}]` : ''} >>\nstartxref\n${x}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
// La pizarra que lleva dentro un PDF guardado con esta app, o null si es un PDF cualquiera
async function dataInPdf(f) {
  const m = (await f.slice(-1024).text()).match(/\/PizarraA4 \[(\d+) (\d+)\]/); return m ? f.slice(+m[1], +m[1] + +m[2]) : null;
}
