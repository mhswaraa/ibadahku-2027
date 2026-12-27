import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  CalendarDays,
  CheckCircle2,
  Minus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { db } from '../db/database';
import { toISODate, formatDateShort } from '../utils/format';
import { summarizeQadha } from '../utils/ramadan';

const TYPE_META = {
  debt: {
    label: 'Hutang puasa',
    short: 'Hutang',
    sign: '+',
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    amount: 'text-rose-600',
  },
  paid: {
    label: 'Qadha dibayar',
    short: 'Qadha',
    sign: '-',
    badge: 'bg-[#ebf3dc] text-[#38661a] border-[#c4dfa0]',
    amount: 'text-[#4b8326]',
  },
};

/**
 * Pencatat hutang puasa Ramadhan & qadha yang sudah dibayar sepanjang tahun.
 * Tabel: qadhaLogs { id, date, type: 'debt' | 'paid', days, note, createdAt }
 */
export default function QadhaTrackerModal({ onClose, showToast }) {
  const logs = useLiveQuery(() => db.qadhaLogs.orderBy('id').reverse().toArray(), []);
  const list = logs || [];

  const [formType, setFormType] = useState('debt');
  const [days, setDays] = useState('');
  const [date, setDate] = useState(() => toISODate());
  const [note, setNote] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const summary = useMemo(() => summarizeQadha(list), [list]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numDays = Math.round(Number(days));
    if (!Number.isFinite(numDays) || numDays < 1) {
      showToast('Jumlah hari minimal 1', 'error');
      return;
    }
    if (numDays > 999) {
      showToast('Jumlah hari maksimal 999', 'error');
      return;
    }
    if (!date) {
      showToast('Tanggal wajib diisi', 'error');
      return;
    }
    if (isSaving) return;

    setIsSaving(true);
    try {
      await db.qadhaLogs.add({
        date,
        type: formType,
        days: numDays,
        note: note.trim(),
        createdAt: new Date().toISOString(),
      });
      setDays('');
      setNote('');
      showToast(
        formType === 'debt'
          ? `${numDays} hari hutang puasa dicatat`
          : `Alhamdulillah, qadha ${numDays} hari dicatat`
      );
    } catch (error) {
      showToast(error.message || 'Gagal menyimpan catatan qadha', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (log) => {
    await db.qadhaLogs.delete(log.id);
    showToast('Catatan hutang/qadha dihapus');
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#1f2e17]/45 backdrop-blur-xs flex items-end sm:items-center justify-center animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Hutang dan Qadha Puasa"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 pb-7 shadow-2xl animate-slide-up max-h-[94dvh] overflow-y-auto"
      >
        <div className="w-10 h-1 rounded-full bg-[#dce7cb] mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <CalendarDays className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-[#1f2e17]">
                Hutang &amp; Qadha Puasa
              </h2>
              <p className="text-[11px] text-[#68775e]">
                Catat kewajiban qadha dan cicilan yang sudah dibayar
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pelacak qadha"
            className="p-2 rounded-full text-[#68775e] hover:bg-[#eef3e4] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Ringkasan 3 angka */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="rounded-2xl bg-[#f8faf5] border border-[#e4ecd6] p-3 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#68775e]">
              Hutang
            </p>
            <p className="num-tabular text-2xl font-extrabold text-[#1f2e17] leading-tight mt-1">
              {summary.debt}
            </p>
            <p className="text-[10px] font-semibold text-[#68775e]">hari</p>
          </div>
          <div className="rounded-2xl bg-[#f3f8ea] border border-[#dceac4] p-3 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#4b8326]">
              Sudah Qadha
            </p>
            <p className="num-tabular text-2xl font-extrabold text-[#38661a] leading-tight mt-1">
              {summary.paid}
            </p>
            <p className="text-[10px] font-semibold text-[#68775e]">hari</p>
          </div>
          <div
            className={`rounded-2xl p-3 text-center border ${
              summary.remaining > 0
                ? 'bg-amber-50 border-amber-200'
                : 'bg-[#f3f8ea] border-[#c4dfa0]'
            }`}
          >
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#68775e]">
              Sisa
            </p>
            <p className="num-tabular text-2xl font-extrabold text-[#1f2e17] leading-tight mt-1">
              {summary.remaining}
            </p>
            <p className="text-[10px] font-semibold text-[#68775e]">hari</p>
          </div>
        </div>

        {summary.remaining === 0 && summary.debt > 0 && (
          <div className="mb-4 rounded-2xl bg-[#f3f8ea] border border-[#c4dfa0] px-3.5 py-2.5 flex items-center gap-2 text-[11px] font-semibold text-[#38661a]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Alhamdulillah, seluruh hutang puasa sudah diqadha.
            {summary.excess > 0 ? ` (${summary.excess} hari lebih dari hutang)` : ''}
          </div>
        )}
        {summary.excess > 0 && summary.remaining > 0 && (
          <p className="mb-4 text-[11px] font-semibold text-amber-700">
            Catatan qadha melebihi jumlah hutang sebanyak {summary.excess} hari.
          </p>
        )}

        {/* Form tambah */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-[#f8faf5] border border-[#e4ecd6] p-3.5 space-y-3 mb-5"
        >
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setFormType('debt')}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-extrabold border transition-all active:scale-95 ${
                formType === 'debt'
                  ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                  : 'bg-white text-[#5c6d52] border-[#dce7cb] hover:bg-rose-50'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Hutang
            </button>
            <button
              type="button"
              onClick={() => setFormType('paid')}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-extrabold border transition-all active:scale-95 ${
                formType === 'paid'
                  ? 'bg-[#4b8326] text-white border-[#4b8326] shadow-xs'
                  : 'bg-white text-[#5c6d52] border-[#dce7cb] hover:bg-[#ebf3dc]'
              }`}
            >
              <Minus className="w-3.5 h-3.5" />
              Catat Qadha
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-[#4c5d43] mb-1">
                Jumlah hari
              </label>
              <input
                type="number"
                min="1"
                max="999"
                inputMode="numeric"
                value={days}
                onChange={(e) => setDays(e.target.value)}
                placeholder="Misal: 3"
                className="num-tabular w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#dce7cb] text-sm font-bold focus:outline-none focus:border-[#4b8326]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#4c5d43] mb-1">
                Tanggal
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#dce7cb] text-xs font-semibold focus:outline-none focus:border-[#4b8326]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#4c5d43] mb-1">
              Catatan (opsional)
            </label>
            <input
              type="text"
              value={note}
              maxLength={80}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                formType === 'debt'
                  ? 'Misal: tidak berpuasa karena sakit'
                  : 'Misal: qadha hari Senin'
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#dce7cb] text-xs focus:outline-none focus:border-[#4b8326]"
            />
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="w-full py-3 rounded-full bg-[#4b8326] text-white text-xs font-extrabold hover:bg-[#38661a] active:scale-[0.98] disabled:opacity-60"
          >
            {formType === 'debt' ? 'Simpan Hutang Puasa' : 'Simpan Qadha Puasa'}
          </button>
        </form>

        {/* Riwayat */}
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-extrabold text-[#1f2e17]">Riwayat</h3>
          <span className="num-tabular text-[10px] font-semibold text-[#68775e]">
            {list.length} catatan
          </span>
        </div>

        {list.length === 0 ? (
          <p className="text-xs text-[#68775e] text-center py-5 rounded-2xl bg-[#f8faf5] border border-dashed border-[#dce7cb]">
            Belum ada catatan. Tambahkan hutang puasa atau qadha yang sudah
            dikerjakan di atas.
          </p>
        ) : (
          <div className="space-y-2">
            {list.map((log) => {
              const meta = TYPE_META[log.type] || TYPE_META.debt;
              return (
                <div
                  key={log.id}
                  className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-[#f8faf5] border border-[#e4ecd6]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`num-tabular text-xs font-extrabold px-2 py-0.5 rounded-full border ${meta.badge}`}
                      >
                        {meta.sign}
                        {log.days} hari
                      </span>
                      <span className="text-[11px] font-semibold text-[#4c5d43]">
                        {meta.short}
                      </span>
                      <span className="text-[10px] text-[#68775e]">
                        · {formatDateShort(log.date)}
                      </span>
                    </div>
                    {log.note && (
                      <p className="text-[11px] text-[#68775e] mt-1 truncate">
                        {log.note}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(log)}
                    aria-label="Hapus catatan"
                    className="p-1.5 rounded-lg text-[#7b8b70] hover:bg-rose-50 hover:text-rose-600 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
