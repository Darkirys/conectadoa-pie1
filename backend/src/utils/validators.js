'use strict';

const { AppError } = require('../middleware/errorHandler');

function exigir(obj, campos) {
  const faltando = campos.filter((c) => {
    const v = obj[c];
    return v === undefined || v === null || String(v).trim() === '';
  });
  if (faltando.length) {
    throw new AppError(400, `Campos obrigatórios ausentes: ${faltando.join(', ')}.`);
  }
}

function emailValido(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());
}

/** Valida e normaliza CPF (apenas formato/dígitos verificadores). */
function cpfValido(cpf) {
  const s = String(cpf).replace(/\D/g, '');
  if (s.length !== 11 || /^(\d)\1{10}$/.test(s)) return false;
  let soma = 0;
  for (let i = 0; i < 9; i++) soma += Number(s[i]) * (10 - i);
  let d1 = (soma * 10) % 11;
  if (d1 === 10) d1 = 0;
  if (d1 !== Number(s[9])) return false;
  soma = 0;
  for (let i = 0; i < 10; i++) soma += Number(s[i]) * (11 - i);
  let d2 = (soma * 10) % 11;
  if (d2 === 10) d2 = 0;
  return d2 === Number(s[10]);
}

function soDigitos(s) {
  return String(s || '').replace(/\D/g, '');
}

module.exports = { exigir, emailValido, cpfValido, soDigitos };
