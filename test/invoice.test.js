'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const reports = require('../lib/reports');

const order1004 = {
  id: 1004,
  date: '30/01/2022',
  customer: 'Kalyani Foods (Wholesale)',
  paymentMode: 'khata',
  status: 'completed',
  items: [
    {
      id: 5,
      sku: 'OIL-002',
      name: 'Cold-Pressed Groundnut Oil 5L',
      hsn: '1508',
      price: 1120,
      qty: 2
    }
  ],
  coupon: 'SAVE10',
  subtotal: 2240,
  discount: 150,
  tax: 104.5,
  total: 2194.5
};

test('invoice uses the billed HSN rate and capped coupon for order 1004', () => {
  const figures = invoice.computeInvoiceFigures(order1004);

  assert.deepEqual(
    {
      subtotal: figures.subtotal,
      discount: figures.discount,
      tax: figures.tax,
      cgst: figures.cgst,
      sgst: figures.sgst,
      total: figures.total
    },
    {
      subtotal: order1004.subtotal,
      discount: order1004.discount,
      tax: order1004.tax,
      cgst: 52.25,
      sgst: 52.25,
      total: order1004.total
    }
  );
  assert.deepEqual(
    figures.rows.map(({ gstPercent, lineTax }) => ({ gstPercent, lineTax })),
    [{ gstPercent: 5, lineTax: 104.5 }]
  );

  const html = invoice.render(order1004);
  assert.match(html, /5%/);
  assert.match(html, /104\.50/);
  assert.match(html, /150\.00/);
  assert.match(html, /2194\.50/);
  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);
});

test('GST reconciliation matches the in-memory billed order', () => {
  const result = reports.getGstReconciliation({ orders: [order1004] });

  assert.equal(result.totalChecked, 1);
  assert.equal(result.mismatchCount, 0);
  assert.equal(result.totalDelta, 0);
  assert.equal(result.rows[0].invoiceTax, order1004.tax);
  assert.equal(result.rows[0].invoiceTotal, order1004.total);
});
