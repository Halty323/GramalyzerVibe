import { useEffect, useRef, useState } from 'react';
import { AlignLeft, Film, ImageIcon, Layers, Play } from 'lucide-react';
import type { Post } from '../shared/types';
import { usePhoto } from './api';

/** The server's name for a post without a caption (see WorkspaceService.MEDIA). */
export const MEDIA_TITLE = 'Media post';

/** Picks one of four soft tints from the post id, so text posts in a list don't all look the same. */
function tint(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h) % 4;
}

/**
 * A post's picture in a post list, like Telegram's: the post's own photo or video frame, a play mark on videos and the
 * number of items on albums. Loaded once it scrolls into view. Text posts, and posts whose picture can't be had, get a
 * calm tile with an icon for their kind instead.
 */
export function PostThumb({post}: {post: Post}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const picture = post.picture ?? null;
  const media = picture ?? (post.media?.length ? {url: null, video: post.media[0].kind !== 'photo', count: post.media.length} : null);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen || !picture?.url) return;
    if (typeof IntersectionObserver === 'undefined') {setSeen(true); return;}
    const io = new IntersectionObserver(entries => {if (entries.some(e => e.isIntersecting)) {setSeen(true); io.disconnect();}}, {rootMargin: '200px'});
    io.observe(el);
    return () => io.disconnect();
  }, [picture?.url, seen]);
  useEffect(() => {setLoaded(false); setFailed(false);}, [picture?.url]);
  const src = usePhoto(seen ? picture?.url : null);
  const Icon = !media ? AlignLeft : media.video ? Film : ImageIcon;
  return <span ref={ref} className={`post-thumb tint-${tint(post.id)}${loaded ? ' loaded' : ''}${media ? ' has-media' : ''}`} aria-hidden="true">
    <Icon className="post-thumb-icon" size={17}/>
    {src && !failed && <img src={src} alt="" loading="lazy" decoding="async" draggable={false} onLoad={() => setLoaded(true)} onError={() => setFailed(true)}/>}
    {media?.video && <span className="post-thumb-play"><Play size={10} fill="currentColor"/></span>}
    {media && media.count > 1 && <span className="post-thumb-count"><Layers size={9}/>{media.count}</span>}
  </span>;
}
