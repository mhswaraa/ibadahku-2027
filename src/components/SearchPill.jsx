import { Search, X } from 'lucide-react';

/**
 * Kolom pencarian pill yang dipakai ulang di Jurnal (Muhasabah, Doa, Kajian).
 */
export default function SearchPill({
  value,
  onChange,
  placeholder = 'Cari...',
  ariaLabel,
  className = '',
}) {
  return (
    <div
      className={`flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-white border border-[#dce7cb] focus-within:border-[#4b8326] shadow-2xs transition-colors ${className}`}
    >
      <Search className="w-4 h-4 text-[#4b8326] shrink-0" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel || placeholder}
        enterKeyHint="search"
        autoComplete="off"
        className="search-input flex-1 min-w-0 bg-transparent text-xs font-semibold text-[#1f2e17] placeholder:text-[#8a997f] placeholder:font-medium focus:outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Hapus pencarian"
          className="p-1 rounded-full text-[#68775e] hover:bg-[#eef3e4] hover:text-[#1f2e17] shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
