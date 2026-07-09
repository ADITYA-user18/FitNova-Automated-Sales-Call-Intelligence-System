const levels = { error: 0, warn: 1, info: 2, debug: 3 };
const colors = { error: '\x1b[31m', warn: '\x1b[33m', info: '\x1b[36m', debug: '\x1b[90m' };
const reset = '\x1b[0m';

const log = (level, msg) => {
  const ts = new Date().toISOString();
  const color = colors[level] || '';
  console.log(`${color}[${ts}] [${level.toUpperCase()}] ${msg}${reset}`);
};

module.exports = {
  error: (msg) => log('error', msg),
  warn: (msg) => log('warn', msg),
  info: (msg) => log('info', msg),
  debug: (msg) => log('debug', msg),
};
