import { NextResponse } from 'next/server';

function calculateEMA(prices, period) {
  if (prices.length < period) return prices[prices.length - 1] || 0;
  const k = 2 / (period + 1);
  let ema = prices.slice(0, period).reduce((sum, val) => sum + val, 0) / period;
  for (let i = period; i < prices.length; i++) {
    ema = prices[i] * k + ema * (1 - k);
  }
  return ema;
}

function calculateRSI(prices, period = 14) {
  if (prices.length <= period) return 50;
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = prices[i] - prices[i - 1];
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;
  for (let i = period + 1; i < prices.length; i++) {
    const diff = prices[i] - prices[i - 1];
    const currentGain = diff > 0 ? diff : 0;
    const currentLoss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + currentGain) / period;
    avgLoss = (avgLoss * (period - 1) + currentLoss) / period;
  }
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const symbol = (searchParams.get('symbol') || '').toUpperCase().trim();
  const timeframe = searchParams.get('timeframe') || 'swing';

  if (!symbol) {
    return NextResponse.json({ error: 'Symbol is required' }, { status: 400 });
  }

  const interval = timeframe === 'intraday' ? '60m' : '1d';
  const range = timeframe === 'intraday' ? '1mo' : '6mo';

  try {
    const host = ['query1', 'finance', 'yahoo', 'com'].join('.');
    const url = `https://${host}/v8/finance/chart/${encodeURIComponent(symbol)}?interval=${interval}&range=${range}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      cache: 'no-store',
    });

    if (!res.ok) throw new Error('Failed to fetch market data');

    const json = await res.json();
    const result = json?.chart?.result?.[0];

    if (!result || !result.indicators?.quote?.[0]?.close) {
      return NextResponse.json(
        { error: `Ticker "${symbol}" not found. For JSE stocks, add .JO (e.g., SOL.JO).` },
        { status: 404 }
      );
    }

    const meta = result.meta;
    const closes = result.indicators.quote[0].close.filter((p) => p !== null && p !== undefined);

    if (closes.length < 20) {
      return NextResponse.json({ error: `Not enough historical data for ${symbol}` }, { status: 400 });
    }

    const currentPrice = closes[closes.length - 1];
    const prevPrice = closes[closes.length - 2];
    const changePct = ((currentPrice - prevPrice) / prevPrice) * 100;

    const rsi = calculateRSI(closes, 14);
    const ema20 = calculateEMA(closes, 20);
    const ema50 = calculateEMA(closes, 50);

    let signal = 'HOLD';
    let confidence = 'Moderate';
    const reasons = [];

    const isBullishTrend = ema20 > ema50;
    const isBearishTrend = ema20 < ema50;

    if (rsi <= 32) {
      signal = 'STRONG BUY';
      confidence = 'High';
      reasons.push(`RSI is oversold at ${rsi.toFixed(1)} (below 32), signaling a potential bounce.`);
    } else if (rsi >= 70) {
      signal = 'STRONG SELL';
      confidence = 'High';
      reasons.push(`RSI is overbought at ${rsi.toFixed(1)} (above 70), signaling exhaustion.`);
    } else if (isBullishTrend && rsi < 62 && currentPrice > ema20) {
      signal = 'BUY';
      confidence = 'Good';
      reasons.push(`Bullish trend: 20-EMA (${ema20.toFixed(2)}) is above 50-EMA (${ema50.toFixed(2)}) with healthy RSI (${rsi.toFixed(1)}).`);
    } else if (isBearishTrend && rsi > 38 && currentPrice < ema20) {
      signal = 'SELL';
      confidence = 'Good';
      reasons.push(`Bearish trend: 20-EMA (${ema20.toFixed(2)}) is below 50-EMA (${ema50.toFixed(2)}) and price is losing momentum.`);
    } else {
      signal = 'HOLD';
      reasons.push(
        isBullishTrend
          ? `Trend is upward, but RSI (${rsi.toFixed(1)}) is neutral. Wait for a pullback or breakout.`
          : `Trend is downward/sideways with RSI at ${rsi.toFixed(1)}. No clean entry yet.`
      );
    }

    const isJSE = symbol.endsWith('.JO');
    const currency = meta.currency || (isJSE ? 'ZAc' : 'USD');
    const stopPct = timeframe === 'intraday' ? 0.025 : 0.05;
    const targetPct = timeframe === 'intraday' ? 0.05 : 0.10;

    const stopLoss = signal.includes('SELL') ? currentPrice * (1 + stopPct) : currentPrice * (1 - stopPct);
    const takeProfit = signal.includes('SELL') ? currentPrice * (1 - targetPct) : currentPrice * (1 + targetPct);

    return NextResponse.json({
      symbol,
      name: meta.shortName || meta.longName || symbol,
      market: isJSE ? 'JSE (South Africa)' : 'US Market',
      currency,
      price: currentPrice,
      changePct,
      rsi,
      ema20,
      ema50,
      signal,
      confidence,
      reasons,
      stopLoss,
      takeProfit,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json({ error: `Could not load ${symbol}. Please check ticker spelling.` }, { status: 500 });
  }
}
