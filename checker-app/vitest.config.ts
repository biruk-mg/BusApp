import { defineConfig } from 'vitest/config'

// Only the plain-logic tests run here (no phone needed). __DEV__ is a React Native global.
export default defineConfig({
  define: { __DEV__: 'true' },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
})
