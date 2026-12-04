const { test } = require('node:test');
const assert = require('node:assert/strict');
const { estimatePrice } = require('../extension/money.js');

test('suma y redondea el IVA al peso en los formatos CLP', () => {
  assert.equal(estimatePrice('$9.990', 'CLP'), '$11.888');
  assert.equal(estimatePrice('CLP 1 156'), '$1.376');
  assert.equal(estimatePrice('$9.990,00 CLP'), '$11.888');
  assert.equal(estimatePrice('CL$74.300'), '$88.417');
});

test('conserva la precisión de centavos en dólares', () => {
  const usd = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'USD' });
  assert.equal(estimatePrice('US$19.95'), usd.format(23.74));
  assert.equal(estimatePrice('USD 1.234,50'), usd.format(1469.06));
  assert.equal(estimatePrice('$0.05', 'USD'), usd.format(0.06));
});

test('mantiene rangos y ofertas desde un valor mínimo', () => {
  assert.equal(estimatePrice('desde $2.990', 'CLP'), 'Desde $3.558');
  assert.equal(estimatePrice('$1.000 – 2.000 CLP'), '$1.190 – $2.380');
  assert.equal(estimatePrice('$5.000 a $7.990', 'CLP'), '$5.950 – $9.508');
});

test('omite divisas ambiguas, descuentos, cuotas y texto que no es un precio', () => {
  for (const text of ['$1.990', '€8,95', '-$500', '$300 x 12 meses', '$500 cupón', 'CLP 0', '$7 – $3 USD', 'US$20 CLP', '19%']) {
    assert.equal(estimatePrice(text), null, text);
  }
  assert.equal(estimatePrice('$1.990', 'MXN'), null);
  assert.equal(estimatePrice('$9.99', 'CLP'), null);
});
