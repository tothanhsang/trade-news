# Bitcoin H1 Price Monitor

Automated Bitcoin price monitoring tool that sends Telegram notifications when the price changes by 1% or more within the current H1 (1-hour) candlestick.

## Features

- 📊 Real-time Bitcoin price monitoring via Binance API
- 🕐 H1 (1-hour) timeframe candlestick tracking
- 📱 Instant Telegram notifications on ±1% price changes
- 🔄 Automatic retry with exponential backoff
- 💾 Persistent state management (prevents duplicate alerts)
- ⚡ Zero-cost operation (free Binance + Telegram APIs)
- 🛡️ Graceful error handling and recovery

## Architecture

```
src/
├── index.ts                    # Main entry point
├── config.ts                   # Configuration loader
├── types/
│   └── index.ts               # TypeScript type definitions
└── services/
    ├── binance.service.ts     # Binance API integration
    ├── telegram.service.ts    # Telegram bot notifications
    ├── state.service.ts       # State persistence (JSON)
    └── monitor.service.ts     # Main monitoring logic
```

## Prerequisites

1. **Node.js** >= 18.x
2. **Telegram Bot Token**
3. **Telegram Chat ID**

## Quick Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Create Telegram Bot

1. Open Telegram and search for [@BotFather](https://t.me/botfather)
2. Send `/newbot` command
3. Follow instructions to create your bot
4. Copy the bot token (looks like `123456789:ABCdefGHIjklMNOpqrsTUVwxyz`)

### 3. Get Your Chat ID

**Option A: Using userinfobot**
1. Search for [@userinfobot](https://t.me/userinfobot) on Telegram
2. Start a chat with it
3. Copy your Chat ID from the response

**Option B: Manual method**
1. Send any message to your bot
2. Visit: `https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getUpdates`
3. Find `"chat":{"id":123456789}` in the response
4. Copy the chat ID number

### 4. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` file:

```env
TELEGRAM_BOT_TOKEN=your_bot_token_here
TELEGRAM_CHAT_ID=your_chat_id_here
SYMBOL=BTCUSDT
THRESHOLD=1.0
POLL_INTERVAL=60000
STATE_FILE=./data/state.json
```

### 5. Build and Run

```bash
# Build TypeScript
npm run build

# Start monitoring
npm start
```

Or run in development mode:

```bash
npm run dev
```

## Configuration Options

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `TELEGRAM_BOT_TOKEN` | Telegram bot token from @BotFather | - | ✅ |
| `TELEGRAM_CHAT_ID` | Your Telegram chat ID | - | ✅ |
| `SYMBOL` | Trading pair to monitor | `BTCUSDT` | ❌ |
| `THRESHOLD` | Price change threshold (%) | `1.0` | ❌ |
| `POLL_INTERVAL` | Check interval in ms | `60000` | ❌ |
| `STATE_FILE` | Path to state file | `./data/state.json` | ❌ |

## How It Works

1. **Fetches H1 Candle**: Retrieves current 1-hour candlestick from Binance API every 60 seconds
2. **Calculates Change**: `(current_price - candle_open) / candle_open × 100`
3. **Threshold Check**: Triggers alert if change ≥ ±1.0%
4. **Sends Telegram Alert**: Beautiful formatted message with price details
5. **Prevents Duplicates**: Tracks state to avoid multiple alerts per candle
6. **State Persistence**: Saves state to JSON file (survives restarts)

### Example Alert Message

```
🚀 BTCUSDT Price Alert

📊 Direction: UP
💰 Current Price: $45,234.56
🕐 H1 Candle Open: $44,800.00
📈 Change: +$434.56 (+0.97%)
⏰ Time: Nov 3, 2024, 10:30 AM UTC
```

## Project Structure

```
bitcoin-price-monitor/
├── src/
│   ├── index.ts                 # Entry point
│   ├── config.ts                # Config loader
│   ├── types/
│   │   └── index.ts            # Type definitions
│   └── services/
│       ├── binance.service.ts  # Binance API
│       ├── telegram.service.ts # Telegram bot
│       ├── state.service.ts    # State management
│       └── monitor.service.ts  # Monitoring logic
├── data/
│   └── state.json              # Persistent state
├── dist/                       # Compiled JS
├── .env                        # Environment config
├── .env.example                # Config template
├── package.json
├── tsconfig.json
└── README.md
```

## State Management

State is persisted in `./data/state.json`:

```json
{
  "lastCandleOpenTime": 1730635200000,
  "alertedThisCandle": false,
  "lastAlertTime": 1730635140000,
  "lastPrice": 45234.56
}
```

- **lastCandleOpenTime**: Timestamp of current H1 candle
- **alertedThisCandle**: Whether alert was sent for this candle
- **lastAlertTime**: Timestamp of last alert sent
- **lastPrice**: Last recorded Bitcoin price

## Error Handling

- ✅ **API Failures**: 3 retry attempts with exponential backoff (1s, 2s, 4s)
- ✅ **Network Issues**: Continues monitoring on next cycle
- ✅ **Telegram Failures**: Logged but doesn't stop monitoring
- ✅ **Graceful Shutdown**: SIGINT/SIGTERM handlers

## Testing

Test Telegram connection:

```bash
npm run dev
```

You should receive a "Connection successful!" message in Telegram.

## Deployment Options

### Option 1: PM2 (Production)

```bash
npm install -g pm2
npm run build
pm2 start dist/index.js --name bitcoin-monitor
pm2 save
pm2 startup
```

### Option 2: Docker

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist ./dist
CMD ["node", "dist/index.js"]
```

### Option 3: systemd (Linux)

Create `/etc/systemd/system/bitcoin-monitor.service`:

```ini
[Unit]
Description=Bitcoin Price Monitor
After=network.target

[Service]
Type=simple
User=your-user
WorkingDirectory=/path/to/bitcoin-price-monitor
ExecStart=/usr/bin/node /path/to/bitcoin-price-monitor/dist/index.js
Restart=always

[Install]
WantedBy=multi-user.target
```

Then:

```bash
sudo systemctl enable bitcoin-monitor
sudo systemctl start bitcoin-monitor
```

## Troubleshooting

### "Configuration errors: TELEGRAM_BOT_TOKEN is required"
- Check `.env` file exists
- Verify `TELEGRAM_BOT_TOKEN` is set correctly

### "Telegram notification failed"
- Verify bot token is correct
- Ensure you've started a chat with your bot
- Check chat ID is correct (must be a number)

### "Failed to fetch candle data"
- Check internet connection
- Verify Binance API is accessible
- Check symbol is valid (default: BTCUSDT)

### No alerts received
- Check threshold setting (default: 1.0%)
- Verify Bitcoin price is moving >1%
- Check state file: `cat data/state.json`
- Review console logs for errors

## Performance

- **Memory Usage**: ~30-50 MB
- **CPU Usage**: <1% (idle between checks)
- **Network**: ~1 KB per check (60 KB/hour)
- **API Calls**: 60/hour (well under Binance 1200/min limit)

## Cost

- **Binance API**: Free (unlimited)
- **Telegram Bot**: Free
- **Total**: $0/month

Optional hosting costs:
- **VPS**: $5-10/month (DigitalOcean, Linode)
- **Or run locally**: $0

## License

MIT

## Support

For issues or questions:
1. Check [Troubleshooting](#troubleshooting) section
2. Review console logs
3. Verify configuration in `.env`
4. Test Telegram connection

## Contributing

Contributions welcome! Please ensure:
- Code follows existing style
- All tests pass
- TypeScript compiles without errors

---

**Built with ❤️ using TypeScript, Binance API, and Telegram Bot API**
