/**
 * Minimal structured logger — outputs one JSON line per log call.
 *
 * Every line has the shape: { level, ts, msg, ...meta }
 *
 * Error / warn levels are written to stderr; info / debug to stdout so that
 * log-aggregation pipelines can separate operational logs from error streams.
 *
 * No third-party runtime dependency — only Node's built-in process streams.
 */

type Level = 'debug' | 'info' | 'warn' | 'error';

function write(level: Level, args: unknown[]): void {
  if (args.length === 0) return;

  const msg = String(args[0]);
  const meta: Record<string, unknown> = {};

  if (args.length === 2) {
    const second = args[1];
    if (second !== null && typeof second === 'object' && !Array.isArray(second) && !(second instanceof Error)) {
      // Plain object → spread as top-level meta fields
      Object.assign(meta, second as Record<string, unknown>);
    } else if (second instanceof Error) {
      meta.err = { message: second.message, stack: second.stack };
    } else if (second !== undefined) {
      meta.detail = second;
    }
  } else if (args.length > 2) {
    meta.args = args.slice(1);
  }

  const line: Record<string, unknown> = { level, ts: new Date().toISOString(), msg, ...meta };
  const out = JSON.stringify(line) + '\n';

  if (level === 'error' || level === 'warn') {
    process.stderr.write(out);
  } else {
    process.stdout.write(out);
  }
}

export const logger = {
  debug: (...args: unknown[]) => write('debug', args),
  info:  (...args: unknown[]) => write('info',  args),
  warn:  (...args: unknown[]) => write('warn',  args),
  error: (...args: unknown[]) => write('error', args),
};
