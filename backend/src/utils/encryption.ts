import CryptoJS from 'crypto-js';
import { githubConfig } from '../config/github.config.js';

/**
 * 加密GitHub Token
 */
export function encryptToken(token: string): string {
  return CryptoJS.AES.encrypt(token, githubConfig.encryptionKey).toString();
}

/**
 * 解密GitHub Token
 */
export function decryptToken(encryptedToken: string): string {
  const bytes = CryptoJS.AES.decrypt(encryptedToken, githubConfig.encryptionKey);
  return bytes.toString(CryptoJS.enc.Utf8);
}
