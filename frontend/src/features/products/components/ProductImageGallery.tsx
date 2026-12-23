import Dialog from "../../../components/Dialog";
import { productImageUrl } from "../utils";
import { useEffect, useRef, useState } from "react";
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
  const [failed, setFailed] = useState<string[]>([]);
  const single = images.length <= 1;
  const carouselRef = useRef<HTMLDivElement>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    if (lightboxIndex === null) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (images.length <= 1) return;
      if (event.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + images.length) % images.length,
        );
      } else if (event.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % images.length,
        );
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightboxIndex, images.length]);

  function handleCarouselScroll() {
    const container = carouselRef.current;
    if (!container || container.clientWidth === 0) return;

    const index = Math.round(container.scrollLeft / container.clientWidth);
    const clamped = Math.max(0, Math.min(images.length - 1, index));
    setActiveSlide(clamped);
  }

  function scrollToSlide(index: number) {
    const container = carouselRef.current;
    if (!container) return;

    container.scrollTo({
      left: index * container.clientWidth,
      behavior: "auto",
    });
    setActiveSlide(index);
  }

  if (images.length === 0) {
    return (
      <div className="single-photo flex aspect-product w-full items-center justify-center bg-white p-6">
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
      <div
        ref={carouselRef}
        onScroll={handleCarouselScroll}
        aria-label={productName}
        className={single ? "single-photo" : "flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] lg:grid lg:grid-cols-2 lg:gap-3 lg:overflow-visible"}
      >
        {images.map((url, index) => (
          <button
            key={url}
            type="button"
            disabled={failed.includes(url)}
            onClick={() => setLightboxIndex(index)}
            aria-label={failed.includes(url) ? t.plp.imageComingSoon : `${productName} ${index + 1}`}
            className="block aspect-product w-full shrink-0 snap-start cursor-zoom-in overflow-hidden bg-white text-sm text-muted"
          >
            {failed.includes(url) ? t.plp.imageComingSoon : (
              <img
                src={productImageUrl(url, 1000)}
                alt={`${productName} ${index + 1}`}
                loading={index === 0 ? "eager" : "lazy"}
                onError={() => setFailed(prev => [...prev, url])}
                className="h-full w-full object-contain"
              />
            )}
          </button>
        ))}
      </div>

      <div className="lg:hidden">
        {images.length > 1 && (
          <div className="mt-4 flex items-center justify-between px-1">
            <div className="flex items-center gap-1 overflow-x-auto" role="group">
              {images.map((_, index) => {
                const isActive = index === activeSlide;
                return (
                  <button
                    key={index}
                    type="button"
                    aria-pressed={isActive}
                    aria-label={`${index + 1}`}
                    onClick={() => scrollToSlide(index)}
                    className={`h-11 shrink-0 rounded-full border-y-[19px] border-transparent bg-clip-padding transition-all ${
                      isActive ? "w-10 bg-ink" : "w-8 bg-neutral-300"
                    }`}
                  />
                );
              })}
            </div>

            <span className="text-xs text-neutral-500">
              {activeSlide + 1}/{images.length}
            </span>
          </div>
        )}
      </div>

      {lightboxIndex !== null && images[lightboxIndex] && (
        <Dialog
          label={productName}
          onDismiss={() => setLightboxIndex(null)}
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
            className="fixed top-4 right-5 z-20 size-11 text-2xl leading-none text-white/80 transition hover:text-white"
          >
            ×
          </button>

          {images.length > 1 && (
            <button
              type="button"
              onClick={() =>
                setLightboxIndex(
                  (lightboxIndex - 1 + images.length) % images.length,
                )
              }
              aria-label={t.pdp.previousImage}
              className="fixed left-4 z-20 border border-white/25 bg-black/40 px-3.5 py-2 text-lg text-white transition hover:bg-black/70"
            >
              ‹
            </button>
          )}

          <div className="relative z-10 flex max-h-[88vh] max-w-5xl flex-col items-center">
            {failed.includes(images[lightboxIndex]) ? (
              <p className="text-white">{t.plp.imageComingSoon}</p>
            ) : <img
              key={images[lightboxIndex]}
              src={images[lightboxIndex]}
              onError={() => setFailed(prev => [...prev, images[lightboxIndex]])}
              alt={`${productName} ${lightboxIndex + 1}`}
              className="max-h-[82vh] max-w-full object-contain"
            />}
            {images.length > 1 && (
              <p className="mt-3 text-xs tracking-[0.15em] text-white/75">
                {lightboxIndex + 1} / {images.length}
              </p>
            )}
          </div>

          {images.length > 1 && (
            <button
              type="button"
              onClick={() =>
                setLightboxIndex((lightboxIndex + 1) % images.length)
              }
              aria-label={t.pdp.nextImage}
              className="fixed right-4 z-20 border border-white/25 bg-black/40 px-3.5 py-2 text-lg text-white transition hover:bg-black/70"
            >
              ›
            </button>
          )}
        </Dialog>
      )}
    </div>
  );
}
