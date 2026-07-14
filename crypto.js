/**
 * Fortress Cryptographic Utilities
 * Uses Web Crypto API for secure client-side cryptography.
 */

// Helper: Convert ArrayBuffer to Base64 string
function bufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

// Helper: Convert Base64 string to ArrayBuffer
function base64ToBuffer(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
}

// Helper: Convert string to UTF-8 ArrayBuffer
function stringToBuffer(str) {
    return new TextEncoder().encode(str);
}

// Helper: Convert ArrayBuffer to UTF-8 string
function bufferToString(buffer) {
    return new TextDecoder().decode(buffer);
}

/**
 * Derives an AES-GCM CryptoKey from a master password and salt using PBKDF2.
 */
async function deriveKey(password, saltBuffer, iterations = 100000) {
    const passwordBuffer = stringToBuffer(password);
    
    // Import raw password bytes as a key for PBKDF2 derivation
    const baseKey = await window.crypto.subtle.importKey(
        'raw',
        passwordBuffer,
        'PBKDF2',
        false,
        ['deriveKey']
    );

    // Derive the final AES-GCM 256-bit key
    return window.crypto.subtle.deriveKey(
        {
            name: 'PBKDF2',
            salt: saltBuffer,
            iterations: iterations,
            hash: 'SHA-256'
        },
        baseKey,
        {
            name: 'AES-GCM',
            length: 256
        },
        false, // Not extractable
        ['encrypt', 'decrypt']
    );
}

/**
 * Encrypts data string using AES-GCM with a master password and salt.
 * Returns object with ciphertext and iv in base64.
 */
async function encryptData(plainText, password, saltBase64) {
    try {
        const saltBuffer = base64ToBuffer(saltBase64);
        const key = await deriveKey(password, saltBuffer);
        
        // Generate a 12-byte initialization vector (IV)
        const iv = window.crypto.getRandomValues(new Uint8Array(12));
        const dataBuffer = stringToBuffer(plainText);
        
        const cipherBuffer = await window.crypto.subtle.encrypt(
            {
                name: 'AES-GCM',
                iv: iv
            },
            key,
            dataBuffer
        );
        
        return {
            cipherText: bufferToBase64(cipherBuffer),
            iv: bufferToBase64(iv)
        };
    } catch (e) {
        console.error('Encryption failed:', e);
        throw new Error('Encryption failed');
    }
}

/**
 * Decrypts data using AES-GCM with a master password and salt.
 * Returns plainText string.
 */
async function decryptData(cipherTextBase64, ivBase64, password, saltBase64) {
    try {
        const saltBuffer = base64ToBuffer(saltBase64);
        const key = await deriveKey(password, saltBuffer);
        const iv = new Uint8Array(base64ToBuffer(ivBase64));
        const cipherBuffer = base64ToBuffer(cipherTextBase64);
        
        const decryptedBuffer = await window.crypto.subtle.decrypt(
            {
                name: 'AES-GCM',
                iv: iv
            },
            key,
            cipherBuffer
        );
        
        return bufferToString(decryptedBuffer);
    } catch (e) {
        console.error('Decryption failed:', e);
        throw new Error('Decryption failed: Incorrect master password or corrupted data');
    }
}

/**
 * Generates a cryptographically secure random salt (16 bytes) in Base64.
 */
function generateSalt() {
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    return bufferToBase64(salt);
}

/**
 * Generates a cryptographically secure password with custom options.
 */
function generateSecurePassword(length = 16, options = { uppercase: true, lowercase: true, numbers: true, symbols: true }) {
    const charSets = {
        uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
        lowercase: 'abcdefghijklmnopqrstuvwxyz',
        numbers: '0123456789',
        symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?'
    };
    
    let allowedChars = '';
    let password = [];
    
    // Ensure at least one character from each active option is included
    if (options.uppercase) {
        allowedChars += charSets.uppercase;
        password.push(getRandomChar(charSets.uppercase));
    }
    if (options.lowercase) {
        allowedChars += charSets.lowercase;
        password.push(getRandomChar(charSets.lowercase));
    }
    if (options.numbers) {
        allowedChars += charSets.numbers;
        password.push(getRandomChar(charSets.numbers));
    }
    if (options.symbols) {
        allowedChars += charSets.symbols;
        password.push(getRandomChar(charSets.symbols));
    }
    
    if (allowedChars.length === 0) {
        allowedChars = charSets.lowercase; // Fallback
    }
    
    // Fill the rest of the password length
    const remainingLength = length - password.length;
    for (let i = 0; i < remainingLength; i++) {
        password.push(getRandomChar(allowedChars));
    }
    
    // Shuffle the password characters using Fisher-Yates
    for (let i = password.length - 1; i > 0; i--) {
        const j = getRandomInt(0, i + 1);
        const temp = password[i];
        password[i] = password[j];
        password[j] = temp;
    }
    
    return password.join('');
}

// Secure helper to select a random character from a set
function getRandomChar(set) {
    const randomArray = new Uint32Array(1);
    window.crypto.getRandomValues(randomArray);
    const index = randomArray[0] % set.length;
    return set[index];
}

// Secure helper to select a random integer in range [min, max)
function getRandomInt(min, max) {
    const range = max - min;
    const randomArray = new Uint32Array(1);
    window.crypto.getRandomValues(randomArray);
    return min + (randomArray[0] % range);
}
