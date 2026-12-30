'use client';

import React, { useState, useMemo } from 'react';
import { ShieldAlert, ShieldCheck, RefreshCw } from 'lucide-react';
import { evaluateTargetForPreview } from '@/lib/scanner/ssrf/ip-ranges';

interface PresetAddress {
  label: string;
  ip: string;
  expected: 'blocked' | 'allowed';
}

const PRESET_ADDRESSES: PresetAddress[] = [
  { label: 'Loopback', ip: '127.0.0.1', expected: 'blocked' },
  { label: 'Cloud Metadata', ip: '169.254.169.254', expected: 'blocked' },
  { label: 'Private VPC', ip: '10.0.4.15', expected: 'blocked' },
  { label: 'LAN Gateway', ip: '192.168.1.1', expected: 'blocked' },
  { label: 'CGNAT', ip: '100.64.0.1', expected: 'blocked' },
  { label: 'IPv6 Loopback', ip: '::1', expected: 'blocked' },
  { label: 'Public DNS', ip: '8.8.8.8', expected: 'allowed' },
  { label: 'Public CDN', ip: '104.21.45.1', expected: 'allowed' },
];

export default function SsrfPlayground() {
  const [targetInput, setTargetInput] = useState('169.254.169.254');
  const evaluation = useMemo(() => evaluateTargetForPreview(targetInput), [targetInput]);

  return (
    <div className="rounded-3xl border border-white/10 bg-[#0B0D11]/90 backdrop-blur-2xl p-6 md:p-8 space-y-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="text-[11px] font-mono text-neutral-400">
            SSRF Boundary Simulator
          </div>
          <h3 className="text-lg md:text-xl font-bold text-white tracking-tight">
            IP &amp; CIDR Blocklist Playground
          </h3>
          <p className="text-xs text-neutral-400 max-w-xl">
            Evaluates any IPv4, IPv6, or hostname against the same RFC 6890 / RFC 1918 blocklist used by the server fetcher.
          </p>
        </div>

        <div className="flex items-center space-x-2 text-[10px] font-mono text-neutral-300">
          <span className="px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/10">
            Pre-Flight DNS
          </span>
          <span className="px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/10">
            Per-Hop Revalidation
          </span>
        </div>
      </div>

      {/* Preset Chips */}
      <div className="space-y-2">
        <span className="text-[11px] font-mono text-neutral-500">Test Targets:</span>
        <div className="flex flex-wrap gap-2">
          {PRESET_ADDRESSES.map((preset) => (
            <button
              key={preset.ip}
              type="button"
              onClick={() => setTargetInput(preset.ip)}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all border flex items-center space-x-1.5 ${
                targetInput === preset.ip
                  ? 'bg-white text-black border-white font-semibold'
                  : 'bg-white/[0.03] text-neutral-300 border-white/10 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              <span>{preset.label}</span>
              <span className={`text-[9px] px-1 py-0.5 rounded font-mono ${
                preset.expected === 'blocked'
                  ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                  : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              }`}>
                {preset.expected === 'blocked' ? 'DROP' : 'ALLOW'}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Target Input */}
      <div className="space-y-2">
        <label htmlFor="ssrf-target-input" className="text-xs font-mono text-neutral-300 font-medium flex items-center justify-between">
          <span>Target IP or Hostname:</span>
          <span className="text-[11px] text-neutral-500 font-mono">IPv4 / IPv6 / Hostname</span>
        </label>
        <div className="relative">
          <input
            id="ssrf-target-input"
            type="text"
            value={targetInput}
            onChange={(e) => setTargetInput(e.target.value)}
            aria-label="Target IP or Hostname"
            placeholder="e.g. 127.0.0.1 or 169.254.169.254 or 8.8.8.8"
            className="w-full h-12 px-4 rounded-xl bg-[#050608] border border-white/10 focus:border-white focus:ring-1 focus:ring-white/20 text-sm text-white font-mono placeholder-neutral-600 transition-colors outline-none"
          />
          <button
            type="button"
            onClick={() => setTargetInput('127.0.0.1')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white p-1"
            title="Reset to 127.0.0.1"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Decision Banner */}
      <div className={`rounded-2xl border p-5 transition-all space-y-4 ${
        evaluation.isBlocked
          ? 'bg-red-950/20 border-red-500/30'
          : 'bg-emerald-950/20 border-emerald-500/30'
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 border ${
              evaluation.isBlocked
                ? 'bg-red-500/10 text-red-400 border-red-500/30'
                : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
            }`}>
              {evaluation.isBlocked ? (
                <ShieldAlert className="h-5 w-5" />
              ) : (
                <ShieldCheck className="h-5 w-5" />
              )}
            </div>

            <div>
              <div className="flex items-center space-x-2">
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
                  evaluation.isBlocked
                    ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                }`}>
                  {evaluation.isBlocked ? 'Blocked' : 'Permitted'}
                </span>
                <span className="text-xs font-mono text-neutral-400">
                  {evaluation.cidr}
                </span>
              </div>
              <h4 className="text-sm font-bold text-white mt-0.5">
                {evaluation.isBlocked
                  ? 'Rejected by SSRF Guard'
                  : 'Eligible for Passive Inspection'}
              </h4>
            </div>
          </div>

          <div className="text-right text-[11px] font-mono text-neutral-400">
            <span className="text-neutral-500 block">Dispatch</span>
            <span className={evaluation.isBlocked ? 'text-red-400 font-semibold' : 'text-emerald-400 font-semibold'}>
              {evaluation.isBlocked ? '0 bytes sent' : 'GET/HEAD allowed'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 text-xs font-mono border-t border-white/[0.06]">
          <div className="space-y-1">
            <span className="text-neutral-500 text-[10px] block uppercase">Classification</span>
            <p className="text-neutral-300 leading-relaxed">{evaluation.reason}</p>
          </div>
          <div className="space-y-1">
            <span className="text-neutral-500 text-[10px] block uppercase">Enforcement</span>
            <p className="text-neutral-300 leading-relaxed">{evaluation.mitigation}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
