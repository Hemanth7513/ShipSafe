'use client';

import React from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { motion } from 'framer-motion';

export interface DropdownOption {
  id: string;
  label: string;
  meta?: string;
  icon?: React.ReactNode;
  destructive?: boolean;
  onSelect: () => void;
  secondaryAction?: {
    icon: React.ReactNode;
    label: string;
    onSelect: () => void;
  };
}

interface GlassDropdownProps {
  trigger: React.ReactNode;
  items: DropdownOption[];
  align?: 'start' | 'center' | 'end';
  triggerClassName?: string;
  footerAction?: {
    label: string;
    onSelect: () => void;
  };
}

/**
 * Accessible Radix Dropdown styled in frosted Liquid Glass to keep toolbars uncluttered.
 */
export default function GlassDropdown({
  trigger,
  items,
  align = 'end',
  triggerClassName = '',
  footerAction,
}: GlassDropdownProps) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          className={triggerClassName}
        >
          {trigger}
        </motion.button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align={align}
          sideOffset={8}
          className="z-50 min-w-[215px] rounded-2xl liquid-glass p-1.5 text-xs text-neutral-200 outline-none"
        >
          {items.map((item) => (
            <div key={item.id} className="flex items-center gap-1">
              <DropdownMenu.Item
                onSelect={item.onSelect}
                className={`flex-1 flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl outline-none cursor-pointer transition-colors ${
                  item.destructive
                    ? 'text-red-300 data-[highlighted]:bg-red-500/15 data-[highlighted]:text-red-200'
                    : 'text-neutral-200 data-[highlighted]:bg-white/[0.09] data-[highlighted]:text-white'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  {item.icon && <span className="shrink-0 text-neutral-400">{item.icon}</span>}
                  <span className="truncate">{item.label}</span>
                </span>
                {item.meta && (
                  <span className="text-[10px] font-mono text-neutral-400 shrink-0">
                    {item.meta}
                  </span>
                )}
              </DropdownMenu.Item>

              {item.secondaryAction && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    item.secondaryAction?.onSelect();
                  }}
                  aria-label={item.secondaryAction.label}
                  title={item.secondaryAction.label}
                  className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-white/[0.09] transition-colors cursor-pointer shrink-0"
                >
                  {item.secondaryAction.icon}
                </button>
              )}
            </div>
          ))}

          {footerAction && (
            <>
              <DropdownMenu.Separator className="my-1 h-px bg-white/[0.08]" />
              <DropdownMenu.Item
                onSelect={footerAction.onSelect}
                className="flex items-center justify-center px-3 py-1.5 rounded-xl text-[11px] font-mono text-neutral-400 data-[highlighted]:bg-white/[0.08] data-[highlighted]:text-white outline-none cursor-pointer transition-colors"
              >
                {footerAction.label}
              </DropdownMenu.Item>
            </>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
