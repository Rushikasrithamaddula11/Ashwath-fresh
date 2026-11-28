import { Product } from '../types/ecommerce';

export const setPageSEO = ({
  title,
  description,
  keywords,
  image,
  url,
}: {
  title: string;
  description?: string;
  keywords?: string;
  image?: string;
  url?: string;
}) => {
  if (typeof document === 'undefined') return;
  document.title = `${title} | ASHWATH Fresh`;

  const setMeta = (selector: string, attr: string, content?: string) => {
    if (!content) return;
    let el = document.querySelector(selector);
    if (!el) {
      el = document.createElement('meta');
      if (selector.includes('property=')) {
        const prop = selector.match(/property="([^"]+)"/)?.[1];
        if (prop) el.setAttribute('property', prop);
      } else if (selector.includes('name=')) {
        const name = selector.match(/name="([^"]+)"/)?.[1];
        if (name) el.setAttribute('name', name);
      }
      document.head.appendChild(el);
    }
    el.setAttribute(attr, content);
  };

  setMeta('meta[name="description"]', 'content', description);
  setMeta('meta[name="keywords"]', 'content', keywords);
  setMeta('meta[property="og:title"]', 'content', `${title} | ASHWATH Fresh`);
  setMeta('meta[property="og:description"]', 'content', description);
  setMeta('meta[property="og:image"]', 'content', image);
  setMeta('meta[property="og:url"]', 'content', url || window.location.href);
};

export const injectProductStructuredData = (product: Product | null) => {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById('ashwath-product-ld');
  if (existing) existing.remove();
  if (!product) return;

  const script = document.createElement('script');
  script.id = 'ashwath-product-ld';
  script.type = 'application/ld+json';
  script.text = JSON.stringify({
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name: product.name,
    image: product.images?.length ? product.images : [product.imageUrl],
    description: product.description,
    brand: {
      '@type': 'Brand',
      name: 'ASHWATH Fresh',
    },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price: product.price,
      availability:
        product.stock > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
    },
    ...(product.rating && product.reviewCount
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: product.rating,
            reviewCount: product.reviewCount,
          },
        }
      : {}),
  });
  document.head.appendChild(script);
};
