// A test file marked `@vitest-environment node` has no DOM and skips this setup.
export {};
if (typeof window !== 'undefined') await import('./setup-dom');
