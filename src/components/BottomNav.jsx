import { Home, BookOpen, NotebookPen, BarChart3, Plus } from 'lucide-react';

const LEFT_ITEMS = [
  { id: 'home', label: 'Beranda', icon: Home },
  { id: 'tilawah', label: 'Tilawah', icon: BookOpen },
];

const RIGHT_ITEMS = [
  { id: 'journal', label: 'Jurnal', icon: NotebookPen },
  { id: 'stats', label: 'Laporan', icon: BarChart3 },
];

function NavButton({ id, label, icon: Icon, activeTab, onChange }) {
  const isActive = activeTab === id;
  return (
    <button
      type="button"
      onClick={() => onChange(id)}
      aria-current={isActive ? 'page' : undefined}
      className={`relative flex flex-col items-center justify-center gap-1 py-2 rounded-2xl transition-all duration-200 active:scale-95 ${
        isActive
          ? 'bg-[#4b8326] text-white shadow-sm shadow-[#4b8326]/30'
          : 'text-[#68775e] hover:text-[#38661a] hover:bg-[#eef3e4]/80'
      }`}
    >
      <Icon className="w-[18px] h-[18px]" strokeWidth={isActive ? 2.4 : 1.9} />
      <span
        className={`text-[10px] leading-none tracking-tight ${
          isActive ? 'font-bold' : 'font-medium'
        }`}
      >
        {label}
      </span>
    </button>
  );
}

export default function BottomNav({ activeTab, onChange, onQuickAdd }) {
  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-40 px-3 pointer-events-none"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      <nav
        aria-label="Navigasi Utama"
        className="floating-nav pointer-events-auto max-w-md mx-auto rounded-3xl px-2 py-1.5 grid grid-cols-5 gap-1 items-end"
      >
        {LEFT_ITEMS.map((item) => (
          <NavButton
            key={item.id}
            {...item}
            activeTab={activeTab}
            onChange={onChange}
          />
        ))}

        {/* Tombol Quick-Add global di tengah */}
        <div className="flex flex-col items-center -mt-7">
          <button
            type="button"
            onClick={onQuickAdd}
            aria-label="Catat cepat: tilawah, sedekah, kebaikan, atau doa"
            title="Catat Cepat"
            className="quick-add-fab w-14 h-14 rounded-full flex items-center justify-center text-white active:scale-95 transition-transform"
          >
            <Plus className="w-7 h-7" strokeWidth={2.6} />
          </button>
          <span className="text-[10px] leading-none tracking-tight font-bold text-[#38661a] mt-1 select-none">
            Catat
          </span>
        </div>

        {RIGHT_ITEMS.map((item) => (
          <NavButton
            key={item.id}
            {...item}
            activeTab={activeTab}
            onChange={onChange}
          />
        ))}
      </nav>
    </div>
  );
}
