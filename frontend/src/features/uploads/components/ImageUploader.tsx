import { useState } from "react";
import { useLanguage } from "../../../context/LanguageContext";
import { uploadImage } from "../api";

interface ImageUploaderProps {
  images: string[];
  uploading: boolean;
  setUploading: (value: boolean) => void;
  disabled: boolean;
  onChange: (images: string[]) => void;
}

export default function ImageUploader({
  images,
  uploading,
  setUploading,
  disabled,
  onChange,
}: ImageUploaderProps) {
  const { t, lang } = useLanguage();
  const [error, setError] = useState<string | null>(null);

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setUploading(true);
    setError(null);

    const uploadedUrls: string[] = [];

    try {
      for (const file of Array.from(files)) {
        const result = await uploadImage(file);
        uploadedUrls.push(result.url);
      }

      onChange([...new Set([...images, ...uploadedUrls])]);
    } catch (uploadError) {
      // Preserve any images successfully uploaded before the failure.
      if (uploadedUrls.length > 0) {
        onChange([...new Set([...images, ...uploadedUrls])]);
      }

      setError(
        uploadError instanceof Error
          ? uploadError.message
          : t.admin.products.uploadImagesError,
      );
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = (imageUrl: string) => {
    onChange(images.filter((image) => image !== imageUrl));
  };

  return (
    <div className="space-y-3">
      <p className="block text-sm font-medium">
        {t.admin.products.productImages}
      </p>

      <div className="flex flex-wrap gap-3">
        {images.map((imageUrl) => (
          <div
            key={imageUrl}
            className="relative h-24 w-24 overflow-hidden rounded-lg border"
          >
            <img
              src={imageUrl}
              alt={t.admin.products.productImages}
              className="h-full w-full object-cover"
            />

            <button
              type="button"
              aria-label={lang === "vi" ? "Xóa ảnh" : "Remove image"}
              onClick={() => handleRemove(imageUrl)}
              disabled={disabled || uploading}
              className="absolute right-1 top-1 rounded-full bg-black/70 px-2 py-1 text-xs text-white"
            >
              X
            </button>
          </div>
        ))}
      </div>

      <input
        type="file"
        aria-label={t.admin.products.productImages}
        accept="image/*"
        multiple
        disabled={disabled || uploading}
        onChange={(event) => {
          void handleUpload(event.target.files);
          event.target.value = "";
        }}
        className="block w-full text-sm file:mr-3 file:rounded-md file:bg-neutral-900 file:px-4 file:py-2 file:text-white"
      />

      {uploading && (
        <p role="status" className="text-sm text-gray-500">
          {t.admin.products.uploadingImages}
        </p>
      )}

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
