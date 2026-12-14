import React, { createContext, useContext, useMemo } from "react";
import type { ConsoleFamilyId, GameEntryType } from "../types/game";
import type {
	CurrencyPreference,
	LanguagePreference,
	ResolvedCurrency,
	ResolvedLocale,
	TranslationKey,
	TranslationParams,
} from "./index";
import {
	bi,
	configureI18n,
	formatCurrency,
	formatCurrencyPerHour,
	formatHours,
	formatIsoDate,
	formatNumber,
	getCurrencySymbol,
	getEntryTypeLabelI18n,
	getFamilyLabel,
	getMediaLabel,
	getModeLabel,
	getMonthLongNames,
	getMonthShortNames,
	getStatusLabel,
	getSteamReviewLabel,
	t,
} from "./index";

export interface I18nContextValue {
	locale: ResolvedLocale;
	currency: ResolvedCurrency;
	currencySymbol: string;
	isPt: boolean;
	t: (key: TranslationKey, params?: TranslationParams) => string;
	L: (pt: string, en: string) => string;
	formatCurrency: (value: number) => string;
	formatCurrencyPerHour: (value: number) => string;
	formatNumber: (value: number, maxDecimals?: number) => string;
	formatHours: (hours: number) => string;
	formatIsoDate: (iso: string | undefined | null, style?: "short" | "long") => string;
	getStatusLabel: (status: string | undefined | null) => string;
	getMediaLabel: (media: string | undefined | null) => string;
	getModeLabel: (mode: string | undefined | null) => string;
	getFamilyLabel: (familyId: ConsoleFamilyId, short?: boolean) => string;
	getEntryTypeLabel: (type: GameEntryType | string | undefined | null) => string;
	getSteamReviewLabel: (desc: string | undefined | null) => string;
	monthShortNames: string[];
	monthLongNames: string[];
}

function buildContextValue(
	locale: ResolvedLocale,
	currency: ResolvedCurrency
): I18nContextValue {
	return {
		locale,
		currency,
		currencySymbol: getCurrencySymbol(currency),
		isPt: locale === "pt-BR",
		t: (key, params) => t(key, params, locale),
		L: (pt, enText) => bi(pt, enText, locale),
		formatCurrency: (val) => formatCurrency(val, currency, locale),
		formatCurrencyPerHour: (val) => formatCurrencyPerHour(val, currency, locale),
		formatNumber: (val, maxDec) => formatNumber(val, maxDec, locale),
		formatHours: (hours) => formatHours(hours, locale),
		formatIsoDate: (iso, style) => formatIsoDate(iso, style, locale),
		getStatusLabel: (status) => getStatusLabel(status, locale),
		getMediaLabel: (media) => getMediaLabel(media, locale),
		getModeLabel: (mode) => getModeLabel(mode, locale),
		getFamilyLabel: (fam, short) => getFamilyLabel(fam, short, locale),
		getEntryTypeLabel: (type) => getEntryTypeLabelI18n(type, locale),
		getSteamReviewLabel: (desc) => getSteamReviewLabel(desc, locale),
		monthShortNames: getMonthShortNames(locale),
		monthLongNames: getMonthLongNames(locale),
	};
}

const I18nContext = createContext<I18nContextValue>(buildContextValue("pt-BR", "BRL"));

export interface I18nProviderProps {
	language: LanguagePreference;
	currency: CurrencyPreference;
	systemLanguage?: string;
	children?: React.ReactNode;
}

export const I18nProvider: React.FC<I18nProviderProps> = ({
	language,
	currency,
	systemLanguage,
	children,
}) => {
	const value = useMemo(() => {
		const resolved = configureI18n(language, currency, systemLanguage);
		return buildContextValue(resolved.locale, resolved.currency);
	}, [language, currency, systemLanguage]);

	return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
	return useContext(I18nContext);
}
