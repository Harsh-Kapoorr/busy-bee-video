import React, { useMemo, useState } from 'react';
import { Copy, Check } from 'lucide-react';
import type { SuiteToolId } from '@/data/suite-tools';
import { copyText } from '../suiteUtils';

const CURRENCIES = [
  { code: 'USD', sym: '$' },
  { code: 'INR', sym: '₹' },
  { code: 'EUR', sym: '€' },
  { code: 'GBP', sym: '£' },
] as const;

function fmtMoney(n: number, sym: string): string {
  if (!Number.isFinite(n)) return `${sym}0`;
  return `${sym}${Math.round(n).toLocaleString()}`;
}

// 1. COMPOUND INTEREST & SIP CALCULATOR
const CompoundInterestTool: React.FC = () => {
  const [sym, setSym] = useState('$');
  const [principal, setPrincipal] = useState(5000);
  const [monthly, setMonthly] = useState(500);
  const [rate, setRate] = useState(10);
  const [years, setYears] = useState(15);
  const [inflation, setInflation] = useState(3);

  const calc = useMemo(() => {
    const r = rate / 100 / 12;
    const rows: Array<{ year: number; invested: number; balance: number; realValue: number }> = [];
    let bal = principal;
    let inv = principal;
    for (let y = 1; y <= years; y++) {
      for (let m = 0; m < 12; m++) {
        bal = bal * (1 + r) + monthly;
        inv += monthly;
      }
      const realValue = bal / Math.pow(1 + inflation / 100, y);
      rows.push({ year: y, invested: inv, balance: bal, realValue });
    }
    const final = rows[rows.length - 1] ?? { invested: principal, balance: principal, realValue: principal };
    return { rows, final, gains: final.balance - final.invested };
  }, [principal, monthly, rate, years, inflation]);

  const invPct = Math.min(100, Math.round((calc.final.invested / Math.max(1, calc.final.balance)) * 100));

  return (
    <div className="space-y-5 text-xs">
      <div className="flex flex-wrap gap-1.5">
        {CURRENCIES.map((c) => (
          <button key={c.code} type="button" onClick={() => setSym(c.sym)} className="px-3 py-1 rounded-full font-semibold cursor-pointer" style={sym === c.sym ? { backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' } : { backgroundColor: 'var(--bg-control)' }}>
            {c.code} ({c.sym})
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 rounded-2xl p-4 studio-panel">
        <label className="space-y-1"><span className="font-semibold">Starting Amount ({sym})</span><input type="number" min={0} value={principal} onChange={(e) => setPrincipal(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" /></label>
        <label className="space-y-1"><span className="font-semibold">Monthly SIP ({sym})</span><input type="number" min={0} value={monthly} onChange={(e) => setMonthly(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" /></label>
        <label className="space-y-1"><span className="font-semibold">Annual Return (%)</span><input type="number" min={0} max={50} step={0.5} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" /></label>
        <label className="space-y-1"><span className="font-semibold">Years: {years}</span><input type="range" min={1} max={45} value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full mt-2" /></label>
        <label className="space-y-1"><span className="font-semibold">Inflation (%)</span><input type="number" min={0} max={20} step={0.5} value={inflation} onChange={(e) => setInflation(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" /></label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl p-4 studio-panel">
          <div className="opacity-70">Projected Future Value</div>
          <div className="text-2xl font-bold font-mono-tabular mt-1">{fmtMoney(calc.final.balance, sym)}</div>
          <div className="text-[11px] opacity-70 mt-0.5">Inflation-adjusted: {fmtMoney(calc.final.realValue, sym)}</div>
        </div>
        <div className="rounded-2xl p-4 studio-panel">
          <div className="opacity-70">Total Invested</div>
          <div className="text-2xl font-bold font-mono-tabular mt-1">{fmtMoney(calc.final.invested, sym)}</div>
          <div className="text-[11px] opacity-70 mt-0.5">{invPct}% of final balance</div>
        </div>
        <div className="rounded-2xl p-4 studio-panel">
          <div className="opacity-70">Compound Gains</div>
          <div className="text-2xl font-bold font-mono-tabular text-emerald-600 dark:text-emerald-400 mt-1">{fmtMoney(calc.gains, sym)}</div>
          <div className="text-[11px] opacity-70 mt-0.5">{100 - invPct}% growth from compounding</div>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-black/10">
          <div className="bg-blue-600 h-full" style={{ width: `${invPct}%` }} />
          <div className="bg-emerald-500 h-full" style={{ width: `${100 - invPct}%` }} />
        </div>
        <div className="flex justify-between text-[11px] opacity-75">
          <span>Blue: Principal + Contributions ({invPct}%)</span>
          <span>Green: Compound Interest ({100 - invPct}%)</span>
        </div>
      </div>

      <div className="rounded-2xl p-4 studio-panel overflow-x-auto max-h-64">
        <table className="w-full text-left font-mono-tabular text-[11px]">
          <thead>
            <tr className="border-b border-black/10 dark:border-white/10 opacity-70">
              <th className="py-1.5">Year</th>
              <th className="py-1.5">Total Invested</th>
              <th className="py-1.5">Projected Value</th>
              <th className="py-1.5">Today&apos;s Purchasing Power</th>
            </tr>
          </thead>
          <tbody>
            {calc.rows.map((r) => (
              <tr key={r.year} className="border-b border-black/5 dark:border-white/5">
                <td className="py-1.5">Year {r.year}</td>
                <td className="py-1.5">{fmtMoney(r.invested, sym)}</td>
                <td className="py-1.5 font-semibold">{fmtMoney(r.balance, sym)}</td>
                <td className="py-1.5 opacity-75">{fmtMoney(r.realValue, sym)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// 2. LOAN & EMI AMORTIZATION CALCULATOR
const LoanEmiTool: React.FC = () => {
  const [sym, setSym] = useState('$');
  const [amount, setAmount] = useState(250000);
  const [rate, setRate] = useState(6.8);
  const [years, setYears] = useState(20);

  const calc = useMemo(() => {
    const n = Math.max(1, years * 12);
    const r = rate / 100 / 12;
    const emi = r === 0 ? amount / n : (amount * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const totalPay = emi * n;
    const totalInterest = totalPay - amount;
    const schedule: Array<{ year: number; paidPrincipal: number; paidInterest: number; balance: number }> = [];
    let bal = amount;
    for (let y = 1; y <= years; y++) {
      let yp = 0;
      let yi = 0;
      for (let m = 0; m < 12; m++) {
        const interest = bal * r;
        const princ = Math.min(bal, emi - interest);
        bal = Math.max(0, bal - princ);
        yp += princ;
        yi += interest;
      }
      schedule.push({ year: y, paidPrincipal: yp, paidInterest: yi, balance: bal });
    }
    return { emi, totalPay, totalInterest, schedule };
  }, [amount, rate, years]);

  const princPct = Math.round((amount / Math.max(1, calc.totalPay)) * 100);

  return (
    <div className="space-y-5 text-xs">
      <div className="flex flex-wrap gap-1.5">
        {CURRENCIES.map((c) => (
          <button key={c.code} type="button" onClick={() => setSym(c.sym)} className="px-3 py-1 rounded-full font-semibold cursor-pointer" style={sym === c.sym ? { backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' } : { backgroundColor: 'var(--bg-control)' }}>
            {c.code} ({c.sym})
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl p-4 studio-panel">
        <label className="space-y-1"><span className="font-semibold">Loan Principal ({sym})</span><input type="number" min={100} value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" /></label>
        <label className="space-y-1"><span className="font-semibold">Interest Rate (% / yr)</span><input type="number" min={0} max={40} step={0.1} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" /></label>
        <label className="space-y-1"><span className="font-semibold">Tenure: {years} years ({years * 12} mo)</span><input type="range" min={1} max={35} value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full mt-2" /></label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl p-4 studio-panel"><div className="opacity-70">Monthly EMI</div><div className="text-2xl font-bold font-mono-tabular mt-1">{fmtMoney(calc.emi, sym)}</div></div>
        <div className="rounded-2xl p-4 studio-panel"><div className="opacity-70">Total Interest</div><div className="text-2xl font-bold font-mono-tabular text-amber-600 dark:text-amber-400 mt-1">{fmtMoney(calc.totalInterest, sym)}</div></div>
        <div className="rounded-2xl p-4 studio-panel"><div className="opacity-70">Total Repayment</div><div className="text-2xl font-bold font-mono-tabular mt-1">{fmtMoney(calc.totalPay, sym)}</div></div>
      </div>

      <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-black/10">
        <div className="bg-blue-600 h-full" style={{ width: `${princPct}%` }} />
        <div className="bg-amber-500 h-full" style={{ width: `${100 - princPct}%` }} />
      </div>

      <div className="rounded-2xl p-4 studio-panel overflow-x-auto max-h-64">
        <table className="w-full text-left font-mono-tabular text-[11px]">
          <thead>
            <tr className="border-b border-black/10 dark:border-white/10 opacity-70">
              <th className="py-1.5">Year</th><th className="py-1.5">Principal Paid</th><th className="py-1.5">Interest Paid</th><th className="py-1.5">Remaining Balance</th>
            </tr>
          </thead>
          <tbody>
            {calc.schedule.map((r) => (
              <tr key={r.year} className="border-b border-black/5 dark:border-white/5">
                <td className="py-1.5">Year {r.year}</td>
                <td className="py-1.5">{fmtMoney(r.paidPrincipal, sym)}</td>
                <td className="py-1.5 text-amber-600 dark:text-amber-400">{fmtMoney(r.paidInterest, sym)}</td>
                <td className="py-1.5 font-semibold">{fmtMoney(r.balance, sym)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// 3. FREELANCE HOURLY & RETAINER RATE CALCULATOR
const FreelanceRateTool: React.FC = () => {
  const [sym, setSym] = useState('$');
  const [targetNet, setTargetNet] = useState(90000);
  const [expenses, setExpenses] = useState(8000);
  const [taxRate, setTaxRate] = useState(25);
  const [billableHrs, setBillableHrs] = useState(25);
  const [weeksOff, setWeeksOff] = useState(4);

  const workWeeks = Math.max(1, 52 - weeksOff);
  const totalBillableHrs = workWeeks * Math.max(1, billableHrs);
  const requiredGross = (targetNet + expenses) / Math.max(0.1, 1 - taxRate / 100);
  const hourly = requiredGross / totalBillableHrs;
  const dayRate = hourly * 7;
  const monthlyRetainer = requiredGross / 12;

  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap gap-1.5">
        {CURRENCIES.map((c) => (
          <button key={c.code} type="button" onClick={() => setSym(c.sym)} className="px-3 py-1 rounded-full font-semibold cursor-pointer" style={sym === c.sym ? { backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' } : { backgroundColor: 'var(--bg-control)' }}>
            {c.code} ({c.sym})
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 rounded-2xl p-4 studio-panel">
        <label className="space-y-1"><span className="font-semibold">Target Take-Home / yr</span><input type="number" value={targetNet} onChange={(e) => setTargetNet(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" /></label>
        <label className="space-y-1"><span className="font-semibold">Annual Overhead ({sym})</span><input type="number" value={expenses} onChange={(e) => setExpenses(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" /></label>
        <label className="space-y-1"><span className="font-semibold">Tax Buffer (%)</span><input type="number" min={0} max={60} value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" /></label>
        <label className="space-y-1"><span className="font-semibold">Billable Hrs / wk</span><input type="number" min={5} max={60} value={billableHrs} onChange={(e) => setBillableHrs(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" /></label>
        <label className="space-y-1"><span className="font-semibold">Weeks Off / yr</span><input type="number" min={0} max={20} value={weeksOff} onChange={(e) => setWeeksOff(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" /></label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl p-4 studio-panel"><div className="opacity-70">Minimum Hourly Rate</div><div className="text-2xl font-bold font-mono-tabular text-blue-600 dark:text-blue-400 mt-1">{fmtMoney(hourly, sym)}/hr</div><div className="text-[11px] opacity-70 mt-0.5">{totalBillableHrs.toLocaleString()} billable hrs/yr</div></div>
        <div className="rounded-2xl p-4 studio-panel"><div className="opacity-70">Recommended Day Rate (7h)</div><div className="text-2xl font-bold font-mono-tabular mt-1">{fmtMoney(dayRate, sym)}/day</div></div>
        <div className="rounded-2xl p-4 studio-panel"><div className="opacity-70">Target Monthly Revenue</div><div className="text-2xl font-bold font-mono-tabular text-emerald-600 dark:text-emerald-400 mt-1">{fmtMoney(monthlyRetainer, sym)}/mo</div><div className="text-[11px] opacity-70 mt-0.5">Gross needed: {fmtMoney(requiredGross, sym)}/yr</div></div>
      </div>
    </div>
  );
};

// 4. PROFIT MARGIN & MARKUP CALCULATOR
const ProfitMarginMarkupTool: React.FC = () => {
  const [cost, setCost] = useState(40);
  const [price, setPrice] = useState(99);
  const [fixedCosts, setFixedCosts] = useState(2500);

  const profit = price - cost;
  const margin = price > 0 ? (profit / price) * 100 : 0;
  const markup = cost > 0 ? (profit / cost) * 100 : 0;
  const breakEvenUnits = profit > 0 ? Math.ceil(fixedCosts / profit) : 0;

  return (
    <div className="space-y-4 text-xs">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl p-4 studio-panel">
        <label className="space-y-1"><span className="font-semibold">Unit Cost / COGS</span><input type="number" min={0} step={1} value={cost} onChange={(e) => setCost(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" /></label>
        <label className="space-y-1"><span className="font-semibold">Selling Price</span><input type="number" min={0} step={1} value={price} onChange={(e) => setPrice(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" /></label>
        <label className="space-y-1"><span className="font-semibold">Monthly Fixed Costs</span><input type="number" min={0} step={100} value={fixedCosts} onChange={(e) => setFixedCosts(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" /></label>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl p-4 studio-panel"><div className="opacity-70">Gross Profit / Unit</div><div className="text-2xl font-bold font-mono-tabular mt-1">{profit.toFixed(2)}</div></div>
        <div className="rounded-2xl p-4 studio-panel"><div className="opacity-70">Gross Margin</div><div className="text-2xl font-bold font-mono-tabular text-emerald-600 dark:text-emerald-400 mt-1">{margin.toFixed(1)}%</div></div>
        <div className="rounded-2xl p-4 studio-panel"><div className="opacity-70">Markup</div><div className="text-2xl font-bold font-mono-tabular text-blue-600 dark:text-blue-400 mt-1">{markup.toFixed(1)}%</div></div>
        <div className="rounded-2xl p-4 studio-panel"><div className="opacity-70">Break-Even Units</div><div className="text-2xl font-bold font-mono-tabular mt-1">{breakEvenUnits.toLocaleString()}</div></div>
      </div>
    </div>
  );
};

// 5. SALARY & TAKE-HOME ESTIMATOR
const SalaryTakeHomeTool: React.FC = () => {
  const [sym, setSym] = useState('$');
  const [annualGross, setAnnualGross] = useState(85000);
  const [effectiveTax, setEffectiveTax] = useState(22);
  const [savingsPct, setSavingsPct] = useState(20);

  const annualTax = annualGross * (effectiveTax / 100);
  const annualNet = annualGross - annualTax;
  const monthlyNet = annualNet / 12;
  const hourlyNet = annualNet / 2080;
  const monthlySave = monthlyNet * (savingsPct / 100);

  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap gap-1.5">
        {CURRENCIES.map((c) => (
          <button key={c.code} type="button" onClick={() => setSym(c.sym)} className="px-3 py-1 rounded-full font-semibold cursor-pointer" style={sym === c.sym ? { backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' } : { backgroundColor: 'var(--bg-control)' }}>
            {c.code} ({c.sym})
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl p-4 studio-panel">
        <label className="space-y-1"><span className="font-semibold">Annual Gross Salary ({sym})</span><input type="number" min={0} step={1000} value={annualGross} onChange={(e) => setAnnualGross(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" /></label>
        <label className="space-y-1"><span className="font-semibold">Effective Tax &amp; Deductions (%)</span><input type="number" min={0} max={60} value={effectiveTax} onChange={(e) => setEffectiveTax(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" /></label>
        <label className="space-y-1"><span className="font-semibold">Target Savings Rate (%)</span><input type="number" min={0} max={80} value={savingsPct} onChange={(e) => setSavingsPct(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular" /></label>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl p-4 studio-panel"><div className="opacity-70">Net Monthly Pay</div><div className="text-2xl font-bold font-mono-tabular text-emerald-600 dark:text-emerald-400 mt-1">{fmtMoney(monthlyNet, sym)}</div></div>
        <div className="rounded-2xl p-4 studio-panel"><div className="opacity-70">Annual Take-Home</div><div className="text-2xl font-bold font-mono-tabular mt-1">{fmtMoney(annualNet, sym)}</div></div>
        <div className="rounded-2xl p-4 studio-panel"><div className="opacity-70">Net Hourly (2080h)</div><div className="text-2xl font-bold font-mono-tabular mt-1">{sym}{hourlyNet.toFixed(2)}</div></div>
        <div className="rounded-2xl p-4 studio-panel"><div className="opacity-70">Monthly Savings</div><div className="text-2xl font-bold font-mono-tabular text-blue-600 dark:text-blue-400 mt-1">{fmtMoney(monthlySave, sym)}</div></div>
      </div>
    </div>
  );
};

// 6. GST / VAT / SALES TAX CALCULATOR
const GstVatTaxTool: React.FC = () => {
  const [amount, setAmount] = useState(1000);
  const [rate, setRate] = useState(18);
  const [mode, setMode] = useState<'add' | 'remove'>('add');
  const [copied, setCopied] = useState(false);

  const baseAmt = mode === 'add' ? amount : amount / (1 + rate / 100);
  const taxAmt = mode === 'add' ? amount * (rate / 100) : amount - baseAmt;
  const totalAmt = mode === 'add' ? amount + taxAmt : amount;

  const summary = `Net: ${baseAmt.toFixed(2)} | Tax (${rate}%): ${taxAmt.toFixed(2)} | Total: ${totalAmt.toFixed(2)}`;

  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap gap-2 items-center">
        <button type="button" onClick={() => setMode('add')} className="px-3.5 py-2 rounded-full font-semibold cursor-pointer" style={mode === 'add' ? { backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' } : { backgroundColor: 'var(--bg-control)' }}>Add Tax (Exclusive → Inclusive)</button>
        <button type="button" onClick={() => setMode('remove')} className="px-3.5 py-2 rounded-full font-semibold cursor-pointer" style={mode === 'remove' ? { backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' } : { backgroundColor: 'var(--bg-control)' }}>Reverse Extract (Inclusive → Net)</button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl p-4 studio-panel">
        <label className="space-y-1"><span className="font-semibold">{mode === 'add' ? 'Base Net Amount' : 'Tax-Inclusive Total'}</span><input type="number" min={0} step={10} value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl studio-control font-mono-tabular text-sm" /></label>
        <div className="space-y-1.5">
          <span className="font-semibold block">Tax Rate: {rate}%</span>
          <div className="flex flex-wrap gap-1.5">
            {[5, 10, 12, 18, 20, 28].map((r) => (
              <button key={r} type="button" onClick={() => setRate(r)} className="px-2.5 py-1 rounded-lg font-mono-tabular font-semibold cursor-pointer" style={rate === r ? { backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' } : { backgroundColor: 'var(--bg-control)' }}>{r}%</button>
            ))}
            <input type="number" min={0} max={100} step={0.5} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-16 px-2 py-1 rounded-lg studio-control font-mono-tabular" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl p-4 studio-panel"><div className="opacity-70">Net Amount (Excl. Tax)</div><div className="text-2xl font-bold font-mono-tabular mt-1">{baseAmt.toFixed(2)}</div></div>
        <div className="rounded-2xl p-4 studio-panel"><div className="opacity-70">Tax ({rate}%)</div><div className="text-2xl font-bold font-mono-tabular text-amber-600 dark:text-amber-400 mt-1">{taxAmt.toFixed(2)}</div></div>
        <div className="rounded-2xl p-4 studio-panel"><div className="opacity-70">Gross Total (Incl. Tax)</div><div className="text-2xl font-bold font-mono-tabular text-emerald-600 dark:text-emerald-400 mt-1">{totalAmt.toFixed(2)}</div></div>
      </div>

      <button type="button" onClick={async () => { await copyText(summary); setCopied(true); setTimeout(() => setCopied(false), 1200); }} className="px-4 py-2 rounded-xl studio-control font-semibold inline-flex items-center gap-1.5 cursor-pointer">
        {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
        {copied ? 'Copied Breakdown' : 'Copy Tax Breakdown'}
      </button>
    </div>
  );
};

export const FinanceStudioTool: React.FC<{ toolId: SuiteToolId }> = ({ toolId }) => {
  switch (toolId) {
    case 'compound-interest-calculator': return <CompoundInterestTool />;
    case 'loan-emi-calculator': return <LoanEmiTool />;
    case 'freelance-rate-calculator': return <FreelanceRateTool />;
    case 'profit-margin-markup-calculator': return <ProfitMarginMarkupTool />;
    case 'salary-tax-takehome-calculator': return <SalaryTakeHomeTool />;
    case 'gst-vat-tax-calculator': return <GstVatTaxTool />;
    default: return <CompoundInterestTool />;
  }
};
