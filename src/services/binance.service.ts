import axios from 'axios';
import { BinanceKline, CandleData } from '../types';

export class BinanceService {
  private readonly baseUrl = 'https://api.binance.com/api/v3';
  private readonly maxRetries = 3;
  private readonly retryDelay = 1000; // Start with 1 second

  /**
   * Fetch current H1 candlestick data for a symbol
   * @param symbol Trading pair symbol (e.g., BTCUSDT)
   * @returns CandleData object with current candle information
   */
  async getCurrentH1Candle(symbol: string): Promise<CandleData> {
    const endpoint = `${this.baseUrl}/klines`;
    const params = {
      symbol: symbol.toUpperCase(),
      interval: '1h',
      limit: 1
    };

    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        const response = await axios.get<BinanceKline[]>(endpoint, {
          params,
          timeout: 10000
        });

        if (!response.data || response.data.length === 0) {
          throw new Error('No candle data returned from Binance API');
        }

        const kline = response.data[0];
        return this.parseKline(kline);

      } catch (error) {
        lastError = error as Error;
        console.error(`[Binance] Attempt ${attempt}/${this.maxRetries} failed:`, error instanceof Error ? error.message : error);

        if (attempt < this.maxRetries) {
          const delay = this.retryDelay * Math.pow(2, attempt - 1); // Exponential backoff
          console.log(`[Binance] Retrying in ${delay}ms...`);
          await this.sleep(delay);
        }
      }
    }

    throw new Error(`Failed to fetch candle data after ${this.maxRetries} attempts: ${lastError?.message}`);
  }

  /**
   * Get current Bitcoin price (quick check)
   * @param symbol Trading pair symbol
   * @returns Current price as number
   */
  async getCurrentPrice(symbol: string): Promise<number> {
    const endpoint = `${this.baseUrl}/ticker/price`;
    const params = { symbol: symbol.toUpperCase() };

    try {
      const response = await axios.get<{ symbol: string; price: string }>(endpoint, {
        params,
        timeout: 5000
      });

      return parseFloat(response.data.price);
    } catch (error) {
      throw new Error(`Failed to fetch current price: ${error instanceof Error ? error.message : error}`);
    }
  }

  /**
   * Parse Binance kline data into CandleData format
   * Binance returns: [openTime, open, high, low, close, volume, closeTime, quoteVolume, trades, takerBuyBase, takerBuyQuote, ignore]
   */
  private parseKline(kline: BinanceKline): CandleData {
    return {
      openTime: kline[0],
      closeTime: kline[6],
      open: parseFloat(kline[1]),
      high: parseFloat(kline[2]),
      low: parseFloat(kline[3]),
      close: parseFloat(kline[4]),
      currentPrice: parseFloat(kline[4])
    };
  }

  /**
   * Sleep helper for retry delays
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
