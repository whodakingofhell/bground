import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-[#E2DBD0] bg-[#FAF8F4]">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <img
            src="/brand/bground-icon.png"
            alt="BGround emblem"
            className="h-8 w-8 rounded-lg border border-[#E2DBD0] object-cover"
          />
          <div>
            <p className="text-sm font-semibold text-[#1F1B18]">BGround</p>
            <p className="text-xs text-[#6B6259]">
              Zero-credit local background removal &amp; 1–30s social reel studio.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#5E564E]">
          <Link href="/studio" className="hover:text-[#1F1B18]">
            Studio
          </Link>
          <Link href="/support" className="hover:text-[#1F1B18]">
            Support
          </Link>
          <Link href="/auth" className="hover:text-[#1F1B18]">
            Sign in
          </Link>
          <a
            href="https://mark-chester-santos-portfolio.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#1F1B18]"
          >
            Built by Mark Chester ↗
          </a>
          <span className="text-[#6F665C]">© {new Date().getFullYear()} BGround Studio</span>
        </div>
      </div>
    </footer>
  );
}
