import Image from 'next/image';
import Link from 'next/link';

export default function Brand({ className = '' }) {
    return (
        <Link href="/" className={`flex items-center gap-2 ${className}`}>
            {/* The logo file is white on transparent, so invert it on the light theme */}
            <Image
                src="https://cms8ydvfu8qmbdmt.public.blob.vercel-storage.com/logo.webp"
                alt=""
                width={24}
                height={24}
                className="object-contain invert dark:invert-0"
                loader={({ src }) => src}
                priority
            />
            <span className="font-display text-xl font-bold text-slate-900 dark:text-white">BingePal</span>
        </Link>
    );
}
