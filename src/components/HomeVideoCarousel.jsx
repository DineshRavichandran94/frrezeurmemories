import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import Reveal from './Reveal.jsx';
import SectionHeading from './SectionHeading.jsx';
import ApiStatus from './ApiStatus.jsx';
import useApiResource from '../hooks/useApiResource.js';
import { homeVideos } from '../data/site.js';

export default function HomeVideoCarousel() {
  const { data, error, retry } = useApiResource('/home-videos');
  const videos = Array.isArray(data) ? data : homeVideos;
  const videoIds = videos.map((video) => video.videoId);
  const trackRef = useRef(null);
  const dialogRef = useRef(null);
  const [canScrollPrevious, setCanScrollPrevious] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(true);
  const [playingVideo, setPlayingVideo] = useState(null);
  const playingVideoIsPortrait = videos.some((video) => video.videoId === playingVideo && video.isPortrait);
  const [autoplayPaused, setAutoplayPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isTouching, setIsTouching] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (playingVideo && !dialog.open) dialog.showModal();
    if (!playingVideo && dialog.open) dialog.close();
  }, [playingVideo]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;

    const updateControls = () => {
      setCanScrollPrevious(track.scrollLeft > 1);
      setCanScrollNext(track.scrollLeft + track.clientWidth < track.scrollWidth - 1);
    };

    updateControls();
    track.addEventListener('scroll', updateControls, { passive: true });
    window.addEventListener('resize', updateControls);
    return () => {
      track.removeEventListener('scroll', updateControls);
      window.removeEventListener('resize', updateControls);
    };
  }, []);

  useEffect(() => {
    if (autoplayPaused || isHovered || isFocused || isTouching || playingVideo || reducedMotion) return undefined;

    const interval = window.setInterval(() => {
      const track = trackRef.current;
      const firstCard = track?.firstElementChild;
      if (!track || !firstCard) return;

      const gap = Number.parseFloat(window.getComputedStyle(track).columnGap) || 0;
      const step = firstCard.getBoundingClientRect().width + gap;
      const maxScroll = track.scrollWidth - track.clientWidth;
      const nextPosition = track.scrollLeft + step >= maxScroll - 1 ? 0 : track.scrollLeft + step;
      track.scrollTo({ left: nextPosition, behavior: 'smooth' });
    }, 4000);

    return () => window.clearInterval(interval);
  }, [autoplayPaused, isHovered, isFocused, isTouching, playingVideo, reducedMotion]);

  const scrollByPage = (direction) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({
      left: direction * track.clientWidth,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <section
      className="home-video-section section-pad"
      aria-labelledby="home-video-title"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setIsFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsFocused(false);
      }}
    >
      <div className="site-container">
        <ApiStatus error={error} onRetry={retry} label="studio videos" />
        <div className="home-video-header">
          <Reveal>
            <SectionHeading
              eyebrow="Watch our work"
              title={<>Our <em>Videos</em></>}
              description="Take a closer look at the little moments we turn into keepsakes."
            />
          </Reveal>
          <div className="home-video-controls" aria-label="Video carousel controls">
            <button
              className="home-video-autoplay"
              type="button"
              onClick={() => setAutoplayPaused((paused) => !paused)}
              aria-label={autoplayPaused ? 'Resume automatic scrolling' : 'Pause automatic scrolling'}
              aria-pressed={autoplayPaused}
            >
              {autoplayPaused ? <Play size={17} aria-hidden="true" /> : <Pause size={17} aria-hidden="true" />}
            </button>
            <div className="home-video-navigation">
              <button
                type="button"
                onClick={() => scrollByPage(-1)}
                disabled={!canScrollPrevious}
                aria-label="Show previous videos"
              >
                <ChevronLeft size={21} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollByPage(1)}
                disabled={!canScrollNext}
                aria-label="Show next videos"
              >
                <ChevronRight size={21} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
        <div
          className="home-video-track"
          ref={trackRef}
          role="region"
          aria-label="Freeze Ur Memories YouTube videos"
          aria-roledescription="carousel"
          tabIndex={0}
          onTouchStart={() => setIsTouching(true)}
          onTouchEnd={() => setIsTouching(false)}
          onTouchCancel={() => setIsTouching(false)}
        >
          {videoIds.map((videoId, index) => (
            <div
              className="home-video-card"
              key={videoId}
              role="group"
              aria-roledescription="slide"
              aria-label={`Video ${index + 1} of ${videoIds.length}`}
            >
              <div className="home-video-frame">
                <button
                  className="home-video-poster"
                  type="button"
                  onClick={() => setPlayingVideo(videoId)}
                  aria-label={`Play YouTube video ${index + 1} in a larger player`}
                >
                  <img
                    src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="home-video-play-icon" aria-hidden="true">
                    <Play size={23} fill="currentColor" />
                  </span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
      <dialog
        className={`home-video-dialog${playingVideoIsPortrait ? ' is-portrait' : ''}`}
        ref={dialogRef}
        aria-label={playingVideo ? `Freeze Ur Memories video ${videoIds.indexOf(playingVideo) + 1}` : 'YouTube video player'}
        onClose={() => {
          if (playingVideo) setPlayingVideo(null);
        }}
        onCancel={() => setPlayingVideo(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setPlayingVideo(null);
        }}
      >
        {playingVideo && (
          <>
          <button
            className="home-video-close"
            type="button"
            onClick={() => setPlayingVideo(null)}
            aria-label="Close video player"
          >
            <X size={21} aria-hidden="true" />
          </button>
          <div className="home-video-player">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${playingVideo}?autoplay=1&rel=0`}
              title={`Freeze Ur Memories YouTube video ${videoIds.indexOf(playingVideo) + 1}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
          <a
            className="home-video-youtube-link"
            href={`https://www.youtube.com/watch?v=${playingVideo}`}
            target="_blank"
            rel="noreferrer"
          >
            Open on YouTube <ArrowUpRight size={15} aria-hidden="true" />
          </a>
          </>
        )}
      </dialog>
    </section>
  );
}
