import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';

/**
 * Generates an organized, clean filename matching the job title and company name
 * Example: "Staff_Software_Engineer_Developer_Platform_Stripe_Resume.pdf"
 */
export function formatDocumentFilename(
  jobTitle: string,
  companyName: string,
  docType: 'Resume' | 'Cover_Letter'
): string {
  const sanitize = (str: string) =>
    str
      .replace(/[^a-zA-Z0-9\s-_]/g, '')
      .trim()
      .replace(/\s+/g, '_')
      .slice(0, 50);

  const cleanTitle = sanitize(jobTitle || 'Position');
  const cleanCompany = sanitize(companyName || 'Company');

  return `${cleanTitle}_${cleanCompany}_${docType}.pdf`;
}

/**
 * Cleanly breaks content across pages so that no individual sub-item
 * (experience role, project, education entry, or certification) is sliced in half.
 */
function applyCleanPageSplits(container: HTMLElement, doc: Document) {
  const containerWidth = container.offsetWidth || 816;
  // Standard letter aspect ratio: 11 / 8.5 = 1.294117647 (~1056px at 96 DPI)
  const pageHeightPx = Math.round(containerWidth * (279.4 / 215.9));
  const bottomBuffer = 45; // Bottom page margin buffer in px
  const topMargin = 45;    // Top page margin buffer for Page 2 in px

  const containerRect = container.getBoundingClientRect();
  const totalHeight = container.scrollHeight;

  if (totalHeight <= pageHeightPx) {
    return; // Fits cleanly on a single page
  }

  // Find all sub-items that must remain unbroken
  const itemBlocks = Array.from(
    container.querySelectorAll('.pdf-item-block, [data-no-split="true"]')
  ) as HTMLElement[];
  if (itemBlocks.length === 0) return;

  const page1Cutoff = pageHeightPx - bottomBuffer;

  for (let i = 0; i < itemBlocks.length; i++) {
    const item = itemBlocks[i];
    const rect = item.getBoundingClientRect();
    const itemTop = rect.top - containerRect.top;
    const itemBottom = rect.bottom - containerRect.top;

    // Does this sub-item cross the Page 1 cutoff?
    if (itemTop < page1Cutoff && itemBottom > page1Cutoff) {
      // Check if this item is immediately preceded by an orphaned section heading
      let elementToPush: HTMLElement = item;
      const prevSibling = item.previousElementSibling as HTMLElement | null;
      if (
        prevSibling &&
        (prevSibling.classList.contains('pdf-section-heading') ||
          prevSibling.tagName === 'H2' ||
          prevSibling.tagName === 'H3')
      ) {
        elementToPush = prevSibling;
      }

      const elemRect = elementToPush.getBoundingClientRect();
      const elemTop = elemRect.top - containerRect.top;

      // Target position: top of Page 2 with top margin
      const targetStart = pageHeightPx + topMargin;
      const neededSpacer = Math.max(0, targetStart - elemTop);

      if (neededSpacer > 0) {
        const spacer = doc.createElement('div');
        spacer.className = 'pdf-page-split-spacer';
        spacer.style.height = `${neededSpacer}px`;
        spacer.style.width = '100%';
        spacer.style.display = 'block';
        spacer.style.clear = 'both';
        spacer.style.backgroundColor = '#ffffff';

        elementToPush.parentNode?.insertBefore(spacer, elementToPush);
      }
      break;
    }
  }
}

/**
 * Exports an HTML element directly to a high-resolution PDF file.
 * Accurately prevents sub-items from splitting across page 1 and page 2.
 */
export async function exportElementToPDF(
  element: HTMLElement,
  filename: string,
  onProgress?: (status: string) => void
): Promise<boolean> {
  try {
    if (onProgress) onProgress('Preparing document layout...');

    // Wait brief moment for any pending fonts or layouts to settle
    await new Promise((resolve) => setTimeout(resolve, 100));

    if (onProgress) onProgress('Rendering high-resolution vector canvas...');

    const canvas = await html2canvas(element, {
      scale: 2.5, // 2.5x retina resolution for crisp text
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      windowWidth: element.scrollWidth,
      onclone: (clonedDoc) => {
        const clonedElement = clonedDoc.getElementById(element.id);
        if (clonedElement) {
          clonedElement.style.display = 'block';
          clonedElement.style.visibility = 'visible';
          clonedElement.style.position = 'absolute';
          clonedElement.style.top = '0';
          clonedElement.style.left = '0';
          clonedElement.style.boxShadow = 'none';
          clonedElement.style.transform = 'none';

          // Force the parent (hidden container) to be visible
          const parent = clonedElement.parentElement;
          if (parent) {
            parent.style.display = 'block';
            parent.style.visibility = 'visible';
          }
          
          // Apply clean page split adjustments
          applyCleanPageSplits(clonedElement, clonedDoc);
        }
      },
    });

    if (canvas.width === 0 || canvas.height === 0) {
      console.error('Captured canvas for PDF has 0 dimensions');
      return false;
    }

    if (onProgress) onProgress('Compiling PDF pages...');

    // Standard letter size in mm: 215.9 x 279.4 mm
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'letter',
    });

    const pageWidthMm = pdf.internal.pageSize.getWidth();
    const pageHeightMm = pdf.internal.pageSize.getHeight();

    // Canvas page height in canvas pixel coordinates
    const canvasPageHeight = Math.round((canvas.width * pageHeightMm) / pageWidthMm);
    const totalPages = Math.max(1, Math.ceil((canvas.height - 25) / canvasPageHeight));

    // Slice canvas cleanly per-page
    for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
      const pageCanvas = document.createElement('canvas');
      pageCanvas.width = canvas.width;
      pageCanvas.height = canvasPageHeight;
      const ctx = pageCanvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);

        const sourceY = pageIdx * canvasPageHeight;
        const sourceHeight = Math.min(canvasPageHeight, canvas.height - sourceY);

        ctx.drawImage(
          canvas,
          0,
          sourceY,
          canvas.width,
          sourceHeight,
          0,
          0,
          canvas.width,
          sourceHeight
        );
      }

      if (pageIdx > 0) {
        pdf.addPage();
      }

      const pageImgData = pageCanvas.toDataURL('image/jpeg', 0.98);
      pdf.addImage(pageImgData, 'JPEG', 0, 0, pageWidthMm, pageHeightMm, undefined, 'FAST');
    }

    if (onProgress) onProgress('Saving document...');
    pdf.save(filename);

    if (onProgress) onProgress('Completed');
    return true;
  } catch (error) {
    console.error('Failed to export PDF:', error);
    if (onProgress) onProgress('Failed');
    return false;
  }
}

/**
 * Triggers standard browser print dialog with dedicated print styling
 */
export function printDocument(elementId: string): void {
  const element = document.getElementById(elementId);
  if (!element) return;

  // Add temporary print class to document body
  document.body.classList.add('printing-active');
  window.print();
  document.body.classList.remove('printing-active');
}
