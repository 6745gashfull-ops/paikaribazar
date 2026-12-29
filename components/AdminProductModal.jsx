'use client';

import { useRef, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { motion } from 'motion/react';
import { EASE_EDITORIAL } from './MotionPrimitives';
import { buildAdminHeaders } from '@/lib/adminClient';
import {
  hasNonAsciiChars,
  parseProductSizes,
  parseProductVariants,
  slugify,
  toBanglaDigits,
  validateAsciiSlugInput,
  validateProductSizesInput,
  validateProductVariantsInput,
} from '@/lib/commerce';
import { AdminImageUploadField } from './AdminImageUploadField';

export function AdminProductModal({
  product,
  categories,
  token,
  currencySymbol = '৳',
  onClose,
  onSaved,
  onUnauthorized,
  onOpenGitHubConfig,
}) {
  const isEditing = Boolean(product?.id);
  const initialCatId =
    product?.category_id || (categories[0] ? categories[0].id : '');

  const [name, setName] = useState(product?.name || '');
  const [englishName, setEnglishName] = useState(product?.english_name || '');
  const [slug, setSlug] = useState(product?.slug || '');
  const [slugTouched, setSlugTouched] = useState(Boolean(product?.id));
  const [categoryId, setCategoryId] = useState(String(initialCatId));
  const [subcategoryId, setSubcategoryId] = useState(
    product?.subcategory_id ? String(product.subcategory_id) : ''
  );
  const [priceTaka, setPriceTaka] = useState(
    product?.price != null ? String(product.price) : ''
  );
  const [compareAtPriceTaka, setCompareAtPriceTaka] = useState(
    product?.compare_at_price != null && Number(product.compare_at_price) > 0
      ? String(product.compare_at_price)
      : ''
  );
  const [stock, setStock] = useState(
    product?.stock != null ? String(product.stock) : '10'
  );
  const [sizes, setSizes] = useState(() => parseProductSizes(product?.sizes));
  const [sizeInput, setSizeInput] = useState('');
  const [sizeError, setSizeError] = useState('');
  const [imageUrl, setImageUrl] = useState(product?.image_url || '');
  const [variants, setVariants] = useState(() =>
    parseProductVariants(product?.variants).map((v, idx) => ({
      uid: `existing-${idx}-${Date.now()}`,
      name: v.name,
      image_url: v.image_url,
    }))
  );
  const [variantError, setVariantError] = useState('');
  const variantSeqRef = useRef(0);
  const initialSavedUrlsRef = useRef(
    new Set(
      [
        String(product?.image_url || '').trim(),
        ...parseProductVariants(product?.variants).map((v) => String(v.image_url || '').trim()),
      ].filter(Boolean)
    )
  );
  const [shortDescription, setShortDescription] = useState(product?.short_description || '');
  const [description, setDescription] = useState(product?.description || '');
  const [isFeatured, setIsFeatured] = useState(Boolean(product?.is_featured));
  const [isActive, setIsActive] = useState(product?.is_active !== false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const selectedCategory = categories.find((c) => String(c.id) === String(categoryId));
  const availableSubs = selectedCategory?.subcategories || [];

  function handleAddSizesFromInput() {
    const raw = sizeInput.trim();
    if (!raw) return;
    const check = validateProductSizesInput(raw);
    if (!check.ok) {
      setSizeError(check.error);
      return;
    }
    const merged = [...new Set([...sizes, ...check.sizes])].sort((a, b) => a - b);
    if (merged.length > 30) {
      setSizeError('একটি পণ্যে সর্বোচ্চ ৩০টি সাইজ যোগ করা যাবে।');
      return;
    }
    setSizes(merged);
    setSizeInput('');
    setSizeError('');
  }

  function handleRemoveSize(sizeToRemove) {
    setSizes((prev) => prev.filter((s) => s !== sizeToRemove));
    setSizeError('');
  }

  function cleanupDraftImageIfUnsaved(url) {
    const clean = String(url || '').trim();
    if (!clean || initialSavedUrlsRef.current.has(clean)) return;
    fetch('/api/admin/delete-image', {
      method: 'POST',
      credentials: 'same-origin',
      headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({ url: clean }),
    }).catch(() => {});
  }

  function handleAddVariant() {
    if (variants.length >= 20) {
      setVariantError('একটি পণ্যে সর্বোচ্চ ২০টি কালার ভ্যারিয়েন্ট যোগ করা যাবে।');
      return;
    }
    variantSeqRef.current += 1;
    setVariants((prev) => [
      ...prev,
      { uid: `new-${variantSeqRef.current}-${Date.now()}`, name: '', image_url: '' },
    ]);
    setVariantError('');
  }

  function handleUpdateVariant(uid, field, value) {
    setVariants((prev) =>
      prev.map((item) => (item.uid === uid ? { ...item, [field]: value } : item))
    );
    if (variantError) setVariantError('');
  }

  function handleRemoveVariant(uid) {
    const target = variants.find((v) => v.uid === uid);
    if (target?.image_url) {
      cleanupDraftImageIfUnsaved(target.image_url);
    }
    setVariants((prev) => prev.filter((v) => v.uid !== uid));
    setVariantError('');
  }

  function handleCancelOrClose() {
    for (const v of variants) {
      if (v.image_url) {
        cleanupDraftImageIfUnsaved(v.image_url);
      }
    }
    onClose();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const parsedPrice = Number(priceTaka);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError('সঠিক মূল্য (টাকায়) লিখুন।');
      return;
    }

    const trimmedCompare = compareAtPriceTaka.trim();
    const parsedCompare = trimmedCompare ? Number(trimmedCompare) : null;
    if (trimmedCompare && (!Number.isFinite(parsedCompare) || parsedCompare <= parsedPrice)) {
      setError('ডিসকাউন্ট দেখাতে আগের মূল্য বর্তমান মূল্যের চেয়ে বেশি হতে হবে।');
      return;
    }

    const trimmedSlug = slug.trim();
    const prevProductSlug = String(product?.slug || '').trim();
    const keepsLegacySlug =
      isEditing &&
      Boolean(trimmedSlug) &&
      hasNonAsciiChars(prevProductSlug) &&
      trimmedSlug === prevProductSlug;
    const slugCheck = validateAsciiSlugInput(trimmedSlug);
    if (!slugCheck.ok && !keepsLegacySlug) {
      setError(slugCheck.error);
      return;
    }

    let finalSizes = sizes;
    if (sizeInput.trim()) {
      const pendingCheck = validateProductSizesInput(sizeInput.trim());
      if (!pendingCheck.ok) {
        setSizeError(pendingCheck.error);
        setError(pendingCheck.error);
        return;
      }
      finalSizes = [...new Set([...sizes, ...pendingCheck.sizes])].sort((a, b) => a - b);
      if (finalSizes.length > 30) {
        setSizeError('একটি পণ্যে সর্বোচ্চ ৩০টি সাইজ যোগ করা যাবে।');
        setError('একটি পণ্যে সর্বোচ্চ ৩০টি সাইজ যোগ করা যাবে।');
        return;
      }
      setSizes(finalSizes);
      setSizeInput('');
      setSizeError('');
    }

    const rawVariants = variants.filter(
      (v) => String(v.name || '').trim() || String(v.image_url || '').trim()
    );
    const variantsCheck = validateProductVariantsInput(
      rawVariants.map((v) => ({ name: v.name, image_url: v.image_url }))
    );
    if (!variantsCheck.ok) {
      setVariantError(variantsCheck.error);
      setError(variantsCheck.error);
      return;
    }

    const payload = {
      name,
      english_name: englishName.trim(),
      slug: slug.trim(),
      category_id: Number(categoryId),
      subcategory_id: subcategoryId ? Number(subcategoryId) : null,
      price: Math.round(parsedPrice * 100) / 100,
      compare_at_price:
        parsedCompare !== null ? Math.round(parsedCompare * 100) / 100 : null,
      stock: Math.floor(Number(stock) || 0),
      sizes: finalSizes,
      variants: variantsCheck.variants,
      image_url: imageUrl.trim(),
      short_description: shortDescription.trim(),
      description,
      is_featured: isFeatured,
      is_active: isActive,
    };

    setSaving(true);
    try {
      const endpoint = isEditing
        ? `/api/admin/products/${product.id}`
        : '/api/admin/products';
      const method = isEditing ? 'PUT' : 'POST';
      const res = await fetch(endpoint, {
        method,
        credentials: 'same-origin',
        headers: buildAdminHeaders(token, { 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.status === 401) {
        setSaving(false);
        if (onUnauthorized) onUnauthorized(data?.error);
        return;
      }
      if (!res.ok) {
        setError(data?.error || 'পণ্য সংরক্ষণ করা যায়নি।');
        setSaving(false);
        return;
      }
      onSaved(data.product);
    } catch {
      setError('নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।');
      setSaving(false);
    }
  }

  return (
    <motion.div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
    >
      <motion.div
        className="modal-card"
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.98 }}
        transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
      >
        <div className="modal-header">
          <h2 id="product-modal-title" className="panel-heading" style={{ fontSize: '20px', margin: 0 }}>
            {isEditing ? 'পণ্য সম্পাদনা করুন' : 'নতুন পণ্য যোগ করুন'}
          </h2>
          <button
            type="button"
            className="drawer-close-btn"
            onClick={handleCancelOrClose}
            aria-label="বন্ধ করুন"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {error && (
          <div className="alert-box is-error" role="alert" style={{ marginBottom: '16px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="field-group">
            <label htmlFor="prod_name" className="field-label">
              পণ্যের নাম *
            </label>
            <input
              id="prod_name"
              type="text"
              className="field-input"
              value={name}
              onChange={(e) => {
                const nextName = e.target.value;
                setName(nextName);
                if (!isEditing && !slugTouched && !englishName.trim()) {
                  const ascii = slugify(nextName);
                  setSlug(ascii.length >= 2 ? ascii : '');
                }
              }}
              required
              placeholder="যেমন: সিরামিক টেবিল ল্যাম্প"
            />
          </div>

          <div className="field-group">
            <label htmlFor="prod_english_name" className="field-label">
              পণ্যের ইংরেজি নাম ও কীওয়ার্ড <span className="field-optional">(ঐচ্ছিক)</span>
            </label>
            <input
              id="prod_english_name"
              type="text"
              className="field-input"
              value={englishName}
              onChange={(e) => {
                const nextEng = e.target.value;
                setEnglishName(nextEng);
                if (!isEditing && !slugTouched) {
                  const ascii = slugify(nextEng || name);
                  setSlug(ascii.length >= 2 ? ascii : '');
                }
              }}
              maxLength={200}
              placeholder="যেমন: Ceramic Table Lamp desk light"
            />
            <span style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
              শুধুমাত্র সার্চের জন্য ব্যবহৃত হবে — ক্রেতারা ওয়েবসাইটে এটি দেখবেন না।
            </span>
          </div>

          <div className="field-group">
            <label htmlFor="prod_slug" className="field-label">
              ইউআরএল স্লাগ (Slug — ইংরেজিতে) <span className="field-optional">(ঐচ্ছিক)</span>
            </label>
            <input
              id="prod_slug"
              type="text"
              className="field-input"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
              }}
              placeholder="যেমন: ceramic-table-lamp"
            />
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                fontSize: '12px',
                color: 'var(--ink-muted)',
              }}
            >
              <span>
                লিংক:{' '}
                <code>
                  /products/{slugify(slug) || (isEditing ? product.slug || product.id : 'auto-slug')}
                </code>
              </span>
              {isEditing && product?.sku ? (
                <span className="tabular">
                  অটো SKU: <strong>{product.sku}</strong>
                </span>
              ) : (
                <span>পণ্য কোড (SKU) সংরক্ষণের সময় স্বয়ংক্রিয়ভাবে তৈরি হবে</span>
              )}
            </div>
          </div>

          <div className="form-row-2">
            <div className="field-group">
              <label htmlFor="prod_cat" className="field-label">
                মূল ক্যাটাগরি *
              </label>
              <select
                id="prod_cat"
                className="field-select"
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  setSubcategoryId('');
                }}
                required
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="prod_sub" className="field-label">
                সাব-ক্যাটাগরি <span className="field-optional">(ঐচ্ছিক)</span>
              </label>
              <select
                id="prod_sub"
                className="field-select"
                value={subcategoryId}
                onChange={(e) => setSubcategoryId(e.target.value)}
              >
                <option value="">নির্বাচন করুন...</option>
                {availableSubs.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row-2">
            <div className="field-group">
              <label htmlFor="prod_price" className="field-label">
                বর্তমান মূল্য ({currencySymbol} টাকায়) *
              </label>
              <input
                id="prod_price"
                type="number"
                step="0.01"
                min="0"
                className="field-input tabular"
                value={priceTaka}
                onChange={(e) => setPriceTaka(e.target.value)}
                required
                placeholder="যেমন: 2450"
              />
            </div>

            <div className="field-group">
              <label htmlFor="prod_compare_price" className="field-label">
                আগের মূল্য <span className="field-optional">(ডিসকাউন্ট দেখাতে)</span>
              </label>
              <input
                id="prod_compare_price"
                type="number"
                step="0.01"
                min="0"
                className="field-input tabular"
                value={compareAtPriceTaka}
                onChange={(e) => setCompareAtPriceTaka(e.target.value)}
                placeholder="যেমন: 2950"
              />
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="prod_stock" className="field-label">
              স্টকের পরিমাণ *
            </label>
            <input
              id="prod_stock"
              type="number"
              min="0"
              step="1"
              className="field-input tabular"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              required
            />
          </div>

          <div className="field-group">
            <label htmlFor="prod_size_input" className="field-label">
              পণ্যের সাইজ <span className="field-optional">(ঐচ্ছিক — শুধু পূর্ণ সংখ্যা)</span>
            </label>
            <div className="admin-size-input-row">
              <input
                id="prod_size_input"
                type="text"
                inputMode="numeric"
                className="field-input tabular"
                value={sizeInput}
                onChange={(e) => {
                  setSizeInput(e.target.value);
                  if (sizeError) setSizeError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ',') {
                    e.preventDefault();
                    handleAddSizesFromInput();
                  }
                }}
                placeholder="যেমন: 32, 34, 36 অথবা 24"
              />
              <button
                type="button"
                className="btn btn-outline"
                onClick={handleAddSizesFromInput}
              >
                <Plus size={15} aria-hidden="true" />
                <span>যোগ করুন</span>
              </button>
            </div>
            {sizeError && (
              <span className="field-error" role="alert">
                {sizeError}
              </span>
            )}
            {sizes.length > 0 ? (
              <div className="admin-size-chip-list" role="list" aria-label="যোগ করা সাইজসমূহ">
                {sizes.map((sz) => (
                  <span key={sz} className="admin-size-chip tabular" role="listitem">
                    <span>{toBanglaDigits(sz)} ({sz})</span>
                    <button
                      type="button"
                      className="admin-size-chip-remove"
                      onClick={() => handleRemoveSize(sz)}
                      aria-label={`সাইজ ${sz} মুছুন`}
                    >
                      <X size={12} aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <span style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
                সাইজ না দিলে ক্রেতা সরাসরি “অর্ডার করুন” বাটনে ক্লিক করেই কার্টে যোগ করতে পারবেন।
              </span>
            )}
          </div>

          <AdminImageUploadField
            id="prod_img_url"
            label="পণ্যের মূল ছবি"
            target="product"
            hint={englishName || slug || name}
            value={imageUrl}
            onChange={setImageUrl}
            token={token}
            previewVariant="square"
            helperText="প্রোডাক্ট কার্ডে এই মূল ছবিটি দেখাবে এবং আপলোডের পর স্বয়ংক্রিয়ভাবে WebP ফরম্যাটে সেভ হবে।"
            onUnauthorized={onUnauthorized}
            onOpenGitHubConfig={onOpenGitHubConfig}
          />

          <div className="field-group admin-variants-section">
            <div className="admin-variants-header">
              <div>
                <span className="field-label" style={{ display: 'block', marginBottom: '2px' }}>
                  কালার ভ্যারিয়েন্টসমূহ <span className="field-optional">(ঐচ্ছিক)</span>
                </span>
                <span style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
                  একাধিক কালার থাকলে প্রতিটি কালারের নাম ও ছবি যুক্ত করুন।
                </span>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleAddVariant}
              >
                <Plus size={14} aria-hidden="true" />
                <span>ভ্যারিয়েন্ট যোগ করুন</span>
              </button>
            </div>

            {variantError && (
              <span className="field-error" role="alert">
                {variantError}
              </span>
            )}

            {variants.length > 0 && (
              <div className="admin-variants-list">
                {variants.map((variant, idx) => (
                  <div key={variant.uid} className="admin-variant-card">
                    <div className="admin-variant-card-head">
                      <span className="admin-variant-index tabular">
                        ভ্যারিয়েন্ট {toBanglaDigits(idx + 1)}
                      </span>
                      <button
                        type="button"
                        className="admin-variant-remove-btn"
                        onClick={() => handleRemoveVariant(variant.uid)}
                        aria-label={`ভ্যারিয়েন্ট ${idx + 1} মুছুন`}
                        title="মুছুন"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        <span>মুছুন</span>
                      </button>
                    </div>

                    <div className="field-group" style={{ marginBottom: '10px' }}>
                      <label htmlFor={`variant-name-${variant.uid}`} className="field-label">
                        ভ্যারিয়েন্টের নাম (যেমন: লাল, কালো, নীল) *
                      </label>
                      <input
                        id={`variant-name-${variant.uid}`}
                        type="text"
                        className="field-input"
                        value={variant.name}
                        onChange={(e) => handleUpdateVariant(variant.uid, 'name', e.target.value)}
                        placeholder="যেমন: লাল / Red"
                        maxLength={60}
                      />
                    </div>

                    <AdminImageUploadField
                      id={`variant-img-${variant.uid}`}
                      label="এই কালারের ছবি *"
                      target="product"
                      hint={`${englishName || slug || name || 'product'}-${variant.name || idx + 1}`}
                      value={variant.image_url}
                      onChange={(nextUrl) => handleUpdateVariant(variant.uid, 'image_url', nextUrl)}
                      token={token}
                      previewVariant="square"
                      helperText="প্রোডাক্ট পেজে গ্যালারি ও কালার সিলেক্টরে এই ছবিটি দেখাবে।"
                      onUnauthorized={onUnauthorized}
                      onOpenGitHubConfig={onOpenGitHubConfig}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="field-group">
            <label htmlFor="prod_short_desc" className="field-label">
              সংক্ষিপ্ত বিবরণ (Short Description)
            </label>
            <textarea
              id="prod_short_desc"
              className="field-textarea"
              rows={2}
              style={{ minHeight: '72px' }}
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="পণ্যের মূল হাইলাইট ১–২ লাইনে লিখুন..."
            />
            <span style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
              পণ্যের বিস্তারিত পেজে দামের ঠিক নিচে এই সংক্ষিপ্ত বিবরণ দেখাবে।
            </span>
          </div>

          <div className="field-group">
            <label htmlFor="prod_desc" className="field-label">
              বিস্তারিত বিবরণ (Description)
            </label>
            <textarea
              id="prod_desc"
              className="field-textarea"
              rows={5}
              style={{ minHeight: '120px' }}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="পণ্যের উপাদান, মাপ, বৈশিষ্ট্য ও ব্যবহারবিধি বিস্তারিত লিখুন..."
            />
            <span style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
              পণ্যের পেজের নিচে &quot;বিবরণ&quot; ট্যাবে এই পূর্ণাঙ্গ বিবরণ দেখাবে।
            </span>
          </div>

          <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              <span>বিশেষ পণ্য হিসেবে দেখান</span>
            </label>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              <span>ওয়েবসাইটে সক্রিয় রাখুন</span>
            </label>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '10px',
              paddingTop: '12px',
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <button type="button" className="btn btn-outline" onClick={handleCancelOrClose}>
              বাতিল
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'সংরক্ষণ হচ্ছে...' : isEditing ? 'পরিবর্তন সংরক্ষণ করুন' : 'পণ্য যোগ করুন'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
