'use client';

/**
 * LazyVimeoPlayer — custom poster until play; Vimeo iframe is preloaded underneath
 * so mobile play/unmute/fullscreen can run inside the same user-gesture turn.
 *
 * Why preload: iOS/Android drop the gesture if we only mount the iframe after
 * click (autoplay muted was the old workaround). Vimeo requires the iframe to
 * already be loaded before `play()` / `setMuted(false)` / `requestFullscreen()`
 * will honor a tap.
 *
 * Mobile (and carousel cards via `fullscreenOnPlay`): watch is fullscreen-only.
 * Exiting fullscreen stops playback and restores the poster (no inline hybrid).
 *
 * Carousel previews stay on their own muted path — not this component.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Image from 'next/image';
import type Player from '@vimeo/player';
import { extractVimeoId, vimeoPlayerEmbedSrc } from '@/lib/vimeo';
import { normalizeStoredVideoUrl } from '@/lib/video-url';
import { trackVideoEvent } from '@/lib/video-events';
import { MinimalVideoChrome } from '@/components/ui/MinimalVideoChrome';

/** Poster `sizes` for case-study carousel cards (~85vw mobile / ~70vw desktop). */
export const CASE_CAROUSEL_POSTER_SIZES =
  '(max-width: 992px) 85vw, 70vw';

/** Poster `sizes` for full-width case video inside the 1680px content rail. */
export const CASE_VIDEO_POSTER_SIZES =
  '(max-width: 992px) 100vw, min(1680px, 100vw)';

/** Poster `sizes` for in-body video embeds (prose column). */
export const PROSE_VIDEO_POSTER_SIZES = '(max-width: 992px) 100vw, 900px';

interface LazyVimeoPlayerProps {
  vimeoUrl: string;
  posterUrl?: string;
  posterAlt?: string;
  /** Sanity portfolioEntry document id (weak ref on analytics write). */
  portfolioEntryRef?: string;
  /** Fires once when the user starts playback from the poster. */
  onPlay?: () => void;
  /** Fires when playback stops (mobile fullscreen exit, etc.). */
  onStop?: () => void;
  /** Hide the centered play glyph (poster remains clickable). */
  hidePlayButton?: boolean;
  /** Hint for responsive poster srcset width (must match rendered width). */
  posterSizes?: string;
  /** Eager-load poster when above the fold (LCP hero). */
  priority?: boolean;
  /** Carousel: open fullscreen on play; exit restores poster on all viewports. */
  fullscreenOnPlay?: boolean;
  /** Hidden iframe warm-up for inactive carousel slides (no poster UI). */
  prefetch?: boolean;
  /**
   * Start playback on mount (e.g. lightbox opened from a poster click).
   * Best-effort — iOS may still require a second tap if the SDK was not ready.
   */
  autoPlay?: boolean;
  /**
   * Keep playback inline (no mobile/carousel fullscreen-on-play).
   * Use for lightbox where a separate fullscreen control is available.
   */
  inlinePlayback?: boolean;
  /** Resume playback at this time (seconds) after play starts. */
  startAtSeconds?: number;
  /** Fires on playback progress (lightbox resume bookmarks). */
  onTimeUpdate?: (seconds: number) => void;
}

/** WP / GTM progress milestones — 0–100 scale (SDK `percent` is 0–1). */
const PROGRESS_MILESTONES = [25, 50, 75, 90, 100] as const;

/** Touch phones/tablets (and narrow viewports): expand to fullscreen on first play. */
function prefersMobileFullscreen(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(hover: none) and (pointer: coarse)').matches ||
    window.matchMedia('(max-width: 767px)').matches
  );
}

function getFullscreenElement(): Element | null {
  const doc = document as Document & {
    webkitFullscreenElement?: Element | null;
  };
  return document.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

function requestElementFullscreen(el: HTMLElement): void {
  const anyEl = el as HTMLElement & {
    webkitRequestFullscreen?: () => void;
    webkitRequestFullScreen?: () => void;
  };
  if (typeof el.requestFullscreen === 'function') {
    void el.requestFullscreen().catch(() => {});
    return;
  }
  anyEl.webkitRequestFullscreen?.();
  anyEl.webkitRequestFullScreen?.();
}

function exitDocumentFullscreen(): void {
  const doc = document as Document & {
    webkitExitFullscreen?: () => void;
  };
  if (getFullscreenElement()) {
    void document.exitFullscreen?.().catch(() => {});
    doc.webkitExitFullscreen?.();
  }
}

async function exitVimeoFullscreen(player: Player): Promise<void> {
  try {
    if (await player.getFullscreen()) {
      await player.exitFullscreen();
    }
  } catch {
    // Ignore — player may already be inline.
  }
}

function pushVimeoDataLayerEvent(
  event: 'CE - Vimeo play' | 'CE - Vimeo progress' | 'CE - Vimeo complete',
  vimeoVideoId: string,
  progressPercent: number,
): void {
  if (typeof window === 'undefined') return;

  const w = window as Window & { dataLayer?: Record<string, unknown>[] };
  w.dataLayer = w.dataLayer ?? [];
  w.dataLayer.push({
    event: event.replace('CE - Vimeo ', 'vp_vimeo_'),
    vimeo_video_id: vimeoVideoId,
    progress_percent: progressPercent,
  });
}

export function LazyVimeoPlayer({
  vimeoUrl,
  posterUrl,
  posterAlt = '',
  portfolioEntryRef,
  onPlay,
  onStop,
  hidePlayButton = false,
  posterSizes = CASE_VIDEO_POSTER_SIZES,
  priority = false,
  fullscreenOnPlay = false,
  prefetch = false,
  autoPlay = false,
  inlinePlayback = false,
  startAtSeconds = 0,
  onTimeUpdate,
}: LazyVimeoPlayerProps) {
  const [playing, setPlaying] = useState(false);
  /** null until client mount — avoids wrong playsinline on SSR/hydration. */
  const [isMobile, setIsMobile] = useState<boolean | null>(null);
  const [playerReady, setPlayerReady] = useState(false);
  /** SDK was not ready on first tap — need a fresh gesture to play. */
  const [awaitingTapToPlay, setAwaitingTapToPlay] = useState(false);
  const awaitingTapToPlayRef = useRef(false);

  const wrapRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const playerRef = useRef<Player | null>(null);
  const milestonesFiredRef = useRef(new Set<number>());
  const startedFromGestureRef = useRef(false);
  const startAtSecondsRef = useRef(startAtSeconds);
  const onTimeUpdateRef = useRef(onTimeUpdate);
  const didSeekStartRef = useRef(false);
  startAtSecondsRef.current = startAtSeconds;
  onTimeUpdateRef.current = onTimeUpdate;
  /** FS-on-play: only restore poster after we actually entered fullscreen once. */
  const enteredFullscreenRef = useRef(false);
  /** Set on play when this session should be fullscreen-only (mobile or carousel). */
  const fullscreenPlaybackRef = useRef(false);
  /** Tap started playback before the Vimeo SDK was ready — show tap-to-play. */
  const pendingStartRef = useRef(false);
  /** Whether player.ready() was true at poster-tap time. */
  const playerReadyAtTapRef = useRef(false);
  const playbackWatchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onStopRef = useRef(onStop);
  const [clock, setClock] = useState({
    current: 0,
    duration: 0,
    running: false,
  });
  onStopRef.current = onStop;

  const normalizedUrl = normalizeStoredVideoUrl(vimeoUrl);
  const videoId = extractVimeoId(normalizedUrl);

  // Poster taps: play() + unmute from the gesture. Lightbox autoPlay: muted
  // autoplay in the embed URL (gesture is gone by the time the SDK is ready).
  const stayInline = inlinePlayback || autoPlay;
  const embedSrc =
    isMobile === null && !fullscreenOnPlay && !stayInline
      ? null
      : vimeoPlayerEmbedSrc(normalizedUrl, {
          playsinline: stayInline || !(fullscreenOnPlay || isMobile),
          // Warm enough of the stream that play() from the poster tap is immediate.
          preload: 'auto',
          minimalUi: true,
          ...(autoPlay ? {autoplay: true, muted: true} : {}),
        });

  useEffect(() => {
    awaitingTapToPlayRef.current = awaitingTapToPlay;
  }, [awaitingTapToPlay]);

  useEffect(() => {
    setIsMobile(prefersMobileFullscreen());
  }, []);

  // Warm the SDK chunk early so the play tap does not wait on import.
  useEffect(() => {
    void import('@vimeo/player');
  }, []);

  const clearPlaybackWatchdog = useCallback(() => {
    if (playbackWatchdogRef.current) {
      clearTimeout(playbackWatchdogRef.current);
      playbackWatchdogRef.current = null;
    }
  }, []);

  const resetToPoster = useCallback(() => {
    clearPlaybackWatchdog();
    startedFromGestureRef.current = false;
    enteredFullscreenRef.current = false;
    fullscreenPlaybackRef.current = false;
    pendingStartRef.current = false;
    playerReadyAtTapRef.current = false;
    awaitingTapToPlayRef.current = false;
    setAwaitingTapToPlay(false);
    setPlaying(false);
    setClock({current: 0, duration: 0, running: false});
    const player = playerRef.current;
    if (player) {
      void exitVimeoFullscreen(player).finally(() => {
        void player.pause().catch(() => {});
      });
    }
    exitDocumentFullscreen();
    onStopRef.current?.();
  }, [clearPlaybackWatchdog]);

  /** Keep session alive but ask for a fresh tap — do not call onStop. */
  const promptTapToPlay = useCallback(() => {
    clearPlaybackWatchdog();
    pendingStartRef.current = false;
    awaitingTapToPlayRef.current = true;
    setAwaitingTapToPlay(true);
    // Stay in playing/FS session so carousel + iframe remain active.
    setPlaying(true);
  }, [clearPlaybackWatchdog]);

  const stopPlayback = useCallback(() => {
    if (!startedFromGestureRef.current && !playing) return;
    resetToPoster();
  }, [playing, resetToPoster]);

  // Inactive carousel slides switch to prefetch — stop any in-flight session.
  useEffect(() => {
    if (!prefetch) return;
    if (playing || startedFromGestureRef.current || awaitingTapToPlay) {
      resetToPoster();
    }
  }, [prefetch, playing, awaitingTapToPlay, resetToPoster]);

  // Attach SDK once the preloaded iframe is in the DOM.
  useEffect(() => {
    if (!embedSrc || !videoId) return;

    const iframe = iframeRef.current;
    if (!iframe) return;

    let cancelled = false;
    let player: Player | null = null;

    const onPlayEvent = () => {
      setClock((clock) => ({...clock, running: true}));
      pushVimeoDataLayerEvent('CE - Vimeo play', videoId, 0);
      trackVideoEvent({
        eventType: 'view_start',
        source: 'vimeo',
        videoId,
        portfolioEntryRef,
      });
    };

    const onTimeUpdate = (data: {
      percent: number;
      seconds: number;
      duration: number;
    }) => {
      // Seek while paused still fires timeupdate — do not treat that as playing.
      setClock((clock) => ({
        ...clock,
        current: data.seconds,
        duration: data.duration,
      }));
      onTimeUpdateRef.current?.(data.seconds);
      const progressPercent = Math.round(data.percent * 100);
      for (const milestone of PROGRESS_MILESTONES) {
        if (
          progressPercent >= milestone &&
          !milestonesFiredRef.current.has(milestone)
        ) {
          milestonesFiredRef.current.add(milestone);
          pushVimeoDataLayerEvent('CE - Vimeo progress', videoId, milestone);
          trackVideoEvent({
            eventType: 'milestone',
            milestonePercent: milestone,
            source: 'vimeo',
            videoId,
            portfolioEntryRef,
          });
        }
      }
    };

    const onPause = () => {
      setClock((clock) => ({...clock, running: false}));
    };

    const onEnded = () => {
      pushVimeoDataLayerEvent('CE - Vimeo complete', videoId, 100);
      trackVideoEvent({
        eventType: 'complete',
        source: 'vimeo',
        videoId,
        portfolioEntryRef,
      });
    };

    void (async () => {
      const { default: VimeoPlayer } = await import('@vimeo/player');
      if (cancelled || !iframeRef.current) return;

      player = new VimeoPlayer(iframeRef.current);
      if (cancelled) {
        void player.destroy();
        player = null;
        return;
      }

      playerRef.current = player;
      player.on('play', onPlayEvent);
      player.on('pause', onPause);
      player.on('timeupdate', onTimeUpdate);
      player.on('ended', onEnded);

      try {
        await player.ready();
        if (!cancelled) setPlayerReady(true);
      } catch {
        // Still allow poster tap; startPlayback will no-op until ready.
      }
    })();

    return () => {
      cancelled = true;
      milestonesFiredRef.current.clear();
      setPlayerReady(false);
      playerRef.current = null;
      if (player) {
        player.off('play', onPlayEvent);
        player.off('pause', onPause);
        player.off('timeupdate', onTimeUpdate);
        player.off('ended', onEnded);
        void player.destroy();
        player = null;
      }
    };
  }, [embedSrc, videoId, portfolioEntryRef]);

  // FS-on-play: exiting fullscreen returns to poster browse (no inline hybrid).
  useEffect(() => {
    if (!playing) return;

    const stopIfLeftFullscreen = () => {
      if (!fullscreenPlaybackRef.current) return;
      if (!enteredFullscreenRef.current) return;
      if (getFullscreenElement()) return;
      stopPlayback();
    };

    const onDocFsChange = () => {
      const fsEl = getFullscreenElement();
      if (fsEl) {
        enteredFullscreenRef.current = true;
        return;
      }
      stopIfLeftFullscreen();
    };

    document.addEventListener('fullscreenchange', onDocFsChange);
    document.addEventListener('webkitfullscreenchange', onDocFsChange);

    const player = playerRef.current;
    const onVimeoFs = (data: { fullscreen: boolean }) => {
      if (!fullscreenPlaybackRef.current) return;
      if (data.fullscreen) {
        enteredFullscreenRef.current = true;
        return;
      }
      if (!enteredFullscreenRef.current) return;
      // We exit Vimeo FS on purpose to show our tap-to-play overlay.
      if (awaitingTapToPlayRef.current) return;
      stopPlayback();
    };
    if (player) {
      player.on('fullscreenchange', onVimeoFs);
    }

    return () => {
      document.removeEventListener('fullscreenchange', onDocFsChange);
      document.removeEventListener('webkitfullscreenchange', onDocFsChange);
      if (player) {
        player.off('fullscreenchange', onVimeoFs);
      }
    };
  }, [playing, playerReady, stopPlayback]);

  useEffect(() => clearPlaybackWatchdog, [clearPlaybackWatchdog]);

  const attemptPlayback = useCallback(
    async (
      player: Player,
      wantsFullscreen: boolean,
      options?: {allowMutedFallback?: boolean},
    ) => {
      clearPlaybackWatchdog();
      const wrap = wrapRef.current;
      const allowMutedFallback = options?.allowMutedFallback === true;

      const finishStarted = () => {
        pendingStartRef.current = false;
        awaitingTapToPlayRef.current = false;
        setAwaitingTapToPlay(false);
      };

      const seekResumeIfNeeded = async () => {
        const resumeAt = startAtSecondsRef.current;
        if (didSeekStartRef.current || !(resumeAt > 0.25)) return;
        didSeekStartRef.current = true;
        try {
          await player.setCurrentTime(resumeAt);
        } catch {
          // Ignore — play from start if seek fails.
        }
      };

      try {
        // Keep FS + play in one gesture — awaiting requestFullscreen before
        // play() drops iOS user activation and leaves Vimeo paused in FS.
        void player.setMuted(false);
        void player.setVolume(1);
        // Phone fullscreen is the system player. Desktop fullscreen is our
        // wrapper, so skip Vimeo's own fullscreen (it brings the full toolbar).
        if (wantsFullscreen && prefersMobileFullscreen()) {
          void player.requestFullscreen().catch(() => {});
        }
        await player.play();
        await seekResumeIfNeeded();
        finishStarted();

        // Only prompt for a second tap if still paused after buffer time.
        playbackWatchdogRef.current = setTimeout(() => {
          void (async () => {
            if (!startedFromGestureRef.current || awaitingTapToPlayRef.current) {
              return;
            }
            try {
              if (!(await player.getPaused())) return;
              const time = await player.getCurrentTime();
              if (time > 0.1) return;

              if (allowMutedFallback) {
                await player.setMuted(true);
                await player.play();
                await seekResumeIfNeeded();
                finishStarted();
                return;
              }

              await exitVimeoFullscreen(player);
              if (fullscreenPlaybackRef.current && wrapRef.current) {
                requestElementFullscreen(wrapRef.current);
              }
              promptTapToPlay();
            } catch {
              // Ignore — user can exit FS manually.
            }
          })();
        }, 1500);
      } catch {
        if (allowMutedFallback) {
          try {
            await player.setMuted(true);
            await player.play();
            await seekResumeIfNeeded();
            finishStarted();
            return;
          } catch {
            // Fall through to tap-to-play.
          }
        }
        if (wantsFullscreen && wrap) {
          requestElementFullscreen(wrap);
        }
        promptTapToPlay();
      }
    },
    [clearPlaybackWatchdog, promptTapToPlay],
  );

  const startPlayback = (options?: {syncFlush?: boolean}) => {
    if (startedFromGestureRef.current) return;
    startedFromGestureRef.current = true;
    setAwaitingTapToPlay(false);

    const mobile = isMobile ?? prefersMobileFullscreen();
    const wantsFullscreen =
      !stayInline && (fullscreenOnPlay || mobile);
    fullscreenPlaybackRef.current = wantsFullscreen;
    const wrap = wrapRef.current;
    const player = playerRef.current;
    const readyNow = playerReady && !!player;
    playerReadyAtTapRef.current = readyNow;

    // flushSync is for user-gesture taps (keeps FS+play in one turn).
    // autoPlay mounts from useLayoutEffect — flushSync there throws in React 19.
    if (options?.syncFlush === false) {
      setPlaying(true);
    } else {
      flushSync(() => setPlaying(true));
    }

    if (wantsFullscreen && wrap) {
      requestElementFullscreen(wrap);
    }

    onPlay?.();

    if (readyNow) {
      pendingStartRef.current = false;
      void attemptPlayback(player!, wantsFullscreen, {
        allowMutedFallback: autoPlay || inlinePlayback,
      });
    } else {
      pendingStartRef.current = true;
    }
  };

  // Lightbox / parent-opened sessions: attempt play once after mount.
  useLayoutEffect(() => {
    if (!autoPlay || prefetch) return;
    startPlayback({syncFlush: false});
    // Mount-only: open lightbox from a user gesture, then start once.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional mount autoplay
  }, [autoPlay, prefetch]);

  /** Second tap when SDK finished loading after the first gesture expired. */
  const confirmTapToPlay = () => {
    const player = playerRef.current;
    if (!player || !playerReady) return;

    awaitingTapToPlayRef.current = false;
    setAwaitingTapToPlay(false);

    const wantsFullscreen = fullscreenPlaybackRef.current;
    const wrap = wrapRef.current;
    if (wantsFullscreen && wrap) {
      requestElementFullscreen(wrap);
    }

    void attemptPlayback(player, wantsFullscreen);
  };

  // SDK became ready after poster tap / lightbox autoPlay start.
  // Poster taps: ask for a fresh gesture (iOS). Lightbox: retry play (muted
  // fallback) because the opening click gesture is already gone.
  useEffect(() => {
    if (!playing || !playerReady || !pendingStartRef.current) return;
    if (playerReadyAtTapRef.current) return;

    const player = playerRef.current;
    if ((autoPlay || inlinePlayback) && player) {
      pendingStartRef.current = false;
      void attemptPlayback(player, fullscreenPlaybackRef.current, {
        allowMutedFallback: true,
      });
      return;
    }

    pendingStartRef.current = false;
    setAwaitingTapToPlay(true);
  }, [playing, playerReady, autoPlay, inlinePlayback, attemptPlayback]);

  const wantsFsSession =
    !stayInline && (fullscreenOnPlay || isMobile === true);
  const showFsLoading = playing && wantsFsSession && !playerReady && !awaitingTapToPlay;
  const showTapToPlay = playing && awaitingTapToPlay && playerReady;

  const toggleFullscreen = () => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    if (getFullscreenElement() === wrap) {
      exitDocumentFullscreen();
      return;
    }
    requestElementFullscreen(wrap);
  };

  if (!videoId) {
    return (
      <div className="flex aspect-video items-center justify-center bg-black/50 text-vp-text-soft">
        Invalid Vimeo URL
      </div>
    );
  }

  if (prefetch) {
    return (
      <div
        ref={wrapRef}
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden opacity-0"
        aria-hidden
      >
        {embedSrc ? (
          <iframe
            ref={iframeRef}
            src={embedSrc}
            title=""
            tabIndex={-1}
            className="absolute inset-0 h-full w-full border-0 opacity-0"
            allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : null}
      </div>
    );
  }

  return (
    <div
      ref={wrapRef}
      className="relative aspect-video w-full overflow-hidden bg-black"
    >
      {embedSrc ? (
        <iframe
          ref={iframeRef}
          src={embedSrc}
          title="Vimeo video"
          className={`absolute inset-0 h-full w-full border-0 ${
            playing ? 'z-[1] opacity-100' : 'z-0 opacity-0'
          }`}
          allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : null}

      {showFsLoading ? (
        <div
          className="absolute inset-0 z-[3] flex items-center justify-center bg-black"
          aria-hidden
        >
          <span className="h-10 w-10 animate-spin rounded-full border-2 border-white/30 border-t-white" />
        </div>
      ) : null}

      {showTapToPlay ? (
        <button
          type="button"
          className="absolute inset-0 z-[4] flex items-center justify-center border-0 bg-black/90 p-4 text-center text-white"
          onClick={confirmTapToPlay}
          aria-label="Tap to play video"
        >
          <span className="flex flex-col items-center gap-4">
            <span className="flex h-20 w-20 items-center justify-center rounded-none border-[1.5px] border-white/15 bg-white/5 backdrop-blur-[5px]">
              <span className="ml-0.5 block size-0 border-y-[0.75rem] border-l-[1.25rem] border-y-transparent border-l-white" />
            </span>
            <span className="font-sans text-sm tracking-wide text-white/90">
              Tap to play
            </span>
          </span>
        </button>
      ) : null}

      {playing && !showTapToPlay ? (
        <MinimalVideoChrome
          running={clock.running}
          currentTime={clock.current}
          duration={clock.duration}
          onToggle={() => {
            const player = playerRef.current;
            if (!player) return;
            // Prefer live paused state over clock — seek-while-paused can
            // desync UI chrome if a provider event races the clock.
            void (async () => {
              try {
                if (await player.getPaused()) await player.play();
                else await player.pause();
              } catch {
                // Ignore — user can retry.
              }
            })();
          }}
          onSeek={(seconds) => {
            const player = playerRef.current;
            if (!player) return;
            void player.setCurrentTime(seconds);
            setClock((clock) => ({...clock, current: seconds}));
          }}
          onFullscreen={toggleFullscreen}
        />
      ) : null}

      {!playing ? (
        <button
          type="button"
          className="group absolute inset-0 z-[2] block w-full cursor-pointer border-0 bg-black p-0"
          onClick={() => startPlayback()}
          aria-label="Play video"
        >
          {posterUrl ? (
            <Image
              src={posterUrl}
              alt={posterAlt}
              fill
              className="object-cover"
              sizes={posterSizes}
              priority={priority}
            />
          ) : null}
          {!hidePlayButton ? (
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex h-20 w-20 items-center justify-center rounded-none border-[1.5px] border-white/15 bg-white/5 backdrop-blur-[5px] transition-colors duration-vp-default group-hover:bg-white/10">
                <span className="ml-0.5 block size-0 border-y-[0.75rem] border-l-[1.25rem] border-y-transparent border-l-white" />
              </span>
            </span>
          ) : null}
        </button>
      ) : null}
    </div>
  );
}
