import { BinanceService } from './binance.service';
import { TelegramService } from './telegram.service';
import { StateService } from './state.service';
import { Config, PriceAlert } from '../types';

export class MonitorService {
  private binance: BinanceService;
  private telegram: TelegramService;
  private state: StateService;
  private config: Config;
  private isRunning: boolean = false;
  private intervalId?: NodeJS.Timeout;

  constructor(config: Config) {
    this.config = config;
    this.binance = new BinanceService();
    this.telegram = new TelegramService(config.telegramBotToken, config.telegramChatId);
    this.state = new StateService(config.stateFile);
  }

  /**
   * Start monitoring Bitcoin price
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      console.log(`[Monitor] Already running`);
      return;
    }

    console.log(`\n🚀 Bitcoin Price Monitor Started`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`Symbol: ${this.config.symbol}`);
    console.log(`Threshold: ±${this.config.threshold}%`);
    console.log(`Poll Interval: ${this.config.pollInterval / 1000}s`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);

    // Send test message
    try {
      await this.telegram.sendTestMessage();
    } catch (error) {
      console.error(`[Monitor] Failed to send test message:`, error);
      throw new Error(`Telegram setup failed. Please check your bot token and chat ID.`);
    }

    this.isRunning = true;

    // Run first check immediately
    await this.checkPrice();

    // Schedule periodic checks
    this.intervalId = setInterval(async () => {
      await this.checkPrice();
    }, this.config.pollInterval);

    console.log(`[Monitor] Monitoring active. Press Ctrl+C to stop.\n`);
  }

  /**
   * Stop monitoring
   */
  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = undefined;
    }
    this.isRunning = false;
    console.log(`\n[Monitor] Stopped`);
  }

  /**
   * Check price and send alert if threshold crossed
   */
  private async checkPrice(): Promise<void> {
    try {
      // Fetch current H1 candle
      const candle = await this.binance.getCurrentH1Candle(this.config.symbol);

      // Update state with current candle
      this.state.updateCandle(candle.openTime);

      // Get current price (use close price from candle)
      const currentPrice = candle.currentPrice;
      const candleOpen = candle.open;

      // Calculate price change percentage
      const priceChange = currentPrice - candleOpen;
      const priceChangePercent = (priceChange / candleOpen) * 100;

      // Log current status
      const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
      const changeSign = priceChangePercent >= 0 ? '+' : '';
      console.log(
        `[${timestamp}] ${this.config.symbol}: $${currentPrice.toFixed(2)} | ` +
        `H1 Open: $${candleOpen.toFixed(2)} | ` +
        `Change: ${changeSign}${priceChangePercent.toFixed(2)}%`
      );

      // Check if threshold crossed
      const thresholdCrossed = Math.abs(priceChangePercent) >= this.config.threshold;

      if (thresholdCrossed) {
        // Check if we already alerted for this candle
        if (this.state.hasAlertedThisCandle()) {
          console.log(`[Monitor] ⚠️  Threshold crossed but already alerted for this candle`);
          return;
        }

        // Check rate limiting (60s cooldown)
        if (!this.state.canSendAlert(60000)) {
          console.log(`[Monitor] ⚠️  Alert cooldown active, skipping...`);
          return;
        }

        // Create alert
        const alert: PriceAlert = {
          symbol: this.config.symbol,
          currentPrice,
          candleOpen,
          priceChange,
          priceChangePercent,
          timestamp: Date.now()
        };

        // Send alert
        console.log(`\n🔔 ALERT: Price change ${changeSign}${priceChangePercent.toFixed(2)}% detected!`);
        await this.telegram.sendAlert(alert);

        // Mark alert sent
        this.state.markAlertSent(currentPrice);
        console.log(`✅ Alert sent successfully\n`);
      }

      // Update last price
      this.state.updateLastPrice(currentPrice);

    } catch (error) {
      console.error(`[Monitor] Error during price check:`, error instanceof Error ? error.message : error);

      // Optionally send error notification
      if (error instanceof Error && error.message.includes('Failed to fetch')) {
        // Don't spam error notifications for temporary API issues
        console.log(`[Monitor] Temporary API issue, will retry on next cycle...`);
      }
    }
  }

  /**
   * Get current monitor status
   */
  getStatus(): {
    isRunning: boolean;
    state: any;
  } {
    return {
      isRunning: this.isRunning,
      state: this.state.getState()
    };
  }
}
