import { describe, expect, it } from 'vitest';
import { assetSchema, createProjectSchema, updateProjectSchema } from './schemas';

describe('v1 API schemas', () => {
  it('rejects unknown project fields', () => expect(() => createProjectSchema.parse({ draftVersion: 1, userId: 'forged' })).toThrow());
  it('rejects data URLs as persisted asset paths', () => expect(() => updateProjectSchema.parse({ updatedAt: new Date().toISOString(), originalPath: 'data:image/png;base64,a' })).toThrow());
  it('enforces upload limits', () => expect(() => assetSchema.parse({ kind: 'original', contentType: 'image/png', sizeBytes: 10 * 1024 * 1024 + 1, width: 10, height: 10, checksum: 'a'.repeat(64) })).toThrow());
});
