'use client';

import { usePathname } from 'next/navigation';
import { ArrowRight, ShoppingCart } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCart } from './CartContext';
import { formatCurrency, toBanglaDigits } from '@/lib/commerce';
import { SPRING_SNAPPY } from './MotionPrimitives';

export function MobileFloatingCartBar({ settings }) {
  const pathname = usePathname();
  const { hydrated, summary, isDrawerOpen, openDrawer } = useCart();
  const currency = settings?.currency_symbol || '৳';

  const hiddenRoute =
    pathname === '/checkout' ||
    pathname === '/admin' ||
    pathname?.startsWith('/admin/');

  const shouldShow =
    hydrated &&
    !hiddenRoute &&
    !isDrawerOpen &&
    summary.itemCount > 0;

  return (
    <AnimatePresence>
      {shouldShow && (
        <motion.div
          className="mobile-floating-cart no-print"
          initial={{ opacity: 0, y: 28, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.96 }}
          transition={SPRING_SNAPPY}
        >
          <button
            type="button"
            className="mobile-floating-cart-btn"
            onClick={openDrawer}
            aria-label={`কার্ট খুলুন, ${toBanglaDigits(summary.itemCount)}টি পণ্য, মোট ${formatCurrency(summary.subtotal, currency)}`}
          >
            <span className="mobile-floating-cart-left">
              <span className="mobile-floating-cart-icon" aria-hidden="true">
                <ShoppingCart size={18} />
                <span className="mobile-floating-cart-badge tabular">
                  {toBanglaDigits(summary.itemCount)}
                </span>
              </span>
              <span className="mobile-floating-cart-meta">
                <strong className="mobile-floating-cart-count tabular">
                  {toBanglaDigits(summary.itemCount)}টি পণ্য
                </strong>
                <span className="mobile-floating-cart-total tabular">
                  {formatCurrency(summary.subtotal, currency)}
                </span>
              </span>
            </span>

            <span className="mobile-floating-cart-cta">
              <span>কার্ট দেখুন</span>
              <ArrowRight size={15} aria-hidden="true" />
            </span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
