import { useEffect, useMemo, useRef, useState } from "react";
import { useLanguage } from "../../../context/LanguageContext";

interface ProductImageGalleryProps {
  images: string[];
  productName: string;
}

export default function ProductImageGallery({
  images,
  productName,
}: ProductImageGalleryProps) {
  const { t } = useLanguage();
  const cleanImages = useMemo(
    () =>
      Array.from(
        new Set(images.map((url) => url.trim()).filter((url) => url.length > 0)),
      ),
    [images],
  );

  const carouselRef = useRef<HTMLDivElement>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    if (lightboxIndex === null) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setLightboxIndex(null);
        return;
      }
      if (cleanImages.length <= 1) return;
      if (event.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + cleanImages.length) % cleanImages.length,
        );
      } else if (event.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % cleanImages.length,
        );
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightboxIndex, cleanImages.length]);

  function handleCarouselScroll() {
    const container = carouselRef.current;
    if (!container || container.clientWidth === 0) return;

    const index = Math.round(container.scrollLeft / container.clientWidth);
    const clamped = Math.max(0, Math.min(cleanImages.length - 1, index));
    setActiveSlide(clamped);
  }

  function scrollToSlide(index: number) {
    const container = carouselRef.current;
    if (!container) return;

    container.scrollTo({
      left: index * container.clientWidth,
      behavior: "smooth",
    });
    setActiveSlide(index);
  }

  if (cleanImages.length === 0) {
    return (
      <div className="flex aspect-[3/4] w-full items-center justify-center bg-neutral-100 p-6">
        <div className="text-center">
          <span className="text-xs uppercase tracking-[0.2em] text-neutral-400">
            VINH.
          </span>
          <p className="mt-3 text-sm text-neutral-500">
            {t.plp.imageComingSoon}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Mobile Swipeable Carousel (< 768px) */}
      <div className="md:hidden">
        <div
          ref={carouselRef}
          onScroll={handleCarouselScroll}
          aria-label={productName}
          className="flex w-full snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {cleanImages.map((imageUrl, index) => (
            <div key={imageUrl} className="w-full shrink-0 snap-start">
              <button
                type="button"
                onClick={() => setLightboxIndex(index)}
                aria-label={`${productName} ${index + 1}`}
                className="block w-full"
              >
                <div className="aspect-[3/4] w-full overflow-hidden bg-neutral-100">
                  <img
                    src={`${imageUrl}?tr=w-900,q-80,f-auto`}
                    alt={`${productName} ${index + 1}`}
                    loading={index === 0 ? "eager" : "lazy"}
                    className="h-full w-full object-cover"
                  />
                </div>
              </button>
            </div>
          ))}
        </div>

        {cleanImages.length > 1 && (
          <div className="mt-4 flex items-center justify-between px-1">
            <div className="flex items-center gap-1 overflow-x-auto" role="group">
              {cleanImages.map((_, index) => {
                const isActive = index === activeSlide;
                return (
                  <button
                    key={index}
                    type="button"
                    aria-pressed={isActive}
                    aria-label={`${index + 1}`}
                    onClick={() => scrollToSlide(index)}
                    className={`h-8 shrink-0 rounded-full border-y-[13px] border-transparent bg-clip-padding transition-all ${
                      isActive ? "w-9 bg-[#20201e]" : "w-6 bg-neutral-300"
                    }`}
                  />
                );
              })}
            </div>

            <span className="text-xs text-neutral-500">
              {activeSlide + 1}/{cleanImages.length}
            </span>
          </div>
        )}
      </div>

      {/* Desktop / Tablet Two-Column Gallery (>= 768px) */}
      <div
        className={
          cleanImages.length === 1
            ? "hidden md:grid md:grid-cols-1"
            : "hidden md:grid md:grid-cols-2 md:gap-3 lg:gap-4"
        }
      >
        {cleanImages.map((imageUrl, index) => (
          <button
            key={imageUrl}
            type="button"
            onClick={() => setLightboxIndex(index)}
            aria-label={`${productName} ${index + 1}`}
            className="group block w-full cursor-zoom-in overflow-hidden bg-neutral-100 text-left"
          >
            <div
              className={
                cleanImages.length === 1
                  ? "aspect-[4/5] w-full overflow-hidden"
                  : "aspect-[3/4] w-full overflow-hidden"
              }
            >
              <img
                src={`${imageUrl}?tr=w-1000,q-80,f-auto`}
                alt={`${productName} ${index + 1}`}
                loading={index < 2 ? "eager" : "lazy"}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </div>
          </button>
        ))}
      </div>

      {/* Lightbox Viewer */}
      {lightboxIndex !== null && cleanImages[lightboxIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={productName}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
        >
          <div
            aria-hidden="true"
            onClick={() => setLightboxIndex(null)}
            className="fixed inset-0"
          />

          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label={t.pdp.closeImageViewer}
            className="fixed top-4 right-5 z-20 px-3 py-1 text-2xl leading-none text-white/80 transition hover:text-white"
          >
            ×
          </button>

          {cleanImages.length > 1 && (
            <button
              type="button"
              onClick={() =>
                setLightboxIndex(
                  (lightboxIndex - 1 + cleanImages.length) % cleanImages.length,
                )
              }
              aria-label={t.pdp.previousImage}
              className="fixed left-4 z-20 border border-white/25 bg-black/40 px-3.5 py-2 text-lg text-white transition hover:bg-black/70"
            >
              ‹
            </button>
          )}

          <div className="relative z-10 flex max-h-[88vh] max-w-5xl flex-col items-center">
            <img
              src={`${cleanImages[lightboxIndex]}?tr=w-1600,q-85,f-auto`}
              alt={`${productName} ${lightboxIndex + 1}`}
              className="max-h-[82vh] max-w-full object-contain"
            />
            {cleanImages.length > 1 && (
              <p className="mt-3 text-xs tracking-[0.15em] text-white/75">
                {lightboxIndex + 1} / {cleanImages.length}
              </p>
            )}
          </div>

          {cleanImages.length > 1 && (
            <button
              type="button"
              onClick={() =>
                setLightboxIndex((lightboxIndex + 1) % cleanImages.length)
              }
              aria-label={t.pdp.nextImage}
              className="fixed right-4 z-20 border border-white/25 bg-black/40 px-3.5 py-2 text-lg text-white transition hover:bg-black/70"
            >
              ›
            </button>
          )}
        </div>
      )}
    </div>
  );
}
