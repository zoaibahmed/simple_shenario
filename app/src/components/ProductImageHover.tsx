import './ProductImageHover.css'

const WEBP_RENDITIONS: Record<string, string> = {
  '/assets/serum-main.jpeg': '/assets/home-serum-packshot.webp',
  '/assets/cream-main.jpeg': '/assets/home-cream-packshot.webp',
  '/assets/serum-lifestyle.jpg': '/assets/home-serum-lifestyle-960.webp',
  '/assets/cream-lifestyle.jpg': '/assets/home-cream-lifestyle-960.webp',
}

type ProductImageHoverProps = {
  name: string
  image: string
  alternateImage: string
  eager?: boolean
}

export default function ProductImageHover({ name, image, alternateImage, eager = false }: ProductImageHoverProps) {
  const primaryWebp = WEBP_RENDITIONS[image]
  const alternateWebp = WEBP_RENDITIONS[alternateImage]

  return (
    <div className="product-image-switch">
      <picture>
        {primaryWebp && <source type="image/webp" srcSet={primaryWebp} />}
        <img
          className="product-image-switch-primary"
          src={image}
          alt={name}
          width="1200"
          height="800"
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : 'auto'}
          decoding="async"
        />
      </picture>
      <picture>
        {alternateWebp && <source type="image/webp" srcSet={alternateWebp} />}
        <img
          className="product-image-switch-alternate"
          src={alternateImage}
          alt=""
          aria-hidden="true"
          width="960"
          height="640"
          loading="lazy"
          fetchPriority="low"
          decoding="async"
        />
      </picture>
    </div>
  )
}
