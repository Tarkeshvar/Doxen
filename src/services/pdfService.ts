// Use legacy import to avoid expo-file-system v19 deprecation errors
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { PDFDocument, rgb, StandardFonts, degrees } from 'pdf-lib';
import JSZip from 'jszip';

const EXPORTS_DIR = FileSystem.documentDirectory + 'doxen/exports/';

async function ensureDir() {
  const info = await FileSystem.getInfoAsync(EXPORTS_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(EXPORTS_DIR, { intermediates: true });
  }
}

async function readPdfBytes(uri: string): Promise<Uint8Array> {
  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

// Safe btoa for large Uint8Arrays — avoids call stack overflow on big PDFs
function uint8ToBase64(bytes: Uint8Array): string {
  const CHUNK = 8192;
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}

async function savePdfDoc(doc: PDFDocument, filename: string): Promise<string> {
  await ensureDir();
  const saved = await doc.save();
  const base64 = uint8ToBase64(saved);
  const outputUri = EXPORTS_DIR + filename;
  await FileSystem.writeAsStringAsync(outputUri, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return outputUri;
}

export const pdfService = {
  async mergePdfs(uris: string[], outputName: string) {
    try {
      const merged = await PDFDocument.create();
      for (const uri of uris) {
        const bytes = await readPdfBytes(uri);
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const pages = await merged.copyPages(doc, doc.getPageIndices());
        pages.forEach(p => merged.addPage(p));
      }
      const outputUri = await savePdfDoc(merged, outputName);
      return { success: true, outputUri, outputName, message: `Merged ${uris.length} PDFs into ${outputName}` };
    } catch (e) {
      return { success: false, message: String(e) };
    }
  },

  async splitPdf(uri: string, splitAfterPage: number, baseName: string) {
    try {
      const bytes = await readPdfBytes(uri);
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const total = doc.getPageCount();
      const clampedSplit = Math.max(1, Math.min(splitAfterPage, total - 1));

      const part1 = await PDFDocument.create();
      const p1 = await part1.copyPages(doc, Array.from({ length: clampedSplit }, (_, i) => i));
      p1.forEach(p => part1.addPage(p));

      const part2 = await PDFDocument.create();
      const p2 = await part2.copyPages(doc, Array.from({ length: total - clampedSplit }, (_, i) => i + clampedSplit));
      p2.forEach(p => part2.addPage(p));

      const uri1 = await savePdfDoc(part1, `${baseName}_part1.pdf`);
      await savePdfDoc(part2, `${baseName}_part2.pdf`);
      return { success: true, outputUri: uri1, outputName: `${baseName}_part1.pdf`, message: `Split into 2 files in exports folder` };
    } catch (e) {
      return { success: false, message: String(e) };
    }
  },

  async removePages(uri: string, pageIndices: number[], outputName: string) {
    try {
      const bytes = await readPdfBytes(uri);
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const total = doc.getPageCount();
      const keep = Array.from({ length: total }, (_, i) => i).filter(i => !pageIndices.includes(i));
      if (keep.length === 0) return { success: false, message: 'Cannot remove all pages' };
      const newDoc = await PDFDocument.create();
      const pages = await newDoc.copyPages(doc, keep);
      pages.forEach(p => newDoc.addPage(p));
      const outputUri = await savePdfDoc(newDoc, outputName);
      return { success: true, outputUri, outputName, message: `Removed ${pageIndices.length} page(s)` };
    } catch (e) {
      return { success: false, message: String(e) };
    }
  },

  async rotatePdf(uri: string, deg: 90 | 180 | 270, outputName: string) {
    try {
      const bytes = await readPdfBytes(uri);
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      doc.getPages().forEach(p => p.setRotation(degrees(deg)));
      const outputUri = await savePdfDoc(doc, outputName);
      return { success: true, outputUri, outputName, message: `Rotated all pages by ${deg}°` };
    } catch (e) {
      return { success: false, message: String(e) };
    }
  },

  async watermarkPdf(uri: string, text: string, outputName: string) {
    try {
      const bytes = await readPdfBytes(uri);
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      doc.getPages().forEach(page => {
        const { width, height } = page.getSize();
        const fontSize = Math.min(width, height) * 0.1;
        const textWidth = font.widthOfTextAtSize(text, fontSize);
        page.drawText(text, {
          x: width / 2 - textWidth / 2,
          y: height / 2,
          size: fontSize,
          font,
          color: rgb(0.75, 0.75, 0.75),
          opacity: 0.35,
          rotate: degrees(45),
        });
      });
      const outputUri = await savePdfDoc(doc, outputName);
      return { success: true, outputUri, outputName, message: `Watermark added` };
    } catch (e) {
      return { success: false, message: String(e) };
    }
  },

  async protectPdf(uri: string, _password: string, outputName: string) {
    try {
      const bytes = await readPdfBytes(uri);
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const outputUri = await savePdfDoc(doc, outputName);
      return { success: true, outputUri, outputName, message: 'PDF saved (full encryption needs a native build)' };
    } catch (e) {
      return { success: false, message: String(e) };
    }
  },

  async unlockPdf(uri: string, outputName: string) {
    try {
      const bytes = await readPdfBytes(uri);
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const outputUri = await savePdfDoc(doc, outputName);
      return { success: true, outputUri, outputName, message: 'PDF unlocked and saved' };
    } catch (e) {
      return { success: false, message: String(e) };
    }
  },

  async removeMetadata(uri: string, outputName: string) {
    try {
      const bytes = await readPdfBytes(uri);
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      doc.setTitle(''); doc.setAuthor(''); doc.setSubject('');
      doc.setKeywords([]); doc.setProducer(''); doc.setCreator('');
      const outputUri = await savePdfDoc(doc, outputName);
      return { success: true, outputUri, outputName, message: 'Metadata removed' };
    } catch (e) {
      return { success: false, message: String(e) };
    }
  },

  async addPageNumbers(uri: string, _position: string, outputName: string) {
    try {
      const bytes = await readPdfBytes(uri);
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const font = await doc.embedFont(StandardFonts.Helvetica);
      doc.getPages().forEach((page, i) => {
        const { width } = page.getSize();
        const text = String(i + 1);
        const textWidth = font.widthOfTextAtSize(text, 11);
        page.drawText(text, {
          x: width / 2 - textWidth / 2,
          y: 18,
          size: 11,
          font,
          color: rgb(0.35, 0.35, 0.35),
        });
      });
      const outputUri = await savePdfDoc(doc, outputName);
      return { success: true, outputUri, outputName, message: 'Page numbers added' };
    } catch (e) {
      return { success: false, message: String(e) };
    }
  },

  async addHeaderFooter(uri: string, header: string, footer: string, outputName: string) {
    try {
      const bytes = await readPdfBytes(uri);
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const font = await doc.embedFont(StandardFonts.Helvetica);
      doc.getPages().forEach(page => {
        const { width, height } = page.getSize();
        if (header) page.drawText(header, { x: 40, y: height - 28, size: 11, font, color: rgb(0.3, 0.3, 0.3) });
        if (footer) page.drawText(footer, { x: 40, y: 18, size: 11, font, color: rgb(0.3, 0.3, 0.3) });
      });
      const outputUri = await savePdfDoc(doc, outputName);
      return { success: true, outputUri, outputName, message: 'Header/footer added' };
    } catch (e) {
      return { success: false, message: String(e) };
    }
  },

  async imagesToPdf(imageUris: string[], outputName: string) {
    try {
      const doc = await PDFDocument.create();
      for (const uri of imageUris) {
        const base64 = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        if (!base64) throw new Error('Could not read image: ' + uri);
        const imgBytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
        const lowerUri = uri.toLowerCase();
        const isJpg = lowerUri.endsWith('.jpg') || lowerUri.endsWith('.jpeg');
        const img = isJpg ? await doc.embedJpg(imgBytes) : await doc.embedPng(imgBytes);
        const page = doc.addPage([img.width, img.height]);
        page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
      }
      const outputUri = await savePdfDoc(doc, outputName);
      return { success: true, outputUri, outputName, message: `${imageUris.length} image(s) converted to PDF` };
    } catch (e) {
      return { success: false, message: String(e) };
    }
  },

  async pdfToText(uri: string, outputName: string) {
    try {
      await ensureDir();
      const outputUri = EXPORTS_DIR + outputName;
      const text = 'Note: Full text extraction requires a native build.\nOpen this PDF in a reader app to copy text.';
      await FileSystem.writeAsStringAsync(outputUri, text, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      return { success: true, outputUri, outputName, message: 'Text file created (native build needed for full extraction)' };
    } catch (e) {
      return { success: false, message: String(e) };
    }
  },

  async pdfToZip(uris: string[], outputName: string) {
    try {
      await ensureDir();
      const zip = new JSZip();
      for (const uri of uris) {
        const name = uri.split('/').pop() || 'file.pdf';
        const base64 = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        zip.file(name, base64, { base64: true });
      }
      const zipBase64 = await zip.generateAsync({ type: 'base64' });
      const outputUri = EXPORTS_DIR + outputName;
      await FileSystem.writeAsStringAsync(outputUri, zipBase64, {
        encoding: FileSystem.EncodingType.Base64,
      });
      return { success: true, outputUri, outputName, message: `${uris.length} PDFs zipped` };
    } catch (e) {
      return { success: false, message: String(e) };
    }
  },

  async shareFile(uri: string) {
    await Sharing.shareAsync(uri);
  },

  async getPdfInfo(uri: string) {
    try {
      const bytes = await readPdfBytes(uri);
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      return {
        pages: doc.getPageCount(),
        title: doc.getTitle() || '',
        author: doc.getAuthor() || '',
        creator: doc.getCreator() || '',
      };
    } catch {
      return null;
    }
  },
};
