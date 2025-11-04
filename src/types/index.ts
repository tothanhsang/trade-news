// Binance API Types
// Binance klines API returns array format:
// [openTime, open, high, low, close, volume, closeTime, quoteVolume, trades, takerBuyBase, takerBuyQuote, ignore]
export type BinanceKline = [
  number,  // openTime
  string,  // open
  string,  // high
  string,  // low
  string,  // close
  string,  // volume
  number,  // closeTime
  string,  // quoteAssetVolume
  number,  // numberOfTrades
  string,  // takerBuyBaseAssetVolume
  string,  // takerBuyQuoteAssetVolume
  string   // ignore
];

export interface CandleData {
  openTime: number;
  closeTime: number;
  open: number;
  high: number;
  low: number;
  close: number;
  currentPrice: number;
}

// State Management Types
export interface MonitorState {
  lastCandleOpenTime: number;
  alertedThisCandle: boolean;
  lastAlertTime: number;
  lastPrice: number;
}

// Configuration Types
export interface Config {
  telegramBotToken: string;
  telegramChatId: string;
  symbol: string;
  threshold: number;
  pollInterval: number;
  stateFile: string;
}

// Alert Types
export interface PriceAlert {
  symbol: string;
  currentPrice: number;
  candleOpen: number;
  priceChange: number;
  priceChangePercent: number;
  timestamp: number;
}
