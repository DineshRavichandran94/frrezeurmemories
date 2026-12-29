import { Play } from 'lucide-react';
import Reveal from './Reveal.jsx';
import SectionHeading from './SectionHeading.jsx';
import { videos } from '../data/site.js';
import ApiStatus from './ApiStatus.jsx';
import useApiResource from '../hooks/useApiResource.js';

export default function VideoGallery() {
  const { data, error, retry } = useApiResource('/videos');
  const displayedVideos = Array.isArray(data) ? data : videos.map((video) => ({ ...video, videoId: video.id }));
  return (
    <section className="video-gallery section-pad">
      <div className="site-container">
        <Reveal>
          <SectionHeading eyebrow="Watch our work" title={<>Memories, in <em>motion.</em></>} description="Casting videos from the Freeze Ur Memories studio." />
        </Reveal>
        <ApiStatus error={error} onRetry={retry} label="studio videos" />
        <div className="video-grid">
          {displayedVideos.map((video, index) => (
            <Reveal className="video-card" delay={index * 0.05} key={video.id || video.videoId}>
              <a className="video-frame" href={`https://www.youtube.com/watch?v=${video.videoId || video.id}`} target="_blank" rel="noreferrer" aria-label={`Watch ${video.title} on YouTube`}>
                <img src={`https://i.ytimg.com/vi/${video.videoId || video.id}/hqdefault.jpg`} alt="" loading="lazy" decoding="async" />
                <span className="video-play"><Play size={22} fill="currentColor" aria-hidden="true" /></span>
                <span className="video-watch-label">Watch on YouTube</span>
              </a>
              <p>{video.title}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
