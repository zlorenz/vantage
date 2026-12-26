/**
 * Single-video case player with the same Info overlay / BottomSheet as the
 * carousel. Playback stays on the default Lazy* path (no fullscreenOnPlay).
 */

'use client';

import {
  useCallback,
  useEffect,
  useState,
  type MouseEvent,
} from 'react';
import {LazyYouTubePlayer} from '@/components/ui/LazyYouTubePlayer';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {LazyVimeoPlayer} from './LazyVimeoPlayer';
import {LazyXinpianchangPlayer} from './LazyXinpianchangPlayer';
import {
  CASE_DESKTOP_MQ,
  CaseInfoButton,
  SlideTitleOverlay,
} from './portfolio-case-info';
import './portfolio-case-carousel.css';

type PortfolioSingleVideoInfoProps = {
  description: string;
  portfolioEntryRef?: string;
  posterUrl?: string;
} & (
  | {kind: 'vimeo'; vimeoUrl: string}
  | {kind: 'youtube'; videoId: string}
  | {kind: 'xinpianchang'; embedUrl: string}
);

export function PortfolioSingleVideoInfo(props: PortfolioSingleVideoInfoProps) {
  const {description, portfolioEntryRef, posterUrl} = props;
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [descSheetOpen, setDescSheetOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(CASE_DESKTOP_MQ);
    const sync = () => {
      const desktop = mq.matches;
      setIsDesktop(desktop);
      if (desktop) {
        setDescSheetOpen(false);
      } else {
        setIsInfoOpen(false);
      }
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.key !== 'Escape') return;
      if (isInfoOpen) {
        event.preventDefault();
        setIsInfoOpen(false);
        return;
      }
      if (descSheetOpen) {
        event.preventDefault();
        setDescSheetOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isInfoOpen, descSheetOpen]);

  const infoOpen = isDesktop ? isInfoOpen : descSheetOpen;

  const onInfoToggle = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    event.preventDefault();
    if (window.matchMedia(CASE_DESKTOP_MQ).matches) {
      setIsInfoOpen((open) => !open);
      return;
    }
    setDescSheetOpen((open) => !open);
  };

  const closeDescSheet = useCallback(() => {
    setDescSheetOpen(false);
  }, []);

  const onPlay = useCallback(() => {
    setIsPlaying(true);
    setIsInfoOpen(false);
    setDescSheetOpen(false);
  }, []);

  const onStop = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const hidePlayButton = infoOpen;
  const overlayDescription =
    isDesktop && isInfoOpen && !isPlaying ? description : undefined;
  // Keep crawlable copy in the HTML unless the desktop overlay is showing it.
  const crawlDescription =
    overlayDescription === description ? undefined : description;

  const player =
    props.kind === 'vimeo' ? (
      <LazyVimeoPlayer
        vimeoUrl={props.vimeoUrl}
        posterUrl={posterUrl}
        portfolioEntryRef={portfolioEntryRef}
        onPlay={onPlay}
        onStop={onStop}
        hidePlayButton={hidePlayButton}
        priority
      />
    ) : props.kind === 'youtube' ? (
      <LazyYouTubePlayer
        videoId={props.videoId}
        posterUrl={posterUrl}
        portfolioEntryRef={portfolioEntryRef}
        onPlay={onPlay}
        onStop={onStop}
        hidePlayButton={hidePlayButton}
      />
    ) : (
      <LazyXinpianchangPlayer
        embedUrl={props.embedUrl}
        posterUrl={posterUrl}
        portfolioEntryRef={portfolioEntryRef}
        onPlay={onPlay}
        onStop={onStop}
        hidePlayButton={hidePlayButton}
      />
    );

  return (
    <div
      className={`vp-case-video__info${infoOpen ? ' is-info-open' : ''}${
        isPlaying ? ' is-playing' : ''
      }`}
    >
      {player}
      {crawlDescription ? <p hidden>{crawlDescription}</p> : null}
      {!isPlaying ? (
        <SlideTitleOverlay
          description={overlayDescription}
          infoControl={
            <CaseInfoButton open={infoOpen} onClick={onInfoToggle} />
          }
        />
      ) : null}
      {!isDesktop ? (
        <BottomSheet
          open={descSheetOpen}
          onClose={closeDescSheet}
          ariaLabel="Video description"
          closeAriaLabel="Close info"
        >
          <p className="vp-case-carousel__desc-sheet-text">{description}</p>
        </BottomSheet>
      ) : null}
    </div>
  );
}
