import { describe, it, expect, vi } from 'vitest';
import { generatePublicKey, formatDate, isValidEmail } from '../src/app/utils';

describe('Utilities', () => {
  describe('generatePublicKey', () => {
    it('should generate a string of 16 characters', () => {
      const key = generatePublicKey();
      expect(key).toHaveLength(16);
    });

    it('should generate unique keys', () => {
      const key1 = generatePublicKey();
      const key2 = generatePublicKey();
      expect(key1).not.toBe(key2);
    });
  });

  describe('formatDate', () => {
    it('should format date string correctly', () => {
      const date = new Date('2025-10-25');
      const formatted = formatDate(date);
      expect(formatted).toBe('Oct 25, 2025');
    });

    it('should handle date string input', () => {
      const formatted = formatDate('2025-10-25');
      expect(formatted).toBe('Oct 25, 2025');
    });
  });

  describe('isValidEmail', () => {
    it('should validate correct email addresses', () => {
      expect(isValidEmail('test@example.com')).toBe(true);
      expect(isValidEmail('user.name@domain.co.uk')).toBe(true);
    });

    it('should reject invalid email addresses', () => {
      expect(isValidEmail('not-an-email')).toBe(false);
      expect(isValidEmail('@no-username.com')).toBe(false);
      expect(isValidEmail('no-domain@')).toBe(false);
    });
  });
});