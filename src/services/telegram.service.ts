import TelegramBot from 'node-telegram-bot-api';
import { PriceAlert } from '../types';

export class TelegramService {
  private bot: TelegramBot;
  private chatId: string;

  constructor(botToken: string, chatId: string) {
    this.bot = new TelegramBot(botToken, { polling: false });
    this.chatId = chatId;
  }

  /**
   * Send price alert notification to Telegram
   * @param alert PriceAlert object with price change information
   */
  async sendAlert(alert: PriceAlert): Promise<void> {
    try {
      const message = this.formatAlertMessage(alert);
      await this.bot.sendMessage(this.chatId, message, {
        parse_mode: 'Markdown',
        disable_web_page_preview: true
      });

      console.log(`[Telegram] Alert sent successfully`);
    } catch (error) {
      console.error(`[Telegram] Failed to send alert:`, error instanceof Error ? error.message : error);
      throw new Error(`Telegram notification failed: ${error instanceof Error ? error.message : error}`);
    }
  }

  /**
   * Send test message to verify Telegram configuration
   */
  async sendTestMessage(): Promise<void> {
    try {
      const message = '🤖 *Bitcoin Price Monitor*\n\n✅ Connection successful!\nMonitoring started...';
      await this.bot.sendMessage(this.chatId, message, {
        parse_mode: 'Markdown'
      });
      console.log(`[Telegram] Test message sent successfully`);
    } catch (error) {
      throw new Error(`Failed to send test message: ${error instanceof Error ? error.message : error}`);
    }
  }

  /**
   * Format price alert into readable Telegram message
   */
  private formatAlertMessage(alert: PriceAlert): string {
    const emoji = alert.priceChangePercent > 0 ? '🚀' : '📉';
    const direction = alert.priceChangePercent > 0 ? 'UP' : 'DOWN';
    const sign = alert.priceChangePercent > 0 ? '+' : '';

    const timestamp = new Date(alert.timestamp).toISOString().replace('T', ' ').substring(0, 19) + ' UTC';

    return `${emoji} *${alert.symbol} Price Alert*\n\n` +
      `📊 *Direction:* ${direction}\n` +
      `💰 *Current Price:* $${alert.currentPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\n` +
      `🕐 *H1 Candle Open:* $${alert.candleOpen.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\n` +
      `📈 *Change:* ${sign}$${Math.abs(alert.priceChange).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (${sign}${alert.priceChangePercent.toFixed(2)}%)\n` +
      `⏰ *Time:* ${timestamp} UTC`;
  }

  /**
   * Send error notification (optional - for critical errors)
   */
  async sendErrorNotification(error: string): Promise<void> {
    try {
      const message = `⚠️ *Monitor Error*\n\n\`\`\`\n${error}\n\`\`\``;
      await this.bot.sendMessage(this.chatId, message, {
        parse_mode: 'Markdown'
      });
    } catch (err) {
      console.error(`[Telegram] Failed to send error notification:`, err);
    }
  }
}
