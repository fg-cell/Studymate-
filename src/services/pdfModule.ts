import type { ComponentType } from 'react';

export type PdfProps = {
  source: { uri: string };
  style: object;
  onError?: (error: unknown) => void;
  onLoadComplete?: (pages: number) => void;
  enableAntialiasing?: boolean;
  trustAllCerts?: boolean;
  renderActivityIndicator?: () => React.ReactElement;
};

export type PdfLoadResult = { Component: ComponentType<PdfProps> | null; error: string };

export function loadPdfComponent(): PdfLoadResult {
  try {
    // Loaded only in a development/production build (not Expo Go).
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-pdf') as { default?: ComponentType<PdfProps> };
    if (!mod.default) throw new Error('No PDF component');
    return { Component: mod.default, error: '' };
  } catch {
    return { Component: null, error: 'The PDF viewer is not available in this build.' };
  }
}
