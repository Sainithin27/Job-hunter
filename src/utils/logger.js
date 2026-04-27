const levels = { debug: 0, info: 1, warn: 2, error: 3 };

function getLevel() {
  return levels[process.env.LOG_LEVEL ?? 'info'] ?? 1;
}

function log(level, message, meta = {}) {
  if (levels[level] < getLevel()) return;
  const entry = { ts: new Date().toISOString(), level, message, ...meta };
  const out = level === 'error' ? process.stderr : process.stdout;
  out.write(JSON.stringify(entry) + '\n');
}

export const logger = {
  debug: (message, meta) => log('debug', message, meta),
  info:  (message, meta) => log('info',  message, meta),
  warn:  (message, meta) => log('warn',  message, meta),
  error: (message, meta) => log('error', message, meta),
};
