'use client';

import Link from 'next/link';
import { Minus, Plus, ShoppingCart } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCart } from './CartContext';
import { SPRING_SNAPPY } from './MotionPrimitives';
import { normalizeSizeValue, parseProductSizes, toBanglaDigits } from '@/lib/commerce';

export function ProductCartControl({
  product,
  href = '',
  selectedSize = null,
  onMissingSize = null,
  addLabel = 'অর্ডার করুন',
  mobileAddLabel = 'অর্ডার করুন',
}) {
  const { items, addItem, setQuantity } = useCart();
  const maxStock = Math.max(0, Number(product?.stock) || 0);
  const outOfStock = maxStock === 0;
  const availableSizes = parseProductSizes(product?.sizes);
  const hasSizes = availableSizes.length > 0;
  const cleanSelectedSize = hasSizes ? normalizeSizeValue(selectedSize) : null;

  const totalQtyForProduct = items.reduce(
    (sum, i) =>
      Number(i.id) === Number(product?.id) ? sum + (Number(i.quantity) || 0) : sum,
    0
  );

  const cartItem = hasSizes
    ? cleanSelectedSize !== null
      ? items.find(
          (i) =>
            Number(i.id) === Number(product?.id) &&
            normalizeSizeValue(i.size) === cleanSelectedSize
        )
      : null
    : items.find((i) => Number(i.id) === Number(product?.id));
  const qty = cartItem ? Number(cartItem.quantity) || 0 : 0;

  if (outOfStock) {
    return (
      <button type="button" className="btn product-add-btn is-out-of-stock" disabled>
        <ShoppingCart size={15} aria-hidden="true" />
        <span>স্টক শেষ</span>
      </button>
    );
  }

  const sameLabel = addLabel === mobileAddLabel;

  // Card mode: navigate straight to the product details page.
  if (href) {
    return (
      <Link href={href} className="btn product-add-btn">
        <ShoppingCart size={15} aria-hidden="true" />
        {sameLabel ? (
          <span>{addLabel}</span>
        ) : (
          <>
            <span className="label-desktop">{addLabel}</span>
            <span className="label-mobile">{mobileAddLabel}</span>
          </>
        )}
      </Link>
    );
  }

  function handleAddClick() {
    if (hasSizes && (cleanSelectedSize === null || !availableSizes.includes(cleanSelectedSize))) {
      if (typeof onMissingSize === 'function') onMissingSize();
      return;
    }
    addItem(product, 1, false, hasSizes ? cleanSelectedSize : undefined);
  }

  const reachedMaxStock = totalQtyForProduct >= maxStock;

  return (
    <AnimatePresence mode="wait" initial={false}>
      {qty > 0 ? (
        <motion.div
          key={`stepper-${cleanSelectedSize ?? 'std'}`}
          className="card-qty-stepper"
          role="group"
          aria-label={`${product.name}${cleanSelectedSize ? ` (সাইজ ${cleanSelectedSize})` : ''} এর কার্ট পরিমাণ`}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={SPRING_SNAPPY}
        >
          <motion.button
            type="button"
            className="card-qty-btn"
            whileTap={{ scale: 0.88 }}
            onClick={() =>
              setQuantity(
                product.id,
                qty - 1,
                hasSizes ? cleanSelectedSize : undefined,
                cartItem?.lineKey || ''
              )
            }
            aria-label={`${product.name} এর পরিমাণ কমান`}
          >
            <Minus size={15} aria-hidden="true" />
          </motion.button>
          <motion.span
            key={qty}
            className="card-qty-value tabular"
            initial={{ scale: 1.2, y: -1 }}
            animate={{ scale: 1, y: 0 }}
            transition={SPRING_SNAPPY}
          >
            {toBanglaDigits(qty)}
          </motion.span>
          <motion.button
            type="button"
            className="card-qty-btn"
            whileTap={{ scale: 0.88 }}
            disabled={reachedMaxStock}
            onClick={() =>
              setQuantity(
                product.id,
                qty + 1,
                hasSizes ? cleanSelectedSize : undefined,
                cartItem?.lineKey || ''
              )
            }
            aria-label={`${product.name} এর পরিমাণ বাড়ান`}
          >
            <Plus size={15} aria-hidden="true" />
          </motion.button>
        </motion.div>
      ) : (
        <motion.button
          key={`add-${cleanSelectedSize ?? 'std'}`}
          type="button"
          className="btn product-add-btn"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          whileTap={{ scale: 0.96 }}
          transition={SPRING_SNAPPY}
          onClick={handleAddClick}
        >
          <ShoppingCart size={15} aria-hidden="true" />
          {sameLabel ? (
            <span>{addLabel}</span>
          ) : (
            <>
              <span className="label-desktop">{addLabel}</span>
              <span className="label-mobile">{mobileAddLabel}</span>
            </>
          )}
        </motion.button>
      )}
    </AnimatePresence>
  );
}
