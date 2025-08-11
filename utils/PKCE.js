const crypto = require('crypto');

function generateCodeVerifier(length = 64) {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789~.-_';
    let codeVerifier = '';
    for (let i = 0; i < length; i++) {
        codeVerifier += chars[Math.floor(Math.random() * chars.length)];
    }
    return codeVerifier;
}

function generateCodeChallenge(codeVerifier) {
    return crypto.createHash('sha256').update(codeVerifier).digest('base64')
        .replace(/=/g, '')
        .replace(/\+/g, '-')
        .replace(/\//g, '_');
}

module.exports = {
    generateCodeVerifier,
    generateCodeChallenge
};