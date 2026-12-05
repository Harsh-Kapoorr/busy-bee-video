export interface AgentToolSchema {
  name: string;
  title: string;
  category: 'finance' | 'dev' | 'graphics';
  description: string;
  readOnlyHint: boolean;
  requiresApproval: boolean;
  inputSchema: Record<string, unknown>;
  sampleInput: Record<string, unknown>;
}

export interface AgentAuditEntry {
  id: string;
  timestamp: string;
  tool: string;
  source: 'webmcp' | 'window-api' | 'playground';
  status: 'ok' | 'denied' | 'error';
  durationMs: number;
  bytesUploaded: 0;
  summary: string;
}

export const AGENT_TOOL_SCHEMAS: AgentToolSchema[] = [
  {
    name: 'busybee_compound_interest',
    title: 'Compound Interest & SIP Calculator',
    category: 'finance',
    description: 'Compute future value, total invested, compound gains, and inflation-adjusted real purchasing power.',
    readOnlyHint: true,
    requiresApproval: false,
    inputSchema: {
      type: 'object',
      properties: {
        principal: { type: 'number', description: 'Starting lump sum' },
        monthlyContribution: { type: 'number', description: 'Monthly SIP / contribution' },
        annualRatePct: { type: 'number', description: 'Annual return rate (%)' },
        years: { type: 'number', description: 'Investment horizon in years (1-50)' },
        inflationPct: { type: 'number', description: 'Annual inflation rate (%)' },
      },
      required: ['principal', 'monthlyContribution', 'annualRatePct', 'years'],
    },
    sampleInput: { principal: 5000, monthlyContribution: 500, annualRatePct: 10, years: 15, inflationPct: 3 },
  },
  {
    name: 'busybee_loan_emi',
    title: 'Loan & Mortgage EMI Calculator',
    category: 'finance',
    description: 'Compute exact monthly EMI, total interest paid, and total repayment for a reducing-balance loan.',
    readOnlyHint: true,
    requiresApproval: false,
    inputSchema: {
      type: 'object',
      properties: {
        principal: { type: 'number', description: 'Loan amount' },
        annualRatePct: { type: 'number', description: 'Annual interest rate (%)' },
        years: { type: 'number', description: 'Tenure in years' },
      },
      required: ['principal', 'annualRatePct', 'years'],
    },
    sampleInput: { principal: 250000, annualRatePct: 6.8, years: 20 },
  },
  {
    name: 'busybee_freelance_rate',
    title: 'Freelance Hourly & Day Rate Calculator',
    category: 'finance',
    description: 'Calculate sustainable minimum hourly rate, 7-hour day rate, and monthly revenue target.',
    readOnlyHint: true,
    requiresApproval: false,
    inputSchema: {
      type: 'object',
      properties: {
        targetNetAnnual: { type: 'number' },
        annualExpenses: { type: 'number' },
        taxRatePct: { type: 'number' },
        billableHoursPerWeek: { type: 'number' },
        weeksOffPerYear: { type: 'number' },
      },
      required: ['targetNetAnnual'],
    },
    sampleInput: { targetNetAnnual: 90000, annualExpenses: 8000, taxRatePct: 25, billableHoursPerWeek: 25, weeksOffPerYear: 4 },
  },
  {
    name: 'busybee_gst_vat',
    title: 'GST / VAT Tax Calculator',
    category: 'finance',
    description: 'Add tax to a net price or reverse-extract exact tax from a tax-inclusive total.',
    readOnlyHint: true,
    requiresApproval: false,
    inputSchema: {
      type: 'object',
      properties: {
        amount: { type: 'number' },
        ratePct: { type: 'number' },
        mode: { type: 'string', enum: ['add', 'remove'] },
      },
      required: ['amount', 'ratePct'],
    },
    sampleInput: { amount: 1180, ratePct: 18, mode: 'remove' },
  },
  {
    name: 'busybee_json_format',
    title: 'JSON Formatter & TypeScript Generator',
    category: 'dev',
    description: 'Validate, pretty-print, minify, or infer TypeScript interfaces from raw JSON.',
    readOnlyHint: true,
    requiresApproval: false,
    inputSchema: {
      type: 'object',
      properties: {
        json: { type: 'string' },
        mode: { type: 'string', enum: ['pretty', 'minify', 'typescript'] },
      },
      required: ['json'],
    },
    sampleInput: { json: '{"app":"Busy Bee","tools":78,"local":true}', mode: 'typescript' },
  },
  {
    name: 'busybee_jwt_decode',
    title: 'Offline JWT Decoder',
    category: 'dev',
    description: 'Decode JWT header, payload, and check expiration locally without sending tokens online.',
    readOnlyHint: true,
    requiresApproval: false,
    inputSchema: {
      type: 'object',
      properties: { token: { type: 'string' } },
      required: ['token'],
    },
    sampleInput: {
      token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzQyIiwibmFtZSI6IkJ1c3kgQmVlIiwiZXhwIjoxODkzNDU2MDAwfQ.sig',
    },
  },
  {
    name: 'busybee_cron_explain',
    title: 'Cron Expression Next-Runs Inspector',
    category: 'dev',
    description: 'Validate a 5-field cron expression and compute the next 5 upcoming local timestamps.',
    readOnlyHint: true,
    requiresApproval: false,
    inputSchema: {
      type: 'object',
      properties: { expression: { type: 'string' } },
      required: ['expression'],
    },
    sampleInput: { expression: '0 9 * * 1-5' },
  },
  {
    name: 'busybee_qr_svg',
    title: 'Permanent QR Code SVG Generator',
    category: 'graphics',
    description: 'Generate a direct, non-expiring vector SVG QR code string locally.',
    readOnlyHint: true,
    requiresApproval: false,
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'URL, text, or Wi-Fi payload' },
      },
      required: ['text'],
    },
    sampleInput: { text: 'https://trydemotion.com/busybee-video/' },
  },
];

const auditLog: AgentAuditEntry[] = [];
const listeners = new Set<() => void>();

function recordAudit(entry: Omit<AgentAuditEntry, 'id' | 'timestamp' | 'bytesUploaded'>) {
  auditLog.unshift({
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    bytesUploaded: 0,
  });
  if (auditLog.length > 50) auditLog.length = 50;
  listeners.forEach((fn) => fn());
}

export function subscribeAgentAudit(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getAgentAuditLog(): AgentAuditEntry[] {
  return [...auditLog];
}

function matchesCron(field: string, value: number): boolean {
  if (field === '*') return true;
  return field.split(',').some((part) => {
    if (part.startsWith('*/')) {
      const step = parseInt(part.slice(2), 10);
      return step > 0 && value % step === 0;
    }
    if (part.includes('-')) {
      const [a, b] = part.split('-').map((n) => parseInt(n, 10));
      return a !== undefined && b !== undefined && value >= a && value <= b;
    }
    return parseInt(part, 10) === value;
  });
}

function inferTs(val: unknown): string {
  if (val === null) return 'null';
  if (Array.isArray(val)) return val.length ? `${inferTs(val[0])}[]` : 'unknown[]';
  if (typeof val === 'object') {
    const fields = Object.entries(val as Record<string, unknown>)
      .map(([k, v]) => `  ${k}: ${inferTs(v)};`)
      .join('\n');
    return `{\n${fields}\n}`;
  }
  return typeof val;
}

export async function invokeAgentTool(
  name: string,
  params: Record<string, unknown>,
  source: AgentAuditEntry['source'] = 'window-api'
): Promise<Record<string, unknown>> {
  const t0 = performance.now();
  try {
    let result: Record<string, unknown>;

    switch (name) {
      case 'busybee_compound_interest': {
        const principal = Number(params.principal ?? 0);
        const monthly = Number(params.monthlyContribution ?? 0);
        const rate = Number(params.annualRatePct ?? 0);
        const years = Math.max(1, Math.min(50, Number(params.years ?? 10)));
        const inflation = Number(params.inflationPct ?? 0);
        const r = rate / 100 / 12;
        let bal = principal;
        let invested = principal;
        for (let m = 0; m < years * 12; m++) {
          bal = bal * (1 + r) + monthly;
          invested += monthly;
        }
        const realValue = bal / Math.pow(1 + inflation / 100, years);
        result = {
          futureValue: Number(bal.toFixed(2)),
          totalInvested: Number(invested.toFixed(2)),
          compoundGains: Number((bal - invested).toFixed(2)),
          inflationAdjustedValue: Number(realValue.toFixed(2)),
        };
        break;
      }

      case 'busybee_loan_emi': {
        const p = Number(params.principal ?? 0);
        const rate = Number(params.annualRatePct ?? 0);
        const years = Math.max(1, Number(params.years ?? 10));
        const n = years * 12;
        const r = rate / 100 / 12;
        const emi = r === 0 ? p / n : (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
        const totalRepayment = emi * n;
        result = {
          monthlyEmi: Number(emi.toFixed(2)),
          totalInterest: Number((totalRepayment - p).toFixed(2)),
          totalRepayment: Number(totalRepayment.toFixed(2)),
          months: n,
        };
        break;
      }

      case 'busybee_freelance_rate': {
        const net = Number(params.targetNetAnnual ?? 80000);
        const exp = Number(params.annualExpenses ?? 6000);
        const tax = Number(params.taxRatePct ?? 25);
        const hrs = Math.max(1, Number(params.billableHoursPerWeek ?? 25));
        const off = Number(params.weeksOffPerYear ?? 4);
        const totalHrs = Math.max(1, 52 - off) * hrs;
        const gross = (net + exp) / Math.max(0.1, 1 - tax / 100);
        const hourly = gross / totalHrs;
        result = {
          minHourlyRate: Number(hourly.toFixed(2)),
          recommendedDayRate7h: Number((hourly * 7).toFixed(2)),
          targetMonthlyGross: Number((gross / 12).toFixed(2)),
          requiredAnnualGross: Number(gross.toFixed(2)),
        };
        break;
      }

      case 'busybee_gst_vat': {
        const amount = Number(params.amount ?? 0);
        const rate = Number(params.ratePct ?? 18);
        const mode = params.mode === 'remove' ? 'remove' : 'add';
        const net = mode === 'add' ? amount : amount / (1 + rate / 100);
        const tax = mode === 'add' ? amount * (rate / 100) : amount - net;
        const gross = mode === 'add' ? amount + tax : amount;
        result = {
          mode,
          ratePct: rate,
          netAmount: Number(net.toFixed(2)),
          taxAmount: Number(tax.toFixed(2)),
          grossTotal: Number(gross.toFixed(2)),
        };
        break;
      }

      case 'busybee_json_format': {
        const parsed = JSON.parse(String(params.json ?? '{}'));
        const mode = String(params.mode ?? 'pretty');
        const output =
          mode === 'minify'
            ? JSON.stringify(parsed)
            : mode === 'typescript'
              ? `export interface RootPayload ${inferTs(parsed)}`
              : JSON.stringify(parsed, null, 2);
        result = { valid: true, mode, output };
        break;
      }

      case 'busybee_jwt_decode': {
        const parts = String(params.token ?? '').trim().split('.');
        if (parts.length < 2) throw new Error('Invalid JWT format');
        const dec = (seg: string) => {
          const b64 = seg.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(seg.length / 4) * 4, '=');
          const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
          return JSON.parse(new TextDecoder().decode(bytes));
        };
        const header = dec(parts[0]!);
        const payload = dec(parts[1]!);
        const expMs = typeof payload.exp === 'number' ? payload.exp * 1000 : null;
        result = {
          header,
          payload,
          expired: expMs !== null ? expMs < Date.now() : null,
          expiresAt: expMs !== null ? new Date(expMs).toISOString() : null,
        };
        break;
      }

      case 'busybee_cron_explain': {
        const expr = String(params.expression ?? '').trim();
        const parts = expr.split(/\s+/);
        if (parts.length !== 5) throw new Error('Cron must have 5 space-separated fields');
        const [min, hr, dom, mon, dow] = parts as [string, string, string, string, string];
        const runs: string[] = [];
        const cursor = new Date();
        cursor.setSeconds(0, 0);
        cursor.setMinutes(cursor.getMinutes() + 1);
        let guard = 0;
        while (runs.length < 5 && guard++ < 525600) {
          if (
            matchesCron(min, cursor.getMinutes()) &&
            matchesCron(hr, cursor.getHours()) &&
            matchesCron(dom, cursor.getDate()) &&
            matchesCron(mon, cursor.getMonth() + 1) &&
            matchesCron(dow, cursor.getDay())
          ) {
            runs.push(cursor.toISOString());
          }
          cursor.setMinutes(cursor.getMinutes() + 1);
        }
        result = { expression: expr, nextRunsIso: runs };
        break;
      }

      case 'busybee_qr_svg': {
        const QRCode = await import('qrcode');
        const svg = await QRCode.toString(String(params.text ?? 'https://trydemotion.com'), {
          type: 'svg',
          margin: 2,
        });
        result = { svg, length: svg.length };
        break;
      }

      default:
        throw new Error(`Unknown Busy Bee agent tool: "${name}"`);
    }

    recordAudit({
      tool: name,
      source,
      status: 'ok',
      durationMs: Math.round(performance.now() - t0),
      summary: `Executed locally (${Object.keys(result).join(', ')})`,
    });
    return result;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Execution error';
    recordAudit({
      tool: name,
      source,
      status: 'error',
      durationMs: Math.round(performance.now() - t0),
      summary: msg,
    });
    throw err;
  }
}

let registered = false;

export function initBusyBeeAgentBridge(): { webMcpSupported: boolean; toolCount: number } {
  if (typeof window === 'undefined') {
    return { webMcpSupported: false, toolCount: AGENT_TOOL_SCHEMAS.length };
  }

  const w = window as unknown as Record<string, unknown>;
  if (!w.busyBee) {
    w.busyBee = {
      version: '1.0.0',
      privacy: '100% client-side, zero uploads',
      listTools: () => AGENT_TOOL_SCHEMAS,
      invoke: (toolName: string, params: Record<string, unknown>) =>
        invokeAgentTool(toolName, params, 'window-api'),
      getAuditLog: () => getAgentAuditLog(),
    };
  }

  const nav = navigator as unknown as {
    modelContext?: {
      registerTool?: (tool: Record<string, unknown>) => void;
    };
  };

  const webMcpSupported = Boolean(nav.modelContext && typeof nav.modelContext.registerTool === 'function');

  if (webMcpSupported && !registered) {
    registered = true;
    for (const schema of AGENT_TOOL_SCHEMAS) {
      try {
        nav.modelContext!.registerTool!({
          name: schema.name,
          description: schema.description,
          inputSchema: schema.inputSchema,
          annotations: { readOnlyHint: schema.readOnlyHint },
          execute: async (input: Record<string, unknown>) => {
            const output = await invokeAgentTool(schema.name, input, 'webmcp');
            return { content: [{ type: 'text', text: JSON.stringify(output, null, 2) }] };
          },
        });
      } catch {
        // ignore duplicate registration
      }
    }
  }

  return { webMcpSupported, toolCount: AGENT_TOOL_SCHEMAS.length };
}
