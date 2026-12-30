'use client';

import React, { useEffect, useState } from 'react';
import { Command } from 'cmdk';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Shield,
  Terminal,
  Cpu,
  ListChecks,
  HelpCircle,
  SearchCode,
  Play,
  Search,
} from 'lucide-react';

/**
 * Global Liquid Glass Command Palette (Cmd/Ctrl + K) powered by cmdk.
 */
export default function CommandMenu() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };

    const onOpenEvent = () => setOpen(true);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('shipsafe:open-cmdk', onOpenEvent);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('shipsafe:open-cmdk', onOpenEvent);
    };
  }, [open]);

  const navigate = (path: string) => {
    setOpen(false);
    router.push(path);
  };

  const triggerDemoScan = () => {
    setOpen(false);
    if (typeof window !== 'undefined' && window.location.pathname === '/') {
      window.dispatchEvent(new CustomEvent('shipsafe:run-demo'));
    } else {
      router.push('/?demo=1');
    }
  };

  const triggerSelfScan = () => {
    setOpen(false);
    if (typeof window !== 'undefined' && window.location.pathname === '/') {
      window.dispatchEvent(new CustomEvent('shipsafe:run-self'));
    } else {
      router.push('/?self=1');
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex items-start justify-center pt-[16vh] px-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl liquid-glass overflow-hidden"
          >
            <Command label="ShipSafe Command Menu" className="w-full">
              <div className="flex items-center border-b border-white/[0.08] px-4">
                <Search className="h-4 w-4 text-neutral-400 shrink-0 mr-2.5" />
                <Command.Input
                  autoFocus
                  placeholder="Jump to page or run quick audit..."
                  className="w-full h-12 bg-transparent text-sm text-white placeholder-neutral-500 outline-none font-mono"
                />
                <kbd className="text-[10px] font-mono text-neutral-500 px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/10">
                  ESC
                </kbd>
              </div>

              <Command.List className="max-h-72 overflow-y-auto p-2 space-y-1">
                <Command.Empty className="py-8 text-center text-xs font-mono text-neutral-500">
                  No matching commands.
                </Command.Empty>

                <Command.Group
                  heading="Quick Audits"
                  className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-neutral-500"
                >
                  <Command.Item
                    onSelect={triggerDemoScan}
                    className="flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-mono text-neutral-200 cursor-pointer aria-selected:bg-white/[0.1] aria-selected:text-white"
                  >
                    <span className="flex items-center gap-2.5">
                      <Play className="h-3.5 w-3.5 text-orange-400" />
                      <span>Run Simulated Target Audit</span>
                    </span>
                    <span className="text-[10px] text-neutral-400">Grade D Demo</span>
                  </Command.Item>

                  <Command.Item
                    onSelect={triggerSelfScan}
                    className="flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-mono text-neutral-200 cursor-pointer aria-selected:bg-white/[0.1] aria-selected:text-white"
                  >
                    <span className="flex items-center gap-2.5">
                      <Shield className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Run Self-Inspection Audit</span>
                    </span>
                    <span className="text-[10px] text-neutral-400">shipsafe.dev</span>
                  </Command.Item>
                </Command.Group>

                <Command.Group
                  heading="Navigation"
                  className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-neutral-500"
                >
                  {[
                    { path: '/', label: 'Auditor', icon: Shield },
                    { path: '/vulnerabilities', label: 'Vulnerability Lab', icon: SearchCode },
                    { path: '/architecture', label: 'System Architecture', icon: Cpu },
                    { path: '/protocol', label: 'Pre-Launch Protocol', icon: ListChecks },
                    { path: '/faq', label: 'Documentation & FAQ', icon: HelpCircle },
                    { path: '/demo-target', label: 'Demo Sandbox Profile', icon: Terminal },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <Command.Item
                        key={item.path}
                        onSelect={() => navigate(item.path)}
                        className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-mono text-neutral-300 cursor-pointer aria-selected:bg-white/[0.1] aria-selected:text-white"
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-3.5 w-3.5 text-neutral-400" />
                          <span>{item.label}</span>
                        </span>
                        <span className="text-[10px] text-neutral-500">{item.path}</span>
                      </Command.Item>
                    );
                  })}
                </Command.Group>
              </Command.List>
            </Command>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
