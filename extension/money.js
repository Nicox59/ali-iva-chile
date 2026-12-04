(() => {
  'use strict';

  const taxRate = 119;
  const formatters = {
    CLP: new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }),
    USD: new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'USD' })
  };
  const pricePattern = /^(?:(CLP|USD|US\s*\$|CL\s*\$|\$)\s*)?(\d(?:[\d., ]*\d)?)(?:\s*(CLP|USD))?$/i;
  const pesoPattern = /^(?:\d+|\d{1,3}(?:\.\d{3})+|\d{1,3}(?: \d{3})+)(?:,00)?$/;
  const englishDollarPattern = /^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,3}(?: \d{3})+)(?:\.\d{1,2})?$/;
  const spanishDollarPattern = /^(?:\d+|\d{1,3}(?:\.\d{3})+|\d{1,3}(?: \d{3})+)(?:,\d{1,2})?$/;

  function currencyCode(token) {
    const code = token?.toUpperCase().replace(/\s/g, '');
    if (code === 'CLP' || code === 'CL$') return 'CLP';
    if (code === 'USD' || code === 'US$') return 'USD';
    return null;
  }

  function minorUnits(digits, currency) {
    let decimal;
    if (currency === 'CLP' && pesoPattern.test(digits)) {
      decimal = digits.replace(/[. ]/g, '').replace(/,00$/, '');
    } else if (currency === 'USD' && englishDollarPattern.test(digits)) {
      decimal = digits.replace(/[, ]/g, '');
    } else if (currency === 'USD' && spanishDollarPattern.test(digits)) {
      decimal = digits.replace(/[. ]/g, '').replace(',', '.');
    } else {
      return null;
    }

    const [whole, fraction = ''] = decimal.split('.');
    const amount = currency === 'CLP'
      ? Number(whole)
      : Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
    return amount > 0 && Number.isSafeInteger(amount * taxRate) ? amount : null;
  }

  function estimatePrice(source, siteCurrency) {
    const text = source.replace(/\s+/gu, ' ').trim();
    const prefix = /^(?:desde|from)\s+/i.exec(text);
    const pieces = text.slice(prefix?.[0].length ?? 0).split(/\s*[-–—~]\s*|\s+(?:a|to)\s+/i);
    if (pieces.length > 2) return null;

    const matches = pieces.map(piece => pricePattern.exec(piece));
    if (matches.some(match => !match) || !matches.some(match => match[1] || match[3])) return null;

    const stated = new Set(matches.flatMap(match => [currencyCode(match[1]), currencyCode(match[3])]).filter(Boolean));
    if (stated.size > 1) return null;
    const currency = [...stated][0] ?? siteCurrency;
    if (!Object.hasOwn(formatters, currency)) return null;

    const amounts = matches.map(match => minorUnits(match[2], currency));
    if (amounts.includes(null) || (amounts.length === 2 && amounts[0] > amounts[1])) return null;

    const divisor = currency === 'CLP' ? 1 : 100;
    const prices = amounts.map(amount => formatters[currency].format(Math.round(amount * taxRate / 100) / divisor));
    return (prefix ? 'Desde ' : '') + prices.join(' – ');
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { estimatePrice };
  } else {
    globalThis.aliIvaChile = { estimatePrice };
  }
})();
