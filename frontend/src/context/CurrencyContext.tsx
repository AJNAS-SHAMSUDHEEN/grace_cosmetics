import React, { createContext, useContext, useEffect, useState } from 'react';

export type CurrencyCode = 'INR' | 'QAR' | 'AED' | 'USD';

export interface CurrencyConfig {
  code: CurrencyCode;
  name: string;
  shortLabel: string;
  symbol: string;
  rate: number;
  decimals: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: {
    code: 'INR',
    name: 'Indian Rupee (INR)',
    shortLabel: 'INR (₹)',
    symbol: '₹',
    rate: 84.0,
    decimals: 0,
  },
  QAR: {
    code: 'QAR',
    name: 'Qatari Riyal (QAR)',
    shortLabel: 'QAR',
    symbol: 'QAR ',
    rate: 3.64,
    decimals: 2,
  },
  AED: {
    code: 'AED',
    name: 'UAE Dirham (AED)',
    shortLabel: 'UAE (AED)',
    symbol: 'AED ',
    rate: 3.67,
    decimals: 2,
  },
  USD: {
    code: 'USD',
    name: 'US Dollar (USD)',
    shortLabel: 'USD ($)',
    symbol: '$',
    rate: 1.0,
    decimals: 2,
  },
};

export const CURRENCY_OPTIONS: CurrencyConfig[] = [
  CURRENCIES.INR,
  CURRENCIES.QAR,
  CURRENCIES.AED,
  CURRENCIES.USD,
];

interface CurrencyContextType {
  currency: CurrencyCode;
  currencyConfig: CurrencyConfig;
  setCurrency: (code: CurrencyCode) => void;
  convertFromUsd: (amountUsd: number, code?: CurrencyCode, overrideRate?: number) => number;
  formatPrice: (amountUsd: number, code?: CurrencyCode, overrideRate?: number) => string;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

const STORAGE_KEY = 'grace_currency';

function normalizeCurrencyCode(raw?: string | null): CurrencyCode {
  const upper = (raw || '').trim().toUpperCase();
  if (upper === 'UAE') return 'AED';
  if (upper === 'INR' || upper === 'QAR' || upper === 'AED' || upper === 'USD') {
    return upper;
  }
  return 'INR';
}

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currency, setCurrencyState] = useState<CurrencyCode>(() => {
    try {
      return normalizeCurrencyCode(localStorage.getItem(STORAGE_KEY));
    } catch {
      return 'INR';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, currency);
    } catch {
      // ignore storage errors
    }
  }, [currency]);

  const setCurrency = (code: CurrencyCode) => {
    setCurrencyState(normalizeCurrencyCode(code));
  };

  const convertFromUsd = (amountUsd: number, code?: CurrencyCode, overrideRate?: number): number => {
    const cfg = CURRENCIES[normalizeCurrencyCode(code || currency)];
    const rate = overrideRate && overrideRate > 0 ? overrideRate : cfg.rate;
    const raw = (Number(amountUsd) || 0) * rate;
    return cfg.decimals === 0 ? Math.round(raw) : Number(raw.toFixed(cfg.decimals));
  };

  const formatPrice = (amountUsd: number, code?: CurrencyCode, overrideRate?: number): string => {
    const targetCode = normalizeCurrencyCode(code || currency);
    const cfg = CURRENCIES[targetCode];
    const converted = convertFromUsd(amountUsd, targetCode, overrideRate);
    const formattedNum = converted.toLocaleString(targetCode === 'INR' ? 'en-IN' : 'en-US', {
      minimumFractionDigits: cfg.decimals,
      maximumFractionDigits: cfg.decimals,
    });
    return `${cfg.symbol}${formattedNum}`;
  };

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        currencyConfig: CURRENCIES[currency],
        setCurrency,
        convertFromUsd,
        formatPrice,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return ctx;
};
