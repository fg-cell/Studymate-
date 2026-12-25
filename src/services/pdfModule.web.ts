import type { PdfLoadResult } from './pdfModule';

export type { PdfLoadResult, PdfProps } from './pdfModule';

// react-native-pdf is native only. Keep it out of the web bundle.
export function loadPdfComponent(): PdfLoadResult {
  return { Component: null, error: 'PDF viewing is not available on web.' };
}
