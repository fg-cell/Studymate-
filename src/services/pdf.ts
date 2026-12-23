import * as Print from 'expo-print';
import { Platform } from 'react-native';

import type { StudyFile } from '@/types';
import { pdfDisplayName } from '@/utils/format';

import { readStoredBytes } from './fileStorage';
import { addFileFromBytes } from './library';

/** Builds a printable HTML document with one page per scan image. */
export function buildScanHtml(imageDataUris: string[]): string {
  const pages = imageDataUris
    .map((uri) => `<section class="page"><img src="${uri}" alt="Scanned page" /></section>`)
    .join('');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @page { size: A4; margin: 0; }
  html, body { margin: 0; padding: 0; background: #ffffff; }
  .page {
    width: 100%;
    height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    page-break-after: always;
    background: #ffffff;
  }
  .page:last-child { page-break-after: auto; }
  img { max-width: 100%; max-height: 100%; object-fit: contain; }
</style>
</head>
<body>${pages}</body>
</html>`;
}

export async function buildScanPdfBytes(imageDataUris: string[]): Promise<Uint8Array> {
  if (imageDataUris.length === 0) throw new Error('Add at least one page first.');
  if (Platform.OS === 'web') {
    throw new Error('PDF creation is available in the Android and iOS app.');
  }
  const html = buildScanHtml(imageDataUris);
  const { uri } = await Print.printToFileAsync({ html });
  return readStoredBytes(uri);
}

/** Builds a multi-page PDF from scan page data URIs and saves it to the library. */
export async function saveScanAsPdf(uid: string | null, imageDataUris: string[]): Promise<StudyFile> {
  const bytes = await buildScanPdfBytes(imageDataUris);
  return addFileFromBytes(uid, {
    name: pdfDisplayName(),
    mimeType: 'application/pdf',
    source: 'scan',
    bytes,
    pageCount: imageDataUris.length,
  });
}
