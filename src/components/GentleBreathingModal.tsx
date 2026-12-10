import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Sparkles, Wind, X } from 'lucide-react';
import { assetUrl } from '../utils/assets';
import { playBambooTapSound, playZenBellSound } from '../utils/sounds';

interface GentleBreathingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CYCLE_TOTAL_SEC = 14; // 4 вдох + 4 пауза + 6 выдох

export const GentleBreathingModal: React.FC<GentleBreathingModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [totalSec, setTotalSec] = useState(120);
  const [remaining, setRemaining] = useState(120);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [imgErr, setImgErr] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setRunning(false);
      return;
    }
    setFinished(false);
    setRemaining(totalSec);
  }, [isOpen, totalSec]);

  useEffect(() => {
    if (!running || !isOpen) return;
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setFinished(true);
          playZenBellSound();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, isOpen]);

  if (!isOpen) return null;

  const elapsed = totalSec - remaining;
  const cyclePos = elapsed % CYCLE_TOTAL_SEC;
  let phaseLabel = 'Нажми «Начать» и опусти плечи';
  let phaseCue = 'Зубы разомкнуты, взгляд мягкий';
  let scaleClass = 'scale-100';

  if (running) {
    if (cyclePos < 4) {
      phaseLabel = `Вдох носом · ${4 - cyclePos} с`;
      phaseCue = 'Мягко наполняем живот и грудь';
      scaleClass = 'scale-125';
    } else if (cyclePos < 8) {
      phaseLabel = `Тихая пауза · ${8 - cyclePos} с`;
      phaseCue = 'Плечи свободно опущены вниз';
      scaleClass = 'scale-125';
    } else {
      phaseLabel = `Длинный выдох · ${14 - cyclePos} с`;
      phaseCue = 'С выдохом отпускаем рабочее напряжение';
      scaleClass = 'scale-95';
    }
  } else if (finished) {
    phaseLabel = 'Пауза завершена';
    phaseCue = 'Почувствуй тепло в ладонях и спокойный пульс';
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-800 overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-36 bg-stone-900 overflow-hidden">
          {!imgErr ? (
            <img
              src={assetUrl('/src/assets/images/zen_antistress_tea_1796903063056.jpg')}
              alt="Чашка тёплого чая у окна"
              referrerPolicy="no-referrer"
              onError={() => setImgErr(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#1B1F1C] to-[#263025]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть паузу дыхания"
            className="absolute top-3 right-3 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-black/45 text-white hover:bg-black/65"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="absolute bottom-3 left-5 right-5 text-white">
            <div className="flex items-center gap-1.5 text-xs text-[#D4B98C]">
              <Wind className="w-3.5 h-3.5" />
              <span>Перезагрузка в кабинете · ритм 4–4–6</span>
            </div>
            <h3 className="font-display text-2xl font-semibold">Две минуты тишины</h3>
          </div>
        </div>

        <div className="p-6 text-center space-y-5">
          {/* Выбор длительности */}
          <div className="inline-flex p-1 rounded-xl bg-white dark:bg-[#121412] border border-stone-200 dark:border-stone-800">
            {[
              { sec: 60, label: '1 мин' },
              { sec: 120, label: '2 мин' },
              { sec: 180, label: '3 мин' },
            ].map((opt) => (
              <button
                key={opt.sec}
                type="button"
                onClick={() => {
                  playBambooTapSound();
                  setRunning(false);
                  setTotalSec(opt.sec);
                  setRemaining(opt.sec);
                  setFinished(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  totalSec === opt.sec
                    ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Дыхательный круг */}
          <div className="py-4 flex flex-col items-center justify-center">
            <div
              className={`w-36 h-36 rounded-full bg-[#4B754A]/15 dark:bg-[#85AD84]/15 border-2 border-[#4B754A]/60 dark:border-[#85AD84]/60 flex items-center justify-center transition-transform duration-1000 ease-in-out ${scaleClass}`}
            >
              <div className="w-24 h-24 rounded-full bg-[#4B754A] dark:bg-[#85AD84] text-white dark:text-[#121412] flex flex-col items-center justify-center shadow-lg">
                <span className="font-mono-num text-2xl font-semibold">
                  {String(Math.floor(remaining / 60)).padStart(2, '0')}:
                  {String(remaining % 60).padStart(2, '0')}
                </span>
              </div>
            </div>

            <div className="mt-5">
              <p className="text-base font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                {phaseLabel}
              </p>
              <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                {phaseCue}
              </p>
            </div>
          </div>

          {finished && (
            <div className="rounded-xl bg-[#4B754A]/10 dark:bg-[#85AD84]/15 border border-[#4B754A]/30 p-3 text-xs text-[#4B754A] dark:text-[#85AD84] flex items-center justify-center gap-2">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>Умница! Сделай глоток тёплой воды перед следующим делом.</span>
            </div>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                playBambooTapSound();
                if (finished) {
                  setRemaining(totalSec);
                  setFinished(false);
                }
                setRunning((r) => !r);
              }}
              className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90"
            >
              {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{running ? 'Пауза' : finished ? 'Ещё раз' : 'Начать паузу'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playBambooTapSound();
                setRunning(false);
                setRemaining(totalSec);
                setFinished(false);
              }}
              aria-label="Сбросить таймер дыхания"
              className="min-h-[46px] min-w-[46px] flex items-center justify-center rounded-xl border border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
