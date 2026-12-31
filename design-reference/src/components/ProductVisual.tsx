import React, { useState } from 'react';
import type { Product } from '../types/domain';
import { ProductIllustration } from './StationeryIllustrations';

interface ProductVisualProps {
  name: string;
  imageUrl: string | null;
  illustrationKey: Product['illustration_key'];
  className?: string;
  enableHoverCrossfade?: boolean;
  hovered?: boolean;
}

/**
 * Renders warm-framed studio photography or rich layered SVG stationery artwork.
 * Supports subtle 1.08 zoom and crossfade to an alternate visual angle on hover.
 */
export const ProductVisual: React.FC<ProductVisualProps> = ({
  name,
  imageUrl,
  illustrationKey,
  className = '',
  enableHoverCrossfade = false,
  hovered = false,
}) => {
  const [failed, setFailed] = useState(false);

  if (imageUrl && !failed) {
    return (
      <div className={`photo-warm-frame relative overflow-hidden ${className}`}>
        <img
          src={imageUrl}
          alt={name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            enableHoverCrossfade && hovered ? 'scale-[1.08]' : 'scale-100'
          }`}
        />
        {enableHoverCrossfade && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-300 ease-out ${
              hovered ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {/* Second-angle studio crop crossfade (detail zoom & subtle warm shift) */}
            <img
              src={imageUrl}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-bottom scale-[1.22] brightness-[0.98] contrast-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-tr from-navy/20 via-transparent to-accent/10" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-surface-muted ${className}`}
      role="img"
      aria-label={name}
    >
      <div
        className={`h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          enableHoverCrossfade && hovered ? 'scale-[1.08]' : 'scale-100'
        }`}
      >
        <ProductIllustration illustrationKey={illustrationKey} angle={1} className="h-full w-full" />
      </div>
      {enableHoverCrossfade && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ease-out ${
            hovered ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <ProductIllustration illustrationKey={illustrationKey} angle={2} className="h-full w-full" />
        </div>
      )}
    </div>
  );
};
