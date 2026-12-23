const MESSAGES: Record<string, string> = {
  'auth/invalid-email': 'That email address is not valid.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/user-not-found': 'No account uses that email address. Create an account first.',
  'auth/wrong-password': 'The password is not correct.',
  'auth/invalid-credential': 'The email or password is not correct.',
  'auth/email-already-in-use': 'An account already uses that email address. Sign in instead.',
  'auth/weak-password': 'Use at least 8 characters for your password.',
  'auth/too-many-requests': 'Too many attempts. Wait a moment and try again.',
  'auth/network-request-failed': 'Network error. Check your connection and try again.',
  'auth/popup-closed-by-user': 'Google sign-in was closed before it finished.',
  'auth/cancelled-popup-request': 'Google sign-in was cancelled.',
  'auth/operation-not-allowed': 'This sign-in method is not enabled in Firebase Auth.',
  'auth/account-exists-with-different-credential': 'An account already uses that email with another sign-in method.',
};

export function authErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = String((error as { code?: unknown }).code ?? '');
    if (MESSAGES[code]) return MESSAGES[code];
  }
  if (error instanceof Error && error.message) return error.message;
  return 'Sign-in failed. Try again.';
}

export function friendlyFunctionError(error: unknown): string {
  const code =
    error && typeof error === 'object' && 'code' in error ? String((error as { code?: unknown }).code ?? '') : '';
  const serverMessage =
    error && typeof error === 'object' && 'message' in error ? String((error as { message?: unknown }).message) : '';

  if (code.includes('unauthenticated')) return 'Sign in to use AI tools.';
  if (code.includes('permission-denied')) {
    return serverMessage && !/insufficient/i.test(serverMessage)
      ? serverMessage
      : 'StudyMate Plus is required for this feature.';
  }
  if (code.includes('not-found')) return 'The Cloud Function is not deployed yet. Deploy it first.';
  if (code.includes('invalid-argument')) return serverMessage || 'Check your input and try again.';
  if (code.includes('unavailable') || code.includes('internal')) {
    return 'The AI service is not available right now. Try again later.';
  }
  if (code.includes('failed-precondition')) return serverMessage || 'The service is not configured yet.';
  if (error instanceof Error && error.message) return error.message;
  return 'The request failed. Try again.';
}
