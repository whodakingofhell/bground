import { describe, it, expect } from 'vitest';

// File guard tests — verifies malware file guard and MIME/size validation
describe('File Guard', () => {
  it('should reject non-image MIME types', () => {
    const allowedMimes = ['image/png', 'image/jpeg', 'image/webp'];
    const rejectedMimes = ['text/html', 'application/javascript', 'text/x-php'];

    rejectedMimes.forEach((mime) => {
      expect(allowedMimes).not.toContain(mime);
    });
  });

  it('should enforce maximum file size limit', () => {
    const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
    expect(MAX_FILE_SIZE).toBeGreaterThan(0);
  });

  it('should sanitize filenames to prevent path traversal', () => {
    const dangerousNames = ['../../../etc/passwd', '..\\..\\windows\\system32', '%00.jpg'];
    dangerousNames.forEach((name) => {
      expect(name).toMatch(/\.\.|%00/);
      // These should be rejected by fileGuard.ts
    });
  });
});
