import { ConvexReactClient } from 'convex/react';
import { ConvexError } from 'convex/values';

import { convexUrl, isConvexConfigured } from '@/config/env';

let cached: ConvexReactClient | null = null;

/** Shared Convex client. Returns null when EXPO_PUBLIC_CONVEX_URL is not set. */
export function getConvex(): ConvexReactClient | null {
  if (!isConvexConfigured) return null;
  if (!cached) {
    cached = new ConvexReactClient(convexUrl, { unsavedChangesWarning: false });
  }
  return cached;
}

export function requireConvex(): ConvexReactClient {
  const client = getConvex();
  if (!client) {
    throw new Error('Cloud backend is not configured. Add EXPO_PUBLIC_CONVEX_URL to .env.');
  }
  return client;
}

export type BackendError = { code: string; message: string };

/** Reads the error code and message from a ConvexError (or a plain error). */
export function errorInfo(error: unknown): BackendError {
  const isConvexError = error instanceof ConvexError || (error instanceof Error && error.name === 'ConvexError');
  if (isConvexError && typeof error === 'object' && 'data' in error) {
    const data = (error as { data?: unknown }).data;
    if (data && typeof data === 'object') {
      const code = 'code' in data ? String((data as { code?: unknown }).code ?? '') : '';
      const message = 'message' in data ? String((data as { message?: unknown }).message ?? '') : '';
      return { code, message };
    }
    if (typeof data === 'string') return { code: '', message: data };
  }
  if (error && typeof error === 'object' && 'code' in error) {
    const code = String((error as { code?: unknown }).code ?? '').replace(/^functions\//, '');
    const message = 'message' in error ? String((error as { message?: unknown }).message ?? '') : '';
    return { code, message };
  }
  if (error instanceof Error && error.message) return { code: '', message: error.message };
  if (typeof error === 'string' && error) return { code: '', message: error };
  return { code: '', message: '' };
}

export function isNetworkMessage(message: string): boolean {
  return /network|fetch|websocket|connection|timed? ?out/i.test(message);
}
