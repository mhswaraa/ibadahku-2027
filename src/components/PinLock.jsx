import { useState, useEffect, useCallback } from 'react';
import { Lock, ShieldCheck, Delete, X, AlertTriangle } from 'lucide-react';

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

export default function PinLock({
  mode = 'unlock', // 'unlock' | 'setup' | 'verify'
  expectedPin = '',
  title,
  subtitle,
  onSuccess,
  onCancel,
  onEmergencyReset,
}) {
  const [digits, setDigits] = useState('');
  const [firstPin, setFirstPin] = useState('');
  const [step, setStep] = useState(1);
  const [errorMsg, setErrorMsg] = useState('');
  const [isShaking, setIsShaking] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const triggerError = useCallback((message) => {
    setErrorMsg(message);
    setIsShaking(true);
    setTimeout(() => {
      setDigits('');
      setIsShaking(false);
    }, 360);
  }, []);

  const handleComplete = useCallback(
    (code) => {
      if (mode === 'unlock' || mode === 'verify') {
        if (code === String(expectedPin)) {
          setErrorMsg('');
          onSuccess?.(code);
        } else {
          triggerError('PIN salah, silakan coba lagi');
        }
        return;
      }

      if (mode === 'setup') {
        if (step === 1) {
          setFirstPin(code);
          setStep(2);
          setDigits('');
          setErrorMsg('');
        } else if (code === firstPin) {
          setErrorMsg('');
          onSuccess?.(code);
        } else {
          setStep(1);
          setFirstPin('');
          triggerError('Konfirmasi PIN tidak cocok, ulangi dari awal');
        }
      }
    },
    [mode, expectedPin, step, firstPin, onSuccess, triggerError]
  );

  const handleDigit = useCallback(
    (num) => {
      if (isShaking) return;
      setErrorMsg('');
      setDigits((prev) => {
        if (prev.length >= 4) return prev;
        const next = prev + num;
        if (next.length === 4) {
          setTimeout(() => handleComplete(next), 90);
        }
        return next;
      });
    },
    [isShaking, handleComplete]
  );

  const handleBackspace = useCallback(() => {
    if (isShaking) return;
    setDigits((prev) => prev.slice(0, -1));
    setErrorMsg('');
  }, [isShaking]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (showResetConfirm) return;
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Escape' && onCancel) {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDigit, handleBackspace, onCancel, showResetConfirm]);

  const resolvedTitle =
    title ||
    (mode === 'setup'
      ? step === 1
        ? 'Buat PIN Baru'
        : 'Konfirmasi PIN Baru'
      : mode === 'verify'
        ? 'Verifikasi PIN Saat Ini'
        : 'IbadahKu 2027');

  const resolvedSubtitle =
    subtitle ||
    (mode === 'setup'
      ? step === 1
        ? 'Masukkan 4 digit angka untuk mengunci aplikasi'
        : 'Masukkan kembali 4 digit PIN yang sama'
      : mode === 'verify'
        ? 'Masukkan PIN lama untuk melanjutkan'
        : 'Masukkan 4 digit PIN untuk membuka catatan ibadah');

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#f4f7ee] px-6 py-8 animate-fade-in">
      <div className="w-full max-w-xs flex flex-col items-center">
        {onCancel && (
          <div className="w-full flex justify-end mb-2">
            <button
              type="button"
              onClick={onCancel}
              className="p-2 rounded-full text-[#68775e] hover:bg-white hover:text-[#1f2e17] transition-colors"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Ikon & Header */}
        <div className="w-16 h-16 rounded-3xl hero-gradient flex items-center justify-center text-white mb-5 shadow-lg">
          {mode === 'setup' ? (
            <ShieldCheck className="w-8 h-8" strokeWidth={2} />
          ) : (
            <Lock className="w-7 h-7" strokeWidth={2} />
          )}
        </div>

        <h1 className="text-xl font-extrabold text-[#1f2e17] text-center">
          {resolvedTitle}
        </h1>
        <p className="text-xs text-[#68775e] text-center mt-1.5 max-w-[240px]">
          {resolvedSubtitle}
        </p>

        {/* Indikator 4 Titik PIN */}
        <div
          className={`flex items-center gap-4 my-7 ${isShaking ? 'animate-shake' : ''}`}
          aria-label={`PIN terisi ${digits.length} dari 4 digit`}
        >
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < digits.length;
            return (
              <div
                key={idx}
                className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
                  errorMsg
                    ? 'border-rose-500 bg-rose-500 scale-110'
                    : filled
                      ? 'border-[#4b8326] bg-[#4b8326] scale-110 shadow-sm shadow-[#4b8326]/40'
                      : 'border-[#c5d7aa] bg-white'
                }`}
              />
            );
          })}
        </div>

        {/* Pesan Error */}
        <div className="h-5 mb-3 flex items-center justify-center">
          {errorMsg && (
            <p className="text-xs font-semibold text-rose-600 text-center">
              {errorMsg}
            </p>
          )}
        </div>

        {/* Keypad Numerik 3x4 */}
        <div className="w-full grid grid-cols-3 gap-3">
          {KEYPAD_ROWS.flat().map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => handleDigit(num)}
              className="num-tabular h-14 rounded-2xl bg-white border border-[#dce7cb] text-xl font-bold text-[#1f2e17] shadow-2xs hover:bg-[#ebf3dc]/70 active:scale-95 active:bg-[#dcecc3] transition-all"
            >
              {num}
            </button>
          ))}

          {onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              className="h-14 rounded-2xl text-xs font-bold text-[#68775e] hover:bg-white/80 active:scale-95 transition-all"
            >
              Batal
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="num-tabular h-14 rounded-2xl bg-white border border-[#dce7cb] text-xl font-bold text-[#1f2e17] shadow-2xs hover:bg-[#ebf3dc]/70 active:scale-95 active:bg-[#dcecc3] transition-all"
          >
            0
          </button>

          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Hapus digit"
            className="h-14 rounded-2xl bg-white/80 border border-[#dce7cb] flex items-center justify-center text-[#5c6d52] hover:bg-rose-50 hover:text-rose-600 active:scale-95 transition-all"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        {mode === 'unlock' && onEmergencyReset && (
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="mt-7 text-xs font-semibold text-[#7b8b70] hover:text-[#4b8326] transition-colors"
          >
            Lupa PIN?
          </button>
        )}
      </div>

      {/* Modal Konfirmasi Reset PIN Darurat */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-[#1f2e17]/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-sm bg-white rounded-3xl p-5 shadow-xl animate-slide-up">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-[#1f2e17]">
                  Hapus Kunci PIN?
                </h2>
                <p className="text-xs text-[#68775e]">Pemulihan akses lokal</p>
              </div>
            </div>
            <p className="text-xs text-[#4c5d43] leading-relaxed mb-5">
              Tindakan ini akan menonaktifkan PIN saat ini agar Anda dapat masuk kembali.
              Seluruh catatan ibadah lokal Anda tetap aman dan tidak akan terhapus.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="py-2.5 rounded-full border border-[#dce7cb] text-xs font-bold text-[#5c6d52] hover:bg-[#f4f7ee]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowResetConfirm(false);
                  onEmergencyReset();
                }}
                className="py-2.5 rounded-full bg-amber-500 text-white text-xs font-bold hover:bg-amber-600"
              >
                Nonaktifkan PIN
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}