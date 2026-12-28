"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { ShoppingBag, Minus, Percent, Tag } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useCartStore, useCartHydrated } from "@/lib/hooks/use-cart-store";
import { formatUsdc, cn } from "@/lib/utils";
import { promoCodesApi } from "@/lib/api/services";
import { computePromoDiscount, type PromoDiscount } from "@/lib/utils/promo";

/** A promo code validated by the API against one course in the cart. */
interface AppliedPromo extends PromoDiscount {
  code: string;
  courseId: string;
}

interface OrderReviewProps {
  onNext: (discount: number) => void;
}

export function OrderReview({ onNext }: OrderReviewProps) {
  const hydrated = useCartHydrated();
  const { items, removeItem, getTotalPrice } = useCartStore();
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<AppliedPromo | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);

  const sequenceRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const subtotal = getTotalPrice();
  // Platform fee and discount use decimal arithmetic (formatUsdc handles toFixed(2))
  const platformFee = subtotal * 0.025; // 2.5% platform fee
  // The discount comes from the validated code (percentage or fixed) and only
  // applies to the course it was validated for, never the whole cart.
  const promoItem = appliedPromo
    ? items.find((item) => item.courseId === appliedPromo.courseId)
    : undefined;
  const discount = computePromoDiscount(
    promoItem ? appliedPromo : null,
    promoItem?.course.price ?? 0,
  );
  const total = subtotal + platformFee - discount;
  const promoLabel = appliedPromo
    ? appliedPromo.discountType === "PERCENTAGE"
      ? `${appliedPromo.discountValue}% off`
      : `${formatUsdc(appliedPromo.discountValue)} off`
    : "";

  // Drop the promo if the course it applied to leaves the cart.
  useEffect(() => {
    if (appliedPromo && !promoItem) setAppliedPromo(null);
  }, [appliedPromo, promoItem]);

  const handleApplyPromo = async () => {
    const code = promoCode.trim().toUpperCase();
    if (!code) {
      setPromoError("Please enter a promo code.");
      return;
    }

    const currentSequence = ++sequenceRef.current;
    setPromoLoading(true);
    setPromoError(null);

    // Promo codes are issued per course by instructors, so validate the code
    // with the API against each course in the cart until one accepts it.
    let lastError: unknown = null;
    for (const item of items) {
      try {
        const result = await promoCodesApi.validate(code, item.courseId);
        if (!isMountedRef.current || currentSequence !== sequenceRef.current) return;
        setAppliedPromo({
          code,
          courseId: item.courseId,
          discountType: result.discountType,
          discountValue: Number(result.discountValue),
        });
        setPromoLoading(false);
        return;
      } catch (error) {
        lastError = error;
      }
    }

    if (!isMountedRef.current || currentSequence !== sequenceRef.current) return;
    setAppliedPromo(null);
    setPromoError(
      (lastError as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Invalid or expired promo code.",
    );
    setPromoLoading(false);
  };

  const handleRemovePromo = () => {
    sequenceRef.current++;
    setPromoLoading(false);
    setAppliedPromo(null);
    setPromoCode("");
    setPromoError(null);
  };

  // Before hydration, the persisted cart may still be in localStorage.
  // Render a placeholder instead of the empty-cart state so the user never
  // sees "nothing to pay for" when their cart actually has items.
  if (!hydrated) {
    return (
      <div className="flex items-center justify-center py-20">
        <span className="h-2.5 w-2.5 rounded-full bg-sorobanlard-primary animate-pulse" />
        <span className="ml-3 text-sm text-ink-500">Loading your cart…</span>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <section className="mx-auto max-w-lg rounded-2xl border border-ink-200 bg-white p-10 text-center shadow-card">
        <ShoppingBag
          className="mx-auto h-12 w-12 text-ink-200"
          aria-hidden="true"
        />
        <h1 className="mt-4 text-xl font-semibold text-ink-900">
          There&apos;s nothing to pay for
        </h1>
        <p className="mt-2 text-sm text-ink-600">
          Add a course to your cart and it will show up here, ready for
          checkout.
        </p>
        <Link href="/courses" className="mt-6 inline-block">
          <Button variant="primary" size="lg">
            Browse courses
          </Button>
        </Link>
      </section>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      {/* Main content — enrolled courses */}
      <section className="rounded-2xl border border-ink-200 bg-white p-6 shadow-card sm:p-8">
        <h1 className="text-xl font-semibold text-ink-900">
          Review your order
        </h1>
        <p className="mt-1 text-sm text-ink-600">
          You&apos;re about to enrol in {items.length} course
          {items.length === 1 ? "" : "s"}.
        </p>

        {/* Course list */}
        <ul className="mt-6 divide-y divide-ink-100">
          {items.map((item) => (
            <li
              key={item.courseId}
              className="flex items-start gap-4 py-4 first:pt-0 last:pb-0"
            >
              {/* Thumbnail */}
              <div className="relative h-20 w-32 shrink-0 overflow-hidden rounded-lg">
                {item.course.thumbnailUrl ? (
                  <Image
                    src={item.course.thumbnailUrl}
                    alt={item.course.title}
                    fill
                    className="object-cover"
                    sizes="128px"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-saffron-100 to-saffron-200">
                    <span className="text-2xl">📚</span>
                  </div>
                )}
              </div>

              {/* Course details */}
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-saffron-600">
                  {item.course.category}
                </p>
                <h3 className="mt-0.5 text-sm font-semibold text-ink-900 line-clamp-2">
                  {item.course.title}
                </h3>
                <p className="mt-0.5 text-xs text-ink-500">
                  {item.course.instructor?.name || "SorobanLard Instructor"}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="text-xs text-leaf-600 font-medium">
                    ✓ Lifetime access
                  </span>
                  <span className="text-xs text-ink-300">·</span>
                  <span className="text-xs text-leaf-600 font-medium">
                    ✓ Certificate
                  </span>
                </div>
              </div>

              {/* Price & remove */}
              <div className="flex flex-col items-end gap-2 shrink-0">
                <span className="text-base font-bold text-sorobanlard-primary">
                  {formatUsdc(item.course.price)}
                </span>
                <button
                  onClick={() => removeItem(item.courseId)}
                  className="flex items-center gap-1 text-xs text-rose-600 hover:text-rose-700 transition-colors"
                  aria-label={`Remove ${item.course.title}`}
                >
                  <Minus className="h-3 w-3" />
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>

        {/* Promo code */}
        <div className="mt-6 rounded-xl border border-ink-200 bg-ink-50 p-4">
          <div className="flex items-center gap-2 mb-3">
            <Tag className="h-4 w-4 text-ink-500" />
            <span className="text-sm font-medium text-ink-700">Promo code</span>
          </div>

          {appliedPromo ? (
            <div className="flex items-center justify-between rounded-lg border border-leaf-200 bg-leaf-50 px-4 py-3">
              <div className="flex items-center gap-2">
                <Percent className="h-4 w-4 text-leaf-600" />
                <span className="text-sm font-medium text-leaf-800">
                  {appliedPromo.code} — {promoLabel} {promoItem?.course.title ?? ""} applied
                </span>
              </div>
              <button
                onClick={handleRemovePromo}
                className="text-xs text-rose-600 hover:text-rose-700 transition-colors"
              >
                Remove
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                type="text"
                value={promoCode}
                onChange={(e) => {
                  setPromoCode(e.target.value);
                  setPromoError(null);
                }}
                placeholder="Enter promo code"
                className="flex-1 rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm text-ink-900 placeholder:text-ink-500 focus:border-sorobanlard-primary focus:outline-none focus:ring-2 focus:ring-sorobanlard-primary/30"
                onKeyDown={(e) => e.key === "Enter" && handleApplyPromo()}
              />
              <Button
                variant="secondary"
                size="md"
                onClick={handleApplyPromo}
                isLoading={promoLoading}
                loadingText="Validating..."
                disabled={!promoCode.trim() || promoLoading}
              >
                Apply
              </Button>
            </div>
          )}
          {promoError && (
            <p className="mt-2 text-xs text-rose-600">{promoError}</p>
          )}
        </div>

        {/* Continue button */}
        <div className="mt-6 flex justify-end">
          <Button variant="primary" size="lg" onClick={() => onNext(discount)}>
            Continue to Payment
          </Button>
        </div>
      </section>

      {/* Sidebar — price breakdown */}
      <aside className="lg:sticky lg:top-6 lg:self-start">
        <div className="rounded-2xl border border-ink-200 bg-white p-6 shadow-card">
          <h2 className="text-base font-semibold text-ink-900">
            Price breakdown
          </h2>

          <dl className="mt-4 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <dt className="text-ink-600">
                Subtotal ({items.length} course{items.length === 1 ? "" : "s"})
              </dt>
              <dd className="font-medium text-ink-900">
                {formatUsdc(subtotal)}
              </dd>
            </div>

            <div className="flex items-center justify-between text-sm">
              <dt className="text-ink-600">Platform fee (2.5%)</dt>
              <dd className="font-medium text-ink-900">
                {formatUsdc(platformFee)}
              </dd>
            </div>

            {appliedPromo && discount > 0 && (
              <div className="flex items-center justify-between text-sm">
                <dt className="flex items-center gap-1 text-leaf-700">
                  <Percent className="h-3.5 w-3.5" />
                  Discount ({appliedPromo.code})
                </dt>
                <dd className="font-medium text-leaf-700">
                  -{formatUsdc(discount)}
                </dd>
              </div>
            )}
          </dl>

          <div className="mt-4 border-t border-ink-200 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-base font-semibold text-ink-900">
                Total
              </span>
              <span className="text-xl font-bold text-sorobanlard-primary">
                {formatUsdc(total)}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-ink-400">All prices in USDC</p>
          </div>
        </div>
      </aside>
    </div>
  );
}
