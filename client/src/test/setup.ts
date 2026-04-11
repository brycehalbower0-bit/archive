import "@testing-library/jest-dom";

// jsdom does not implement window.matchMedia. Stub it so components that call
// prefersReducedMotion() or similar don't throw uncaught exceptions.
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});
