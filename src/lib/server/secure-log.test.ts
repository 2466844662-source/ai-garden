import { describe, expect, it } from 'vitest';
import { sanitize } from './secure-log';

describe('sanitize', () => {
  it('redacts sensitive nested values', () => {
    const output = JSON.stringify(sanitize({ prompt: 'secret prompt', nested: { email: 'a@example.com', status: 'ok' }, imageUrl: 'https://signed.example/x' }));
    expect(output).not.toContain('secret prompt');
    expect(output).not.toContain('a@example.com');
    expect(output).not.toContain('signed.example');
    expect(output).toContain('ok');
  });
});
