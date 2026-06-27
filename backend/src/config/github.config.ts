export const githubConfig = {
  clientId: process.env.GITHUB_CLIENT_ID || '',
  clientSecret: process.env.GITHUB_CLIENT_SECRET || '',
  callbackUrl: process.env.GITHUB_CALLBACK_URL || 'http://localhost:3000/api/github/callback',
  scopes: ['read:user', 'user:email', 'repo'],
  // Token加密密钥
  encryptionKey: process.env.ENCRYPTION_KEY || 'your-secret-encryption-key-change-in-production',
};
