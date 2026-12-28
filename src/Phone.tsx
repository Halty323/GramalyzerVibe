import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowDownToLine, Bot, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Droplets, Home, Languages, Layers, ListTodo, MessagesSquare, Moon, PenLine, Plus, Settings2, Square, Sun, Telescope, TrendingUp, WandSparkles, X, type LucideIcon } from 'lucide-react';
import type { Channel } from '../shared/types';
import { LANGS, useI18n } from './i18n';
import type { Look, Theme } from './theme';

/** Phones, upright or on their side, get their own layout: a bottom tab bar, a channel switcher and sheets. The stylesheets use the same query. */
export const PHONE_QUERY = '(max-width: 760px), (max-height: 500px) and (pointer: coarse)';
export function useIsPhone() {
  const [phone, setPhone] = useState(() => matchMedia(PHONE_QUERY).matches);
  useEffect(() => {
    const query = matchMedia(PHONE_QUERY);
    const follow = () => setPhone(query.matches);
    query.addEventListener('change', follow);
    return () => query.removeEventListener('change', follow);
  }, []);
  return phone;
}

/** Everything the Back button can close, the topmost last. One spare history entry stands in for all of it. */
const layers: {back: () => void}[] = [];
let guarded = false, leaving = false;
function settle() {
  if (leaving) return;
  if (layers.length && !guarded) {guarded = true; history.pushState({layer: true}, '');}
  else if (!layers.length && guarded) {guarded = false; leaving = true; history.back();}
}
addEventListener('popstate', () => {
  if (leaving) leaving = false;
  else if (guarded) {guarded = false; layers.at(-1)?.back();}
  setTimeout(settle);
});
/** While {@code open}, the phone's Back button runs {@code back} instead of leaving the app. */
export function useBack(open: boolean, back: () => void) {
  const latest = useRef(back); latest.current = back;
  useEffect(() => {
    if (!open) return;
    const layer = {back: () => latest.current()};
    layers.push(layer); setTimeout(settle);
    return () => {layers.splice(layers.indexOf(layer), 1); setTimeout(settle);};
  }, [open]);
}

export type Tab = 'overview' | 'posts' | 'insights' | 'more';

/** A panel that slides up from the bottom; closes on the backdrop, the X, Escape or a downward swipe on its handle. */
export function Sheet({title, onClose, children}: {title: string; onClose: () => void; children: ReactNode}) {
  const {t} = useI18n();
  const panel = useRef<HTMLElement>(null);
  const drag = useRef<number | null>(null);
  const close = useRef(onClose); close.current = onClose;
  useBack(true, onClose);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current();
      if (e.key !== 'Tab') return;
      const items = Array.from(panel.current?.querySelectorAll<HTMLElement>('button:not([disabled])') ?? []); const first = items[0]; const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {e.preventDefault(); last?.focus();} else if (!e.shiftKey && document.activeElement === last) {e.preventDefault(); first?.focus();}
    };
    const overflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', key);
    panel.current?.querySelector<HTMLElement>('.sheet-body .selected, .sheet-body button')?.focus({preventScroll: true});
    return () => {document.removeEventListener('keydown', key); document.body.style.overflow = overflow; previous?.focus({preventScroll: true});};
  }, []);
  const move = (y: number) => {if (drag.current !== null && panel.current) panel.current.style.translate = `0 ${Math.max(0, y - drag.current)}px`;};
  const end = (y: number) => {
    if (drag.current === null || !panel.current) return;
    const moved = y - drag.current; drag.current = null; panel.current.style.translate = '';
    if (moved > 90) onClose();
  };
  return <div className="sheet-backdrop" onClick={e => {if (e.target === e.currentTarget) onClose();}}>
    <section ref={panel} className="sheet" role="dialog" aria-modal="true" aria-label={title}>
      <div className="sheet-grab" onTouchStart={e => {drag.current = e.touches[0].clientY;}} onTouchMove={e => move(e.touches[0].clientY)} onTouchEnd={e => end(e.changedTouches[0].clientY)}><span/></div>
      <header className="sheet-head"><h2>{title}</h2><button className="sheet-close" aria-label={t('app.close_dialog')} onClick={onClose}><X size={20}/></button></header>
      <div className="sheet-body">{children}</div>
    </section>
  </div>;
}

/** Top of every phone screen: the channel you're looking at (tap to switch), the screen's title and, inside More, a way back. */
export function PhoneTop({title, channel, allLabel, onChannels, onBack, extra, avatar}: {title: string; channel: Channel | null; allLabel: string; avatar: (c: Channel) => ReactNode; onChannels?: () => void; onBack?: () => void; extra?: ReactNode}) {
  const {t} = useI18n();
  return <header className="phone-top">
    <div className="phone-top-row">
      {onBack ? <button className="phone-back" onClick={onBack}><ChevronLeft size={22} className="flip-rtl"/><span>{t('ph.more')}</span></button>
        : onChannels ? <button className="channel-chip" onClick={onChannels} aria-haspopup="dialog">{channel ? avatar(channel) : <span className="chip-all"><Layers size={15}/></span>}<span className="chip-name">{channel?.name ?? allLabel}</span><ChevronDown size={16}/></button> : <span/>}
      {extra}
    </div>
    <h1>{title}</h1>
  </header>;
}

/** Thumb-reach navigation. Write sits in the middle because writing posts is what the app is for. */
export function PhoneTabs({tab, onTab, onWrite, queued}: {tab: Tab; onTab: (tab: Tab) => void; onWrite: () => void; queued: number}) {
  const {t} = useI18n();
  const item = (id: Tab, Icon: LucideIcon, label: string, badge?: number) => <button className={`tab-item ${tab === id ? 'active' : ''}`} aria-current={tab === id ? 'page' : undefined} onClick={() => onTab(id)}><span className="tab-icon"><Icon size={23} strokeWidth={tab === id ? 2.3 : 1.9}/>{!!badge && <span className="tab-badge">{badge > 99 ? '99+' : badge}</span>}</span><span>{label}</span></button>;
  return <nav className="phone-tabs" aria-label={t('ph.nav')} style={{'--at': {overview: 0, posts: 1, insights: 3, more: 4}[tab]} as CSSProperties}>
    <span className="tab-lens" aria-hidden="true"/>
    {item('overview', Home, t('ph.home'))}
    {item('posts', ListTodo, t('ph.posts'), queued)}
    <button className="tab-write" onClick={onWrite} aria-haspopup="dialog"><span><Plus size={27} strokeWidth={2.4}/></span><span>{t('ph.write')}</span></button>
    {item('insights', TrendingUp, t('ph.stats'))}
    {item('more', Settings2, t('ph.more'))}
  </nav>;
}

/** The Write tab: start with the AI, plan a week with the AI, or write it yourself. */
export function WriteSheet({onClose, onAi, onPlan, onBlank}: {onClose: () => void; onAi: () => void; onPlan: () => void; onBlank: () => void}) {
  const {t} = useI18n();
  const option = (Icon: LucideIcon, title: string, text: string, go: () => void, accent = false) => <button className={`write-option ${accent ? 'accent' : ''}`} onClick={() => {onClose(); go();}}><span className="write-icon"><Icon size={22}/></span><span><strong>{title}</strong><small>{text}</small></span><ChevronRight size={20} className="flip-rtl"/></button>;
  return <Sheet title={t('ph.write_title')} onClose={onClose}>
    <div className="write-options">
      {option(Bot, t('ph.write_ai'), t('ph.write_ai_text'), onAi, true)}
      {option(WandSparkles, t('ph.plan_ai'), t('ph.plan_ai_text'), onPlan)}
      {option(PenLine, t('ph.blank'), t('ph.blank_text'), onBlank)}
    </div>
  </Sheet>;
}

/** Pick which channel every screen shows. */
export function ChannelSheet({channels, selected, onPick, onClose, avatar}: {channels: Channel[]; selected: string; avatar: (c: Channel) => ReactNode; onPick: (id: string) => void; onClose: () => void}) {
  const {t, tn, compact} = useI18n();
  const row = (id: string, icon: ReactNode, name: string, note: string) => <button key={id} className={`sheet-row ${selected === id ? 'selected' : ''}`} onClick={() => {onPick(id); onClose();}}>{icon}<span><strong>{name}</strong><small>{note}</small></span>{selected === id && <Check size={20}/>}</button>;
  return <Sheet title={t('ph.channel_pick')} onClose={onClose}>
    <div className="sheet-list">
      {row('all', <span className="chip-all big"><Layers size={18}/></span>, t('filter.all'), tn('filter.summary', channels.length))}
      {channels.map(c => row(c.id, avatar(c), c.name, `${c.handle || t('chan.private')} · ${compact(c.subscribers)}`))}
    </div>
  </Sheet>;
}

/** Light/dark and Classic/Liquid glass, side by side, each as a big tile. */
export function Appearance({theme, onTheme, look, onLook}: {theme: Theme; onTheme: (theme: Theme) => void; look: Look; onLook: (look: Look) => void}) {
  const {t} = useI18n();
  const tile = (selected: boolean, onClick: () => void, Icon: LucideIcon, label: string, art: string) => <button className={`look-tile ${selected ? 'selected' : ''}`} aria-pressed={selected} onClick={onClick}><span className={`look-art ${art}`}><Icon size={20}/></span><span>{label}</span>{selected && <Check size={16} className="look-check"/>}</button>;
  return <div className="appearance">
    <div className="look-row" role="group" aria-label={t('ph.look')}>
      {tile(look === 'classic', () => onLook('classic'), Square, t('ph.look_classic'), 'classic')}
      {tile(look === 'glass', () => onLook('glass'), Droplets, t('ph.look_glass'), 'glass')}
    </div>
    <div className="look-row" role="group" aria-label={t('ph.mode')}>
      {tile(theme === 'light', () => onTheme('light'), Sun, t('ph.light'), 'light')}
      {tile(theme === 'dark', () => onTheme('dark'), Moon, t('ph.dark'), 'dark')}
    </div>
  </div>;
}

export type MoreTarget = 'assistant' | 'viewer' | 'watchlist' | 'channels' | 'settings';

/** Everything that isn't a tab, as a plain list of big rows. */
export function MorePage({onOpen, onExport, onHelp, watching, appearance}: {onOpen: (page: MoreTarget) => void; onExport: () => void; onHelp: () => void; watching: number; appearance: ReactNode}) {
  const i18n = useI18n(); const {t} = i18n;
  const [languages, setLanguages] = useState(false);
  const row = (Icon: LucideIcon, label: string, go: () => void, note?: string, color = 'purple') => <button className="more-row" onClick={go}><span className={`more-icon ${color}`}><Icon size={19}/></span><span className="more-label">{label}</span>{note && <small>{note}</small>}<ChevronRight size={18} className="flip-rtl"/></button>;
  return <div className="more-page">
    <h2 className="more-heading">{t('ph.tools')}</h2>
    <div className="more-group">
      {row(Bot, t('nav.assistant'), () => onOpen('assistant'), undefined, 'purple')}
      {row(MessagesSquare, t('nav.viewer'), () => onOpen('viewer'), undefined, 'blue')}
      {row(Telescope, t('nav.watchlist'), () => onOpen('watchlist'), watching ? String(watching) : undefined, 'orange')}
      {row(Layers, t('nav.channels'), () => onOpen('channels'), undefined, 'green')}
    </div>
    <h2 className="more-heading">{t('ph.appearance')}</h2>
    {appearance}
    <h2 className="more-heading">{t('ph.app')}</h2>
    <div className="more-group">
      {row(Settings2, t('nav.settings'), () => onOpen('settings'), undefined, 'gray')}
      {row(Languages, t('top.language'), () => setLanguages(true), LANGS.find(l => l.code === i18n.lang)?.name, 'blue')}
      {row(ArrowDownToLine, t('act.export'), onExport, undefined, 'green')}
      {row(CircleHelp, t('side.help'), onHelp, undefined, 'gray')}
    </div>
    {languages && <Sheet title={t('top.language')} onClose={() => setLanguages(false)}><div className="sheet-list">{LANGS.map(l => <button key={l.code} lang={l.code} className={`sheet-row ${i18n.lang === l.code ? 'selected' : ''}`} onClick={async () => {await i18n.setLang(l.code); setLanguages(false);}}><span className="lang-code">{l.code.toUpperCase()}</span><span><strong>{l.name}</strong></span>{i18n.lang === l.code && <Check size={20}/>}</button>)}</div></Sheet>}
  </div>;
}

/** A row of big pill buttons, one selected; used for Queue / Drafts / Published and the 7/28/90 day range. */
export function Segments<T extends string | number>({value, options, onChange, label}: {value: T; options: {id: T; label: string; count?: number}[]; onChange: (id: T) => void; label: string}) {
  return <div className="segments" role="tablist" aria-label={label}>{options.map(o => <button key={String(o.id)} role="tab" aria-selected={value === o.id} className={value === o.id ? 'selected' : ''} onClick={() => onChange(o.id)}>{o.label}{o.count !== undefined && <span>{o.count}</span>}</button>)}</div>;
}
