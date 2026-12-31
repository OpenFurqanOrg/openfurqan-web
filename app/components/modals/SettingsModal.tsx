"use client";

import { memo, useState, useCallback, useEffect, useRef } from "react";
import { useBackToClose } from "../../hooks/useBackToClose";
import type { Dispatch, SetStateAction } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useLocalStorage } from "../../hooks";
import { PRAYER_COUNTRIES, PRAYER_MADHABS, PRAYER_METHODS, STORAGE_KEYS } from "../../lib/constants";
import { supportsHaptics } from "../../lib/haptics";
import SettingsDataSection from "./SettingsDataSection";
import type {
  NextPrayerPreview,
  PrayerLocationOption,
  PrayerSettings,
  SettingsTabId
} from "../../lib/types";
import {
  PremiumSlider,
  ReciterCard,
  SETTINGS_TABS,
  SettingsSection,
  TranslationChips,
  type Reciter
} from "./SettingsModalParts";

type ArabicFont = { id: string; label: string; css?: string };

type FontScale = { arabic: number; translation: number };

type SettingsModalProps = {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: SettingsTabId;
  onTabChange?: (tab: SettingsTabId) => void;
  selectedTranslations?: string[];
  setSelectedTranslations: Dispatch<SetStateAction<string[]>>;
  showWordByWord: boolean;
  setShowWordByWord: Dispatch<SetStateAction<boolean>>;
  showRootDetails: boolean;
  setShowRootDetails: Dispatch<SetStateAction<boolean>>;
  showTransliteration: boolean;
  setShowTransliteration: Dispatch<SetStateAction<boolean>>;
  fontScale: FontScale;
  setFontScale: Dispatch<SetStateAction<FontScale>>;
  reciters: Reciter[];
  reciterId: string;
  setReciterId: Dispatch<SetStateAction<string>>;
  arabicFonts: ArabicFont[];
  arabicFontId: string;
  setArabicFontId: Dispatch<SetStateAction<string>>;
  prayerSettings: PrayerSettings;
  setPrayerSettings: Dispatch<SetStateAction<PrayerSettings>>;
  nextPrayerPreview: NextPrayerPreview | null;
  hasPrayerLocation: boolean;
  clamp: (value: number, min: number, max: number) => number;
};

type PrayerLocationSearchResponse = {
  items?: PrayerLocationOption[];
};

function SettingsModal({
  isOpen,
  onClose,
  initialTab = "display",
  onTabChange,
  // Translation
  selectedTranslations = ["en-arberry"],
  setSelectedTranslations,
  showWordByWord,
  setShowWordByWord,
  showRootDetails,
  setShowRootDetails,
  showTransliteration,
  setShowTransliteration,
  // Font Scale
  fontScale,
  setFontScale,
  // Reciter
  reciters,
  reciterId,
  setReciterId,
  // Arabic Font
  arabicFonts,
  arabicFontId,
  setArabicFontId,
  // Prayer
  prayerSettings,
  setPrayerSettings,
  nextPrayerPreview,
  hasPrayerLocation,
  // Utility
  clamp
}: SettingsModalProps) {
  const [hapticsOn, setHapticsOn] = useLocalStorage(STORAGE_KEYS.haptics, true);
  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab);
  const [isMobile, setIsMobile] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const [locationOptions, setLocationOptions] = useState<PrayerLocationOption[]>([]);
  const [locationStatus, setLocationStatus] = useState<"idle" | "loading" | "error">("idle");

  useEffect(() => {
    setActiveTab(initialTab === "prayer" ? "display" : initialTab);
  }, [initialTab]);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  useBackToClose(isOpen, onClose);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || activeTab !== "prayer") return;
    const countryCode = String(prayerSettings.countryCode || "").trim();
    const query = String(prayerSettings.city || "").trim();

    if (!countryCode || query.length < 2) {
      setLocationOptions([]);
      setLocationStatus("idle");
      return;
    }

    const abortController = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      setLocationStatus("loading");
      try {
        const params = new URLSearchParams({
          countryCode,
          q: query,
          limit: "12"
        });
        const response = await fetch(`/api/prayer-locations?${params.toString()}`, {
          signal: abortController.signal
        });
        if (!response.ok) {
          setLocationStatus("error");
          setLocationOptions([]);
          return;
        }
        const payload = (await response.json()) as PrayerLocationSearchResponse;
        setLocationOptions(Array.isArray(payload?.items) ? payload.items : []);
        setLocationStatus("idle");
      } catch {
        if (abortController.signal.aborted) return;
        setLocationStatus("error");
        setLocationOptions([]);
      }
    }, 220);

    return () => {
      abortController.abort();
      window.clearTimeout(timeoutId);
    };
  }, [activeTab, isOpen, prayerSettings.city, prayerSettings.countryCode]);

  const handleArabicScale = useCallback(
    (val: number) => {
      setFontScale((prev) => ({ ...prev, arabic: clamp(val, 0.8, 1.4) }));
    },
    [setFontScale, clamp]
  );

  const handleTranslationScale = useCallback(
    (val: number) => {
      setFontScale((prev) => ({ ...prev, translation: clamp(val, 0.9, 1.4) }));
    },
    [setFontScale, clamp]
  );

  const handleTabSelect = useCallback(
    (tab: SettingsTabId) => {
      setActiveTab(tab);
      contentRef.current?.scrollTo({ top: 0, behavior: "instant" });
      onTabChange?.(tab);
    },
    [onTabChange]
  );

  // Animation variants for mobile (slide up) vs desktop (fade only)
  // Desktop uses opacity-only so Framer Motion doesn't set an inline transform
  // that would override the CSS transform: translate(-50%, -50%) centering.
  const modalVariants = {
    hidden: isMobile
      ? { opacity: 0, y: "100%" }
      : { opacity: 0 },
    visible: isMobile
      ? { opacity: 1, y: 0 }
      : { opacity: 1 },
    exit: isMobile
      ? { opacity: 0, y: "100%", transition: { duration: 0.2, ease: "easeIn" as const } }
      : { opacity: 0, transition: { duration: 0.12 } }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="settings-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
          />
          <motion.div
            className="settings-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Settings"
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={{
              type: "spring",
              stiffness: isMobile ? 300 : 400,
              damping: isMobile ? 35 : 30
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="settings-header">
              <h3 className="settings-title">Settings</h3>
              <motion.button
                className="settings-close-btn"
                aria-label="Close settings"
                onClick={onClose}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
                </svg>
              </motion.button>
            </div>
            <div className="settings-tabs">
              {SETTINGS_TABS.map((tab) => (
                <button
                  key={tab.id}
                  className={`settings-tab ${activeTab === tab.id ? "active" : ""}`}
                  onClick={() => handleTabSelect(tab.id as SettingsTabId)}
                >
                  <span className="tab-icon">{tab.icon}</span>
                  <span className="tab-label">{tab.label}</span>
                  {activeTab === tab.id && (
                    <motion.div
                      className="tab-indicator"
                      layoutId="tab-indicator"
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    />
                  )}
                </button>
              ))}
            </div>
            <div className="settings-content" ref={contentRef}>
              {activeTab === "display" && (
                <div key="display" className="settings-tab-content">
                  <SettingsSection title="Reading">
                    <label className="study-premium-toggle reader-preference-toggle">
                      <span className="toggle-info">
                        <span className="toggle-icon reader-preference-icon" aria-hidden="true">
                          W
                        </span>
                        <span className="reader-preference-copy">
                          <span className="toggle-label">Word-by-word meanings</span>
                        </span>
                      </span>
                      <span className={`toggle-switch ${showWordByWord ? "active" : ""}`}>
                        <input
                          type="checkbox"
                          checked={showWordByWord}
                          onChange={(event) => setShowWordByWord(event.target.checked)}
                          aria-label="Show word-by-word meanings in Reader"
                        />
                        <span className="toggle-slider" aria-hidden="true" />
                      </span>
                    </label>
                    <label className="study-premium-toggle reader-preference-toggle">
                      <span className="toggle-info">
                        <span className="toggle-icon reader-preference-icon" aria-hidden="true">
                          ج
                        </span>
                        <span className="reader-preference-copy">
                          <span className="toggle-label">Root details</span>
                          <span className="reader-preference-description">
                            Tap a word in the main Arabic ayah to open its meaning, root, and lexicon.
                          </span>
                        </span>
                      </span>
                      <span className={`toggle-switch ${showRootDetails ? "active" : ""}`}>
                        <input
                          type="checkbox"
                          checked={showRootDetails}
                          onChange={(event) => setShowRootDetails(event.target.checked)}
                          aria-label="Open root details when tapping Arabic words"
                        />
                        <span className="toggle-slider" aria-hidden="true" />
                      </span>
                    </label>
                    <label className="study-premium-toggle">
                      <span className="toggle-info">
                        <span className="toggle-icon" aria-hidden="true">
                          Aa
                        </span>
                        <span className="toggle-label">Show transliteration (Reader)</span>
                      </span>
                      <span className={`toggle-switch ${showTransliteration ? "active" : ""}`}>
                        <input
                          type="checkbox"
                          checked={showTransliteration}
                          onChange={(event) => setShowTransliteration(event.target.checked)}
                          aria-label="Show English transliteration"
                        />
                        <span className="toggle-slider" aria-hidden="true" />
                      </span>
                    </label>
                    {supportsHaptics() ? (
                      <label className="study-premium-toggle">
                        <span className="toggle-info">
                          <span className="toggle-label">Vibrate on tap</span>
                        </span>
                        <span className={`toggle-switch ${hapticsOn ? "active" : ""}`}>
                          <input
                            type="checkbox"
                            checked={hapticsOn}
                            onChange={(event) => setHapticsOn(event.target.checked)}
                            aria-label="Vibrate on tap"
                          />
                          <span className="toggle-slider" aria-hidden="true" />
                        </span>
                      </label>
                    ) : null}
                  </SettingsSection>
                  <SettingsSection title="Translations">
                    <TranslationChips
                      selectedIds={selectedTranslations}
                      onChange={setSelectedTranslations}
                    />
                  </SettingsSection>
                  <SettingsSection title="Arabic Font">
                    <select
                      className="settings-select"
                      value={arabicFontId}
                      onChange={(e) => setArabicFontId(e.target.value)}
                    >
                      {(arabicFonts || []).map((font) => (
                        <option key={font.id} value={font.id}>
                          {font.label}
                        </option>
                      ))}
                    </select>
                  </SettingsSection>
                  <SettingsSection title="Text Size">
                    <PremiumSlider
                      label="Arabic"
                      icon="ع"
                      value={fontScale.arabic}
                      min={0.8}
                      max={1.4}
                      step={0.05}
                      onChange={handleArabicScale}
                    />
                    <PremiumSlider
                      label="Translation"
                      icon="A"
                      value={fontScale.translation}
                      min={0.9}
                      max={1.4}
                      step={0.05}
                      onChange={handleTranslationScale}
                    />
                  </SettingsSection>

                  <SettingsDataSection />
                </div>
              )}

              {activeTab === "audio" && (
                <div key="audio" className="settings-tab-content">
                  <SettingsSection title="Reciter">
                    <div className="reciter-grid">
                      {(reciters || []).map((reciter) => (
                        <ReciterCard
                          key={reciter.id}
                          reciter={reciter}
                          isSelected={reciterId === reciter.id}
                          onSelect={setReciterId}
                        />
                      ))}
                    </div>
                  </SettingsSection>
                </div>
              )}

              {activeTab === "prayer" && (
                <div key="prayer" className="settings-tab-content">
                  <SettingsSection title="Location">
                    <label className="settings-field">
                      <span className="settings-field-label">Country</span>
                      <select
                        className="settings-select"
                        value={prayerSettings.countryCode}
                        onChange={(event) => {
                          const code = event.target.value;
                          const country = PRAYER_COUNTRIES.find((item) => item.code === code);
                          setPrayerSettings((prev) => ({
                            ...prev,
                            countryCode: code,
                            countryName: country?.name || "",
                            city: "",
                            latitude: null,
                            longitude: null,
                            geonameId: null
                          }));
                        }}
                      >
                        <option value="">Select country</option>
                        {PRAYER_COUNTRIES.map((country) => (
                          <option key={country.code} value={country.code}>
                            {country.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="settings-field">
                      <span className="settings-field-label">City</span>
                      <input
                        className="settings-input"
                        type="text"
                        placeholder="Start typing city..."
                        value={prayerSettings.city}
                        onChange={(event) =>
                          setPrayerSettings((prev) => ({
                            ...prev,
                            city: event.target.value,
                            latitude: null,
                            longitude: null,
                            geonameId: null
                          }))
                        }
                      />
                      <p className="settings-field-hint">
                        Select from suggestions to lock exact GeoNames coordinates.
                      </p>
                      {locationStatus === "loading" && (
                        <div className="prayer-city-options-status">Searching cities...</div>
                      )}
                      {locationStatus === "error" && (
                        <div className="prayer-city-options-status">
                          Unable to load city list. Please try again.
                        </div>
                      )}
                      {locationOptions.length > 0 && (
                        <div className="prayer-city-options" role="listbox" aria-label="City options">
                          {locationOptions.map((option) => (
                            <button
                              key={`${option.countryCode}-${option.city}-${option.latitude}-${option.longitude}`}
                              type="button"
                              className="prayer-city-option"
                              onClick={() => {
                                setPrayerSettings((prev) => ({
                                  ...prev,
                                  countryCode: option.countryCode,
                                  countryName: option.country,
                                  city: option.city,
                                  timezone: option.timezone || prev.timezone,
                                  latitude: option.latitude,
                                  longitude: option.longitude,
                                  geonameId: option.geonameId
                                }));
                                setLocationOptions([]);
                              }}
                            >
                              <span>{option.city}, {option.countryCode}</span>
                              <span>{option.timezone}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </label>
                  </SettingsSection>

                  <SettingsSection title="Calculation">
                    <label className="settings-field">
                      <span className="settings-field-label">Method</span>
                      <select
                        className="settings-select"
                        value={prayerSettings.method}
                        onChange={(event) =>
                          setPrayerSettings((prev) => ({
                            ...prev,
                            method: event.target.value
                          }))
                        }
                      >
                        {PRAYER_METHODS.map((method) => (
                          <option key={method.id} value={method.id}>
                            {method.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="settings-field">
                      <span className="settings-field-label">Madhab</span>
                      <select
                        className="settings-select"
                        value={prayerSettings.madhab}
                        onChange={(event) =>
                          setPrayerSettings((prev) => ({
                            ...prev,
                            madhab: event.target.value
                          }))
                        }
                      >
                        {PRAYER_MADHABS.map((madhab) => (
                          <option key={madhab.id} value={madhab.id}>
                            {madhab.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="settings-field">
                      <span className="settings-field-label">Timezone</span>
                      <input
                        className="settings-input"
                        type="text"
                        placeholder="Area/City"
                        value={prayerSettings.timezone}
                        onChange={(event) =>
                          setPrayerSettings((prev) => ({
                            ...prev,
                            timezone: event.target.value
                          }))
                        }
                      />
                    </label>
                  </SettingsSection>

                  <SettingsSection title="Next Prayer">
                    <div className="prayer-preview-card">
                      <p className="prayer-preview-main">
                        {hasPrayerLocation && nextPrayerPreview
                          ? `${nextPrayerPreview.name} - ${nextPrayerPreview.time}`
                          : "Set country and city to preview next prayer"}
                      </p>
                      <p className="prayer-preview-sub">
                        {hasPrayerLocation
                          ? prayerSettings.geonameId
                            ? `${prayerSettings.city}, ${prayerSettings.countryCode} • GeoNames #${prayerSettings.geonameId}`
                            : `${prayerSettings.city}, ${prayerSettings.countryCode}`
                          : "Location options are kept here to avoid clutter on the reader."}
                      </p>
                    </div>
                  </SettingsSection>
                </div>
              )}
            </div>
            <div className="settings-footer">
              <span className="settings-hint">
                {isMobile ? "Tap outside to close" : "Press ESC to close"}
              </span>
              <span className="settings-links">
                <Link href="/about">About OpenFurqan</Link>
                <Link href="/faq">FAQ</Link>
              </span>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export default memo(SettingsModal);
