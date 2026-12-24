import { useLanguage } from "../../../context/LanguageContext";
import { getProductImages, productImageUrl } from "../utils";

interface ProductCoverPickerProps {
  variants: { images: string[] }[];
  value: string | null;
  onChange: (cover: string | null) => void;
  disabled: boolean;
}

export default function ProductCoverPicker({
  variants, value, onChange, disabled,
}: ProductCoverPickerProps) {
  const { t } = useLanguage();
  const images = getProductImages(variants);
  if (!images.length) return null;
  const selected = value && images.includes(value) ? value : null;

  return (
    <fieldset disabled={disabled} className="mb-5 disabled:opacity-60">
      <legend className="mb-2 text-sm font-medium">{t.admin.products.listingCover}</legend>
      <div className="flex flex-wrap gap-2">
        {[null, ...images].map((url, index) => (
          <button
            type="button"
            key={url ?? "auto"}
            aria-pressed={selected === url}
            onClick={() => onChange(url)}
            className="min-h-16 overflow-hidden rounded-lg border-2 border-transparent bg-gray-100 p-1 text-xs aria-pressed:border-black"
          >
            {url ? (
              <img
                src={productImageUrl(url, 160)}
                alt={t.admin.products.listingCover + " " + index}
                className="size-16 rounded object-cover"
              />
            ) : t.admin.products.autoCover}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
