import CryptoJS from 'crypto-js';

export interface EncryptionResult {
  ciphertext: string;
  iv: string;
  cekEncrypted: string;
}

export interface DecryptionParams {
  ciphertext: string;
  iv: string;
  cekEncrypted: string;
}

// Key derivation settings
const PBKDF2_ITERATIONS = 100000;
const KEY_SIZE = 256 / 32; // 256 bits = 32 bytes = 8 words in CryptoJS

let masterKey: CryptoJS.lib.WordArray | null = null;
let isKeyDerived = false;

// Generate a master key from passphrase
export function deriveMasterKey(passphrase: string, salt: string = 'vartycret-salt'): void {
  masterKey = CryptoJS.PBKDF2(passphrase, salt, {
    keySize: KEY_SIZE,
    iterations: PBKDF2_ITERATIONS
  });
  isKeyDerived = true;
  
  // Store key in localStorage for persistence
  storeKeyLocally(masterKey.toString());
}

// Generate or retrieve master key from local storage
export async function initializeMasterKey(passphrase?: string): Promise<boolean> {
  if (passphrase) {
    deriveMasterKey(passphrase);
    return true;
  }
  
  // Try to retrieve from local storage
  const storedKey = await getStoredKey();
  if (storedKey) {
    masterKey = CryptoJS.enc.Hex.parse(storedKey);
    isKeyDerived = true;
    return true;
  }
  
  return false;
}

// Check if master key is available
export function isMasterKeyAvailable(): boolean {
  return isKeyDerived && masterKey !== null;
}

// Generate a random Content Encryption Key (CEK)
function generateCEK(): CryptoJS.lib.WordArray {
  return CryptoJS.lib.WordArray.random(256 / 8); // 256 bits
}

// Generate a random IV
function generateIV(): CryptoJS.lib.WordArray {
  return CryptoJS.lib.WordArray.random(128 / 8); // 128 bits for AES
}

// Encrypt content using AES-CBC (browser compatible)
export function encryptContent(plaintext: string): EncryptionResult {
  if (!isMasterKeyAvailable()) {
    throw new Error('Master key not available. Please initialize encryption first.');
  }

  // Generate CEK and IV
  const cek = generateCEK();
  const iv = generateIV();

  // Encrypt content with CEK
  const encrypted = CryptoJS.AES.encrypt(plaintext, cek, {
    iv: iv,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7
  });

  // Encrypt CEK with master key
  const cekIv = generateIV();
  const encryptedCEK = CryptoJS.AES.encrypt(cek.toString(), masterKey!, {
    iv: cekIv,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7
  });

  return {
    ciphertext: encrypted.toString(),
    iv: iv.toString(),
    cekEncrypted: cekIv.toString() + ':' + encryptedCEK.toString()
  };
}

// Decrypt content
export function decryptContent(params: DecryptionParams): string {
  if (!isMasterKeyAvailable()) {
    throw new Error('Master key not available. Please initialize encryption first.');
  }

  try {
    // Split CEK encryption data
    const [cekIvStr, encryptedCEKStr] = params.cekEncrypted.split(':');
    const cekIv = CryptoJS.enc.Hex.parse(cekIvStr);

    // Decrypt CEK with master key
    const decryptedCEK = CryptoJS.AES.decrypt(encryptedCEKStr, masterKey!, {
      iv: cekIv,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7
    });

    const cek = CryptoJS.enc.Hex.parse(decryptedCEK.toString(CryptoJS.enc.Utf8));
    const iv = CryptoJS.enc.Hex.parse(params.iv);

    // Decrypt content with CEK
    const decrypted = CryptoJS.AES.decrypt(params.ciphertext, cek, {
      iv: iv,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7
    });

    return decrypted.toString(CryptoJS.enc.Utf8);
  } catch (error) {
    throw new Error('Failed to decrypt content. Invalid key or corrupted data.');
  }
}

// Simple encrypt for folder names (using master key directly)
export function encryptFolderName(name: string): string {
  if (!isMasterKeyAvailable()) {
    throw new Error('Master key not available. Please initialize encryption first.');
  }

  const iv = generateIV();
  const encrypted = CryptoJS.AES.encrypt(name, masterKey!, {
    iv: iv,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7
  });

  return iv.toString() + ':' + encrypted.toString();
}

// Simple decrypt for folder names
export function decryptFolderName(encryptedName: string): string {
  if (!isMasterKeyAvailable()) {
    throw new Error('Master key not available. Please initialize encryption first.');
  }

  try {
    const [ivStr, ciphertext] = encryptedName.split(':');
    const iv = CryptoJS.enc.Hex.parse(ivStr);

    const decrypted = CryptoJS.AES.decrypt(ciphertext, masterKey!, {
      iv: iv,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7
    });

    return decrypted.toString(CryptoJS.enc.Utf8);
  } catch (error) {
    throw new Error('Failed to decrypt folder name.');
  }
}

// Store key in localStorage
function storeKeyLocally(keyHex: string): void {
  try {
    localStorage.setItem('vartycret_key', keyHex);
  } catch (error) {
    console.warn('Failed to store encryption key locally:', error);
  }
}

// Retrieve key from localStorage
async function getStoredKey(): Promise<string | null> {
  try {
    return localStorage.getItem('vartycret_key');
  } catch (error) {
    console.warn('Failed to retrieve stored encryption key:', error);
    return null;
  }
}

// Clear stored key
export function clearStoredKey(): void {
  try {
    localStorage.removeItem('vartycret_key');
    masterKey = null;
    isKeyDerived = false;
  } catch (error) {
    console.warn('Failed to clear stored encryption key:', error);
  }
}

// Export encrypted backup
export function exportEncryptedBackup(data: any): string {
  const jsonString = JSON.stringify(data);
  const encrypted = encryptContent(jsonString);
  return JSON.stringify({
    version: '1.0',
    encrypted: encrypted,
    exportedAt: new Date().toISOString()
  });
}

// Import encrypted backup
export function importEncryptedBackup(backupString: string): any {
  try {
    const backup = JSON.parse(backupString);
    if (backup.version !== '1.0' || !backup.encrypted) {
      throw new Error('Invalid backup format');
    }
    
    const decrypted = decryptContent(backup.encrypted);
    return JSON.parse(decrypted);
  } catch (error) {
    throw new Error('Failed to import backup: ' + (error as Error).message);
  }
}
