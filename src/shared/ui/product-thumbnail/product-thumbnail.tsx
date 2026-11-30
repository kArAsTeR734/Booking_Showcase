'use client';

import { Package } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import { cn } from '../../lib';
import styles from './product-thumbnail.module.css';

export function ProductThumbnail({
    src,
    className,
    sizes,
}: {
    src?: string | null;
    className?: string;
    sizes: string;
}) {
    const [failedSrc, setFailedSrc] = useState<string>();

    return (
        <div className={cn(styles.thumbnail, className)} aria-hidden>
            {src && src !== failedSrc ? (
                <Image src={src} alt="" fill sizes={sizes} onError={() => setFailedSrc(src)} />
            ) : (
                <Package />
            )}
        </div>
    );
}
