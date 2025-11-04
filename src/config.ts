import dotenv from 'dotenv';
import path from 'path';
import { Config } from './types';

// Load environment variables
dotenv.config();

/**
 * Validate and load configuration from environment variables
 */
export function loadConfig(): Config {
  const errors: string[] = [];

  // Required variables
  const telegramBotToken = process.env.TELEGRAM_BOT_TOKEN;
  const telegramChatId = process.env.TELEGRAM_CHAT_ID;

  if (!telegramBotToken) {
    errors.push('TELEGRAM_BOT_TOKEN is required');
  }

  if (!telegramChatId) {
    errors.push('TELEGRAM_CHAT_ID is required');
  }

  // Optional variables with defaults
  const symbol = process.env.SYMBOL || 'BTCUSDT';
  const threshold = parseFloat(process.env.THRESHOLD || '1.0');
  const pollInterval = parseInt(process.env.POLL_INTERVAL || '60000', 10);
  const stateFile = process.env.STATE_FILE || path.join(process.cwd(), 'data', 'state.json');

  // Validation
  if (threshold <= 0 || threshold > 100) {
    errors.push('THRESHOLD must be between 0 and 100');
  }

  if (pollInterval < 1000) {
    errors.push('POLL_INTERVAL must be at least 1000ms (1 second)');
  }

  if (errors.length > 0) {
    throw new Error(`Configuration errors:\n${errors.map(e => `  - ${e}`).join('\n')}`);
  }

  return {
    telegramBotToken: telegramBotToken!,
    telegramChatId: telegramChatId!,
    symbol,
    threshold,
    pollInterval,
    stateFile
  };
}

/**
 * Validate configuration (for testing)
 */
export function validateConfig(config: Config): string[] {
  const errors: string[] = [];

  if (!config.telegramBotToken || config.telegramBotToken.trim() === '') {
    errors.push('Telegram bot token is empty');
  }

  if (!config.telegramChatId || config.telegramChatId.trim() === '') {
    errors.push('Telegram chat ID is empty');
  }

  if (!config.symbol || config.symbol.trim() === '') {
    errors.push('Symbol is empty');
  }

  if (config.threshold <= 0 || config.threshold > 100) {
    errors.push('Threshold must be between 0 and 100');
  }

  if (config.pollInterval < 1000) {
    errors.push('Poll interval must be at least 1000ms');
  }

  return errors;
}
