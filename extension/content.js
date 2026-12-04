(() => {
  'use strict';

  const { estimatePrice } = globalThis.aliIvaChile;
  const badgeClass = 'ali-iva-chile-estimate';
  const badgeSelector = '.' + badgeClass;
  // The home feed uses short class names for the same price groups used in search.
  const recommendationBlock = '.card-out-wrapper :is(.H5Zp5, ._23lt5)';
  const listingPrice = [
    '[class*="--price-sale--"]', '[class*="--priceSale--"]', '[class*="--salePrice--"]',
    '[class*="_2024-price--minPrice--"]', recommendationBlock + ' > :is(._12hIe, ._3Mpbo)'
  ].join(', ');
  const detailPrice = '[class*="price-default--current--"], [class*="price--current--"]';
  const priceSelector = [listingPrice, detailPrice].join(', ');
  const detailBlock = '[class*="price-default--wrap--"], [class*="price--wrap--"]';
  const listingBlock = [
    '[class*="--price--"]', '[class*="--priceWrap--"]', '[class*="card--itemPrice--"]',
    '[class*="_2024-price--priceContainer--"]', recommendationBlock
  ].join(', ');
  const cardSelector = 'a[href*="/item/"], [data-product-ids][role="link"], [class*="card--item--"], .card-out-wrapper';
  const regionSelector = '[class*="ship-to--menuItem--"]';
  const taxSelector = '[class*="vat-installment--wrap--"], [class*="tax-info"], [class*="taxInfo"]';
  const pageContextSelector = [regionSelector, taxSelector].join(', ');
  const priceScopeSelector = [cardSelector, detailBlock, listingBlock].join(', ');
  const excluded = 'del, s, [hidden], [class*="--price-original--"], [class*="--originalPrice--"], [class*="--coupon"], [class*="--shipping"]';
  const includedTax = /\b(?:iva\s+(?:ya\s+)?(?:está\s+)?incluido|impuestos?\s+incluidos?|(?:incluye|incluido|incl\.)\s+(?:(?:el|los)\s+)?(?:iva|impuestos?)|(?:vat|tax(?:es)?)\s+(?:is\s+)?(?:already\s+)?incl(?:uded)?|incl(?:udes?|uded|\.)\s+(?:vat|tax(?:es)?))\b/i;
  const excludedTax = /\b(?:sin\s+(?:iva|impuestos?)|(?:iva|impuestos?)\s+no\s+incluidos?|no\s+incluye\s+(?:(?:el|los)\s+)?(?:iva|impuestos?)|(?:vat|tax(?:es)?)\s+(?:is\s+)?not\s+included|(?:excl(?:uding|uded|\.)|without)\s+(?:vat|tax(?:es)?))\b/gi;

  const badges = new Map();
  const pending = new Set();
  let scheduled = false;
  let refreshAll = true;

  function readPrice(price) {
    const label = price.getAttribute('aria-label');
    if (label) return label;
    const splitPrice = price.querySelector(':scope > [aria-hidden="true"]');
    if (!splitPrice) return price.textContent;

    // AliExpress includes a complete accessible price before the visual digits.
    const accessible = [...price.children].filter(child => child.getAttribute('aria-hidden') !== 'true');
    return accessible.map(child => child.textContent).join(' ') || price.textContent;
  }

  function taxTextFrom(node) {
    const text = [];
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) text.push(walker.currentNode.data);
    return text.join(' ');
  }

  function hasIncludedTax(source) {
    return includedTax.test(source.replace(excludedTax, ''));
  }

  function updatePrice(price, currency, detailTax) {
    const previous = badges.get(price);
    const isDetail = price.matches(detailPrice);
    const card = price.closest(cardSelector);
    const wrapper = (isDetail ? price.closest(detailBlock)
      : price.closest('[class*="card--itemPrice--"]') ?? price.closest(listingBlock)) ?? price;
    const taxText = isDetail
      ? detailTax + ' ' + taxTextFrom(wrapper)
      : taxTextFrom(card ?? wrapper);
    const estimate = price.isConnected && !price.closest(excluded) && !hasIncludedTax(taxText)
      ? estimatePrice(readPrice(price), currency)
      : null;

    if (!estimate) {
      previous?.remove();
      badges.delete(price);
      return;
    }

    const badge = previous ?? createBadge();
    const caption = estimate + ' con IVA estimado';
    if (badge.textContent !== caption) badge.replaceChildren(caption);
    if (badge !== wrapper.nextElementSibling) wrapper.after(badge);
    badges.set(price, badge);
  }

  function createBadge() {
    const badge = document.createElement('span');
    badge.className = badgeClass;
    badge.title = 'Precio del artículo con 19 % de IVA. El total de AliExpress se confirma al pagar.';
    return badge;
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(processPrices);
  }

  function processPrices() {
    scheduled = false;
    const region = document.querySelector(regionSelector);
    const destination = region?.querySelector('[class*="ship-to--cssFlag--"]');
    const supportedPage = !/\/(?:p\/)?(?:shoppingcart|cart|checkout|orderconfirm(?:ation)?|confirm_order)(?:[./]|$)/i.test(location.pathname)
      && (!destination || destination.classList.contains('CL'));
    const currency = region?.querySelector('b')?.textContent.trim();
    const detailTax = [...document.querySelectorAll(taxSelector)].map(taxTextFrom).join(' ');

    for (const [price, badge] of badges) {
      if (supportedPage && price.isConnected && price.matches(priceSelector)) continue;
      badge.remove();
      badges.delete(price);
    }
    if (!supportedPage) {
      pending.clear();
      refreshAll = false;
      return;
    }

    if (refreshAll) {
      document.querySelectorAll(priceSelector).forEach(price => pending.add(price));
      refreshAll = false;
    }
    let remaining = 35;
    for (const price of pending) {
      pending.delete(price);
      updatePrice(price, currency, detailTax);
      if (--remaining === 0) break;
    }
    if (pending.size) schedule();
  }

  function queue(node) {
    if (!node || node.closest(badgeSelector)) return;
    const price = node.closest(priceSelector);
    if (price) pending.add(price);
    const scope = node.closest(priceScopeSelector);
    if (scope) scope.querySelectorAll(priceSelector).forEach(match => pending.add(match));
    const card = node.closest(cardSelector);
    if (card && card !== scope) card.querySelectorAll(priceSelector).forEach(match => pending.add(match));
    if (node.closest(pageContextSelector)) refreshAll = true;
  }

  const observer = new MutationObserver(records => {
    let changed = false;
    for (const record of records) {
      const node = record.target.nodeType === Node.ELEMENT_NODE ? record.target : record.target.parentElement;
      if (node?.closest(badgeSelector)) continue;
      const changedNodes = [...record.addedNodes, ...record.removedNodes];
      if (changedNodes.length && changedNodes.every(item => item.nodeType === Node.ELEMENT_NODE && item.matches(badgeSelector))) continue;

      changed = true;
      queue(node);
      for (const child of record.addedNodes) {
        if (child.nodeType !== Node.ELEMENT_NODE || child.matches(badgeSelector)) continue;
        queue(child);
        if (child.querySelector(pageContextSelector)) refreshAll = true;
        child.querySelectorAll(priceSelector).forEach(price => pending.add(price));
      }
      for (const child of record.removedNodes) {
        if (child.nodeType === Node.ELEMENT_NODE && (child.matches(pageContextSelector) || child.querySelector(pageContextSelector))) {
          refreshAll = true;
        }
      }
    }
    if (changed) schedule();
  });

  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['aria-label', 'class', 'hidden']
  });
  window.addEventListener('pageshow', () => {
    refreshAll = true;
    schedule();
  });
  schedule();
})();
