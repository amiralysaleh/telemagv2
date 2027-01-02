/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { MessageCard } from './components/MessageCard';
import { Search, Filter, RefreshCw, Copy, Check } from 'lucide-react';
import { Message } from './types';
import { copyToClipboard } from './utils';

const STANDARD_CONFIG_REGEX = /(vless|vmess|trojan|ss|ssr|tuic|hy2|wireguard):\/\/[^\s]+/gi;
const SLIPNET_CONFIG_REGEX = /(slipnet-enc|slipnet):\/\/[^\s]+/gi;

const TEHRAN_TIME_ZONE = 'Asia/Tehran';
const lastUpdateTimeFormatter = new Intl.DateTimeFormat('fa-IR', {
  timeZone: TEHRAN_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});
const lastUpdateShortDateFormatter = new Intl.DateTimeFormat('fa-IR', {
  timeZone: TEHRAN_TIME_ZONE,
  day: 'numeric',
  month: 'short',
});
const lastUpdateFullFormatter = new Intl.DateTimeFormat('fa-IR', {
  timeZone: TEHRAN_TIME_ZONE,
  dateStyle: 'full',
  timeStyle: 'short',
});
const tehranDayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TEHRAN_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const relativeTimeFormatter = new Intl.RelativeTimeFormat('fa-IR', { numeric: 'auto' });

const formatRelativeTime = (diffMs: number) => {
  const seconds = Math.max(0, Math.round(diffMs / 1000));
  if (seconds < 60) return 'هم‌اکنون';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return relativeTimeFormatter.format(-minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (hours < 24) return relativeTimeFormatter.format(-hours, 'hour');
  return relativeTimeFormatter.format(-Math.round(hours / 24), 'day');
};

function LastUpdateBadge({ lastTimestamp }: { lastTimestamp: number | null }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const hasUpdate = lastTimestamp !== null && lastTimestamp > 0;
  const lastDate = hasUpdate ? new Date(lastTimestamp) : null;
  const ageMs = hasUpdate ? Math.max(0, now - lastTimestamp) : 0;
  const isFresh = hasUpdate && ageMs <= 2 * 60 * 60 * 1000;
  const isStale = hasUpdate && !isFresh;
  const isDifferentDay = hasUpdate && lastDate !== null &&
    tehranDayFormatter.format(lastDate) !== tehranDayFormatter.format(new Date(now));
  const showDate = hasUpdate && lastDate !== null && (isDifferentDay || ageMs > 24 * 60 * 60 * 1000);

  const timeLabel = hasUpdate && lastDate !== null
    ? `${showDate ? `${lastUpdateShortDateFormatter.format(lastDate)}، ` : ''}${lastUpdateTimeFormatter.format(lastDate)}`
    : '—';

  const title = hasUpdate && lastDate !== null
    ? `آخرین آپدیت: ${lastUpdateFullFormatter.format(lastDate)} (${formatRelativeTime(ageMs)})`
    : 'در حال دریافت زمان آخرین آپدیت…';

  const dotColor = isFresh
    ? 'bg-emerald-500'
    : isStale
      ? 'bg-amber-400'
      : 'bg-zinc-300 dark:bg-zinc-600';

  return (
    <div
      className="flex items-center gap-1.5 px-2 py-1.5 sm:px-2.5 sm:py-2 bg-zinc-100/80 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/60 rounded-xl whitespace-nowrap select-none flex-shrink-0"
      title={title}
      aria-label={title}
    >
      <span className="relative flex h-2 w-2 flex-shrink-0">
        {isFresh && (
          <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60 animate-ping" />
        )}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${dotColor}`} />
      </span>
      <span className="hidden 2xl:inline text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
        آخرین آپدیت
      </span>
      <span
        className={`text-xs sm:text-sm font-semibold tabular-nums ${
          hasUpdate ? 'text-zinc-700 dark:text-zinc-100' : 'text-zinc-400 dark:text-zinc-500'
        }`}
      >
        {timeLabel}
      </span>
    </div>
  );
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [filteredMessages, setFilteredMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedChannel, setSelectedChannel] = useState<string | null>(null);
  const [channels, setChannels] = useState<string[]>([]);
  const [copiedAllStandard, setCopiedAllStandard] = useState(false);
  const [copiedAllSlipnet, setCopiedAllSlipnet] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const lastUpdateTimestamp = messages.reduce<number | null>((latest, msg) => {
    const ts = Number(msg.timestamp);
    if (!Number.isFinite(ts)) return latest;
    return latest === null || ts > latest ? ts : latest;
  }, null);

  useEffect(() => {
    let result = messages;

    if (selectedChannel) {
      result = result.filter(msg => msg.channel === selectedChannel);
    }

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(msg => 
        msg.text.toLowerCase().includes(term) || 
        msg.channel.toLowerCase().includes(term)
      );
    }

    setFilteredMessages(result);
  }, [messages, selectedChannel, searchTerm]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Add a timestamp query parameter and no-store headers to bypass browser/WebView caching
      const response = await fetch(`${import.meta.env.BASE_URL}data.json?t=${Date.now()}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
        },
      });
      if (!response.ok) throw new Error('Failed to fetch data');
      const data: Message[] = await response.json();
      
      // Sort by date descending
      data.sort((a, b) => b.timestamp - a.timestamp);
      
      setMessages(data);
      setFilteredMessages(data);
      
      // Extract unique channels
      const uniqueChannels = Array.from(new Set(data.map(msg => msg.channel)));
      setChannels(uniqueChannels);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyAllStandardConfigs = async () => {
    let allConfigs: string[] = [];
    filteredMessages.forEach(msg => {
      const configs = msg.text.match(STANDARD_CONFIG_REGEX);
      if (configs) {
        allConfigs = [...allConfigs, ...configs];
      }
    });

    if (allConfigs.length > 0) {
      const success = await copyToClipboard(allConfigs.join('\n'));
      if (success) {
        setCopiedAllStandard(true);
        setTimeout(() => setCopiedAllStandard(false), 2000);
      }
    }
  };

  const handleCopyAllSlipnetConfigs = async () => {
    let allConfigs: string[] = [];
    filteredMessages.forEach(msg => {
      const configs = msg.text.match(SLIPNET_CONFIG_REGEX);
      if (configs) {
        allConfigs = [...allConfigs, ...configs];
      }
    });

    if (allConfigs.length > 0) {
      const success = await copyToClipboard(allConfigs.join('\n'));
      if (success) {
        setCopiedAllSlipnet(true);
        setTimeout(() => setCopiedAllSlipnet(false), 2000);
      }
    }
  };

  const totalStandardConfigs = filteredMessages.reduce((acc, msg) => {
    const configs = msg.text.match(STANDARD_CONFIG_REGEX);
    return acc + (configs ? configs.length : 0);
  }, 0);

  const totalSlipnetConfigs = filteredMessages.reduce((acc, msg) => {
    const configs = msg.text.match(SLIPNET_CONFIG_REGEX);
    return acc + (configs ? configs.length : 0);
  }, 0);

  return (
    <div className="min-h-screen bg-slate-50/80 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 font-sans" dir="rtl">
      <header className="sticky top-0 z-50 bg-white/85 dark:bg-zinc-900/85 backdrop-blur-md border-b border-slate-200/80 dark:border-zinc-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl text-white shadow-sm shadow-blue-600/20">
                <Filter size={20} />
              </div>
              <h1 className="text-xl font-bold tracking-tight xl:whitespace-nowrap" dir="ltr">Telegram Magazine</h1>
              <LastUpdateBadge lastTimestamp={lastUpdateTimestamp} />
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto items-center">
              <div className="relative group w-full sm:w-auto">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors pointer-events-none" size={17} />
                <input
                  type="text"
                  placeholder="جستجو در پیام‌ها..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full sm:w-64 h-10 pr-10 pl-4 bg-slate-100/80 dark:bg-zinc-800/50 border border-transparent hover:border-slate-200 focus:bg-white dark:focus:bg-zinc-800 focus:border-blue-500/40 rounded-xl focus:ring-4 focus:ring-blue-500/10 outline-none transition-all text-sm"
                />
              </div>
              
              <select
                value={selectedChannel || ''}
                onChange={(e) => setSelectedChannel(e.target.value || null)}
                className="w-full sm:w-auto h-10 px-3.5 bg-slate-100/80 dark:bg-zinc-800/50 border border-transparent hover:border-slate-200 focus:bg-white dark:focus:bg-zinc-800 focus:border-blue-500/40 rounded-xl focus:ring-4 focus:ring-blue-500/10 outline-none cursor-pointer text-sm transition-all"
                dir="ltr"
                aria-label="فیلتر کانال"
              >
                <option value="">همه کانال‌ها</option>
                {channels.map(channel => (
                  <option key={channel} value={channel}>@{channel}</option>
                ))}
              </select>

              <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                <button
                  onClick={handleCopyAllStandardConfigs}
                  disabled={totalStandardConfigs === 0}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 h-10 px-3 sm:px-4 bg-gradient-to-b from-blue-500 to-blue-600 hover:from-blue-500 hover:to-blue-700 disabled:from-slate-200 disabled:to-slate-200 dark:disabled:from-zinc-800 dark:disabled:to-zinc-800 disabled:text-slate-400 dark:disabled:text-zinc-500 disabled:shadow-none text-white text-xs sm:text-sm font-medium rounded-xl transition-all shadow-sm shadow-blue-600/20 active:scale-[0.98]"
                >
                  {copiedAllStandard ? <Check size={16} className="sm:w-[17px] sm:h-[17px]" /> : <Copy size={16} className="sm:w-[17px] sm:h-[17px]" />}
                  <span className="hidden sm:inline">{copiedAllStandard ? 'کپی شد' : `کپی همه کانفیگ‌ها (${totalStandardConfigs})`}</span>
                  <span className="sm:hidden">{copiedAllStandard ? 'کپی شد' : `کانفیگ (${totalStandardConfigs})`}</span>
                </button>

                <button
                  onClick={handleCopyAllSlipnetConfigs}
                  disabled={totalSlipnetConfigs === 0}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 h-10 px-3 sm:px-4 bg-gradient-to-b from-violet-500 to-violet-600 hover:from-violet-500 hover:to-violet-700 disabled:from-slate-200 disabled:to-slate-200 dark:disabled:from-zinc-800 dark:disabled:to-zinc-800 disabled:text-slate-400 dark:disabled:text-zinc-500 disabled:shadow-none text-white text-xs sm:text-sm font-medium rounded-xl transition-all shadow-sm shadow-violet-600/20 active:scale-[0.98]"
                >
                  {copiedAllSlipnet ? <Check size={16} className="sm:w-[17px] sm:h-[17px]" /> : <Copy size={16} className="sm:w-[17px] sm:h-[17px]" />}
                  <span className="hidden sm:inline">{copiedAllSlipnet ? 'کپی شد' : `کپی همه اسلیپ‌نت‌ها (${totalSlipnetConfigs})`}</span>
                  <span className="sm:hidden">{copiedAllSlipnet ? 'کپی شد' : `اسلیپ‌نت (${totalSlipnetConfigs})`}</span>
                </button>

                <button
                  onClick={fetchData}
                  className="h-10 w-10 flex items-center justify-center text-slate-500 dark:text-zinc-400 bg-slate-100/80 dark:bg-zinc-800/50 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 border border-transparent hover:border-blue-200/70 dark:hover:border-blue-500/20 rounded-xl transition-all flex-shrink-0 active:scale-[0.96]"
                  title="بروزرسانی"
                  aria-label="بروزرسانی"
                >
                  <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <>
            <div className="mb-6 flex items-center justify-between text-xs sm:text-sm text-slate-500 dark:text-zinc-400 font-medium">
              <span>نمایش {filteredMessages.length} پیام</span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
              {filteredMessages.map((msg) => (
                <MessageCard key={msg.id} message={msg} />
              ))}
            </div>

            {filteredMessages.length === 0 && (
              <div className="text-center py-20 text-slate-400 dark:text-zinc-500 bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 border-dashed">
                <p className="text-lg font-medium text-slate-600 dark:text-zinc-300">هیچ پیامی یافت نشد.</p>
                <p className="text-sm mt-2">لطفاً فیلترها یا عبارت جستجو را تغییر دهید.</p>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

