import { useState, useEffect } from 'react';
import {
  isPro,
  savePreset,
  getPresets,
  deletePreset,
  verifyProPurchase,
  WHOP_CHECKOUT_URL,
  type Preset
} from './payments';

interface Staff {
  id: string;
  name: string;
  role: string;
  hours: number;
}

interface Payout extends Staff {
  amount: number;
}

const ROLES = [
  { name: 'Bartender', points: 4 },
  { name: 'Server', points: 3 },
  { name: 'Host', points: 2 },
  { name: 'Busser', points: 1 },
];

// Shared styles
const CARD = 'bg-white rounded-3xl border border-stone-200 shadow-sm p-4 sm:p-6 mb-4 sm:mb-6';
const LABEL = 'block text-xs font-bold uppercase tracking-widest text-stone-500 mb-2';
const HEADING = 'text-xl font-extrabold tracking-tight text-emerald-900';
const FIELD = 'w-full min-w-0 min-h-[3rem] bg-stone-50 text-stone-900 border-2 border-stone-200 rounded-xl px-3 text-base focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-600/15';
const BUTTON = 'min-h-[3rem] rounded-xl px-5 py-3 font-bold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400/70';

function App() {
  const [showLanding, setShowLanding] = useState(true);
  const [isProUser, setIsProUser] = useState(isPro());
  const [totalTips, setTotalTips] = useState('');
  const [staff, setStaff] = useState<Staff[]>([]);
  const [splitMethod, setSplitMethod] = useState('equal');
  const [rounding, setRounding] = useState(0.01);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [presets, setPresets] = useState<Preset[]>([]);
  const [presetName, setPresetName] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [licenseKey, setLicenseKey] = useState('');
  const [licenseError, setLicenseError] = useState('');

  useEffect(() => {
    // Check for Whop success redirect
    const params = new URLSearchParams(window.location.search);
    const userId = params.get('user_id');

    if (userId && !isPro()) {
      setVerifying(true);
      verifyProPurchase(userId).then(success => {
        setVerifying(false);
        if (success) {
          setIsProUser(true);
          window.history.replaceState({}, '', '/');
        }
      });
    }

    if (isPro()) {
      setPresets(getPresets());
    }
  }, []);

  const addStaff = () => {
    setStaff([...staff, {
      id: Date.now().toString(),
      name: '',
      role: 'Server',
      hours: 0,
    }]);
  };

  const updateStaff = (id: string, field: keyof Staff, value: string | number) => {
    setStaff(staff.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const removeStaff = (id: string) => {
    setStaff(staff.filter(s => s.id !== id));
  };

  const roundAmount = (amount: number): number => {
    return Math.round(amount / rounding) * rounding;
  };

  const calculate = () => {
    const tips = parseFloat(totalTips);
    if (!tips || staff.length === 0) return;

    let results: Payout[] = [];

    if (splitMethod === 'equal') {
      const perPerson = tips / staff.length;
      results = staff.map(s => ({
        ...s,
        amount: roundAmount(perPerson),
      }));
    } else if (splitMethod === 'hours') {
      const totalHours = staff.reduce((sum, s) => sum + s.hours, 0);
      if (totalHours === 0) return;

      results = staff.map(s => ({
        ...s,
        amount: roundAmount((s.hours / totalHours) * tips),
      }));
    } else if (splitMethod === 'points') {
      const totalPoints = staff.reduce((sum, s) => {
        const role = ROLES.find(r => r.name === s.role);
        return sum + (role ? role.points * s.hours : 0);
      }, 0);

      if (totalPoints === 0) return;

      results = staff.map(s => {
        const role = ROLES.find(r => r.name === s.role);
        const points = role ? role.points * s.hours : 0;
        return {
          ...s,
          amount: roundAmount((points / totalPoints) * tips),
        };
      });
    }

    // Adjust for rounding discrepancies
    const totalPaid = results.reduce((sum, r) => sum + r.amount, 0);
    const diff = tips - totalPaid;

    if (Math.abs(diff) >= rounding && results.length > 0) {
      results[0].amount = roundAmount(results[0].amount + diff);
    }

    setPayouts(results);
  };

  const exportCSV = () => {
    if (!isProUser) return;

    const headers = ['Name', 'Role', 'Hours', 'Payout'];
    const rows = payouts.map(p => [p.name, p.role, p.hours, p.amount.toFixed(2)]);
    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shifttips-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSavePreset = () => {
    if (!isProUser || !presetName.trim()) return;

    const preset: Preset = {
      id: Date.now().toString(),
      name: presetName.trim(),
      staff: staff.map(s => ({ name: s.name, role: s.role, hours: s.hours })),
      splitMethod,
      rounding,
    };

    savePreset(preset);
    setPresets(getPresets());
    setPresetName('');
  };

  const loadPreset = (preset: Preset) => {
    setStaff(preset.staff.map(s => ({ ...s, id: Date.now().toString() + Math.random() })));
    setSplitMethod(preset.splitMethod);
    setRounding(preset.rounding);
  };

  const handleDeletePreset = (id: string) => {
    deletePreset(id);
    setPresets(getPresets());
  };

  const print = () => {
    window.print();
  };

  if (verifying) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-100 p-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-emerald-200 border-t-emerald-800 mx-auto mb-4"></div>
          <p className="text-stone-600 font-medium">Verifying your purchase...</p>
        </div>
      </div>
    );
  }

  if (showLanding) {
    return (
      <div className="min-h-screen bg-emerald-900 flex items-center justify-center p-3 sm:p-6">
        <div className="max-w-xl w-full">
          <div className="bg-stone-50 rounded-3xl shadow-2xl p-5 sm:p-10">
            <div className="h-1.5 w-16 rounded-full bg-amber-400 mb-5"></div>
            <h1 className="text-5xl sm:text-6xl font-black tracking-tighter text-emerald-900 mb-3">
              ShiftTips
            </h1>
            <p className="text-xl sm:text-2xl font-medium text-stone-600 mb-6">
              Split tips fairly in 30 seconds
            </p>

            <button
              onClick={() => setShowLanding(false)}
              className={`${BUTTON} w-full bg-amber-400 text-emerald-900 text-lg shadow-lg shadow-amber-500/30 hover:bg-amber-300 mb-8`}
            >
              Start Calculating Tips
            </button>

            <h2 className={LABEL}>✨ Free Features</h2>
            <ul className="space-y-2 text-stone-700 mb-8">
              <li>• Calculate tips by equal split, hours, or role points</li>
              <li>• Add unlimited staff members</li>
              <li>• Customizable rounding (1¢ or 5¢)</li>
              <li>• Printable summary</li>
            </ul>

            <div className="bg-emerald-800 text-white rounded-2xl p-5 sm:p-6">
              <h2 className="text-xl font-extrabold text-amber-300 mb-3">🚀 Pro - $19 Lifetime</h2>
              <ul className="space-y-2 mb-5 text-emerald-50">
                <li>• Export to CSV</li>
                <li>• Save & load presets</li>
                <li>• One-time payment, yours forever</li>
              </ul>
              {!isProUser && (
                <>
                  <a
                    href={WHOP_CHECKOUT_URL}
                    className={`${BUTTON} block w-full bg-white text-emerald-900 hover:bg-amber-100 text-center mb-3`}
                  >
                    Unlock Pro for $19
                  </a>
                  <div className="text-emerald-200 text-sm text-center mb-3">- or -</div>
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={licenseKey}
                      onChange={(e) => setLicenseKey(e.target.value)}
                      placeholder="Enter license key"
                      className="block w-full min-h-[3rem] bg-white text-stone-900 px-4 rounded-xl focus:outline-none focus:ring-4 focus:ring-amber-400/70"
                    />
                    {licenseError && (
                      <div className="text-red-200 text-sm font-medium">{licenseError}</div>
                    )}
                    <button
                      onClick={() => {
                        setVerifying(true);
                        setLicenseError('');
                        verifyProPurchase(licenseKey)
                          .then(success => {
                            setVerifying(false);
                            if (success) {
                              setIsProUser(true);
                            } else {
                              setLicenseError('Invalid license key');
                            }
                          })
                          .catch(() => {
                            setVerifying(false);
                            setLicenseError('Error verifying license key');
                          });
                      }}
                      disabled={!licenseKey.trim() || verifying}
                      className={`${BUTTON} block w-full border-2 border-white/40 text-white hover:bg-white/10 text-center disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      {verifying ? 'Verifying...' : 'Activate with License Key'}
                    </button>
                  </div>
                </>
              )}
              {isProUser && (
                <div className="bg-amber-400 text-emerald-900 py-3 px-6 rounded-xl text-center font-bold">
                  ✓ Pro Activated
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 p-3 sm:p-6 md:p-8">
      <div className="max-w-3xl mx-auto">
        <div className="flex justify-between items-center bg-emerald-900 rounded-3xl px-5 py-4 sm:py-5 mb-4 sm:mb-6 no-print">
          <h1 className="text-3xl sm:text-4xl font-black tracking-tighter text-white">ShiftTips</h1>
          {isProUser && (
            <span className="bg-amber-400 text-emerald-900 px-3 py-1 rounded-full text-xs font-black tracking-widest">
              PRO
            </span>
          )}
        </div>

        {isProUser && presets.length > 0 && (
          <div className={`${CARD} no-print`}>
            <h2 className={`${HEADING} mb-3`}>Saved Presets</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {presets.map(preset => (
                <div key={preset.id} className="bg-stone-50 border border-stone-200 rounded-2xl p-3">
                  <div className="flex justify-between items-center gap-2 mb-2">
                    <span className="font-bold min-w-0 break-words">{preset.name}</span>
                    <button
                      onClick={() => handleDeletePreset(preset.id)}
                      className="shrink-0 h-10 w-10 rounded-full text-stone-400 hover:bg-red-50 hover:text-red-700"
                    >
                      ✕
                    </button>
                  </div>
                  <button
                    onClick={() => loadPreset(preset)}
                    className={`${BUTTON} w-full bg-emerald-100 text-emerald-900 hover:bg-emerald-200 text-sm`}
                  >
                    Load
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className={CARD}>
          <div className="mb-5">
            <label className={LABEL}>Total Tips ($)</label>
            <input
              type="number"
              step="0.01"
              inputMode="decimal"
              value={totalTips}
              onChange={(e) => setTotalTips(e.target.value)}
              className="w-full bg-emerald-50 border-2 border-emerald-200 rounded-2xl px-4 py-4 text-4xl sm:text-5xl font-black tracking-tight text-emerald-900 placeholder-emerald-900/30 focus:border-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-600/15"
              placeholder="0.00"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            <div>
              <label className={LABEL}>Split Method</label>
              <select
                value={splitMethod}
                onChange={(e) => setSplitMethod(e.target.value)}
                className={FIELD}
              >
                <option value="equal">Equal Split</option>
                <option value="hours">Weighted by Hours</option>
                <option value="points">Role Points</option>
              </select>
            </div>

            <div>
              <label className={LABEL}>Rounding</label>
              <div className="grid grid-cols-2 gap-2">
                <label className={`flex items-center justify-center min-h-[3rem] rounded-xl border-2 font-bold cursor-pointer ${rounding === 0.01 ? 'border-emerald-700 bg-emerald-50 text-emerald-900' : 'border-stone-200 text-stone-500'}`}>
                  <input
                    type="radio"
                    value="0.01"
                    checked={rounding === 0.01}
                    onChange={() => setRounding(0.01)}
                    className="mr-2 accent-emerald-700"
                  />
                  1¢
                </label>
                <label className={`flex items-center justify-center min-h-[3rem] rounded-xl border-2 font-bold cursor-pointer ${rounding === 0.05 ? 'border-emerald-700 bg-emerald-50 text-emerald-900' : 'border-stone-200 text-stone-500'}`}>
                  <input
                    type="radio"
                    value="0.05"
                    checked={rounding === 0.05}
                    onChange={() => setRounding(0.05)}
                    className="mr-2 accent-emerald-700"
                  />
                  5¢
                </label>
              </div>
            </div>
          </div>

          <div className="border-t border-stone-200 pt-5 mb-5">
            <div className="flex justify-between items-center mb-3">
              <h2 className={HEADING}>Staff</h2>
              <button
                onClick={addStaff}
                className={`${BUTTON} bg-emerald-800 text-white hover:bg-emerald-700 no-print`}
              >
                + Add Staff
              </button>
            </div>

            <div className="space-y-3">
              {staff.map((person) => (
                <div key={person.id} className="grid grid-cols-2 md:grid-cols-12 gap-2 md:gap-3 items-center bg-stone-50 border border-stone-200 rounded-2xl p-3">
                  <input
                    type="text"
                    value={person.name}
                    onChange={(e) => updateStaff(person.id, 'name', e.target.value)}
                    placeholder="Name"
                    aria-label="Name"
                    className={`${FIELD} col-span-2 md:col-span-4 bg-white font-semibold`}
                  />
                  <select
                    value={person.role}
                    onChange={(e) => updateStaff(person.id, 'role', e.target.value)}
                    aria-label="Role"
                    className={`${FIELD} md:col-span-3 bg-white`}
                  >
                    {ROLES.map(role => (
                      <option key={role.name} value={role.name}>{role.name}</option>
                    ))}
                  </select>
                  <label className="flex items-center gap-2 min-w-0 md:col-span-3">
                    <input
                      type="number"
                      step="0.5"
                      inputMode="decimal"
                      value={person.hours}
                      onChange={(e) => updateStaff(person.id, 'hours', parseFloat(e.target.value) || 0)}
                      placeholder="Hours"
                      className={`${FIELD} bg-white`}
                    />
                    <span className="text-sm font-semibold text-stone-500">hrs</span>
                  </label>
                  <button
                    onClick={() => removeStaff(person.id)}
                    className="col-span-2 md:col-span-2 min-h-[2.75rem] rounded-xl text-sm font-bold text-red-700 hover:bg-red-50 no-print"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={calculate}
            className={`${BUTTON} w-full bg-amber-400 text-emerald-900 text-lg shadow-lg shadow-amber-500/30 hover:bg-amber-300 no-print`}
          >
            Calculate Payouts
          </button>
        </div>

        {payouts.length > 0 && (
          <div className={`${CARD} border-t-8 border-t-amber-400`}>
            <h2 className="text-3xl font-black tracking-tight text-emerald-900 mb-4">Results</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm sm:text-base">
                <thead className="border-b-2 border-emerald-900 text-xs uppercase tracking-wider text-stone-500">
                  <tr>
                    <th className="px-1.5 sm:px-4 py-2 text-left">Name</th>
                    <th className="px-1.5 sm:px-4 py-2 text-left">Role</th>
                    <th className="px-1.5 sm:px-4 py-2 text-left">Hours</th>
                    <th className="px-1.5 sm:px-4 py-2 text-right">Payout</th>
                  </tr>
                </thead>
                <tbody>
                  {payouts.map((payout) => (
                    <tr key={payout.id} className="border-b border-stone-200">
                      <td className="px-1.5 sm:px-4 py-3 font-bold">{payout.name}</td>
                      <td className="px-1.5 sm:px-4 py-3 text-stone-600">{payout.role}</td>
                      <td className="px-1.5 sm:px-4 py-3 text-stone-600 tabular-nums">{payout.hours}</td>
                      <td className="px-1.5 sm:px-4 py-3 text-right text-lg sm:text-xl font-black text-emerald-700 tabular-nums">
                        ${payout.amount.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                  <tr className="font-black bg-emerald-50 text-emerald-900">
                    <td colSpan={3} className="px-1.5 sm:px-4 py-4 uppercase tracking-wider">Total</td>
                    <td className="px-1.5 sm:px-4 py-4 text-right text-xl sm:text-2xl tabular-nums">
                      ${payouts.reduce((sum, p) => sum + p.amount, 0).toFixed(2)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 mt-6 no-print">
              <button
                onClick={print}
                className={`${BUTTON} border-2 border-stone-300 text-stone-700 hover:bg-stone-100`}
              >
                Print Summary
              </button>

              {isProUser ? (
                <>
                  <button
                    onClick={exportCSV}
                    className={`${BUTTON} bg-emerald-800 text-white hover:bg-emerald-700`}
                  >
                    Export CSV
                  </button>

                  <div className="flex gap-2 sm:flex-1 sm:min-w-[280px]">
                    <input
                      type="text"
                      value={presetName}
                      onChange={(e) => setPresetName(e.target.value)}
                      placeholder="Preset name..."
                      className={`${FIELD} flex-1`}
                    />
                    <button
                      onClick={handleSavePreset}
                      disabled={!presetName.trim()}
                      className={`${BUTTON} shrink-0 bg-emerald-800 text-white hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      Save Preset
                    </button>
                  </div>
                </>
              ) : (
                <a
                  href={WHOP_CHECKOUT_URL}
                  className={`${BUTTON} bg-emerald-800 text-amber-300 hover:bg-emerald-700 text-center`}
                >
                  Unlock Pro - CSV Export & Presets ($19)
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
