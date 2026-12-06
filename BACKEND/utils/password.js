const bcrypt = require('bcryptjs');

const PASSWORD_ROUNDS = 12;

function isPasswordValid(password) {
  return typeof password === 'string'
    && password.length >= 10
    && Buffer.byteLength(password, 'utf8') <= 72
    && /[A-Za-z]/.test(password)
    && /\d/.test(password);
}

function hashPassword(password) {
  return bcrypt.hash(password, PASSWORD_ROUNDS);
}

module.exports = { hashPassword, isPasswordValid };
