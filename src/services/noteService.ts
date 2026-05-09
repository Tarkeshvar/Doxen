import * as FileSystem from 'expo-file-system/legacy';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Note } from '../types';

const EXPORTS_DIR = FileSystem.documentDirectory + 'doxen/exports/';

async function ensureDir() {
  const info = await FileSystem.getInfoAsync(EXPORTS_DIR);
  if (!info.exists) await FileSystem.makeDirectoryAsync(EXPORTS_DIR, { intermediates: true });
}

function sanitize(name: string) {
  return name.replace(/[^a-zA-Z0-9\-_ ]/g, '').trim() || 'untitled';
}

export function countWords(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

export async function exportNoteAsTxt(note: Note): Promise<string> {
  await ensureDir();
  const filename = `${sanitize(note.title || 'note')}_${note.id.slice(0, 6)}.txt`;
  const uri = EXPORTS_DIR + filename;
  const text = `${note.title || 'Untitled'}\n${'='.repeat(40)}\n\n${note.content}\n\n---\nCreated: ${new Date(note.createdAt).toLocaleString()}\nUpdated: ${new Date(note.updatedAt).toLocaleString()}\nWords: ${note.wordCount} | Chars: ${note.charCount}`;
  await FileSystem.writeAsStringAsync(uri, text, { encoding: FileSystem.EncodingType.UTF8 });
  return uri;
}

export async function exportNoteAsPdf(note: Note): Promise<string> {
  await ensureDir();
  const filename = `${sanitize(note.title || 'note')}_${note.id.slice(0, 6)}.pdf`;
  const outputUri = EXPORTS_DIR + filename;
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
  <style>body{font-family:Georgia,serif;max-width:600px;margin:40px auto;color:#1A1A1A;line-height:1.7}
  h1{font-size:24px;border-bottom:2px solid #1A1A1A;padding-bottom:10px}
  pre{white-space:pre-wrap;font-family:inherit;font-size:16px}
  .meta{font-size:12px;color:#888;margin-top:30px;border-top:1px solid #ddd;padding-top:10px}
  </style></head><body>
  <h1>${(note.title || 'Untitled').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</h1>
  <pre>${note.content.replace(/</g,'&lt;').replace(/>/g,'&gt;')}</pre>
  <div class="meta">Words: ${note.wordCount} · Chars: ${note.charCount}<br>
  Created: ${new Date(note.createdAt).toLocaleString()}<br>
  Updated: ${new Date(note.updatedAt).toLocaleString()}</div>
  </body></html>`;
  const { uri: printUri } = await Print.printToFileAsync({ html });
  await FileSystem.copyAsync({ from: printUri, to: outputUri });
  return outputUri;
}

export async function exportNoteAsHtml(note: Note): Promise<string> {
  await ensureDir();
  const filename = `${sanitize(note.title || 'note')}_${note.id.slice(0, 6)}.html`;
  const uri = EXPORTS_DIR + filename;
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">
  <title>${(note.title||'Untitled').replace(/</g,'&lt;')}</title>
  <style>body{font-family:Georgia,serif;max-width:640px;margin:40px auto;padding:0 20px;color:#1A1A1A;background:#F5F0E8}
  h1{font-size:26px}pre{white-space:pre-wrap;font-family:inherit;font-size:16px;line-height:1.7}
  .meta{color:#888;font-size:13px;border-top:1px solid #ddd;padding-top:10px;margin-top:30px}</style>
  </head><body>
  <h1>${(note.title||'Untitled').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</h1>
  <pre>${note.content.replace(/</g,'&lt;').replace(/>/g,'&gt;')}</pre>
  <div class="meta">Words: ${note.wordCount} · Updated: ${new Date(note.updatedAt).toLocaleString()}</div>
  </body></html>`;
  await FileSystem.writeAsStringAsync(uri, html, { encoding: FileSystem.EncodingType.UTF8 });
  return uri;
}

export async function exportNoteAsMarkdown(note: Note): Promise<string> {
  await ensureDir();
  const filename = `${sanitize(note.title || 'note')}_${note.id.slice(0, 6)}.md`;
  const uri = EXPORTS_DIR + filename;
  const md = `# ${note.title || 'Untitled'}\n\n${note.content}\n\n---\n*Words: ${note.wordCount} · Updated: ${new Date(note.updatedAt).toLocaleString()}*\n`;
  await FileSystem.writeAsStringAsync(uri, md, { encoding: FileSystem.EncodingType.UTF8 });
  return uri;
}

export async function shareFile(uri: string): Promise<void> {
  await Sharing.shareAsync(uri);
}

// Also export as object for backward compat
export const noteService = {
  exportNoteAsTxt,
  exportNoteAsPdf,
  exportNoteAsHtml,
  exportNoteAsMarkdown,
  shareFile,
  countWords,
};
