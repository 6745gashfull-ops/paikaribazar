'use client';

import { motion } from 'motion/react';
import { SPRING_SNAPPY } from './MotionPrimitives';
import { normalizeVariantName, toBanglaDigits } from '@/lib/commerce';

export function ProductVariantSelector({
  variants = [],
  selectedVariant = '',
  onSelect,
  cartItemsForProduct = [],
  error = '',
  idPrefix = 'variant',
}) {
  if (!Array.isArray(variants) || variants.length === 0) return null;

  const qtyByVariant = new Map();
  for (const item of cartItemsForProduct) {
    const key = normalizeVariantName(item?.variant_name).toLowerCase();
    if (key) {
      qtyByVariant.set(key, (qtyByVariant.get(key) || 0) + (Number(item?.quantity) || 0));
    }
  }

  const cleanSelected = normalizeVariantName(selectedVariant).toLowerCase();

  return (
    <div className={`product-variant-block ${error ? 'has-error' : ''}`}>
      <div className="product-variant-header">
        <span id={`${idPrefix}-label`} className="product-variant-label">
          কালার নির্বাচন করুন
        </span>
        {selectedVariant && (
          <span className="product-variant-selected">
            নির্বাচিত: <strong>{selectedVariant}</strong>
          </span>
        )}
      </div>

      <div
        id={`${idPrefix}-group`}
        className="product-variant-grid"
        role="radiogroup"
        aria-labelledby={`${idPrefix}-label`}
      >
        {variants.map((variant) => {
          const vName = normalizeVariantName(variant?.name);
          const vKey = vName.toLowerCase();
          const isSelected = Boolean(cleanSelected) && cleanSelected === vKey;
          const inCartQty = qtyByVariant.get(vKey) || 0;
          return (
            <motion.button
              key={vKey}
              type="button"
              role="radio"
              aria-checked={isSelected}
              className={`product-variant-swatch ${isSelected ? 'is-selected' : ''} ${
                inCartQty > 0 ? 'has-qty' : ''
              }`}
              whileTap={{ scale: 0.94 }}
              transition={SPRING_SNAPPY}
              onClick={() => onSelect(vName)}
              title={vName}
            >
              <span className="product-variant-thumb-wrap">
                <img
                  src={variant.image_url}
                  alt={vName}
                  className="product-variant-thumb"
                  loading="lazy"
                  decoding="async"
                />
              </span>
              <span className="product-variant-name">{vName}</span>
              {inCartQty > 0 && (
                <span
                  className="product-variant-badge tabular"
                  aria-label={`কার্টে ${toBanglaDigits(inCartQty)}টি`}
                >
                  {toBanglaDigits(inCartQty)}
                </span>
              )}
            </motion.button>
          );
        })}
      </div>

      {error && (
        <p className="product-variant-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
