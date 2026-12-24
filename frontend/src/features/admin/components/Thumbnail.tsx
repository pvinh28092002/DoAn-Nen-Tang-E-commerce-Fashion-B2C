import { productImageUrl } from "../../products/utils";

export default function Thumbnail({ url }: { url?: string | null }) {
  return (
    <div className="size-12 shrink-0 overflow-hidden rounded-control bg-surface">
      {url && <img key={url} src={productImageUrl(url, 112)} alt="" loading="lazy"
        className="size-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />}
    </div>
  );
}
