'use client';

import { useEffect, useRef, useState } from 'react';
import { ProductVisual } from './ProductVisual';
import { toBanglaDigits } from '@/lib/commerce';

const SWIPE_THRESHOLD_PX = 40;

export function ProductImageGallery({
  product,
  slides = [],
  activeIndex = 0,
  onIndexChange,
  onVariantSlideSelect,
}) {
  const viewerRef = useRef(null);
  const thumbStripRef = useRef(null);
  const dragStateRef = useRef({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lockedAxis: null,
  });

  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const safeCount = slides.length;
  const clampedIndex = safeCount > 0 ? Math.max(0, Math.min(activeIndex, safeCount - 1)) : 0;
  const hasMultiple = safeCount > 1;

  useEffect(() => {
    const strip = thumbStripRef.current;
    if (!strip || !hasMultiple) return;
    const activeThumb = strip.querySelector(`[data-thumb-index="${clampedIndex}"]`);
    if (!activeThumb) return;

    const thumbLeft = activeThumb.offsetLeft;
    const thumbRight = thumbLeft + activeThumb.offsetWidth;
    const viewLeft = strip.scrollLeft;
    const viewRight = viewLeft + strip.clientWidth;

    if (thumbLeft < viewLeft) {
      strip.scrollTo({ left: Math.max(0, thumbLeft - 8), behavior: 'smooth' });
    } else if (thumbRight > viewRight) {
      strip.scrollTo({ left: thumbRight - strip.clientWidth + 8, behavior: 'smooth' });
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

  function handlePointerDown(e) {
    if (!hasMultiple) return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lockedAxis: null,
    };
    setDragOffsetPx(0);
    setIsDragging(false);
  }

  function handlePointerMove(e) {
    const state = dragStateRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;

    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;

    if (!state.lockedAxis) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        state.active = false;
        state.pointerId = null;
        return;
      }
      state.lockedAxis = 'x';
      setIsDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors on synthetic pointers
      }
    }

    if (state.lockedAxis === 'x') {
      const atFirstPullingRight = clampedIndex === 0 && dx > 0;
      const atLastPullingLeft = clampedIndex === safeCount - 1 && dx < 0;
      const adjustedDx = atFirstPullingRight || atLastPullingLeft ? dx * 0.35 : dx;
      setDragOffsetPx(adjustedDx);
    }
  }

  function finishDrag(e) {
    const state = dragStateRef.current;
    if (!state.active || (e && state.pointerId !== e.pointerId)) return;

    const dx = e ? e.clientX - state.startX : dragOffsetPx;
    const wasHorizontal = state.lockedAxis === 'x';

    dragStateRef.current = {
      active: false,
      pointerId: null,
      startX: 0,
      startY: 0,
      lockedAxis: null,
    };

    if (wasHorizontal && e) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release errors
      }
    }

    setIsDragging(false);
    setDragOffsetPx(0);

    if (!wasHorizontal) return;
    const viewerWidth = viewerRef.current?.clientWidth || 320;
    const threshold = Math.min(SWIPE_THRESHOLD_PX, Math.max(24, viewerWidth * 0.14));

    if (dx <= -threshold && clampedIndex < safeCount - 1) {
      goToSlide(clampedIndex + 1);
    } else if (dx >= threshold && clampedIndex > 0) {
      goToSlide(clampedIndex - 1);
    }
  }

  if (safeCount === 0) {
    return (
      <div className="pdp-gallery-wrap">
        <div className="pdp-media-frame pdp-gallery-viewer">
          <ProductVisual
            product={product}
            priority
            sizes="(max-width: 1080px) 100vw, 56vw"
          />
        </div>
      </div>
    );
  }

  const trackTransform = `translate3d(calc(${-clampedIndex * 100}% + ${dragOffsetPx}px), 0, 0)`;

  return (
    <div
      className="pdp-gallery-wrap"
      tabIndex={hasMultiple ? 0 : undefined}
      onKeyDown={handleKeyDown}
      aria-label={`${product?.name || 'পণ্য'} এর ছবির গ্যালারি`}
    >
      <div ref={viewerRef} className="pdp-media-frame pdp-gallery-viewer">
        <div
          className={`pdp-gallery-track ${isDragging ? 'is-dragging' : ''}`}
          style={{
            transform: trackTransform,
            transition: isDragging ? 'none' : 'transform 0.3s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
        >
          {slides.map((slide, idx) => (
            <div key={slide.id || idx} className="pdp-gallery-slide">
              <img
                src={slide.image_url}
                alt={
                  slide.isMain
                    ? product?.name || 'পণ্যের ছবি'
                    : `${product?.name || 'পণ্য'} — ${slide.variantName}`
                }
                className="pdp-gallery-img"
                loading={idx === 0 ? 'eager' : 'lazy'}
                decoding="async"
                draggable={false}
              />
            </div>
          ))}
        </div>
      </div>

      {hasMultiple && (
        <>
          <div className="pdp-gallery-meta">
            <span className="pdp-gallery-meta-counter tabular" aria-live="polite">
              {toBanglaDigits(clampedIndex + 1)} / {toBanglaDigits(safeCount)}
            </span>
          </div>

          <div
            ref={thumbStripRef}
            className="pdp-thumb-strip"
            role="listbox"
            aria-label="সকল ছবি"
          >
            {slides.map((slide, idx) => {
              const isActive = idx === clampedIndex;
              return (
                <button
                  key={slide.id || idx}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  data-thumb-index={idx}
                  className={`pdp-thumb-btn ${isActive ? 'is-active' : ''}`}
                  onClick={() => goToSlide(idx)}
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
                    draggable={false}
                  />
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
