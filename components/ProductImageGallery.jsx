'use client';

import { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ProductVisual } from './ProductVisual';
import { EASE_EDITORIAL, SPRING_SNAPPY } from './MotionPrimitives';
import { toBanglaDigits } from '@/lib/commerce';

export function ProductImageGallery({
  product,
  slides = [],
  activeIndex = 0,
  onIndexChange,
  onVariantSlideSelect,
}) {
  const thumbStripRef = useRef(null);
  const safeCount = slides.length;
  const clampedIndex = safeCount > 0 ? Math.max(0, Math.min(activeIndex, safeCount - 1)) : 0;
  const activeSlide = safeCount > 0 ? slides[clampedIndex] : null;
  const hasMultiple = safeCount > 1;

  useEffect(() => {
    const strip = thumbStripRef.current;
    if (!strip || !hasMultiple) return;
    const activeThumb = strip.querySelector(`[data-thumb-index="${clampedIndex}"]`);
    if (activeThumb && typeof activeThumb.scrollIntoView === 'function') {
      activeThumb.scrollIntoView({
        behavior: 'smooth',
        inline: 'nearest',
        block: 'nearest',
      });
    }
  }, [clampedIndex, hasMultiple]);

  function goToSlide(nextIdx) {
    if (!hasMultiple) return;
    const wrapped = (nextIdx + safeCount) % safeCount;
    if (typeof onIndexChange === 'function') {
      onIndexChange(wrapped);
    }
    const target = slides[wrapped];
    if (target && !target.isMain && target.variantName && typeof onVariantSlideSelect === 'function') {
      onVariantSlideSelect(target.variantName);
    }
  }

  function handleKeyDown(e) {
    if (!hasMultiple) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goToSlide(clampedIndex - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goToSlide(clampedIndex + 1);
    }
  }

  if (safeCount === 0) {
    return (
      <div className="pdp-gallery-wrap">
        <div className="pdp-media-frame">
          <ProductVisual
            product={product}
            priority
            sizes="(max-width: 1080px) 100vw, 56vw"
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className="pdp-gallery-wrap"
      tabIndex={hasMultiple ? 0 : undefined}
      onKeyDown={handleKeyDown}
      aria-label={`${product?.name || 'পণ্য'} এর ছবির গ্যালারি`}
    >
      <div className="pdp-media-frame pdp-gallery-viewer">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeSlide.id || clampedIndex}
            className="pdp-gallery-slide"
            initial={{ opacity: 0.35, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0.25, scale: 0.99 }}
            transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
          >
            <img
              src={activeSlide.image_url}
              alt={
                activeSlide.isMain
                  ? product?.name || 'পণ্যের ছবি'
                  : `${product?.name || 'পণ্য'} — ${activeSlide.variantName}`
              }
              className="pdp-gallery-img"
              loading={clampedIndex === 0 ? 'eager' : 'lazy'}
              decoding="async"
            />
          </motion.div>
        </AnimatePresence>

        {hasMultiple && (
          <>
            <button
              type="button"
              className="pdp-gallery-nav is-prev"
              onClick={() => goToSlide(clampedIndex - 1)}
              aria-label="আগের ছবি দেখুন"
            >
              <ChevronLeft size={19} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="pdp-gallery-nav is-next"
              onClick={() => goToSlide(clampedIndex + 1)}
              aria-label="পরের ছবি দেখুন"
            >
              <ChevronRight size={19} aria-hidden="true" />
            </button>

            <span className="pdp-gallery-counter tabular" aria-live="polite">
              {toBanglaDigits(clampedIndex + 1)} / {toBanglaDigits(safeCount)}
            </span>

            {!activeSlide.isMain && activeSlide.variantName && (
              <span className="pdp-gallery-variant-tag">
                {activeSlide.variantName}
              </span>
            )}
          </>
        )}
      </div>

      {hasMultiple && (
        <div
          ref={thumbStripRef}
          className="pdp-thumb-strip"
          role="listbox"
          aria-label="সকল ছবি"
        >
          {slides.map((slide, idx) => {
            const isActive = idx === clampedIndex;
            return (
              <motion.button
                key={slide.id || idx}
                type="button"
                role="option"
                aria-selected={isActive}
                data-thumb-index={idx}
                className={`pdp-thumb-btn ${isActive ? 'is-active' : ''}`}
                whileTap={{ scale: 0.94 }}
                transition={SPRING_SNAPPY}
                onClick={() => goToSlide(idx)}
                title={slide.isMain ? 'মূল ছবি' : slide.variantName}
                aria-label={
                  slide.isMain
                    ? 'মূল ছবি দেখুন'
                    : `${slide.variantName} কালারের ছবি দেখুন`
                }
              >
                <img
                  src={slide.image_url}
                  alt={slide.isMain ? 'মূল ছবি' : slide.variantName}
                  className="pdp-thumb-img"
                  loading="lazy"
                  decoding="async"
                />
                {!slide.isMain && slide.variantName && (
                  <span className="pdp-thumb-label">{slide.variantName}</span>
                )}
              </motion.button>
            );
          })}
        </div>
      )}
    </div>
  );
}
