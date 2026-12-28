'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  TrendingUp, TrendingDown, Plus, Trash2, RefreshCw,
  ShieldAlert, Target, Activity, Globe, AlertTriangle,
} from 'lucide-react';

const DEFAULT_WATCHLIST = ['AAPL', 'TSLA', 'NVDA', 'SPY', 'SOL.JO', 'NPN.JO', 'CPI.JO', 'STX40.JO'];

export default function TradingSignalDashboard() {
  const [watchlist, setWatchlist] = useState(DEFAULT_WATCHLIST);
  const [stocksData, setStocksData] = useState([]);
  const [newTicker, setNewTicker] = useState('');
  const [timeframe, setTimeframe] = useState('swing');
  const [marketFilter, setMarketFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem('pulsetrade_watchlist');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) setWatchlist(parsed);
      } catch (e) {}
    }
  }, []);

  const fetchAllSignals = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const results = await Promise.all(
        watchlist.map(async (symbol) => {
          const res = await fetch(`/api/signals?symbol=${encodeURIComponent(symbol)}&timeframe=${timeframe}`);
          const data = await res.json();
          if (!res.ok) return { symbol, error: data.error || 'Error loading ticker' };
          return data;
        })
      );
      setStocksData(results);
    } catch (err) {
      setErrorMsg('Network error while scanning market data.');
    } finally {
      setLoading(false);
    }
  }, [watchlist, timeframe]);

  useEffect(() => {
    fetchAllSignals();
  }, [fetchAllSignals]);

  const handleAddTicker = (e) => {
    e.preventDefault();
    const formatted = newTicker.toUpperCase().trim();
    if (!formatted) return;
    if (watchlist.includes(formatted)) {
      setErrorMsg(`${formatted} is already on your watchlist.`);
      return;
    }
    const updated = [formatted, ...watchlist];
    setWatchlist(updated);
    localStorage.setItem('pulsetrade_watchlist', JSON.stringify(updated));
    setNewTicker('');
    setErrorMsg('');
  };

  const handleRemoveTicker = (symbolToRemove) => {
    const updated = watchlist.filter((s) => s !== symbolToRemove);
    setWatchlist(updated);
    localStorage.setItem('pulsetrade_watchlist', JSON.stringify(updated));
  };

  const getSignalBadge = (signal) => {
    if (signal === 'STRONG BUY') return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50';
    if (signal === 'BUY') return 'bg-green-500/20 text-green-300 border-green-500/40';
    if (signal === 'STRONG SELL') return 'bg-rose-500/20 text-rose-300 border-rose-500/50';
    if (signal === 'SELL') return 'bg-red-500/20 text-red-300 border-red-500/40';
    return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
  };

  const filteredStocks = stocksData.filter((item) => {
    if (marketFilter === 'US') return !item.symbol.endsWith('.JO');
    if (marketFilter === 'JSE') return item.symbol.endsWith('.JO');
    return true;
  });

  const buyCount = stocksData.filter((s) => s.signal && s.signal.includes('BUY')).length;
  const sellCount = stocksData.filter((s) => s.signal && s.signal.includes('SELL')).length;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="w-7 h-7 text-emerald-400" />
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">PulseTrade Signal Scanner</h1>
          </div>
          <p className="text-slate-400 text-sm mt-1">Automated Buy &amp; Sell signals for US Equities &amp; JSE Shares (RSI + EMA Crossover)</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="bg-slate-900 p-1 rounded-lg border border-slate-800 flex">
            <button onClick={() => setTimeframe('swing')} className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${timeframe === 'swing' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'}`}>Swing (Daily)</button>
            <button onClick={() => setTimeframe('intraday')} className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${timeframe === 'intraday' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'}`}>Intraday (1H)</button>
          </div>
          <button onClick={fetchAllSignals} disabled={loading} className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-700 transition">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Scanning...' : 'Refresh'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 my-6">
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex items-center justify-around">
          <div className="text-center"><span className="text-xs uppercase text-slate-400">Buy Signals</span><p className="text-2xl font-bold text-emerald-400 mt-0.5">{buyCount}</p></div>
          <div className="h-8 w-px bg-slate-800" />
          <div className="text-center"><span className="text-xs uppercase text-slate-400">Sell Signals</span><p className="text-2xl font-bold text-rose-400 mt-0.5">{sellCount}</p></div>
          <div className="h-8 w-px bg-slate-800" />
          <div className="text-center"><span className="text-xs uppercase text-slate-400">Tracked</span><p className="text-2xl font-bold text-white mt-0.5">{watchlist.length}</p></div>
        </div>

        <form onSubmit={handleAddTicker} className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row gap-3 items-center">
          <input type="text" value={newTicker} onChange={(e) => setNewTicker(e.target.value)} placeholder="Add ticker: e.g. MSFT, AMD, or JSE with .JO (e.g. MTN.JO, SBK.JO)" className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500" />
          <button type="submit" className="w-full sm:w-auto flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-5 py-2 rounded-lg text-sm transition whitespace-nowrap"><Plus className="w-4 h-4" />Add Stock</button>
        </form>
      </div>

      {errorMsg && <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">{errorMsg}</div>}

      <div className="flex items-center gap-2 mb-5">
        {['ALL', 'US', 'JSE'].map((tab) => (
          <button key={tab} onClick={() => setMarketFilter(tab)} className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${marketFilter === tab ? 'bg-white text-slate-950' : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'}`}>
            {tab === 'ALL' ? 'All Markets' : tab === 'US' ? '🇺🇸 US Stocks' : '🇿🇦 JSE Stocks'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredStocks.map((stock) => {
          if (stock.error) {
            return (
              <div key={stock.symbol} className="bg-slate-900 border border-rose-500/30 rounded-xl p-5 flex items-center justify-between">
                <div><h3 className="font-bold text-white">{stock.symbol}</h3><p className="text-xs text-rose-400 mt-1">{stock.error}</p></div>
                <button onClick={() => handleRemoveTicker(stock.symbol)} className="text-slate-500 hover:text-rose-400 p-2"><Trash2 className="w-4 h-4" /></button>
              </div>
            );
          }
          const isPositive = stock.changePct >= 0;
          return (
            <div key={stock.symbol} className="bg-slate-900/95 border border-slate-800 hover:border-slate-700 rounded-xl p-5 transition flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-bold text-white">{stock.symbol}</span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 flex items-center gap-1"><Globe className="w-3 h-3" />{stock.market}</span>
                    </div>
                    <p className="text-xs text-slate-400 truncate max-w-[230px] mt-0.5">{stock.name}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getSignalBadge(stock.signal)}`}>{stock.signal}</span>
                    <button onClick={() => handleRemoveTicker(stock.symbol)} className="text-slate-500 hover:text-rose-400 p-1 transition"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
                <div className="mt-4 flex items-baseline gap-3">
                  <span className="text-2xl font-extrabold text-white">{stock.currency} {stock.price.toFixed(2)}</span>
                  <span className={`text-xs font-semibold flex items-center gap-0.5 ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {isPositive ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                    {isPositive ? '+' : ''}{stock.changePct.toFixed(2)}%
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 my-4 bg-slate-950/80 p-3 rounded-lg border border-slate-800/80 text-center">
                  <div><span className="text-[11px] text-slate-400 block">RSI (14)</span><span className={`text-sm font-bold ${stock.rsi <= 32 ? 'text-emerald-400' : stock.rsi >= 70 ? 'text-rose-400' : 'text-slate-200'}`}>{stock.rsi.toFixed(1)}</span></div>
                  <div><span className="text-[11px] text-slate-400 block">20 EMA</span><span className="text-sm font-semibold text-slate-200">{stock.ema20.toFixed(2)}</span></div>
                  <div><span className="text-[11px] text-slate-400 block">50 EMA</span><span className="text-sm font-semibold text-slate-200">{stock.ema50.toFixed(2)}</span></div>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed bg-slate-800/40 p-2.5 rounded-lg">{stock.reasons?.[0]}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-rose-300"><ShieldAlert className="w-3.5 h-3.5" /><span>Stop-Loss: <strong>{stock.stopLoss.toFixed(2)}</strong></span></div>
                <div className="flex items-center gap-1.5 text-emerald-300"><Target className="w-3.5 h-3.5" /><span>Target: <strong>{stock.takeProfit.toFixed(2)}</strong></span></div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-10 p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex items-start gap-3 text-xs text-slate-400">
        <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <p><strong>Risk Disclaimer:</strong> Signals are generated mathematically from historical price indicators (14-period RSI and 20/50 EMA) for educational and decision-support purposes only. Note that JSE quotes are displayed in South African cents (ZAc, where 100 ZAc = R1.00). Always test strategies with paper trading before risking capital.</p>
      </div>
    </div>
  );
}
