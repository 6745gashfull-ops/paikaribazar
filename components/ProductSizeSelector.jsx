'use client';

import { motion } from 'motion/react';
import { SPRING_SNAPPY } from './MotionPrimitives';
import { toBanglaDigits } from '@/lib/commerce';

export function ProductSizeSelector({
  sizes = [],
  selectedSize = null,
  onSelect,
  cartItemsForProduct = [],
  error = '',
  idPrefix = 'size',
}) {
  if (!Array.isArray(sizes) || sizes.length === 0) return null;

  const qtyBySize = new Map();
  for (const item of cartItemsForProduct) {
    if (item?.size != null) {
      qtyBySize.set(Number(item.size), (qtyBySize.get(Number(item.size)) || 0) + (Number(item.quantity) || 0));
    }
  }

  return (
    <div className={`product-size-block ${error ? 'has-error' : ''}`}>
      <div className="product-size-header">
        <span id={`${idPrefix}-label`} className="product-size-label">
          সাইজ নির্বাচন করুন
        </span>
        {selectedSize != null && (
          <span className="product-size-selected tabular">
            নির্বাচিত: <strong>{toBanglaDigits(selectedSize)}</strong>
          </span>
        )}
      </div>

      <div
        className="product-size-grid"
        role="radiogroup"
        aria-labelledby={`${idPrefix}-label`}
      >
        {sizes.map((size) => {
          const isSelected = Number(selectedSize) === Number(size);
          const inCartQty = qtyBySize.get(Number(size)) || 0;
          return (
            <motion.button
              key={size}
              type="button"
              role="radio"
              aria-checked={isSelected}
              className={`product-size-chip tabular ${isSelected ? 'is-selected' : ''} ${
                inCartQty > 0 ? 'has-qty' : ''
              }`}
              whileTap={{ scale: 0.94 }}
              transition={SPRING_SNAPPY}
              onClick={() => onSelect(Number(size))}
            >
              <span>{toBanglaDigits(size)}</span>
              {inCartQty > 0 && (
                <span className="product-size-chip-badge" aria-label={`কার্টে ${toBanglaDigits(inCartQty)}টি`}>
                  {toBanglaDigits(inCartQty)}
                </span>
              )}
            </motion.button>
          );
        })}
      </div>

      {error && (
        <p className="product-size-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
