/**
 * Security & Cryptography Utilities for QuickApply AI
 * 
 * Provides industry-standard 256-bit AES-GCM authenticated encryption,
 * PBKDF2-HMAC-SHA256 key derivation, and PII protection using the native
 * W3C Web Crypto API (SubtleCrypto).
 */

export interface EncryptedPayload {
  version: '1.0';
  algorithm: 'AES-GCM-256';
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  salt: string; // Base64
  iv: string;   // Base64
  ciphertext: string; // Base64
}

// Convert ArrayBuffer to Base64
function bufferToBase64(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Convert Base64 to Uint8Array
function base64ToBuffer(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Derives a 256-bit AES-GCM key from a user passphrase and cryptographic salt.
 * Uses PBKDF2 with SHA-256 and 100,000 iterations (OWASP recommended).
 */
async function deriveKeyFromPassphrase(
  passphrase: string,
  salt: Uint8Array,
  iterations: number = 100000
): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const passphraseKey = await window.crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return await window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as any,
      iterations,
      hash: 'SHA-256',
    },
    passphraseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypts an object or string using 256-bit AES-GCM with PBKDF2 key derivation.
 * Generates fresh cryptographically random 128-bit salt and 96-bit initialization vector.
 */
export async function encryptData(
  data: any,
  passphrase: string
): Promise<EncryptedPayload> {
  if (!passphrase || passphrase.length < 4) {
    throw new Error('Passphrase must be at least 4 characters long.');
  }

  const textToEncrypt = typeof data === 'string' ? data : JSON.stringify(data);
  const encoder = new TextEncoder();
  const encodedPlaintext = encoder.encode(textToEncrypt);

  // 128-bit salt for PBKDF2
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  // 96-bit IV for AES-GCM
  const iv = window.crypto.getRandomValues(new Uint8Array(12));

  const key = await deriveKeyFromPassphrase(passphrase, salt, 100000);

  const cipherBuffer = await window.crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv,
    },
    key,
    encodedPlaintext
  );

  return {
    version: '1.0',
    algorithm: 'AES-GCM-256',
    kdf: 'PBKDF2-SHA256',
    iterations: 100000,
    salt: bufferToBase64(salt),
    iv: bufferToBase64(iv),
    ciphertext: bufferToBase64(cipherBuffer),
  };
}

/**
 * Decrypts an AES-GCM encrypted payload using the provided passphrase.
 * Fails securely if the passphrase is incorrect or if the ciphertext was tampered with.
 */
export async function decryptData<T = any>(
  payload: EncryptedPayload,
  passphrase: string
): Promise<T> {
  if (!passphrase) {
    throw new Error('Passphrase is required for decryption.');
  }

  const salt = base64ToBuffer(payload.salt);
  const iv = base64ToBuffer(payload.iv);
  const cipherBytes = base64ToBuffer(payload.ciphertext);

  const key = await deriveKeyFromPassphrase(
    passphrase,
    salt,
    payload.iterations || 100000
  );

  try {
    const decryptedBuffer = await window.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv as any,
      },
      key,
      cipherBytes as any
    );

    const decoder = new TextDecoder();
    const plainText = decoder.decode(decryptedBuffer);

    try {
      return JSON.parse(plainText) as T;
    } catch {
      return plainText as unknown as T;
    }
  } catch (error) {
    throw new Error('Decryption failed: Incorrect passphrase or corrupted payload.');
  }
}

/**
 * Sanitizes and masks sensitive PII (emails, phones) for safe logging or display.
 */
export function maskSensitiveValue(value: string, type: 'email' | 'phone' | 'general'): string {
  if (!value) return '';
  if (type === 'email') {
    const parts = value.split('@');
    if (parts.length === 2) {
      const name = parts[0];
      const maskedName = name.length > 2 ? `${name[0]}***${name[name.length - 1]}` : '***';
      return `${maskedName}@${parts[1]}`;
    }
  }
  if (type === 'phone') {
    const digits = value.replace(/\D/g, '');
    if (digits.length >= 4) {
      return `***-***-${digits.slice(-4)}`;
    }
  }
  return value.length > 4 ? `${value.slice(0, 2)}***${value.slice(-2)}` : '***';
}
