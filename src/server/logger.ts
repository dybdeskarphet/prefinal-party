import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from './config';

export type LogCategory =
  | 'SERVER'
  | 'WARN'
  | 'SCREEN'
  | 'JOIN'
  | 'LEAVE'
  | 'KICK'
  | 'CHAT'
  | 'EMOTE'
  | 'INTERACT'
  | 'HOLD'
  | 'SIT'
  | 'BEAT'
  | 'EVENT'
  | 'BOARD'
  | 'STYLE';

const ANSI_COLORS: Record<LogCategory, string> = {
  SERVER: '\x1b[36m',   // cyan
  WARN: '\x1b[33m',     // yellow
  SCREEN: '\x1b[35m',   // magenta
  JOIN: '\x1b[32m',     // green
  LEAVE: '\x1b[90m',    // gray
  KICK: '\x1b[31m',     // red
  CHAT: '\x1b[97m',     // bright white
  EMOTE: '\x1b[93m',    // bright yellow
  INTERACT: '\x1b[96m', // bright cyan
  HOLD: '\x1b[34m',     // blue
  SIT: '\x1b[95m',      // bright magenta
  BEAT: '\x1b[91m',     // bright red
  EVENT: '\x1b[93m',    // bright gold
  BOARD: '\x1b[92m',    // bright green
  STYLE: '\x1b[37m',    // white
};

const ANSI_RESET = '\x1b[0m';
const ANSI_DIM = '\x1b[2m';

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

function formatDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function formatTimestamp(d: Date): string {
  return `${formatDate(d)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}

export interface GameLogger {
  readonly logsDir: string;
  log: (category: LogCategory, message: string) => void;
  getCurrentLogFile: () => string;
}

export function createGameLogger(options?: {
  logsDir?: string;
  writeToFile?: boolean;
  writeToConsole?: boolean;
}): GameLogger {
  const logsDir = options?.logsDir ?? (process.env.LOGS_DIR || path.join(ROOT_DIR, 'logs'));
  const writeToFile = options?.writeToFile ?? process.env.DISABLE_FILE_LOGS !== '1';
  const writeToConsole = options?.writeToConsole ?? true;
  const useColor = Boolean(process.stdout.isTTY);
  let dirReady = false;

  const ensureDir = () => {
    if (dirReady || !writeToFile) return;
    try {
      fs.mkdirSync(logsDir, { recursive: true });
      dirReady = true;
    } catch {
      // keep running even if filesystem is read-only
    }
  };

  const getCurrentLogFile = () => path.join(logsDir, `party-${formatDate(new Date())}.log`);

  const log = (category: LogCategory, message: string) => {
    const now = new Date();
    const ts = formatTimestamp(now);
    const tag = `[${category}]`.padEnd(10, ' ');
    const plainLine = `[${ts}] ${tag} ${message}`;

    if (writeToConsole) {
      if (useColor) {
        const col = ANSI_COLORS[category] ?? '';
        console.log(`${ANSI_DIM}[${ts}]${ANSI_RESET} ${col}${tag}${ANSI_RESET} ${message}`);
      } else {
        console.log(plainLine);
      }
    }

    if (writeToFile) {
      ensureDir();
      const filePath = path.join(logsDir, `party-${formatDate(now)}.log`);
      fs.appendFile(filePath, `${plainLine}\n`, () => {
        // non-blocking best-effort write
      });
    }
  };

  return { logsDir, log, getCurrentLogFile };
}

export const gameLog = createGameLogger();
