import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearCapturedLogs,
  getCapturedLogs,
  isLogCaptureActive,
  startLogCapture,
  stopLogCapture,
} from '../../src/utils/logCapture';

afterEach(() => {
  stopLogCapture();
  clearCapturedLogs();
});

describe('startLogCapture', () => {
  it('records calls with level, message and timestamp', () => {
    startLogCapture();
    console.warn('hello', 'world');

    const logs = getCapturedLogs();
    expect(logs).toHaveLength(1);
    expect(logs[0].level).toBe('warn');
    expect(logs[0].message).toBe('hello world');
    expect(logs[0].timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('captures all supported levels', () => {
    startLogCapture();
    console.log('a');
    console.info('b');
    console.debug('c');
    console.error('d');

    expect(getCapturedLogs().map((e) => e.level)).toEqual(['log', 'info', 'debug', 'error']);
  });

  it('serializes objects, errors and circular references', () => {
    startLogCapture();

    const circular: Record<string, unknown> = {};
    circular.self = circular;

    console.log({ a: 1 });
    console.log(new Error('boom'));
    console.log(circular);

    const logs = getCapturedLogs();
    expect(logs[0].message).toBe('{"a":1}');
    expect(logs[1].message).toContain('boom');
    expect(logs[2].message).toBe('[object Object]');
  });

  it('keeps only the most recent maxEntries entries', () => {
    startLogCapture(3);
    for (let i = 1; i <= 5; i++) console.log(`m${i}`);

    expect(getCapturedLogs().map((e) => e.message)).toEqual(['m3', 'm4', 'm5']);
  });

  it('passes calls through to the original console method', () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    startLogCapture();
    console.log('pass-through');

    expect(spy).toHaveBeenCalledWith('pass-through');
    spy.mockRestore();
  });

  it('is a no-op when called twice', () => {
    startLogCapture();
    const wrapped = console.log;
    startLogCapture();
    expect(console.log).toBe(wrapped);
    expect(isLogCaptureActive()).toBe(true);
  });
});

describe('stopLogCapture', () => {
  it('restores the original console methods', () => {
    const original = console.log;
    startLogCapture();
    expect(console.log).not.toBe(original);
    stopLogCapture();
    expect(console.log).toBe(original);
    expect(isLogCaptureActive()).toBe(false);
  });
});

describe('getCapturedLogs', () => {
  it('returns a copy of the buffer', () => {
    startLogCapture();
    console.log('x');
    const logs = getCapturedLogs();
    logs.push({ level: 'log', message: 'fake', timestamp: '' });
    expect(getCapturedLogs()).toHaveLength(1);
  });
});
