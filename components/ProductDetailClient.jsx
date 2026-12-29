'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronRight,
  FileText,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  Star,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCart } from './CartContext';
import { ProductVisual } from './ProductVisual';
import { ProductImageGallery } from './ProductImageGallery';
import { ProductVariantSelector } from './ProductVariantSelector';
import { ProductCartControl } from './ProductCartControl';
import { ProductSizeSelector } from './ProductSizeSelector';
import { StarRating } from './StarRating';
import { ProductReviewsSection } from './ProductReviewsSection';
import { EASE_EDITORIAL, FadeInView, SPRING_SNAPPY, VIEWPORT_ONCE } from './MotionPrimitives';
import {
  buildProductGallery,
  formatBanglaRating,
  formatCurrency,
  getDiscountPercent,
  normalizeVariantName,
  parseProductSizes,
  parseProductVariants,
  toBanglaDigits,
} from '@/lib/commerce';

export function ProductDetailClient({
  product,
  relatedProducts,
  settings,
  initialReviews = [],
  initialReviewSummary = { count: 0, average: 0, distribution: [] },
}) {
  const router = useRouter();
  const { items, startDirectOrder } = useCart();
  const maxStock = Math.max(0, Number(product.stock) || 0);
  const availableSizes = parseProductSizes(product?.sizes);
  const hasSizes = availableSizes.length > 0;
  const availableVariants = parseProductVariants(product?.variants);
  const hasVariants = availableVariants.length > 0;
  const gallerySlides = buildProductGallery(product);

  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [variantError, setVariantError] = useState('');
  const [selectedSize, setSelectedSize] = useState(null);
  const [sizeError, setSizeError] = useState('');
  const [activeTab, setActiveTab] = useState('description');
  const [reviewSummary, setReviewSummary] = useState(initialReviewSummary);

  const shortDescription = String(product.short_description || '').trim();
  const fullDescription = String(product.description || '').trim();
  const belowPriceText = shortDescription || fullDescription;

  const currency = settings?.currency_symbol || '৳';
  const discountPct = getDiscountPercent(product.price, product.compare_at_price);
  const outOfStock = maxStock === 0;
  const lowStock = !outOfStock && maxStock <= 5;

  const cartItemsForProduct = items.filter((i) => Number(i.id) === Number(product.id));
  const cartItemsForSelectedVariant =
    hasVariants && selectedVariant
      ? cartItemsForProduct.filter(
          (i) =>
            normalizeVariantName(i.variant_name).toLowerCase() ===
            normalizeVariantName(selectedVariant).toLowerCase()
        )
      : cartItemsForProduct;

  function handleSelectVariant(variantName, { jumpGallery = true } = {}) {
    const clean = normalizeVariantName(variantName);
    setSelectedVariant(clean);
    setVariantError('');
    if (jumpGallery && clean) {
      const targetIdx = gallerySlides.findIndex(
        (s) => !s.isMain && normalizeVariantName(s.variantName).toLowerCase() === clean.toLowerCase()
      );
      if (targetIdx >= 0) {
        setActiveSlideIndex(targetIdx);
      }
    }
  }

  function scrollToMissingVariant() {
    setVariantError('অনুগ্রহ করে আগে একটি কালার নির্বাচন করুন।');
    const el = document.getElementById(`pdp-variant-${product.id}-group`);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function scrollToMissingSize() {
    setSizeError('অনুগ্রহ করে আগে একটি সাইজ নির্বাচন করুন।');
    const el = document.getElementById(`pdp-size-${product.id}-group`);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function handleOpenReviewsTab(e) {
    e.preventDefault();
    setActiveTab('reviews');
    const target = document.getElementById('product-details-tabs');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function handleOrderNow() {
    if (outOfStock) return;
    if (hasVariants && !availableVariants.some((v) => v.name.toLowerCase() === selectedVariant.toLowerCase())) {
      scrollToMissingVariant();
      return;
    }
    if (hasSizes && (selectedSize === null || !availableSizes.includes(selectedSize))) {
      scrollToMissingSize();
      return;
    }
    const ok = startDirectOrder(
      product,
      1,
      hasSizes ? selectedSize : undefined,
      hasVariants ? selectedVariant : undefined
    );
    if (ok) {
      router.push('/checkout?mode=direct');
    }
  }

  return (
    <main className="pdp-section">
      <div className="container">
        <nav className="breadcrumb" aria-label="ব্রেডক্রাম্ব">
          <Link href="/">হোম</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <Link href="/#categories">ক্যাটাগরি</Link>
          {product.category_slug && (
            <>
              <ChevronRight size={14} aria-hidden="true" />
              <Link href={`/categories/${encodeURIComponent(product.category_slug)}`}>
                {product.category_name}
              </Link>
            </>
          )}
          <ChevronRight size={14} aria-hidden="true" />
          <span>{product.name}</span>
        </nav>

        <div className="pdp-grid">
          <motion.div
            className="pdp-media-col"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: EASE_EDITORIAL }}
          >
            <ProductImageGallery
              product={product}
              slides={gallerySlides}
              activeIndex={activeSlideIndex}
              onIndexChange={setActiveSlideIndex}
              onVariantSlideSelect={(vName) => handleSelectVariant(vName, { jumpGallery: false })}
            />
          </motion.div>

          <motion.div
            className="pdp-purchase-module"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, delay: 0.08, ease: EASE_EDITORIAL }}
          >
            <div className="pdp-info-top">
              <div className="pdp-meta-line">
                {product.category_slug ? (
                  <Link
                    href={`/categories/${encodeURIComponent(product.category_slug)}`}
                    className="pdp-meta-link"
                  >
                    {product.category_name || 'পাইকারি বাজার'}
                  </Link>
                ) : (
                  <span>{product.category_name || 'পাইকারি বাজার'}</span>
                )}
                {product.subcategory_name && (
                  <>
                    <span className="pdp-meta-sep" aria-hidden="true">·</span>
                    <span>{product.subcategory_name}</span>
                  </>
                )}
              </div>

              <h1 className="pdp-title">{product.name}</h1>

              <a href="#reviews" className="pdp-rating-link" onClick={handleOpenReviewsTab}>
                <StarRating value={reviewSummary.average} size={15} />
                <span className="pdp-rating-text tabular">
                  {reviewSummary.count > 0
                    ? `${formatBanglaRating(reviewSummary.average)} · ${toBanglaDigits(reviewSummary.count)}টি রিভিউ`
                    : 'প্রথম রিভিউ দিন'}
                </span>
              </a>

              <div className="pdp-price-block">
                <div className="pdp-price-wrap">
                  <div className="pdp-price tabular">{formatCurrency(product.price, currency)}</div>
                  {discountPct > 0 && (
                    <>
                      <span className="pdp-compare-price tabular">
                        {formatCurrency(product.compare_at_price, currency)}
                      </span>
                      <span className="pdp-discount-text tabular">
                        -{toBanglaDigits(discountPct)}% ছাড়
                      </span>
                    </>
                  )}
                </div>

                <div
                  className={`pdp-stock-inline tabular ${
                    outOfStock ? 'is-out' : lowStock ? 'is-low' : ''
                  }`}
                >
                  <PackageCheck size={15} aria-hidden="true" />
                  <span>
                    {outOfStock ? 'স্টক শেষ' : `স্টকে আছে: ${toBanglaDigits(maxStock)}টি`}
                  </span>
                </div>
              </div>

              {belowPriceText && <p className="pdp-description">{belowPriceText}</p>}
            </div>

            <div className="pdp-action-zone">
              {hasVariants && (
                <ProductVariantSelector
                  variants={availableVariants}
                  selectedVariant={selectedVariant}
                  cartItemsForProduct={cartItemsForProduct}
                  error={variantError}
                  idPrefix={`pdp-variant-${product.id}`}
                  onSelect={(vName) => handleSelectVariant(vName, { jumpGallery: true })}
                />
              )}

              {hasSizes && (
                <ProductSizeSelector
                  sizes={availableSizes}
                  selectedSize={selectedSize}
                  cartItemsForProduct={cartItemsForSelectedVariant}
                  error={sizeError}
                  idPrefix={`pdp-size-${product.id}`}
                  onSelect={(sz) => {
                    setSelectedSize(sz);
                    setSizeError('');
                  }}
                />
              )}

              {outOfStock ? (
                <div className="pdp-card-control-wrap">
                  <ProductCartControl product={product} />
                </div>
              ) : (
                <div className="pdp-dual-actions">
                  <div className="pdp-card-control-wrap pdp-cart-secondary">
                    <ProductCartControl
                      product={product}
                      selectedSize={selectedSize}
                      selectedVariant={selectedVariant}
                      addLabel="কার্টে যোগ করুন"
                      mobileAddLabel="কার্টে যোগ করুন"
                      onMissingVariant={scrollToMissingVariant}
                      onMissingSize={scrollToMissingSize}
                    />
                  </div>
                  <motion.button
                    type="button"
                    className="btn pdp-order-now-btn"
                    whileTap={{ scale: 0.97 }}
                    transition={SPRING_SNAPPY}
                    onClick={handleOrderNow}
                  >
                    <ShoppingBag size={18} aria-hidden="true" />
                    <span>অর্ডার করুন</span>
                  </motion.button>
                </div>
              )}

              <p className="pdp-trust-line">
                <ShieldCheck size={15} aria-hidden="true" />
                <span>অ্যাকাউন্ট ছাড়াই সরাসরি অর্ডার — পণ্য হাতে পেয়ে মূল্য পরিশোধ</span>
              </p>
            </div>
          </motion.div>
        </div>

        <section
          id="product-details-tabs"
          className="pdp-tabs-section"
          aria-label="পণ্যের বিবরণ ও রেটিং"
        >
          <div className="pdp-tabs-bar" role="tablist" aria-label="পণ্যের তথ্য ট্যাব">
            <button
              type="button"
              role="tab"
              id="tab-description"
              aria-selected={activeTab === 'description'}
              aria-controls="panel-description"
              className={`pdp-tab-btn ${activeTab === 'description' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('description')}
            >
              {activeTab === 'description' && (
                <motion.span
                  layoutId="pdp-tab-indicator"
                  className="pdp-tab-indicator"
                  transition={SPRING_SNAPPY}
                />
              )}
              <span className="pdp-tab-btn-inner">
                <FileText size={16} aria-hidden="true" />
                <span>বিবরণ</span>
              </span>
            </button>

            <button
              type="button"
              role="tab"
              id="tab-reviews"
              aria-selected={activeTab === 'reviews'}
              aria-controls="panel-reviews"
              className={`pdp-tab-btn ${activeTab === 'reviews' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('reviews')}
            >
              {activeTab === 'reviews' && (
                <motion.span
                  layoutId="pdp-tab-indicator"
                  className="pdp-tab-indicator"
                  transition={SPRING_SNAPPY}
                />
              )}
              <span className="pdp-tab-btn-inner">
                <Star size={16} aria-hidden="true" />
                <span>
                  রেটিং
                  {reviewSummary.count > 0
                    ? ` (${toBanglaDigits(reviewSummary.count)})`
                    : ''}
                </span>
              </span>
            </button>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {activeTab === 'description' ? (
              <motion.div
                key="panel-description"
                id="panel-description"
                role="tabpanel"
                aria-labelledby="tab-description"
                className="pdp-tab-panel pdp-description-panel"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
              >
                <h2 className="pdp-tab-heading">পণ্যের বিস্তারিত বিবরণ</h2>
                {fullDescription ? (
                  <div className="pdp-full-description">{fullDescription}</div>
                ) : (
                  <p className="pdp-empty-description">
                    এই পণ্যের বিস্তারিত বিবরণ শীঘ্রই যুক্ত করা হবে।
                  </p>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="panel-reviews"
                id="panel-reviews"
                role="tabpanel"
                aria-labelledby="tab-reviews"
                className="pdp-tab-panel"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
              >
                <ProductReviewsSection
                  productId={product.id}
                  initialReviews={initialReviews}
                  initialSummary={initialReviewSummary}
                  onSummaryChange={setReviewSummary}
                  embedded
                />
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {relatedProducts.length > 0 && (
          <section className="related-section">
            <FadeInView className="section-header-row">
              <h2 className="section-title" style={{ fontSize: '22px' }}>
                অনুরূপ আরও পণ্য
              </h2>
            </FadeInView>

            <div className="product-grid">
              {relatedProducts.map((rel, index) => {
                const relOut = Number(rel.stock) <= 0;
                const relLow = !relOut && Number(rel.stock) <= 5;
                return (
                  <motion.article
                    key={rel.id}
                    className="product-card"
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={VIEWPORT_ONCE}
                    transition={{
                      duration: 0.36,
                      delay: Math.min(index * 0.04, 0.28),
                      ease: EASE_EDITORIAL,
                    }}
                  >
                    <Link
                      href={`/products/${encodeURIComponent(String(rel.slug || rel.id))}`}
                      className="product-card-media-link"
                      aria-label={`${rel.name} — বিস্তারিত দেখুন`}
                    >
                      <ProductVisual
                        product={rel}
                        sizes="(max-width: 720px) 50vw, (max-width: 1360px) 25vw, 20vw"
                      />
                    </Link>
                    <div className="product-card-body">
                      <h3 className="product-card-title">
                        <Link href={`/products/${encodeURIComponent(String(rel.slug || rel.id))}`}>
                          {rel.name}
                        </Link>
                      </h3>
                      <div className="product-card-footer">
                        <div className="product-price-block">
                          <div className="product-price-row">
                            <span className="product-price tabular">
                              {formatCurrency(rel.price, currency)}
                            </span>
                            {getDiscountPercent(rel.price, rel.compare_at_price) > 0 && (
                              <span className="product-compare-price tabular">
                                {formatCurrency(rel.compare_at_price, currency)}
                              </span>
                            )}
                          </div>
                          <span
                            className={`product-stock-note tabular ${
                              relOut ? 'is-out' : relLow ? 'is-low' : ''
                            }`}
                          >
                            {relOut ? (
                              'স্টক শেষ'
                            ) : (
                              <>
                                <span className="label-desktop">
                                  স্টকে আছে: {toBanglaDigits(rel.stock)}টি
                                </span>
                                <span className="label-mobile">
                                  স্টক: {toBanglaDigits(rel.stock)}
                                </span>
                              </>
                            )}
                          </span>
                        </div>
                        <ProductCartControl
                          product={rel}
                          href={`/products/${encodeURIComponent(String(rel.slug || rel.id))}`}
                        />
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
