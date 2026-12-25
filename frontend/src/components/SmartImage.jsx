import { useState } from 'react';

/**
 * Image with a graceful branded fallback when the URL is missing or fails to load.
 */
export default function SmartImage({ src, alt = '', className = '', ...rest }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const failed = !src || failedSrc === src;

  if (failed) {
    return (
      <div
        className={`img-fallback ${className}`.trim()}
        role="img"
        aria-label={alt || 'Image placeholder'}
      >
        <span aria-hidden="true">{alt ? alt.trim().charAt(0).toUpperCase() : '🍽️'}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => setFailedSrc(src)}
      {...rest}
    />
  );
}
