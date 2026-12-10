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
  onSelectDefaultTheme: (next: ThemeMode) => void;
  onUpdateProfile: (next: UserProfile) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => void;
  onOpenTour: () => void;
  onClose: () => void;
}

type NumericFieldKey =
  | 'heightCm'
  | 'currentWeightKg'
  | 'targetWeightKg'
  | 'proteinPerKg'
  | 'fatPerKg'
  | 'carbsPerKg'
  | 'dailyCalories'
  | 'proteinTargetG'
  | 'fatTargetG'
  | 'carbsTargetG'
  | 'satFatLimitG'
  | 'fiberTargetG'
  | 'waterTargetMl';

function extractNumTexts(p: UserProfile): Record<NumericFieldKey, string> {
  return {
    heightCm: String(p.heightCm),
    currentWeightKg: String(p.currentWeightKg),
    targetWeightKg: String(p.targetWeightKg),
    proteinPerKg: String(p.proteinPerKg),
    fatPerKg: String(p.fatPerKg),
    carbsPerKg: String(p.carbsPerKg),
    dailyCalories: String(p.dailyCalories),
    proteinTargetG: String(p.proteinTargetG),
    fatTargetG: String(p.fatTargetG),
    carbsTargetG: String(p.carbsTargetG),
    satFatLimitG: String(p.satFatLimitG),
    fiberTargetG: String(p.fiberTargetG),
    waterTargetMl: String(p.waterTargetMl),
  };
}

const NUMERIC_BOUNDS: Record<
  NumericFieldKey,
  { min: number; max: number; decimals: number; recalc: boolean }
> = {
  heightCm: { min: 130, max: 215, decimals: 0, recalc: true },
  currentWeightKg: { min: 30, max: 200, decimals: 1, recalc: true },
  targetWeightKg: { min: 30, max: 180, decimals: 1, recalc: false },
  proteinPerKg: { min: 0.6, max: 2.5, decimals: 1, recalc: true },
  fatPerKg: { min: 0.4, max: 1.8, decimals: 1, recalc: true },
  carbsPerKg: { min: 0.8, max: 5.5, decimals: 1, recalc: true },
  dailyCalories: { min: 1000, max: 3500, decimals: 0, recalc: true },
  proteinTargetG: { min: 35, max: 240, decimals: 0, recalc: false },
  fatTargetG: { min: 25, max: 160, decimals: 0, recalc: false },
  carbsTargetG: { min: 50, max: 450, decimals: 0, recalc: false },
  satFatLimitG: { min: 6, max: 35, decimals: 0, recalc: false },
  fiberTargetG: { min: 12, max: 60, decimals: 0, recalc: false },
  waterTargetMl: { min: 900, max: 4000, decimals: 0, recalc: false },
};

function roundWithDecimals(val: number, decimals: number): number {
  const factor = decimals === 0 ? 1 : Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

export const ProfileAndBackupModal: React.FC<ProfileAndBackupModalProps> = ({
  isOpen,
  profile,
  onSelectDefaultTheme,
  onUpdateProfile,
  onExportBackup,
  onImportBackup,
  onOpenTour,
  onClose,
}) => {
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [numTexts, setNumTexts] = useState<Record<NumericFieldKey, string>>(() =>
    extractNumTexts(profile)
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<string | null>(null);
  const [updateReady, setUpdateReady] = useState<boolean>(() => isPwaUpdateAvailable());
  const fileInputRef = useRef<HTMLInputElement>(null);
  const prevOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !prevOpenRef.current) {
      setDraft(profile);
      setNumTexts(extractNumTexts(profile));
      setStatusMsg(null);
      setConfirmReset(false);
      setUpdateMsg(null);
      setUpdateReady(isPwaUpdateAvailable());
    }
    prevOpenRef.current = isOpen;
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const applyRecalculate = (
    base: UserProfile,
    patch: Partial<UserProfile>,
    preserveField?: NumericFieldKey
  ): UserProfile => {
    const merged = { ...base, ...patch };
    if (merged.macroCalcMode === 'manual' && !('goalMode' in patch)) {
      setDraft(merged);
      const nextTexts = extractNumTexts(merged);
      if (preserveField) nextTexts[preserveField] = numTexts[preserveField];
      setNumTexts(nextTexts);
      return merged;
    }
    const customKcal =
      'customDailyCalories' in patch
        ? patch.customDailyCalories
        : merged.customDailyCalories;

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
        customDailyCalories: customKcal,
      }
    );
    const updated =
      merged.macroCalcMode === 'manual'
        ? {
            ...merged,
            satFatLimitG: recalculated.satFatLimitG,
            fiberTargetG: recalculated.fiberTargetG,
          }
        : { ...merged, ...recalculated };
    setDraft(updated);
    const nextTexts = extractNumTexts(updated);
    if (preserveField) nextTexts[preserveField] = numTexts[preserveField];
    setNumTexts(nextTexts);
    return updated;
  };

  const handleNumericChange = (field: NumericFieldKey, raw: string) => {
    setNumTexts((prev) => ({ ...prev, [field]: raw }));
    const normalized = raw.replace(',', '.').trim();
    if (!normalized || normalized.endsWith('.')) return;
    const parsed = Number(normalized);
    const bounds = NUMERIC_BOUNDS[field];
    if (!Number.isFinite(parsed) || parsed < bounds.min || parsed > bounds.max) return;
    const clean = roundWithDecimals(parsed, bounds.decimals);

    if (bounds.recalc) {
      const isCalorieField = field === 'dailyCalories';
      const customKcal = isCalorieField ? clean : draft.customDailyCalories;
      const merged = {
        ...draft,
        [field]: clean,
        customDailyCalories: customKcal,
      };
      if (merged.macroCalcMode === 'per_kg') {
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
            customDailyCalories: customKcal,
          }
        );
        const updated = { ...merged, ...recalculated };
        setDraft(updated);
        const synced = extractNumTexts(updated);
        synced[field] = raw;
        setNumTexts(synced);
      } else {
        setDraft(merged);
      }
    } else {
      setDraft((prev) => ({ ...prev, [field]: clean }));
    }
  };

  const handleNumericBlur = (field: NumericFieldKey) => {
    const bounds = NUMERIC_BOUNDS[field];
    const normalized = numTexts[field].replace(',', '.').trim();
    const parsed = Number(normalized);
    const valid = Number.isFinite(parsed) && normalized !== '';
    const clamped = valid
      ? roundWithDecimals(Math.max(bounds.min, Math.min(bounds.max, parsed)), bounds.decimals)
      : draft[field];

    if (bounds.recalc && draft.macroCalcMode === 'per_kg') {
      const isCalorieField = field === 'dailyCalories';
      const customKcal = isCalorieField ? clamped : draft.customDailyCalories;
      const merged = {
        ...draft,
        [field]: clamped,
        customDailyCalories: customKcal,
      };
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
          customDailyCalories: customKcal,
        }
      );
      const updated = { ...merged, ...recalculated };
      setDraft(updated);
      setNumTexts(extractNumTexts(updated));
    } else {
      const updated = { ...draft, [field]: clamped };
      setDraft(updated);
      setNumTexts((prev) => ({ ...prev, [field]: String(clamped) }));
    }
  };

  const handleCalcModeSwitch = (mode: MacroCalcMode) => {
    if (mode === 'per_kg') {
      const safeWeight = Math.max(30, draft.currentWeightKg);
      const pPerKg = Math.round((draft.proteinTargetG / safeWeight) * 10) / 10;
      const fPerKg = Math.round((draft.fatTargetG / safeWeight) * 10) / 10;
      const cPerKg = Math.round((draft.carbsTargetG / safeWeight) * 10) / 10;
      applyRecalculate(
        { ...draft, macroCalcMode: 'per_kg' },
        {
          macroCalcMode: 'per_kg',
          proteinPerKg: pPerKg,
          fatPerKg: fPerKg,
          carbsPerKg: cPerKg,
        }
      );
    } else {
      setDraft({ ...draft, macroCalcMode: 'manual' });
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    let finalDraft = { ...draft };
    (Object.keys(NUMERIC_BOUNDS) as NumericFieldKey[]).forEach((field) => {
      const bounds = NUMERIC_BOUNDS[field];
      const normalized = numTexts[field].replace(',', '.').trim();
      const parsed = Number(normalized);
      if (normalized !== '' && Number.isFinite(parsed)) {
        finalDraft[field] = roundWithDecimals(
          Math.max(bounds.min, Math.min(bounds.max, parsed)),
          bounds.decimals
        );
      }
    });
    if (finalDraft.macroCalcMode === 'per_kg') {
      const recalculated = calculateTargetsFromProfile(
        finalDraft.heightCm,
        finalDraft.currentWeightKg,
        finalDraft.age,
        finalDraft.goalMode,
        {
          macroCalcMode: finalDraft.macroCalcMode,
          proteinPerKg: finalDraft.proteinPerKg,
          fatPerKg: finalDraft.fatPerKg,
          carbsPerKg: finalDraft.carbsPerKg,
        }
      );
      finalDraft = { ...finalDraft, ...recalculated };
    }
    setDraft(finalDraft);
    setNumTexts(extractNumTexts(finalDraft));
    onUpdateProfile(finalDraft);
    setStatusMsg('Твои настройки бережно сохранены.');
  };

  const handleRequestNotifications = async () => {
    if (!('Notification' in window)) {
      setStatusMsg('Системные уведомления не поддерживаются этим браузером — мягкие напоминания будут появляться прямо в приложении.');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      setStatusMsg('Отлично! Буду деликатно напоминать о воде.');
    } else {
      setStatusMsg('Хорошо, оставила только тёплые подсказки внутри приложения.');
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
            <div className="flex items-center gap-2">
              <h3 className="font-display text-2xl font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                Профиль, КБЖУ и копия
              </h3>
              <span
                title="裕 — душевный покой · 湯 — тепло"
                className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-serif font-medium bg-[#9A7B4F]/10 dark:bg-[#D4B98C]/15 text-[#9A7B4F] dark:text-[#D4B98C] border border-[#9A7B4F]/25 dark:border-[#D4B98C]/30"
              >
                裕 · 湯
              </span>
            </div>
            <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
              Ю-Баланс · всё хранится только у тебя на телефоне · {draft.city}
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

        {/* Тема по умолчанию, гид и установка на iPhone */}
        <div className="mt-5 space-y-4 pb-5 border-b border-stone-200 dark:border-stone-800">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => {
                playBambooTapSound();
                onOpenTour();
              }}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-medium text-[#1E211E] dark:text-[#EFECE6] hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors"
            >
              <HelpCircle className="w-4 h-4 text-[#4B754A] dark:text-[#85AD84]" />
              <span>Гид по Ю-Балансу</span>
            </button>
            <PWAInstallButton />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                Вид по умолчанию при открытии
              </h4>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Быстро переключить тему в любой момент можно иконкой рядом с «Профиль»
              </p>
            </div>
            <div className="inline-flex p-1 rounded-xl bg-white dark:bg-[#121412] border border-stone-200 dark:border-stone-800 shrink-0">
              <button
                type="button"
                onClick={() => {
                  playBambooTapSound();
                  const updated: UserProfile = { ...draft, defaultTheme: 'light' };
                  setDraft(updated);
                  onSelectDefaultTheme('light');
                  onUpdateProfile(updated);
                  setStatusMsg('Дневная тема выбрана по умолчанию.');
                }}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                  draft.defaultTheme === 'light'
                    ? 'bg-[#4B754A] text-white'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Дневная</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playBambooTapSound();
                  const updated: UserProfile = { ...draft, defaultTheme: 'dark' };
                  setDraft(updated);
                  onSelectDefaultTheme('dark');
                  onUpdateProfile(updated);
                  setStatusMsg('Ночная тема выбрана по умолчанию.');
                }}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                  draft.defaultTheme === 'dark'
                    ? 'bg-[#85AD84] text-[#121412]'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Ночная</span>
              </button>
            </div>
          </div>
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
                  type="text"
                  inputMode="decimal"
                  value={numTexts.heightCm}
                  onChange={(e) => handleNumericChange('heightCm', e.target.value)}
                  onBlur={() => handleNumericBlur('heightCm')}
                  className="mt-1 w-full min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                />
              </label>
              <label className="block">
                <span className="text-xs text-stone-500 dark:text-stone-400">Вес (кг)</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={numTexts.currentWeightKg}
                  onChange={(e) => handleNumericChange('currentWeightKg', e.target.value)}
                  onBlur={() => handleNumericBlur('currentWeightKg')}
                  className="mt-1 w-full min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                />
              </label>
              <label className="block">
                <span className="text-xs text-stone-500 dark:text-stone-400">Комфорт. вес</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={numTexts.targetWeightKg}
                  onChange={(e) => handleNumericChange('targetWeightKg', e.target.value)}
                  onBlur={() => handleNumericBlur('targetWeightKg')}
                  className="mt-1 w-full min-h-[44px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                />
              </label>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {goalOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => applyRecalculate(draft, { goalMode: opt.id })}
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

            {/* Желаемая норма калорий на день */}
            <div className="rounded-xl bg-white dark:bg-[#121412] border border-stone-200 dark:border-stone-800 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#1E211E] dark:text-[#EFECE6]">
                      Желаемая норма калорий на день
                    </span>
                    {draft.customDailyCalories ? (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#4B754A]/10 text-[#4B754A] dark:bg-[#85AD84]/15 dark:text-[#85AD84] font-medium">
                        Своя норма
                      </span>
                    ) : (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400">
                        По формуле
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">
                    {draft.customDailyCalories
                      ? `Твоя персональная цель: ${draft.dailyCalories} ккал (углеводы подстроились автоматически)`
                      : `Рассчитано по формуле для 162 см и ${draft.currentWeightKg} кг`}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative w-32">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={numTexts.dailyCalories}
                      onChange={(e) => handleNumericChange('dailyCalories', e.target.value)}
                      onBlur={() => handleNumericBlur('dailyCalories')}
                      className="w-full min-h-[42px] rounded-xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-300 dark:border-stone-700 px-3 pr-11 text-sm font-mono-num font-semibold text-[#1E211E] dark:text-[#EFECE6] text-right"
                    />
                    <span className="absolute right-3 top-2.5 text-xs text-stone-400 pointer-events-none">
                      ккал
                    </span>
                  </div>
                </div>
              </div>

              {/* Пресеты быстрого выбора калорийности */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-stone-100 dark:border-stone-800/80">
                <span className="text-[11px] text-stone-400 mr-0.5">Быстро:</span>
                {[
                  { label: '1400 ккал · Мягко', kcal: 1400, isFormula: false },
                  {
                    label: `${
                      calculateTargetsFromProfile(
                        draft.heightCm,
                        draft.currentWeightKg,
                        draft.age,
                        draft.goalMode,
                        {
                          macroCalcMode: 'per_kg',
                          proteinPerKg: draft.proteinPerKg,
                          fatPerKg: draft.fatPerKg,
                          customDailyCalories: null,
                        }
                      ).dailyCalories
                    } ккал · Формула`,
                    kcal: calculateTargetsFromProfile(
                      draft.heightCm,
                      draft.currentWeightKg,
                      draft.age,
                      draft.goalMode,
                      {
                        macroCalcMode: 'per_kg',
                        proteinPerKg: draft.proteinPerKg,
                        fatPerKg: draft.fatPerKg,
                        customDailyCalories: null,
                      }
                    ).dailyCalories,
                    isFormula: true,
                  },
                  { label: '1500 ккал · Баланс', kcal: 1500, isFormula: false },
                  { label: '1600 ккал · Сытно', kcal: 1600, isFormula: false },
                ].map((item) => {
                  const isCurrent = draft.dailyCalories === item.kcal;
                  return (
                    <button
                      key={`${item.kcal}-${item.isFormula}`}
                      type="button"
                      onClick={() => {
                        playBambooTapSound();
                        if (item.isFormula) {
                          applyRecalculate(draft, { customDailyCalories: null });
                        } else {
                          applyRecalculate(draft, {
                            customDailyCalories: item.kcal,
                            dailyCalories: item.kcal,
                          });
                        }
                      }}
                      className={`min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                        isCurrent
                          ? 'border-[#4B754A] bg-[#4B754A]/10 text-[#4B754A] dark:border-[#85AD84] dark:bg-[#85AD84]/15 dark:text-[#85AD84]'
                          : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400 hover:border-stone-400'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}

                {draft.customDailyCalories && (
                  <button
                    type="button"
                    onClick={() => {
                      playBambooTapSound();
                      applyRecalculate(draft, { customDailyCalories: null });
                    }}
                    className="text-[11px] text-[#9A7B4F] dark:text-[#D4B98C] underline hover:opacity-80 ml-auto whitespace-nowrap"
                  >
                    Сбросить к формуле
                  </button>
                )}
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
                      type="text"
                      inputMode="decimal"
                      value={numTexts.proteinPerKg}
                      onChange={(e) => handleNumericChange('proteinPerKg', e.target.value)}
                      onBlur={() => handleNumericBlur('proteinPerKg')}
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
                      type="text"
                      inputMode="decimal"
                      value={numTexts.fatPerKg}
                      onChange={(e) => handleNumericChange('fatPerKg', e.target.value)}
                      onBlur={() => handleNumericBlur('fatPerKg')}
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
                      type="text"
                      inputMode="decimal"
                      value={numTexts.carbsPerKg}
                      onChange={(e) => handleNumericChange('carbsPerKg', e.target.value)}
                      onBlur={() => handleNumericBlur('carbsPerKg')}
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
                      onClick={() => applyRecalculate(draft, { proteinPerKg: preset.p })}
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
                    type="text"
                    inputMode="numeric"
                    value={numTexts.dailyCalories}
                    onChange={(e) => handleNumericChange('dailyCalories', e.target.value)}
                    onBlur={() => handleNumericBlur('dailyCalories')}
                    className="mt-1 w-full min-h-[42px] rounded-xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-stone-500 dark:text-stone-400">Белок (г)</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={numTexts.proteinTargetG}
                    onChange={(e) => handleNumericChange('proteinTargetG', e.target.value)}
                    onBlur={() => handleNumericBlur('proteinTargetG')}
                    className="mt-1 w-full min-h-[42px] rounded-xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-stone-500 dark:text-stone-400">Жиры (г)</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={numTexts.fatTargetG}
                    onChange={(e) => handleNumericChange('fatTargetG', e.target.value)}
                    onBlur={() => handleNumericBlur('fatTargetG')}
                    className="mt-1 w-full min-h-[42px] rounded-xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-stone-500 dark:text-stone-400">Углеводы (г)</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={numTexts.carbsTargetG}
                    onChange={(e) => handleNumericChange('carbsTargetG', e.target.value)}
                    onBlur={() => handleNumericBlur('carbsTargetG')}
                    className="mt-1 w-full min-h-[42px] rounded-xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-stone-500 dark:text-stone-400">Насыщ. жиры ≤ (г)</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={numTexts.satFatLimitG}
                    onChange={(e) => handleNumericChange('satFatLimitG', e.target.value)}
                    onBlur={() => handleNumericBlur('satFatLimitG')}
                    className="mt-1 w-full min-h-[42px] rounded-xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-stone-500 dark:text-stone-400">Клетчатка ≥ (г)</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={numTexts.fiberTargetG}
                    onChange={(e) => handleNumericChange('fiberTargetG', e.target.value)}
                    onBlur={() => handleNumericBlur('fiberTargetG')}
                    className="mt-1 w-full min-h-[42px] rounded-xl bg-[#F7F4EE] dark:bg-[#1B1F1C] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                  />
                </label>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs text-stone-500 dark:text-stone-400">Насыщ. жиры ≤ (г)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={numTexts.satFatLimitG}
                  onChange={(e) => handleNumericChange('satFatLimitG', e.target.value)}
                  onBlur={() => handleNumericBlur('satFatLimitG')}
                  className="mt-1 w-full min-h-[42px] rounded-xl bg-white dark:bg-[#121412] border border-stone-300 dark:border-stone-700 px-3 text-sm font-mono-num text-[#1E211E] dark:text-[#EFECE6]"
                />
              </label>
              <label className="block">
                <span className="text-xs text-stone-500 dark:text-stone-400">Норма воды (мл)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={numTexts.waterTargetMl}
                  onChange={(e) => handleNumericChange('waterTargetMl', e.target.value)}
                  onBlur={() => handleNumericBlur('waterTargetMl')}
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
                  Вернуть рост 162 см, вес 57 кг и базовые ориентиры ({DEFAULT_PROFILE.dailyCalories} ккал, {DEFAULT_PROFILE.waterTargetMl} мл воды)? Дневник и рецепты не пропадут.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playBambooTapSound();
                      const resetNext: UserProfile = {
                        ...DEFAULT_PROFILE,
                        defaultTheme: draft.defaultTheme,
                        soundEffectsEnabled: draft.soundEffectsEnabled,
                        lastBackupAt: draft.lastBackupAt,
                      };
                      setDraft(resetNext);
                      setNumTexts(extractNumTexts(resetNext));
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
                Обновление «Ю-Баланс»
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
                    setUpdateMsg('У тебя уже самая свежая версия «Ю-Баланс».');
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
