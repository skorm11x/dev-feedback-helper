import type { FeedbackLogEntry, FeedbackLogLevel } from '../types';

const LEVELS: FeedbackLogLevel[] = ['log', 'info', 'warn', 'error', 'debug'];

let entries: FeedbackLogEntry[] = [];
let originals: Partial<Record<FeedbackLogLevel, (...args: unknown[]) => void>> = {};
let patched = false;
let maxEntries = 100;

const serialize = (arg: unknown): string => {
  if (typeof arg === 'string') return arg;
  if (arg instanceof Error) return arg.stack ?? arg.message;
  try {
    const json = JSON.stringify(arg);
    return json === undefined ? String(arg) : json;
  } catch {
    return String(arg);
  }
};

/**
 * Patches console.* methods to record calls into a rolling buffer.
 * Calls still pass through to the real console. Safe to call once;
 * repeated calls while active are no-ops.
 */
export const startLogCapture = (max = 100) => {
  if (patched || typeof console === 'undefined') return;
  maxEntries = Math.max(1, max);

  LEVELS.forEach((level) => {
    const original = console[level];
    if (typeof original !== 'function') return;
    originals[level] = original;

    console[level] = (...args: unknown[]) => {
      entries.push({
        level,
        message: args.map(serialize).join(' '),
        timestamp: new Date().toISOString(),
      });
      if (entries.length > maxEntries) entries.shift();
      original.apply(console, args);
    };
  });

  patched = true;
};

export const stopLogCapture = () => {
  if (!patched) return;
  LEVELS.forEach((level) => {
    const original = originals[level];
    if (original) console[level] = original;
  });
  originals = {};
  patched = false;
};

export const getCapturedLogs = (): FeedbackLogEntry[] => entries.slice();

export const clearCapturedLogs = () => {
  entries = [];
};

export const isLogCaptureActive = () => patched;
