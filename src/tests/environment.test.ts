import { describe, it, expect } from 'vitest';

describe('Test environment', () => {
  it('should provide IndexedDB API', () => {
    expect(typeof indexedDB.open).toBe('function');
  });

  it('should generate UUID', () => {
    const id = crypto.randomUUID();

    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });
});