'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Cpu, ShieldAlert, ShieldCheck, Check, Copy } from 'lucide-react';
import { decodeJwtParts } from '@/lib/scanner/utils/jwt';
import { copyToClipboard } from '@/lib/utils/clipboard';
import MorphIcon from './ui/MorphIcon';

const SAMPLE_ANON_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF3ZXJ0eXVpb3BhcyIsInJvbGUiOiJhbm9uIiwiaWF0IjoxNzA0MDY3MjAwLCJleHAiOjIwMTk0MjcyMDB9.4VfG6e2jY3_sample_signature_hash_anon_token';

const SAMPLE_SERVICE_ROLE_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF3ZXJ0eXVpb3BhcyIsInJvbGUiOiJzZXJ2aWNlX3JvbGUiLCJpYXQiOjE3MDQwNjcyMDAsImV4cCI6MjAxOTQyNzIwMH0.8xK19mP_sample_signature_service_role_bypass';

export default function JwtDisambiguator() {
  const [tokenInput, setTokenInput] = useState(SAMPLE_SERVICE_ROLE_JWT);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const decoded = useMemo(() => decodeJwtParts(tokenInput), [tokenInput]);

  const roleClaim = typeof decoded?.payload?.role === 'string' ? decoded.payload.role : undefined;
  const isServiceRole = roleClaim === 'service_role';
  const isAnon = roleClaim === 'anon';

  const handleCopy = async () => {
    const ok = await copyToClipboard(tokenInput);
    if (ok) {
      setCopied(true);
      toast.success('JWT copied to clipboard');
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error('Clipboard access unavailable');
    }
  };

  return (
    <div className="rounded-3xl liquid-glass p-6 md:p-8 space-y-6 relative overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center space-x-2 text-[11px] font-mono text-neutral-400">
            <Cpu className="h-3.5 w-3.5 text-white" />
            <span>In-Memory Disambiguation Lab</span>
          </div>
          <h3 className="text-lg md:text-xl font-bold text-white tracking-tight">
            Interactive BaaS JWT Claims Inspector
          </h3>
          <p className="text-xs text-neutral-400 max-w-xl">
            Unpacks JWT claims in memory to distinguish public <code className="text-neutral-200">anon</code> keys from critical <code className="text-red-400">service_role</code> leaks.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => setTokenInput(SAMPLE_ANON_JWT)}
            className={`text-xs font-mono px-3 py-1.5 rounded-xl border transition-colors cursor-pointer ${
              tokenInput === SAMPLE_ANON_JWT
                ? 'bg-white text-black font-semibold border-white'
                : 'liquid-glass-well text-neutral-300 hover:text-white hover:border-white/25'
            }`}
          >
            Sample anon
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => setTokenInput(SAMPLE_SERVICE_ROLE_JWT)}
            className={`text-xs font-mono px-3 py-1.5 rounded-xl border transition-colors cursor-pointer ${
              tokenInput === SAMPLE_SERVICE_ROLE_JWT
                ? 'bg-red-500/20 text-red-300 font-semibold border-red-500/40'
                : 'liquid-glass-well text-neutral-300 hover:text-white hover:border-white/25'
            }`}
          >
            Sample service_role
          </motion.button>
        </div>
      </div>

      {/* Raw Token Input */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-mono text-neutral-400">
          <label htmlFor="jwt-token-input">Target BaaS Client Token (Base64 JWT)</label>
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center space-x-1 hover:text-white transition-colors cursor-pointer"
          >
            <MorphIcon iconKey={copied ? 'check' : 'copy'}>
              {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
            </MorphIcon>
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
        <textarea
          id="jwt-token-input"
          rows={2}
          value={tokenInput}
          onChange={(e) => setTokenInput(e.target.value)}
          aria-label="Target BaaS Client Token"
          placeholder="Paste any standard JWT token (e.g. eyJhbGci...)"
          className="w-full px-4 py-3 rounded-xl liquid-glass-well focus:border-white/40 text-xs text-neutral-300 font-mono transition-colors outline-none resize-none"
        />
      </div>

      {/* Live Verdict Banner */}
      <div
        className={`p-5 rounded-2xl border transition-all space-y-3 ${
          isServiceRole
            ? 'bg-red-950/25 border-red-500/40'
            : isAnon
            ? 'bg-emerald-950/20 border-emerald-500/30'
            : 'liquid-glass-well'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div
              className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 border ${
                isServiceRole
                  ? 'bg-red-500/15 text-red-400 border-red-500/30'
                  : isAnon
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                  : 'bg-white/[0.05] text-neutral-400 border-white/10'
              }`}
            >
              {isServiceRole ? (
                <ShieldAlert className="h-5 w-5" />
              ) : (
                <ShieldCheck className="h-5 w-5" />
              )}
            </div>

            <div>
              <div className="flex items-center space-x-2">
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
                    isServiceRole
                      ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                      : isAnon
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-white/[0.05] text-neutral-400'
                  }`}
                >
                  {isServiceRole ? 'CRITICAL (-40 PTS)' : isAnon ? 'INFO (0 PTS)' : 'CUSTOM TOKEN'}
                </span>
                <span className="text-xs font-mono text-neutral-400">
                  Role:{' '}
                  <strong
                    className={
                      isServiceRole ? 'text-red-400' : isAnon ? 'text-emerald-400' : 'text-white'
                    }
                  >
                    {roleClaim || 'None'}
                  </strong>
                </span>
              </div>
              <h4 className="text-sm font-bold text-white mt-0.5">
                {isServiceRole
                  ? 'Administrative Secret Exposed to Client'
                  : isAnon
                  ? 'Permitted Pattern: Public Anonymous Client Identifier'
                  : 'Custom JWT Claims Payload'}
              </h4>
            </div>
          </div>

          <div className="text-right text-[11px] font-mono">
            <span className="text-neutral-500 block">Deduction</span>
            <span
              className={
                isServiceRole ? 'text-red-400 font-bold text-base' : 'text-emerald-400 font-bold text-base'
              }
            >
              {isServiceRole ? '-40 Points' : '0 Points'}
            </span>
          </div>
        </div>

        <p className="text-xs text-neutral-300 font-mono leading-relaxed pt-1">
          {isServiceRole
            ? 'The service_role key grants root database access that bypasses all PostgreSQL Row-Level Security (RLS) policies.'
            : isAnon
            ? 'The anon token is designed to be public and relies on PostgreSQL Row-Level Security (RLS) policies to scope access.'
            : 'In-memory inspection evaluates role claims without sending the token over the network.'}
        </p>
      </div>

      {/* Decoded Claims */}
      {decoded ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl liquid-glass-well p-4 space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 block">
              Decoded Header
            </span>
            <pre className="text-xs font-mono text-neutral-300 bg-black/40 p-3 rounded-xl overflow-x-auto border border-white/[0.04]">
              {JSON.stringify(decoded.header, null, 2)}
            </pre>
          </div>

          <div className="rounded-2xl liquid-glass-well p-4 space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 block">
              Decoded Payload (In-Memory)
            </span>
            <pre className="text-xs font-mono text-neutral-300 bg-black/40 p-3 rounded-xl overflow-x-auto border border-white/[0.04]">
              {JSON.stringify(decoded.payload, null, 2)}
            </pre>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-xs font-mono text-red-300">
          Invalid JWT token format. Must be a 3-part base64url encoded token.
        </div>
      )}
    </div>
  );
}
