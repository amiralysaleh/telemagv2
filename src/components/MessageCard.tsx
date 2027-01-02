import React, { useEffect, useState } from 'react';
import { Copy, ExternalLink, FileText, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { Message } from '../types';
import { copyToClipboard } from '../utils';

interface MessageCardProps {
  message: Message;
}

const STANDARD_CONFIG_REGEX = /(vless|vmess|trojan|ss|ssr|tuic|hy2|wireguard):\/\/[^\s]+/gi;
const SLIPNET_CONFIG_REGEX = /(slipnet-enc|slipnet):\/\/[^\s]+/gi;

const TEHRAN_TIME_ZONE = 'Asia/Tehran';
const messageDateFormatter = new Intl.DateTimeFormat('fa-IR', {
  timeZone: TEHRAN_TIME_ZONE,
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const AVATAR_GRADIENTS = [
  'from-sky-500 to-indigo-500',
  'from-rose-500 to-orange-400',
  'from-emerald-500 to-teal-500',
  'from-violet-500 to-fuchsia-500',
  'from-amber-500 to-orange-500',
  'from-cyan-500 to-blue-500',
  'from-pink-500 to-rose-500',
  'from-lime-500 to-emerald-500',
];

const hashString = (value: string) => {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
};

function ChannelAvatar({ channel }: { channel: string }) {
  const clean = (channel || '').trim().replace(/^@/, '');
  const key = clean.toLowerCase() || 'channel';
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [key]);

  const gradient = AVATAR_GRADIENTS[hashString(key) % AVATAR_GRADIENTS.length];
  const letters = clean.replace(/[^A-Za-z0-9\u0600-\u06FF]/g, '');
  const initial = (letters.charAt(0) || '?').toUpperCase();

  return (
    <span
      className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full ring-1 ring-black/5 shadow-sm bg-slate-100 dark:bg-zinc-800"
      aria-hidden="true"
    >
      <span
        className={`absolute inset-0 flex items-center justify-center bg-gradient-to-br ${gradient} text-white text-sm font-bold leading-none`}
      >
        {initial}
      </span>
      {!failed && (
        <img
          src={`avatars/${key}.jpg`}
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}

export const MessageCard: React.FC<MessageCardProps> = ({ message }) => {
  const [copiedText, setCopiedText] = useState(false);
  const [copiedStandard, setCopiedStandard] = useState(false);
  const [copiedSlipnet, setCopiedSlipnet] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const images = message.images || [];
  const activeImageIndex = currentImageIndex < images.length ? currentImageIndex : 0;

  useEffect(() => {
    setCurrentImageIndex((prev) => (prev < images.length ? prev : 0));
  }, [images.length]);

  const standardConfigs = message.text.match(STANDARD_CONFIG_REGEX) || [];
  const slipnetConfigs = message.text.match(SLIPNET_CONFIG_REGEX) || [];

  const handleCopyText = async () => {
    const success = await copyToClipboard(message.text);
    if (success) {
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    }
  };

  const handleCopyStandard = async () => {
    if (standardConfigs.length > 0) {
      const success = await copyToClipboard(standardConfigs.join('\n'));
      if (success) {
        setCopiedStandard(true);
        setTimeout(() => setCopiedStandard(false), 2000);
      }
    }
  };

  const handleCopySlipnet = async () => {
    if (slipnetConfigs.length > 0) {
      const success = await copyToClipboard(slipnetConfigs.join('\n'));
      if (success) {
        setCopiedSlipnet(true);
        setTimeout(() => setCopiedSlipnet(false), 2000);
      }
    }
  };

  const nextImage = () => setCurrentImageIndex((prev) => (prev + 1) % images.length);
  const prevImage = () => setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);

  const renderTextWithHighlights = (text: string) => {
    const parts = text.split(/(https?:\/\/[^\s]+|(?:vless|vmess|trojan|ss|ssr|tuic|hy2|wireguard|slipnet-enc|slipnet):\/\/[^\s]+|@[a-zA-Z0-9_]+|#[^\s]+)/gi);
    
    return parts.map((part, i) => {
      if (!part) return null;

      if (part.match(/^https?:\/\//i)) {
        return (
          <bdi key={i} dir="ltr">
            <a href={part} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-700 hover:underline break-all">
              {part}
            </a>
          </bdi>
        );
      }
      if (part.match(/^(vless|vmess|trojan|ss|ssr|tuic|hy2|wireguard):\/\//i)) {
        return (
          <bdi key={i} dir="ltr">
            <span className="bg-emerald-50 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 px-1.5 py-0.5 rounded-md text-xs font-mono break-all inline-block my-0.5 ring-1 ring-emerald-600/10">
              {part}
            </span>
          </bdi>
        );
      }
      if (part.match(/^(slipnet-enc|slipnet):\/\//i)) {
        return (
          <bdi key={i} dir="ltr">
            <span className="bg-violet-50 text-violet-800 dark:bg-violet-900/30 dark:text-violet-400 px-1.5 py-0.5 rounded-md text-xs font-mono break-all inline-block my-0.5 ring-1 ring-violet-600/10">
              {part}
            </span>
          </bdi>
        );
      }
      if (part.match(/^@[a-zA-Z0-9_]+/)) {
        return (
          <bdi key={i} dir="ltr" className="text-blue-600 font-medium">
            {part}
          </bdi>
        );
      }
      if (part.match(/^#/)) {
        return (
          <bdi key={i} dir="auto" className="text-blue-600">
            {part}
          </bdi>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  const formattedDate = Number.isFinite(Number(message.timestamp))
    ? messageDateFormatter.format(new Date(Number(message.timestamp)))
    : '';

  return (
    <article className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:border-slate-300/80 dark:hover:border-zinc-700 transition-all duration-200 flex flex-col overflow-hidden">
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ChannelAvatar channel={message.channel} />
            <div className="min-w-0">
              <div
                dir="ltr"
                title={`@${message.channel}`}
                className="text-sm font-semibold text-slate-800 dark:text-zinc-100 truncate text-left leading-5"
              >
                @{message.channel}
              </div>
              <time
                dir="ltr"
                dateTime={message.date || undefined}
                className="block text-[11px] font-medium text-slate-400 dark:text-zinc-500 tabular-nums text-left mt-0.5 leading-4"
              >
                {formattedDate}
              </time>
            </div>
          </div>
          <a
            href={message.link}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 p-1.5 -m-0.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/10 dark:hover:text-blue-400 rounded-lg transition-colors"
            title="باز کردن در تلگرام"
            aria-label="باز کردن پیام در تلگرام"
          >
            <ExternalLink size={15} />
          </a>
        </div>

        {message.text && (
          <div
            className="mb-4 whitespace-pre-wrap font-sans text-sm text-slate-700 dark:text-zinc-300 break-words leading-7"
            dir="auto"
          >
            {renderTextWithHighlights(message.text)}
          </div>
        )}

        {images.length > 0 && (
          <div className="relative rounded-xl overflow-hidden bg-slate-100 dark:bg-zinc-800/50 border border-slate-200/80 dark:border-zinc-700/60 mb-4 group flex justify-center items-center h-60 sm:h-72">
            <img
              src={images[activeImageIndex]}
              alt={`تصویر ${activeImageIndex + 1} از ${images.length}`}
              className="max-w-full max-h-full object-contain"
              loading="lazy"
            />
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => { e.preventDefault(); prevImage(); }}
                  aria-label="تصویر قبلی"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/45 text-white rounded-full opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all hover:bg-black/70 backdrop-blur-sm"
                  dir="ltr"
                >
                  <ChevronRight size={18} />
                </button>
                <button
                  type="button"
                  onClick={(e) => { e.preventDefault(); nextImage(); }}
                  aria-label="تصویر بعدی"
                  className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/45 text-white rounded-full opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all hover:bg-black/70 backdrop-blur-sm"
                  dir="ltr"
                >
                  <ChevronLeft size={18} />
                </button>
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-black/40 backdrop-blur-sm px-2 py-1.5 rounded-full" dir="ltr">
                  {images.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCurrentImageIndex(idx)}
                      aria-label={`نمایش تصویر ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === activeImageIndex ? 'w-4 bg-white' : 'w-1.5 bg-white/50 hover:bg-white/80'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {message.files && message.files.length > 0 && (
          <div className="space-y-2 mb-4">
            {message.files.map((file, idx) => (
              <div key={idx} className="flex items-center gap-3 p-3 bg-slate-50/80 dark:bg-zinc-800/50 rounded-xl border border-slate-200/70 dark:border-zinc-800">
                <div className="p-2 bg-white dark:bg-zinc-700 rounded-lg shadow-sm border border-slate-200/60 dark:border-zinc-600/50">
                  <FileText size={17} className="text-blue-600 dark:text-blue-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 dark:text-zinc-100 truncate" dir="auto">
                    {file.name}
                  </p>
                  <p className="text-xs text-slate-400 dark:text-zinc-500 mt-0.5 tabular-nums" dir="ltr">
                    {file.size}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      
      <div className="px-4 py-3 bg-slate-50/70 dark:bg-zinc-800/30 border-t border-slate-100 dark:border-zinc-800 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleCopyText}
          className="flex-1 min-w-[6.5rem] flex items-center justify-center gap-1.5 h-9 px-3 bg-white dark:bg-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 text-[13px] font-medium rounded-lg border border-slate-200/80 dark:border-zinc-700 transition-all active:scale-[0.98]"
        >
          {copiedText ? <Check size={15} className="text-emerald-500" /> : <Copy size={15} />}
          {copiedText ? 'کپی شد' : 'کپی متن'}
        </button>
        
        {standardConfigs.length > 0 && (
          <button
            type="button"
            onClick={handleCopyStandard}
            className="flex-1 min-w-[6.5rem] flex items-center justify-center gap-1.5 h-9 px-3 bg-blue-50/80 dark:bg-blue-500/10 hover:bg-blue-100 dark:hover:bg-blue-500/20 text-blue-700 dark:text-blue-400 text-[13px] font-medium rounded-lg border border-blue-200/80 dark:border-blue-500/20 transition-all active:scale-[0.98]"
          >
            {copiedStandard ? <Check size={15} className="text-emerald-500" /> : <Copy size={15} />}
            {copiedStandard ? 'کپی شد' : `کپی کانفیگ (${standardConfigs.length})`}
          </button>
        )}

        {slipnetConfigs.length > 0 && (
          <button
            type="button"
            onClick={handleCopySlipnet}
            className="flex-1 min-w-[6.5rem] flex items-center justify-center gap-1.5 h-9 px-3 bg-violet-50/80 dark:bg-violet-500/10 hover:bg-violet-100 dark:hover:bg-violet-500/20 text-violet-700 dark:text-violet-400 text-[13px] font-medium rounded-lg border border-violet-200/80 dark:border-violet-500/20 transition-all active:scale-[0.98]"
          >
            {copiedSlipnet ? <Check size={15} className="text-emerald-500" /> : <Copy size={15} />}
            {copiedSlipnet ? 'کپی شد' : `کپی اسلیپ‌نت (${slipnetConfigs.length})`}
          </button>
        )}
      </div>
    </article>
  );
};
