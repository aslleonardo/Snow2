import {
  Award,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  RotateCcw,
  Settings,
  Sparkles,
  Timer,
  Trophy,
  Truck,
  User as UserIcon,
  Zap,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { t } from '../game/i18n';
import {
  DifficultyMode,
  LanguageMode,
  MAP_PRESET_CONFIGS,
  MapPresetId,
  ModeCategory,
  PLAY_MODE_CONFIGS,
  PlayMode,
} from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  stormLevel: number;
  coins: number;
  unclaimedQuests: number;
  achievementsUnlocked: number;
  achievementsTotal: number;
  isTouchDevice: boolean;
  playMode: PlayMode;
  difficulty: DifficultyMode;
  mapPreset: MapPresetId;
  language: LanguageMode;
  accountLabel: string | null;
  isNativeApp?: boolean;
  onStart: () => void;
  onChangePlayMode: (mode: PlayMode) => void;
  onChangeDifficulty: (diff: DifficultyMode) => void;
  onChangeMapPreset: (preset: MapPresetId) => void;
  onChangeLanguage: (lang: LanguageMode) => void;
  onOpenQuests: () => void;
  onOpenAchievements: () => void;
  onOpenLeaderboard: () => void;
  onOpenSettings: () => void;
  onOpenNewGame: () => void;
  onOpenAccount: () => void;
}

export function TitleScreen({
  stormLevel,
  coins,
  unclaimedQuests,
  achievementsUnlocked,
  achievementsTotal,
  isTouchDevice,
  playMode,
  difficulty,
  mapPreset,
  language,
  accountLabel,
  isNativeApp = false,
  onStart,
  onChangePlayMode,
  onChangeDifficulty,
  onChangeMapPreset,
  onChangeLanguage,
  onOpenQuests,
  onOpenAchievements,
  onOpenLeaderboard,
  onOpenSettings,
  onOpenNewGame,
  onOpenAccount,
}: TitleScreenProps) {
  const currentConfig = PLAY_MODE_CONFIGS.find((m) => m.id === playMode) || PLAY_MODE_CONFIGS[0];
  const [selectedCategory, setSelectedCategory] = useState<ModeCategory>(currentConfig.category);

  useEffect(() => {
    setSelectedCategory(currentConfig.category);
  }, [currentConfig.category]);

  const modeLabel = (id: PlayMode) => {
    switch (id) {
      case 'shift': return t(language, 'modeShift');
      case 'zen': return t(language, 'modeZen');
      case 'timeAttack': return t(language, 'modeTimeAttack');
      case 'season': return t(language, 'modeSeason');
    }
  };
  const modeBadge = (id: PlayMode) => {
    switch (id) {
      case 'shift': return t(language, 'modeShiftBadge');
      case 'zen': return t(language, 'modeZenBadge');
      case 'timeAttack': return t(language, 'modeTimeAttackBadge');
      case 'season': return t(language, 'modeSeasonBadge');
    }
  };
  const modeGoal = (id: PlayMode) => {
    switch (id) {
      case 'shift': return t(language, 'modeShiftGoal');
      case 'zen': return t(language, 'modeZenGoal');
      case 'timeAttack': return t(language, 'modeTimeAttackGoal');
      case 'season': return t(language, 'modeSeasonGoal');
    }
  };
  const modeRules = (id: PlayMode) => {
    switch (id) {
      case 'shift': return t(language, 'modeShiftRules');
      case 'zen': return t(language, 'modeZenRules');
      case 'timeAttack': return t(language, 'modeTimeAttackRules');
      case 'season': return t(language, 'modeSeasonRules');
    }
  };
  const diffLabel = (id: DifficultyMode) =>
    id === 'easy' ? t(language, 'diffEasy') : id === 'hard' ? t(language, 'diffHard') : t(language, 'diffNormal');
  const mapLabel = (id: MapPresetId) =>
    id === 'alpine_village'
      ? t(language, 'mapAlpineVillage')
      : id === 'frozen_lake'
        ? t(language, 'mapFrozenLake')
        : id === 'arctic_harbor'
          ? t(language, 'mapArcticHarbor')
          : id === 'alpine_canyon'
            ? t(language, 'mapAlpineCanyon')
            : id === 'glacier_summit'
              ? t(language, 'mapGlacierSummit')
              : t(language, 'mapAuto');
  return (
    <div className="title-safe-pad fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto overscroll-contain">
      {/* Top bar: upper-left lockup + upper-right action cluster (stacks cleanly on narrow portrait) */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-start sm:justify-between gap-2.5 sm:gap-4">
        <div className="flex flex-col items-start min-w-0 max-w-xl">
          {/* Bespoke inline SVG emblem + wordmark */}
          <svg
            viewBox="0 0 420 126"
            className="title-logo-svg w-[210px] sm:w-[270px] md:w-[390px] h-auto drop-shadow-[0_4px_18px_rgba(22,34,48,0.28)]"
            aria-label="Pinecrest Plow"
          >
            {/* Mountain silhouette crest mark */}
            <g transform="translate(6, 12)">
              <path
                d="M8 62 L32 22 L50 48 L66 14 L92 62 Z"
                fill="#2B5B45"
                stroke="#162230"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <path d="M58 30 L66 14 L74 30 L66 25 Z" fill="#F5EFE4" />
              <path d="M24 36 L32 22 L40 36 L32 32 Z" fill="#F5EFE4" />
              {/* Stylized curved plow blade swoosh across base */}
              <path
                d="M2 58 Q46 50 98 58 L93 70 Q46 62 7 70 Z"
                fill="#E07A22"
                stroke="#162230"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
            </g>
            {/* Bold storybook display typography */}
            <text
              x="116"
              y="58"
              fill="#162230"
              fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
              fontWeight="800"
              fontSize="44"
              letterSpacing="-1.2"
              stroke="#F5EFE4"
              strokeWidth="7"
              paintOrder="stroke"
            >
              Pinecrest
            </text>
            <text
              x="118"
              y="99"
              fill="#D95F2B"
              fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
              fontWeight="800"
              fontSize="40"
              letterSpacing="-0.8"
              stroke="#162230"
              strokeWidth="7"
              paintOrder="stroke"
            >
              Plow
            </text>
          </svg>

          {/* Category Tabs: Adventure vs Challenge & Difficulty */}
          <div className="title-compact-gap mt-3 sm:mt-4 flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-xl bg-[rgba(22,34,48,0.92)] p-1 border border-white/20">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('adventure');
                  if (currentConfig.category !== 'adventure') {
                    onChangePlayMode('shift');
                  }
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-display font-bold transition-all ${
                  selectedCategory === 'adventure'
                    ? 'bg-[#2B6E4E] text-[#FBF7F0] shadow-sm'
                    : 'text-[#C8DDF0] hover:text-[#F5EFE4] hover:bg-white/10'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>{t(language, 'modeCategoryAdventure')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('challenge');
                  if (currentConfig.category !== 'challenge') {
                    onChangePlayMode('timeAttack');
                  }
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-display font-bold transition-all ${
                  selectedCategory === 'challenge'
                    ? 'bg-[#D95F2B] text-[#FBF7F0] shadow-sm'
                    : 'text-[#C8DDF0] hover:text-[#F5EFE4] hover:bg-white/10'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>{t(language, 'modeCategoryChallenge')}</span>
              </button>
            </div>

            <div className="flex items-center gap-1 rounded-xl bg-[rgba(22,34,48,0.92)] p-1 border border-white/20">
              {(['easy', 'normal', 'hard'] as DifficultyMode[]).map((id) => {
                const active = difficulty === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onChangeDifficulty(id)}
                    className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-display font-bold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#E6A93B] text-[#162230]'
                        : 'text-[#C8DDF0] hover:text-[#F5EFE4] hover:bg-white/10'
                    }`}
                  >
                    {diffLabel(id)}
                    {id === 'hard' ? ' +40%' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Mode Cards for Active Category */}
          <div className="title-compact-gap mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-xl">
            {PLAY_MODE_CONFIGS.filter((m) => m.category === selectedCategory).map((m) => {
              const active = playMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangePlayMode(m.id)}
                  className={`text-left rounded-xl p-2.5 sm:p-3 transition-all duration-150 cursor-pointer ${
                    active
                      ? 'bg-[rgba(26,40,56,0.95)] border-2 border-[#FFD452] shadow-[0_4px_16px_rgba(0,0,0,0.3)] ring-1 ring-[#FFD452]/40'
                      : 'bg-[rgba(22,34,48,0.85)] border border-white/15 hover:border-white/30 hover:bg-[rgba(26,40,56,0.9)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div
                        className={`flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg ${
                          active
                            ? m.category === 'challenge'
                              ? 'bg-[#D95F2B] text-white'
                              : 'bg-[#2B6E4E] text-white'
                            : 'bg-white/10 text-[#C8DDF0]'
                        }`}
                      >
                        {m.icon === 'truck' && <Truck className="w-4 h-4" />}
                        {m.icon === 'sparkles' && <Sparkles className="w-4 h-4" />}
                        {m.icon === 'timer' && <Timer className="w-4 h-4" />}
                        {m.icon === 'calendar' && <Calendar className="w-4 h-4" />}
                      </div>
                      <div>
                        <div className="font-display font-bold text-xs sm:text-sm text-[#F5EFE4] leading-tight">
                          {modeLabel(m.id)}
                        </div>
                        <div className="text-[10px] text-[#A6E1FA] font-medium leading-none mt-0.5">
                          {modeBadge(m.id)}
                        </div>
                      </div>
                    </div>
                    {active ? (
                      <CheckCircle2 className="w-4 h-4 text-[#FFD452] shrink-0" />
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-white/20 shrink-0" />
                    )}
                  </div>

                  <p className="mt-1.5 text-[11px] text-[#B8CCE0] leading-snug">
                    {m.id === 'shift'
                      ? t(language, 'modeShiftDesc')
                      : m.id === 'zen'
                        ? t(language, 'modeZenDesc')
                        : m.id === 'timeAttack'
                          ? t(language, 'modeTimeAttackDesc')
                          : t(language, 'modeSeasonDesc')}
                  </p>

                  <div className="mt-2 pt-1.5 border-t border-white/10 space-y-1">
                    <div className="text-[10px] sm:text-[11px] text-[#F5EFE4] font-medium leading-tight">
                      <span className="text-[#FFD452] font-bold">{t(language, 'goalTitle')}: </span>
                      <span className="text-[#E2EEF8]">{modeGoal(m.id)}</span>
                    </div>
                    <div className="text-[9px] sm:text-[10px] text-[#9FC0DC] leading-tight">
                      <span className="text-[#89C7E8] font-bold">{t(language, 'rulesTitle')}: </span>
                      <span>{modeRules(m.id)}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Primary Action Button (dynamically reflects chosen mode) */}
          <div className="title-compact-gap mt-3 flex flex-wrap items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={onStart}
              className="title-start-btn font-display font-bold text-sm sm:text-base tracking-tight bg-[#D95F2B] hover:bg-[#C65222] active:translate-y-[1px] text-[#FBF7F0] px-6 sm:px-8 py-2.5 sm:py-3 rounded-xl border-2 border-[#162230] shadow-[0_4px_0_#162230] transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162230] focus-visible:ring-offset-2"
            >
              {playMode === 'shift'
                ? stormLevel > 1 || coins > 0
                  ? `${t(language, 'continueStorm')} ${stormLevel}`
                  : t(language, 'startShift')
                : playMode === 'zen'
                  ? t(language, 'startZen')
                  : playMode === 'timeAttack'
                    ? t(language, 'startTimeAttack')
                    : t(language, 'startSeason')}
            </button>

            {playMode === 'shift' && (stormLevel > 1 || coins > 0) && (
              <button
                type="button"
                onClick={onOpenNewGame}
                className="title-sec-btn flex items-center gap-1.5 font-display font-bold text-xs sm:text-sm bg-[rgba(22,34,48,0.88)] hover:bg-[rgba(32,48,66,0.96)] text-[#F5EFE4] px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-xl border border-white/20 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#E6A93B]" />
                <span>{t(language, 'newGame')}</span>
              </button>
            )}

            <PWAInstallButton variant="title" />

            {coins > 0 && (
              <div className="title-sec-btn text-xs sm:text-sm font-semibold text-[#162230] tabular-nums bg-[rgba(245,239,228,0.88)] px-3 py-2 rounded-lg border border-[#162230]/20 whitespace-nowrap">
                ${coins} {t(language, 'savedCoins')}
              </div>
            )}
          </div>

          {/* City Map & Landscape Selector */}
          <div className="title-compact-gap mt-2 flex flex-wrap items-center gap-1 rounded-xl bg-[rgba(22,34,48,0.88)] p-1 border border-white/20 max-w-full">
            {MAP_PRESET_CONFIGS.map((m) => {
              const active = mapPreset === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeMapPreset(m.id)}
                  className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-display font-bold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#2B6E4E] text-[#FBF7F0]'
                      : 'text-[#C8DDF0] hover:text-[#F5EFE4] hover:bg-white/10'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: m.accentHex }}
                  />
                  <span>{mapLabel(m.id)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean top-right Language + Leaderboard + Quests + Achievements + Settings + Account cluster */}
        <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0 sm:max-w-[46%] md:max-w-none">
          <div
            className="flex items-center rounded-xl bg-[rgba(22,34,48,0.88)] p-0.5 border border-white/20 shrink-0"
            role="group"
            aria-label={t(language, 'language')}
          >
            {(['id', 'en'] as LanguageMode[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLanguage(code)}
                className={`px-2 py-1 sm:py-1.5 rounded-lg text-[11px] font-display font-extrabold uppercase transition-colors ${
                  language === code
                    ? 'bg-[#E6A93B] text-[#162230]'
                    : 'text-[#C8DDF0] hover:text-[#F5EFE4]'
                }`}
              >
                {code}
              </button>
            ))}
          </div>

          {!isNativeApp && (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              title={t(language, 'leaderboardGlobal')}
              aria-label={t(language, 'leaderboardGlobal')}
              className="title-top-icon flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 bg-[rgba(22,34,48,0.88)] hover:bg-[rgba(32,48,66,0.96)] text-[#FFD452] rounded-xl border border-white/20 transition-colors shrink-0"
            >
              <Trophy className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAchievements}
            title={t(language, 'achievements')}
            className="title-top-btn flex items-center gap-1.5 bg-[rgba(22,34,48,0.88)] hover:bg-[rgba(32,48,66,0.96)] text-[#F5EFE4] font-display font-bold text-xs sm:text-sm px-2.5 py-2 sm:px-3 sm:py-2.5 rounded-xl border border-white/20 transition-colors whitespace-nowrap shrink-0"
          >
            <Award className="w-4 h-4 text-[#FFD452]" />
            <span className="hidden lg:inline text-xs tabular-nums">
              {achievementsUnlocked}/{achievementsTotal}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenQuests}
            className="title-top-btn flex items-center gap-1.5 bg-[rgba(22,34,48,0.88)] hover:bg-[rgba(32,48,66,0.96)] text-[#F5EFE4] font-display font-bold text-xs sm:text-sm px-2.5 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border border-white/20 transition-colors whitespace-nowrap shrink-0"
          >
            <ClipboardCheck className="w-4 h-4 text-[#FFD452]" />
            <span className="hidden md:inline">{t(language, 'quests')}</span>
            {unclaimedQuests > 0 && (
              <span className="flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#FFD452] text-[#162230] text-[10px] font-extrabold tabular-nums leading-none">
                {unclaimedQuests}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={t(language, 'settings')}
            title={t(language, 'settings')}
            className="title-top-icon flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 bg-[rgba(22,34,48,0.88)] hover:bg-[rgba(32,48,66,0.96)] text-[#F5EFE4] rounded-xl border border-white/20 transition-colors shrink-0"
          >
            <Settings className="w-4 h-4 text-[#E6A93B]" />
          </button>

          {!isNativeApp && (
            <button
              type="button"
              onClick={onOpenAccount}
              className="title-top-btn flex items-center gap-1.5 bg-[rgba(22,34,48,0.88)] hover:bg-[rgba(32,48,66,0.96)] text-[#F5EFE4] font-display font-bold text-xs sm:text-sm px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl border border-white/20 transition-colors whitespace-nowrap shrink-0"
            >
              <UserIcon className="w-4 h-4 text-[#E6A93B]" />
              <span className="max-w-[96px] sm:max-w-[140px] truncate">
                {accountLabel ? accountLabel : t(language, 'account')}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom control hint line (wraps cleanly without horizontal clipping) */}
      <div className="flex items-center justify-center shrink-0">
        <p className="title-hint-bar mt-2 text-[11px] sm:text-xs md:text-sm font-semibold text-[#F5EFE4] bg-[rgba(22,34,48,0.82)] px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-lg tracking-wide text-center leading-snug max-w-full">
          {isTouchDevice ? t(language, 'hintTouch') : t(language, 'hintDesktop')}
        </p>
      </div>
    </div>
  );
}
