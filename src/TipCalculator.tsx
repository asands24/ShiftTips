import React, { useState } from 'react';

const tipPercentage = 15;

const presetTips = [10, 15, 18, 20];

const TipCalculator = ({
  billAmount = 100,
  taxRate = 8,
  tipPercentage = 15,
}: Partial<TipCalculatorProps>) => {
  const [customTip, setCustomTip] = useState<number | null>(null);

  const calculateTotal = (billAmount: number, taxRate: number, customTip: number | null) => {
    let tax = billAmount * taxRate / 100;
    let tip = billAmount * (customTip || tipPercentage) / 100;

    return billAmount + tax + tip;
  };

  const handleCustomTipChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCustomTip(parseInt(e.target.value));
  };

  const activeTip = customTip || tipPercentage;
  const tipAmount = billAmount * activeTip / 100;
  const total = calculateTotal(billAmount, taxRate, customTip);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl shadow-slate-300/50 sm:p-8">
        <h2 className="text-center text-2xl font-bold tracking-tight text-slate-900">Tip Calculator</h2>

        <div className="mt-6 rounded-2xl bg-slate-900 p-5 text-center text-white" aria-live="polite">
          <p className="text-sm font-medium text-slate-300">Total</p>
          <p className="mt-1 break-all text-5xl font-bold tabular-nums">${total.toFixed(2)}</p>
          <div className="mt-4 border-t border-white/10 pt-4">
            <p className="text-sm font-medium text-slate-300">Tip ({activeTip}%)</p>
            <p className="mt-1 break-all text-3xl font-semibold tabular-nums text-emerald-400">
              ${tipAmount.toFixed(2)}
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3" role="group" aria-label="Preset tip percentages">
          {presetTips.map((preset) => {
            const isSelected = activeTip === preset;

            return (
              <button
                key={preset}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setCustomTip(preset)}
                className={`min-h-[3.5rem] touch-manipulation rounded-xl border-2 text-lg font-semibold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300 active:scale-95 ${
                  isSelected
                    ? 'border-emerald-600 bg-emerald-600 text-white shadow-md'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-400'
                }`}
              >
                {preset}%
              </button>
            );
          })}
        </div>

        {customTip ? (
          <p className="mt-5 text-sm font-medium text-slate-600">Custom Tip: {customTip}%</p>
        ) : (
          <p className="mt-5 text-sm font-medium text-slate-600">Custom Tip</p>
        )}
        <input
          type="number"
          value={customTip ?? ''}
          onChange={handleCustomTipChange}
          placeholder="Enter custom tip percentage (in percent)"
          aria-label="Custom tip percentage"
          className="mt-2 min-h-[3.5rem] w-full rounded-xl border-2 border-slate-200 px-4 text-base text-slate-900 placeholder:text-xs placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-100"
        />

        <button
          type="button"
          onClick={() => console.log(calculateTotal(billAmount, taxRate, customTip))}
          className="mt-4 min-h-[3.5rem] w-full touch-manipulation rounded-xl bg-emerald-600 text-lg font-semibold text-white transition hover:bg-emerald-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300 active:scale-[0.98]"
        >
          Calculate Total
        </button>
      </div>
    </div>
  );
};

export default TipCalculator;
