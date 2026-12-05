import { describe, it, expect } from 'vitest';
import { AGENT_TOOL_SCHEMAS, invokeAgentTool, getAgentAuditLog } from '@/agent/agentRuntime';

describe('Busy Bee Browser Agent Runtime (WebMCP + window.busyBee)', () => {
  it('executes every registered agent tool cleanly with sample input and records 0-byte-upload audit logs', async () => {
    for (const schema of AGENT_TOOL_SCHEMAS) {
      const result = await invokeAgentTool(schema.name, schema.sampleInput, 'playground');
      expect(result).toBeDefined();
      expect(Object.keys(result).length).toBeGreaterThan(0);
    }

    const log = getAgentAuditLog();
    expect(log.length).toBeGreaterThanOrEqual(AGENT_TOOL_SCHEMAS.length);
    for (const entry of log) {
      expect(entry.bytesUploaded).toBe(0);
      expect(entry.status).toBe('ok');
    }
  });

  it('computes exact deterministic financial and dev outputs', async () => {
    const emi = await invokeAgentTool('busybee_loan_emi', { principal: 250000, annualRatePct: 6.8, years: 20 });
    expect(emi.monthlyEmi).toBe(1908.35);

    const gst = await invokeAgentTool('busybee_gst_vat', { amount: 1180, ratePct: 18, mode: 'remove' });
    expect(gst.netAmount).toBe(1000);
    expect(gst.taxAmount).toBe(180);

    const ts = await invokeAgentTool('busybee_json_format', { json: '{"ok":true,"count":78}', mode: 'typescript' });
    expect(String(ts.output)).toContain('export interface RootPayload');
  });
});
