/**
 * GTM dataLayer pushes for lazy Vimeo and YouTube players.
 *
 * Both platforms share `video_id`, `video_platform`, and `progress_percent` so
 * tags can compare them. Vimeo events also keep `vimeo_video_id` because live
 * GTM tags still read that field.
 *
 * Play, each progress milestone, and complete fire at most once per video per
 * session. Call `reset` when the player mounts a different video id.
 */

/** GTM progress milestones on a 0–100 scale. */
export const VIDEO_DATALAYER_PROGRESS_MILESTONES = [25, 50, 75, 90, 100] as const;

export type VideoDataLayerPlatform = 'vimeo' | 'youtube';

type VideoDataLayerKind = 'play' | 'progress' | 'complete';

export type VideoDataLayerSession = {
  /** Clear once-guards and bind the session to `videoId`. */
  reset: (videoId: string) => void;
  /** Push `vp_{platform}_play` once, with progress 0. */
  play: (videoId: string) => void;
  /**
   * Push `vp_{platform}_progress` for each milestone newly reached.
   * `progressPercent` is the current 0–100 playback position.
   */
  progress: (videoId: string, progressPercent: number) => void;
  /** Push `vp_{platform}_complete` once, with progress 100. */
  complete: (videoId: string) => void;
};

/**
 * Convert player clocks to a 0–100 percent.
 * Returns null when duration is missing, zero, or not a finite number.
 */
export function videoProgressPercent(
  currentTime: number,
  duration: number,
): number | null {
  if (
    !(duration > 0) ||
    !Number.isFinite(currentTime) ||
    !Number.isFinite(duration)
  ) {
    return null;
  }
  return Math.round((currentTime / duration) * 100);
}

/**
 * Push one video event onto `window.dataLayer`.
 * No-ops during SSR. Creates the array if GTM has not installed it yet.
 */
export function pushVideoDataLayerEvent(input: {
  platform: VideoDataLayerPlatform;
  kind: VideoDataLayerKind;
  videoId: string;
  progressPercent: number;
}): void {
  if (typeof window === 'undefined') return;
  if (!input.videoId) return;

  const w = window as Window & {dataLayer?: Record<string, unknown>[]};
  w.dataLayer = w.dataLayer ?? [];

  const payload: Record<string, unknown> = {
    event: `vp_${input.platform}_${input.kind}`,
    video_id: input.videoId,
    video_platform: input.platform,
    progress_percent: input.progressPercent,
  };

  // Live Vimeo tags still key off the original id field.
  if (input.platform === 'vimeo') {
    payload.vimeo_video_id = input.videoId;
  }

  w.dataLayer.push(payload);
}

/**
 * Per-player once-guards for play, milestones, and complete.
 * A new session starts empty; `reset` is required when `videoId` changes.
 */
export function createVideoDataLayerSession(
  platform: VideoDataLayerPlatform,
): VideoDataLayerSession {
  let currentVideoId = '';
  let playFired = false;
  let completeFired = false;
  const milestonesFired = new Set<number>();

  const reset = (videoId: string) => {
    currentVideoId = videoId;
    playFired = false;
    completeFired = false;
    milestonesFired.clear();
  };

  const bindVideo = (videoId: string) => {
    if (videoId !== currentVideoId) reset(videoId);
  };

  return {
    reset,
    play(videoId: string) {
      if (!videoId) return;
      bindVideo(videoId);
      if (playFired) return;
      playFired = true;
      pushVideoDataLayerEvent({
        platform,
        kind: 'play',
        videoId,
        progressPercent: 0,
      });
    },
    progress(videoId: string, progressPercent: number) {
      if (!videoId) return;
      bindVideo(videoId);
      for (const milestone of VIDEO_DATALAYER_PROGRESS_MILESTONES) {
        if (progressPercent >= milestone && !milestonesFired.has(milestone)) {
          milestonesFired.add(milestone);
          pushVideoDataLayerEvent({
            platform,
            kind: 'progress',
            videoId,
            progressPercent: milestone,
          });
        }
      }
    },
    complete(videoId: string) {
      if (!videoId) return;
      bindVideo(videoId);
      if (completeFired) return;
      completeFired = true;
      pushVideoDataLayerEvent({
        platform,
        kind: 'complete',
        videoId,
        progressPercent: 100,
      });
    },
  };
}
