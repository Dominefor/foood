import React, { useEffect, useRef, useState } from 'react';
import { Bell, Download, HelpCircle, Moon, RefreshCw, RotateCcw, Sun, Upload, Volume2, VolumeX, X } from 'lucide-react';
import type { GoalMode, MacroCalcMode, ThemeMode, UserProfile } from '../types';
import { applyPwaUpdate, checkForPwaUpdate, isPwaUpdateAvailable } from '../utils/pwaUpdate';
import { playBambooTapSound, playWaterDropSound, setGlobalSoundEnabled } from '../utils/sounds';
import { calculateTargetsFromProfile, DEFAULT_PROFILE } from '../utils/storage';
import { PWAInstallButton } from './PWAControls';

interface ProfileAndBackupModalProps {
  isOpen: boolean;
  profile: UserProfile;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onUpdateProfile: (next: UserProfile) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => void;
  onOpenTour: () => void;
  onClose: () => void;
}

export const ProfileAndBackupModal: React.FC<ProfileAndBackupModalProps> = ({
  isOpen,
  profile,
  theme,
  onToggleTheme,
  onUpdateProfile,
  onExportBackup,
  onImportBackup,
  onOpenTour,
  onClose,
}) => {
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<string | null>(null);
  const [updateReady, setUpdateReady] = useState<boolean>(() => isPwaUpdateAvailable());
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setDraft(profile);
      setStatusMsg(null);
      setConfirmReset(false);
      setUpdateMsg(null);
      setUpdateReady(isPwaUpdateAvailable());
    }
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const handleRecalculatePerKg = (patch: Partial<UserProfile>) => {
    const merged = { ...draft, ...patch };
    const recalculated = calculateTargetsFromProfile(
      merged.heightCm,
      merged.currentWeightKg,
      merged.age,
      merged.goalMode,
      {
        macroCalcMode: merged.macroCalcMode,
        proteinPerKg: merged.proteinPerKg,
        fatPerKg: merged.fatPerKg,
        carbsPerKg: merged.carbsPerKg,
      }
    );
    setDraft({ ...merged, ...recalculated });
  };

  const handleCalcModeSwitch = (mode: MacroCalcMode) => {
    if (mode === 'per_kg') {
      const pPerKg = Math.round((draft.proteinTargetG / draft.currentWeightKg) * 10) / 10;
      const fPerKg = Math.round((draft.fatTargetG / draft.currentWeightKg) * 10) / 10;
      const cPerKg = Math.round((draft.carbsTargetG / draft.currentWeightKg) * 10) / 10;
      handleRecalculatePerKg({
        macroCalcMode: 'per_kg',
        proteinPerKg: pPerKg,
        fatPerKg: fPerKg,
        carbsPerKg: cPerKg,
      });
    } else {
      setDraft({ ...draft, macroCalcMode: 'manual' });
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(draft);
    setStatusMsg('Твои настройки бережно сохранены.');
  };

  const handleRequestNotifications = async () => {
    if (!('Notification' in window)) {
      setStatusMsg('Системные уведомления не поддерживаются этим браузером — мягкие напоминания будут появляться прямо в приложении.');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      setStatusMsg('Отлично! Будем деликатно напоминать о воде.');
    } else {
      setStatusMsg('Хорошо, оставили только тёплые подсказки внутри приложения.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        onImportBackup(String(reader.result || ''));
        setStatusMsg('Резервная копия успешно восстановлена!');
      } catch (err) {
        setStatusMsg(err instanceof Error ? err.message : 'Не удалось прочитать файл.');
      }
    };
    reader.readAsText(file);
  };

  const goalOptions: { id: GoalMode; label: string }[] = [
    { id: 'gentle_loss', label: 'Мягкое снижение и удержание' },
    { id: 'maintenance', label: 'Комфортное удержание веса' },
    { id: 'cholesterol_focus', label: 'Акцент на холестерин' },
  ];

  const lastBackupFormatted = profile.lastBackupAt
    ? new Date(profile.lastBackupAt).toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'long',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Ещё не создавалась';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-200 dark:border-stone-800 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-stone-300 dark:bg-stone-700 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
          <div>
            <h3 className="font-display text-2xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
              Профиль, ориентиры КБЖУ и копия
            </h3>
            <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
              Всё хранится у тебя на телефоне · {draft.city}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть профиль"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-200/70 dark:hover:bg-stone-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Тема, гид и установка на iPhone */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 pb-5 border-b border-stone-200 dark:border-stone-800">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#D4B98C]" />
              ) : (
                <Moon className="w-4 h-4 text-[#4B754A]" />
              )}
              <span>{theme === 'dark' ? 'Светлая тема' : 'Тёмный дзен'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playBambooTapSound();
                onOpenTour();
              }}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors"
            >
              <HelpCircle className="w-4 h-4 text-[#4B754A] dark:text-[#85AD84]" />
              <span>Гид по Мидори</span>
            </button>
          </div>
          <PWAInstallButton />
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-5">
          {/* Параметры */}
          <div>
            <h4 className="text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6] mb-3">
              Твои параметры
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="block">
                <span className="text-xs text-stone-500 dark:text-stone-400">Имя</span>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="mt-1 w-full min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-sm text-[#1E211E] dark:text-[#EFECE6]"
                />
              </label>
              <label className="block">
                <span className="text-xs text-stone-500 dark:text-stone-400">Рост (см)</span>
                <input
                  type="number"
                  min={140}
                  max={200}
                  value={draft.heightCm}
                  onChange={(e) =>
                    handleRecalculatePerKg({ heightCm: Number(e.target.value) || 170 })
                  }
                  className="mt-1 w-full min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                />
              </label>
              <label className="block">
                <span className="text-xs text-stone-500 dark:text-stone-400">Вес (кг)</span>
                <input
                  type="number"
                  step="0.5"
                  min={40}
                  max={140}
                  value={draft.currentWeightKg}
                  onChange={(e) =>
                    handleRecalculatePerKg({ currentWeightKg: Number(e.target.value) || 63 })
                  }
                  className="mt-1 w-full min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                />
              </label>
              <label className="block">
                <span className="text-xs text-stone-500 dark:text-stone-400">Комфорт. вес</span>
                <input
                  type="number"
                  step="0.5"
                  min={40}
                  max={120}
                  value={draft.targetWeightKg}
                  onChange={(e) =>
                    setDraft({ ...draft, targetWeightKg: Number(e.target.value) || 59 })
                  }
                  className="mt-1 w-full min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                />
              </label>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {goalOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleRecalculatePerKg({ goalMode: opt.id })}
                  className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                    draft.goalMode === opt.id
                      ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                      : 'bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Настройка ориентиров КБЖУ: на кг веса ИЛИ точными цифрами */}
          <div className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                Ориентиры по КБЖУ
              </h4>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#121412] border border-stone-200 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => handleCalcModeSwitch('per_kg')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    draft.macroCalcMode === 'per_kg'
                      ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                      : 'text-stone-600 dark:text-stone-400'
                  }`}
                >
                  На кг веса
                </button>
                <button
                  type="button"
                  onClick={() => handleCalcModeSwitch('manual')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    draft.macroCalcMode === 'manual'
                      ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                      : 'text-stone-600 dark:text-stone-400'
                  }`}
                >
                  Свои цифры
                </button>
              </div>
            </div>

            {draft.macroCalcMode === 'per_kg' ? (
              <div className="space-y-3 rounded-xl bg-white dark:bg-[#121412] border border-stone-200 dark:border-stone-800 p-4">
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  Укажи граммы на 1 кг твоего веса ({draft.currentWeightKg} кг) — итог пересчитается сам:
                </p>
                <div className="grid grid-cols-3 gap-3">
                  <label className="block">
                    <span className="text-xs text-stone-500 dark:text-stone-400">
                      Белок (г/кг)
                    </span>
                    <input
                      type="number"
                      step="0.1"
                      min={0.8}
                      max={2.5}
                      value={draft.proteinPerKg}
                      onChange={(e) =>
                        handleRecalculatePerKg({
                          proteinPerKg: Math.max(0.5, Number(e.target.value) || 1.35),
                        })
                      }
                      className="mt-1 w-full min-h-[42px] rounded-xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                    />
                    <span className="mt-1 block text-[11px] font-mono-num text-[#4B754A] dark:text-[#85AD84]">
                      = {draft.proteinTargetG} г
                    </span>
                  </label>

                  <label className="block">
                    <span className="text-xs text-stone-500 dark:text-stone-400">
                      Жиры (г/кг)
                    </span>
                    <input
                      type="number"
                      step="0.1"
                      min={0.5}
                      max={1.5}
                      value={draft.fatPerKg}
                      onChange={(e) =>
                        handleRecalculatePerKg({
                          fatPerKg: Math.max(0.4, Number(e.target.value) || 0.9),
                        })
                      }
                      className="mt-1 w-full min-h-[42px] rounded-xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                    />
                    <span className="mt-1 block text-[11px] font-mono-num text-[#4B754A] dark:text-[#85AD84]">
                      = {draft.fatTargetG} г
                    </span>
                  </label>

                  <label className="block">
                    <span className="text-xs text-stone-500 dark:text-stone-400">
                      Углеводы (г/кг)
                    </span>
                    <input
                      type="number"
                      step="0.1"
                      min={1.0}
                      max={5.0}
                      value={draft.carbsPerKg}
                      onChange={(e) =>
                        handleRecalculatePerKg({
                          carbsPerKg: Math.max(0.8, Number(e.target.value) || 2.8),
                        })
                      }
                      className="mt-1 w-full min-h-[42px] rounded-xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                    />
                    <span className="mt-1 block text-[11px] font-mono-num text-[#4B754A] dark:text-[#85AD84]">
                      = {draft.carbsTargetG} г
                    </span>
                  </label>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {[
                    { label: 'Б 1,2 г/кг (мягко)', p: 1.2 },
                    { label: 'Б 1,4 г/кг (баланс)', p: 1.4 },
                    { label: 'Б 1,6 г/кг (тонус)', p: 1.6 },
                  ].map((preset) => (
                    <button
                      key={preset.p}
                      type="button"
                      onClick={() => handleRecalculatePerKg({ proteinPerKg: preset.p })}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors ${
                        Math.abs(draft.proteinPerKg - preset.p) < 0.05
                          ? 'border-[#4B754A] text-[#4B754A] dark:border-[#85AD84] dark:text-[#85AD84]'
                          : 'border-stone-200 dark:border-stone-700 text-stone-500 dark:text-stone-400'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 rounded-xl bg-white dark:bg-[#121412] border border-stone-200 dark:border-stone-800 p-4">
                <label className="block">
                  <span className="text-xs text-stone-500 dark:text-stone-400">Калории (ккал)</span>
                  <input
                    type="number"
                    min={1200}
                    step={10}
                    value={draft.dailyCalories}
                    onChange={(e) =>
                      setDraft({ ...draft, dailyCalories: Number(e.target.value) || 1700 })
                    }
                    className="mt-1 w-full min-h-[42px] rounded-xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-stone-500 dark:text-stone-400">Белок (г)</span>
                  <input
                    type="number"
                    min={40}
                    value={draft.proteinTargetG}
                    onChange={(e) =>
                      setDraft({ ...draft, proteinTargetG: Number(e.target.value) || 85 })
                    }
                    className="mt-1 w-full min-h-[42px] rounded-xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-stone-500 dark:text-stone-400">Жиры (г)</span>
                  <input
                    type="number"
                    min={30}
                    value={draft.fatTargetG}
                    onChange={(e) =>
                      setDraft({ ...draft, fatTargetG: Number(e.target.value) || 55 })
                    }
                    className="mt-1 w-full min-h-[42px] rounded-xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-stone-500 dark:text-stone-400">Углеводы (г)</span>
                  <input
                    type="number"
                    min={60}
                    value={draft.carbsTargetG}
                    onChange={(e) =>
                      setDraft({ ...draft, carbsTargetG: Number(e.target.value) || 180 })
                    }
                    className="mt-1 w-full min-h-[42px] rounded-xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-stone-500 dark:text-stone-400">Насыщ. жиры ≤ (г)</span>
                  <input
                    type="number"
                    min={8}
                    value={draft.satFatLimitG}
                    onChange={(e) =>
                      setDraft({ ...draft, satFatLimitG: Number(e.target.value) || 16 })
                    }
                    className="mt-1 w-full min-h-[42px] rounded-xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-stone-500 dark:text-stone-400">Клетчатка ≥ (г)</span>
                  <input
                    type="number"
                    min={15}
                    value={draft.fiberTargetG}
                    onChange={(e) =>
                      setDraft({ ...draft, fiberTargetG: Number(e.target.value) || 28 })
                    }
                    className="mt-1 w-full min-h-[42px] rounded-xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                  />
                </label>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs text-stone-500 dark:text-stone-400">Насыщ. жиры ≤ (г)</span>
                <input
                  type="number"
                  min={8}
                  max={30}
                  value={draft.satFatLimitG}
                  onChange={(e) =>
                    setDraft({ ...draft, satFatLimitG: Number(e.target.value) || 16 })
                  }
                  className="mt-1 w-full min-h-[42px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                />
              </label>
              <label className="block">
                <span className="text-xs text-stone-500 dark:text-stone-400">Норма воды (мл)</span>
                <input
                  type="number"
                  min={1000}
                  step={50}
                  value={draft.waterTargetMl}
                  onChange={(e) =>
                    setDraft({ ...draft, waterTargetMl: Number(e.target.value) || 1850 })
                  }
                  className="mt-1 w-full min-h-[42px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                />
              </label>
            </div>

            <p className="text-xs text-stone-600 dark:text-stone-400 font-mono-num">
              Итого на день: {draft.dailyCalories} ккал · Б {draft.proteinTargetG} г · Ж{' '}
              {draft.fatTargetG} г · У {draft.carbsTargetG} г · Клетчатка {draft.fiberTargetG} г
            </p>
          </div>

          {/* Напоминания о воде */}
          <div className="pt-4 border-t border-stone-200 dark:border-stone-800">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                  Напоминания о воде
                </h4>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Деликатные напоминания днём, тишина ночью с 22:00 до 08:00
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setDraft({ ...draft, waterRemindersEnabled: !draft.waterRemindersEnabled })
                }
                className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold transition-colors ${
                  draft.waterRemindersEnabled
                    ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                    : 'bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
                }`}
              >
                {draft.waterRemindersEnabled ? 'Включены' : 'Выключены'}
              </button>
            </div>

            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs text-stone-500 dark:text-stone-400">Интервал</span>
                <select
                  value={draft.waterReminderIntervalMin}
                  onChange={(e) =>
                    setDraft({ ...draft, waterReminderIntervalMin: Number(e.target.value) })
                  }
                  className="mt-1 w-full min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-sm text-[#1E211E] dark:text-[#EFECE6]"
                >
                  <option value={60}>Каждый 1 час</option>
                  <option value={90}>Каждые 1,5 часа</option>
                  <option value={120}>Каждые 2 часа</option>
                </select>
              </label>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={handleRequestNotifications}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors"
                >
                  <Bell className="w-4 h-4" />
                  <span>Разрешить пуш-уведомления</span>
                </button>
              </div>
            </div>
          </div>

          {/* Звуки и тактильный отклик */}
          <div className="pt-4 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between gap-4">
            <div className="flex items-start gap-2.5">
              {draft.soundEffectsEnabled ? (
                <Volume2 className="w-4 h-4 text-[#4B754A] dark:text-[#85AD84] mt-0.5 shrink-0" />
              ) : (
                <VolumeX className="w-4 h-4 text-stone-400 mt-0.5 shrink-0" />
              )}
              <div>
                <h4 className="text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                  Мягкие звуки воды и бамбука
                </h4>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Тихие капли при записи воды и отклик нажатий без внешних файлов
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const nextSound = !draft.soundEffectsEnabled;
                const updated = { ...draft, soundEffectsEnabled: nextSound };
                setDraft(updated);
                setGlobalSoundEnabled(nextSound);
                onUpdateProfile(updated);
                if (nextSound) {
                  playWaterDropSound();
                }
              }}
              className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold transition-colors shrink-0 ${
                draft.soundEffectsEnabled
                  ? 'bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412]'
                  : 'bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
              }`}
            >
              {draft.soundEffectsEnabled ? 'Включены' : 'Без звука'}
            </button>
          </div>

          <div className="space-y-2.5">
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              Сохранить настройки
            </button>

            {/* Сброс к среднестатистическим ориентирам */}
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => {
                  playBambooTapSound();
                  setConfirmReset(true);
                }}
                className="w-full min-h-[42px] rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-200/50 dark:hover:bg-stone-800 inline-flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Сбросить к средним ориентирам</span>
              </button>
            ) : (
              <div className="rounded-xl border border-[#D4B98C]/60 bg-[#D4B98C]/12 p-3 space-y-2">
                <p className="text-xs text-[#1E211E] dark:text-[#EFECE6]">
                  Вернуть рост 170 см, вес 63 кг и средние ориентиры ({DEFAULT_PROFILE.dailyCalories} ккал, {DEFAULT_PROFILE.waterTargetMl} мл воды)? Дневник и рецепты не пропадут.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playBambooTapSound();
                      const resetNext: UserProfile = {
                        ...DEFAULT_PROFILE,
                        soundEffectsEnabled: draft.soundEffectsEnabled,
                        lastBackupAt: draft.lastBackupAt,
                      };
                      setDraft(resetNext);
                      onUpdateProfile(resetNext);
                      setConfirmReset(false);
                      setStatusMsg('Параметры возвращены к средним комфортным ориентирам.');
                    }}
                    className="flex-1 min-h-[38px] rounded-lg bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-xs font-semibold"
                  >
                    Да, сбросить параметры
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[38px] px-3 rounded-lg border border-stone-300 dark:border-stone-700 text-xs text-stone-600 dark:text-stone-300"
                  >
                    Отмена
                  </button>
                </div>
              </div>
            )}
          </div>
        </form>

        {/* Резервное копирование базы */}
        <div className="mt-6 pt-5 border-t border-stone-200 dark:border-stone-800">
          <div>
            <h4 className="text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
              Резервная копия данных
            </h4>
            <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
              Раз в неделю выгружай базу в «Файлы» iPhone, чтобы при чистке Safari ничего не потерялось.
            </p>
            <p className="mt-1.5 text-xs text-stone-500 dark:text-[#D4B98C]">
              Последняя копия: {lastBackupFormatted}
            </p>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label className="text-xs text-stone-500 dark:text-stone-400 flex items-center gap-2">
              <span>Напоминать:</span>
              <select
                value={draft.backupReminderDays}
                onChange={(e) => {
                  const updated = { ...draft, backupReminderDays: Number(e.target.value) };
                  setDraft(updated);
                  onUpdateProfile(updated);
                }}
                className="min-h-[40px] rounded-lg bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-2.5 text-xs text-[#1E211E] dark:text-[#EFECE6]"
              >
                <option value={7}>раз в 7 дней</option>
                <option value={14}>раз в 14 дней</option>
                <option value={30}>раз в 30 дней</option>
              </select>
            </label>
          </div>

          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                onExportBackup();
                setStatusMsg('Резервная копия выгружена!');
              }}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 text-white dark:bg-[#D4B98C] dark:text-[#121412] text-xs font-semibold hover:opacity-90 transition-opacity"
            >
              <Download className="w-4 h-4" />
              <span>Выгрузить копию (.json)</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors"
            >
              <Upload className="w-4 h-4" />
              <span>Загрузить из файла</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
        </div>

        {/* Обновление версии приложения */}
        <div className="mt-6 pt-5 border-t border-stone-200 dark:border-stone-800">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                Обновление «Мидори»
              </h4>
              <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                Обновления подтягиваются без удаления ярлыка с экрана «Домой» — все твои записи останутся на месте.
              </p>
            </div>
            {updateReady ? (
              <button
                type="button"
                onClick={() => {
                  playBambooTapSound();
                  applyPwaUpdate();
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#4B754A] text-white dark:bg-[#85AD84] dark:text-[#121412] text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Обновить сейчас</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={checkingUpdate}
                onClick={async () => {
                  playBambooTapSound();
                  setCheckingUpdate(true);
                  setUpdateMsg(null);
                  const result = await checkForPwaUpdate();
                  setCheckingUpdate(false);
                  if (result === 'updated') {
                    setUpdateReady(true);
                    setUpdateMsg('Найдена новая версия! Нажми «Обновить сейчас» — дневник и рецепты сохранятся.');
                  } else if (result === 'offline') {
                    setUpdateMsg('Сейчас нет интернета — проверь, когда появится сеть.');
                  } else if (result === 'up-to-date') {
                    setUpdateMsg('У тебя уже самая свежая версия «Мидори».');
                  } else {
                    setUpdateMsg('Автообновление активно — просто обнови страницу при появлении сети.');
                  }
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] hover:bg-stone-200/60 dark:hover:bg-stone-800 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-60 transition-colors"
              >
                <RefreshCw className={`w-4 h-4 text-[#4B754A] dark:text-[#85AD84] ${checkingUpdate ? 'animate-spin' : ''}`} />
                <span>{checkingUpdate ? 'Проверяем...' : 'Проверить обновление'}</span>
              </button>
            )}
          </div>
          {updateMsg && (
            <p className="mt-2.5 text-xs font-medium text-[#4B754A] dark:text-[#85AD84]">
              {updateMsg}
            </p>
          )}
        </div>

        {statusMsg && (
          <p className="mt-4 text-xs font-medium text-[#4B754A] dark:text-[#85AD84]">
            {statusMsg}
          </p>
        )}
      </div>
    </div>
  );
};
