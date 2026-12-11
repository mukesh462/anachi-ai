/**
 * Normalizes a phone input into a 10-digit mobile number string.
 * Strips non-digit characters and leading '91' (when 12 digits) or '0' (when 11 digits).
 *
 * @param {string} rawPhone
 * @returns {string}
 */
function normalizePhone(rawPhone) {
  if (typeof rawPhone !== 'string' && typeof rawPhone !== 'number') {
    return '';
  }

  let digits = String(rawPhone).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits;
}

/**
 * Validates whether a normalized phone string is a valid 10-digit mobile number.
 *
 * @param {string} phone
 * @returns {boolean}
 */
function isValidPhone(phone) {
  return /^\d{10}$/.test(phone);
}

/**
 * Normalizes language code to supported values ('en' or 'ta').
 *
 * @param {string} lang
 * @returns {'en' | 'ta'}
 */
function normalizeLang(lang) {
  return lang === 'ta' ? 'ta' : 'en';
}

module.exports = {
  normalizePhone,
  isValidPhone,
  normalizeLang,
};
