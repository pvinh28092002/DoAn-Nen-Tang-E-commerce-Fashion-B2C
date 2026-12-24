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
  const { t } = useLanguage();
  const labels = t.admin.products;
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

  function moveImage(from: number, to: number) {
    const next = [...images];
    next.splice(from, 1);
    next.splice(to, 0, images[from]);
    onChange(next);
  }

  const handleRemove = (imageUrl: string) => {
    onChange(images.filter((image) => image !== imageUrl));
  };

  return (
    <div className="space-y-3">
      <p className="block text-sm font-medium">
        {t.admin.products.productImages}
      </p>

      <div className="flex flex-wrap gap-3">
        {images.map((imageUrl, index) => (
          <div
            key={imageUrl}
            className="relative w-32 overflow-hidden rounded-lg border"
          >
            <img
              src={imageUrl}
              alt={labels.productImages + " " + (index + 1)}
              className="h-28 w-full object-cover"
            />

            <button
              type="button"
              aria-label={t.common.remove + " " + (index + 1)}
              onClick={() => handleRemove(imageUrl)}
              disabled={disabled || uploading}
              className="absolute right-1 top-1 rounded-full bg-black/70 px-2 py-1 text-xs text-white"
            >
              X
            </button>
            {index === 0 ? (
              <p className="bg-black py-2 text-center text-xs text-white">{labels.thumbnail}</p>
            ) : (
              <button
                type="button"
                disabled={disabled || uploading}
                onClick={() => moveImage(index, 0)}
                className="block w-full py-2 text-xs underline"
              >{labels.setThumbnail}</button>
            )}
            <div className="flex border-t">
              <button
                type="button"
                aria-label={labels.moveEarlier + " " + (index + 1)}
                disabled={disabled || uploading || index === 0}
                onClick={() => moveImage(index, index - 1)}
                className="flex-1 py-1 hover:bg-gray-100 disabled:opacity-30"
              >←</button>
              <button
                type="button"
                aria-label={labels.moveLater + " " + (index + 1)}
                disabled={disabled || uploading || index === images.length - 1}
                onClick={() => moveImage(index, index + 1)}
                className="flex-1 border-l py-1 hover:bg-gray-100 disabled:opacity-30"
              >→</button>
            </div>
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
