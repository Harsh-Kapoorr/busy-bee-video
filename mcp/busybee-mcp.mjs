#!/usr/bin/env node
/**
 * Busy Bee Local MCP Server (Model Context Protocol — JSON-RPC 2.0 over stdio)
 * 100% local, zero cloud servers, zero API keys, folder-sandboxed via --allow-dir.
 *
 * Usage:
 *   node mcp/busybee-mcp.mjs --allow-dir ~/Downloads
 */

import { createInterface } from 'node:readline';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, normalize, sep } from 'node:path';
import { homedir } from 'node:os';

const allowedDirs = [];
for (let i = 2; i < process.argv.length; i++) {
  if (process.argv[i] === '--allow-dir' && process.argv[i + 1]) {
    const raw = process.argv[++i].replace(/^~(?=\/|$)/, homedir());
    allowedDirs.push(normalize(resolve(raw)));
  }
}

function assertAllowedPath(filePath) {
  if (allowedDirs.length === 0) {
    throw new Error('File access disabled. Restart busybee-mcp with --allow-dir <folder>.');
  }
  const abs = normalize(resolve(filePath.replace(/^~(?=\/|$)/, homedir())));
  const ok = allowedDirs.some((dir) => abs === dir || abs.startsWith(`${dir}${sep}`));
  if (!ok) {
    throw new Error(`Access denied outside allowed directories: ${abs}`);
  }
  return abs;
}

const TOOLS = [
  {
    name: 'busybee_compound_interest',
    description: 'Calculate compound interest, monthly SIP growth, and inflation-adjusted real value locally.',
    inputSchema: {
      type: 'object',
      properties: {
        principal: { type: 'number' },
        monthlyContribution: { type: 'number' },
        annualRatePct: { type: 'number' },
        years: { type: 'number' },
        inflationPct: { type: 'number' },
      },
      required: ['principal', 'monthlyContribution', 'annualRatePct', 'years'],
    },
  },
  {
    name: 'busybee_loan_emi',
    description: 'Compute monthly EMI, total interest, and total repayment for a reducing-balance loan.',
    inputSchema: {
      type: 'object',
      properties: {
        principal: { type: 'number' },
        annualRatePct: { type: 'number' },
        years: { type: 'number' },
      },
      required: ['principal', 'annualRatePct', 'years'],
    },
  },
  {
    name: 'busybee_gst_vat',
    description: 'Add GST/VAT to net amount or reverse-extract tax from an inclusive total.',
    inputSchema: {
      type: 'object',
      properties: {
        amount: { type: 'number' },
        ratePct: { type: 'number' },
        mode: { type: 'string', enum: ['add', 'remove'] },
      },
      required: ['amount', 'ratePct'],
    },
  },
  {
    name: 'busybee_json_format',
    description: 'Format, minify, or validate JSON locally.',
    inputSchema: {
      type: 'object',
      properties: {
        json: { type: 'string' },
        mode: { type: 'string', enum: ['pretty', 'minify'] },
      },
      required: ['json'],
    },
  },
  {
    name: 'busybee_jwt_decode',
    description: 'Decode JWT header, payload, and expiry offline without sending tokens to any server.',
    inputSchema: {
      type: 'object',
      properties: { token: { type: 'string' } },
      required: ['token'],
    },
  },
  {
    name: 'busybee_merge_pdfs',
    description: 'Merge multiple local PDF files inside --allow-dir into one output PDF.',
    inputSchema: {
      type: 'object',
      properties: {
        inputPaths: { type: 'array', items: { type: 'string' } },
        outputPath: { type: 'string' },
      },
      required: ['inputPaths', 'outputPath'],
    },
  },
];

async function runTool(name, args = {}) {
  switch (name) {
    case 'busybee_compound_interest': {
      const p = Number(args.principal ?? 0);
      const m = Number(args.monthlyContribution ?? 0);
      const r = Number(args.annualRatePct ?? 0) / 100 / 12;
      const y = Math.max(1, Math.min(50, Number(args.years ?? 10)));
      const inf = Number(args.inflationPct ?? 0);
      let bal = p;
      let inv = p;
      for (let i = 0; i < y * 12; i++) {
        bal = bal * (1 + r) + m;
        inv += m;
      }
      return {
        futureValue: Number(bal.toFixed(2)),
        totalInvested: Number(inv.toFixed(2)),
        compoundGains: Number((bal - inv).toFixed(2)),
        inflationAdjustedValue: Number((bal / Math.pow(1 + inf / 100, y)).toFixed(2)),
      };
    }

    case 'busybee_loan_emi': {
      const p = Number(args.principal ?? 0);
      const r = Number(args.annualRatePct ?? 0) / 100 / 12;
      const n = Math.max(1, Number(args.years ?? 10) * 12);
      const emi = r === 0 ? p / n : (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
      return {
        monthlyEmi: Number(emi.toFixed(2)),
        totalInterest: Number((emi * n - p).toFixed(2)),
        totalRepayment: Number((emi * n).toFixed(2)),
      };
    }

    case 'busybee_gst_vat': {
      const amt = Number(args.amount ?? 0);
      const rate = Number(args.ratePct ?? 18);
      const mode = args.mode === 'remove' ? 'remove' : 'add';
      const net = mode === 'add' ? amt : amt / (1 + rate / 100);
      const tax = mode === 'add' ? amt * (rate / 100) : amt - net;
      return {
        mode,
        netAmount: Number(net.toFixed(2)),
        taxAmount: Number(tax.toFixed(2)),
        grossTotal: Number((mode === 'add' ? amt + tax : amt).toFixed(2)),
      };
    }

    case 'busybee_json_format': {
      const parsed = JSON.parse(String(args.json ?? '{}'));
      return {
        valid: true,
        output: args.mode === 'minify' ? JSON.stringify(parsed) : JSON.stringify(parsed, null, 2),
      };
    }

    case 'busybee_jwt_decode': {
      const parts = String(args.token ?? '').trim().split('.');
      if (parts.length < 2) throw new Error('Invalid JWT format');
      const dec = (seg) => JSON.parse(Buffer.from(seg, 'base64url').toString('utf8'));
      const header = dec(parts[0]);
      const payload = dec(parts[1]);
      return {
        header,
        payload,
        expired: typeof payload.exp === 'number' ? payload.exp * 1000 < Date.now() : null,
      };
    }

    case 'busybee_merge_pdfs': {
      const { PDFDocument } = await import('pdf-lib');
      const inputs = Array.isArray(args.inputPaths) ? args.inputPaths : [];
      if (inputs.length < 2) throw new Error('Provide at least 2 PDF paths to merge.');
      const outPath = assertAllowedPath(String(args.outputPath ?? ''));
      const merged = await PDFDocument.create();
      for (const p of inputs) {
        const safeIn = assertAllowedPath(String(p));
        const src = await PDFDocument.load(await readFile(safeIn), { ignoreEncryption: true });
        const pages = await merged.copyPages(src, src.getPageIndices());
        pages.forEach((pg) => merged.addPage(pg));
      }
      const bytes = await merged.save({ useObjectStreams: true });
      await writeFile(outPath, bytes);
      return { mergedPages: merged.getPageCount(), outputPath: outPath, bytes: bytes.length };
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

function send(msg) {
  process.stdout.write(`${JSON.stringify(msg)}\n`);
}

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
for await (const line of rl) {
  if (!line.trim()) continue;
  let req;
  try {
    req = JSON.parse(line);
  } catch {
    continue;
  }

  const { id, method, params } = req;
  try {
    if (method === 'initialize') {
      send({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: { name: 'busybee-mcp', version: '1.0.0' },
        },
      });
    } else if (method === 'tools/list') {
      send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    } else if (method === 'tools/call') {
      const out = await runTool(params?.name, params?.arguments);
      send({
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: JSON.stringify(out, null, 2) }] },
      });
    } else if (id !== undefined) {
      send({ jsonrpc: '2.0', id, result: {} });
    }
  } catch (err) {
    if (id !== undefined) {
      send({
        jsonrpc: '2.0',
        id,
        error: { code: -32000, message: err instanceof Error ? err.message : String(err) },
      });
    }
  }
}
