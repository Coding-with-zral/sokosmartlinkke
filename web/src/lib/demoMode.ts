// Unauthenticated editing exists only for a deliberately started, private local lab.
export const localDemoWrites = process.env.NODE_ENV === 'development'
  && process.env.NEXT_PUBLIC_ENABLE_LOCAL_DEMO_WRITES === 'true';

export function allowLocalDemoWrites(hostname: string): boolean {
  return localDemoWrites && ['localhost', '127.0.0.1', '[::1]'].includes(hostname);
}
