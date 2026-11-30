/** Password rules for sign-up, changing and resetting. Better Auth's own floor is 8, ceiling 128. */
export const MIN_PASSWORD = 10;
export const MAX_PASSWORD = 128;

export function passwordProblem(password: string): string | null {
  if (password.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters for your password.`;
  if (password.length > MAX_PASSWORD) return `Keep your password under ${MAX_PASSWORD} characters.`;
  return null;
}
