/**
 * Lazy-loaded PDF export combining typed notes + Konva drawing canvas via jsPDF.
 * Falls back cleanly with html2canvas if capturing an entire DOM region.
 */
export async function exportNotebookToPdf(params: {
  title: string;
  typedText: string;
  canvasDataUrl: string | null;
  captureElement?: HTMLElement | null;
}): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 42;
  const maxW = pageW - margin * 2;

  // Soft warm cream paper backdrop
  doc.setFillColor(250, 245, 234);
  doc.rect(0, 0, pageW, pageH, 'F');

  // Header strip
  doc.setFillColor(0, 76, 79);
  doc.roundedRect(margin, margin, maxW, 44, 8, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(params.title || 'LOOM Notebook', margin + 16, margin + 28);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    `Exported from LOOM • ${new Date().toLocaleDateString()}`,
    pageW - margin - 16,
    margin + 27,
    { align: 'right' },
  );

  let y = margin + 72;

  // Typed Notes section
  doc.setTextColor(20, 59, 61);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Typed Notes', margin, y);
  y += 10;

  doc.setDrawColor(201, 211, 208);
  doc.setFillColor(255, 253, 248);
  const textLines = doc.splitTextToSize(params.typedText.trim() || '(No typed notes yet)', maxW - 24);
  const lineHeight = 16;
  const textBoxH = Math.min(280, Math.max(64, textLines.length * lineHeight + 24));
  doc.roundedRect(margin, y, maxW, textBoxH, 8, 8, 'FD');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(20, 59, 61);
  const visibleLines = textLines.slice(0, Math.floor((textBoxH - 18) / lineHeight));
  doc.text(visibleLines, margin + 12, y + 20);
  y += textBoxH + 26;

  // Canvas / Sketchpad drawing section
  let imgDataUrl = params.canvasDataUrl;
  if (!imgDataUrl && params.captureElement) {
    const html2canvas = (await import('html2canvas')).default;
    const snap = await html2canvas(params.captureElement, {
      backgroundColor: '#FAF5EA',
      scale: 2,
    });
    imgDataUrl = snap.toDataURL('image/png');
  }

  if (imgDataUrl) {
    doc.setTextColor(20, 59, 61);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Sketchpad & Diagram', margin, y);
    y += 10;

    const maxImgH = pageH - y - margin;
    const drawH = Math.max(180, Math.min(340, maxImgH));
    doc.setFillColor(255, 253, 248);
    doc.setDrawColor(201, 211, 208);
    doc.roundedRect(margin, y, maxW, drawH, 8, 8, 'FD');
    doc.addImage(imgDataUrl, 'PNG', margin + 6, y + 6, maxW - 12, drawH - 12, undefined, 'FAST');
  }

  const slug = (params.title || 'loom-notebook')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  doc.save(`${slug || 'loom-notebook'}.pdf`);
}
