"use client";

import type { CostCurrency } from "@/lib/cost";

type AppCurrencySwitchProps = {
  currency: CostCurrency;
  onChange: (currency: CostCurrency) => void;
};

export function AppCurrencySwitch({
  currency,
  onChange,
}: AppCurrencySwitchProps) {
  return (
    <div className="ap-currency" role="group" aria-label="Currency">
      <button
        type="button"
        className="ap-currency-btn"
        aria-pressed={currency === "INR"}
        onClick={() => onChange("INR")}
      >
        ₹
      </button>
      <button
        type="button"
        className="ap-currency-btn"
        aria-pressed={currency === "USD"}
        onClick={() => onChange("USD")}
      >
        $
      </button>
    </div>
  );
}