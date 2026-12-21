/**
 * The R3 build-time flag. The whole assistant sits behind it, off by default;
 * only the exact string `'true'` enables it (decision 26). The server flag
 * (`ASSISTANT_ENABLED`) arrives with the first server route in R4.
 *
 * The parameter exists so a test can state both directions without touching
 * `import.meta.env`; the shell calls it with the live env.
 */
export function assistantEnabled(
  env: { readonly VITE_ASSISTANT?: string } = import.meta.env,
): boolean {
  return env.VITE_ASSISTANT === 'true';
}
