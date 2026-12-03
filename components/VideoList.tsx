"use client";

import { useState } from "react";
import { embedUrl, videos, watchUrl, type VideoItem } from "@/lib/videos";

// Плеер: открывается по нажатию на карточку и встраивается прямо в ленту.
function Player({ video, onClose }: { video: VideoItem; onClose: () => void }) {
  return (
    <div className="video-player" role="dialog" aria-modal="true" aria-label={video.title}>
      <div className="video-frame">
        <iframe
          src={embedUrl(video.id)}
          title={video.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
      <div className="video-under">
        <div>
          <p className="video-under-t">{video.title}</p>
          <p className="video-under-a">{video.author}</p>
        </div>
        <button type="button" className="video-close" onClick={onClose}>
          Закрыть
        </button>
      </div>
    </div>
  );
}

export default function VideoList() {
  const [current, setCurrent] = useState<VideoItem | null>(null);

  return (
    <div className="video-wrap">
      {current && <Player video={current} onClose={() => setCurrent(null)} />}

      <ul className="video-list">
        {videos.map((v, i) => (
          <li key={v.id} className="video-item">
            <button
              type="button"
              className="video-card"
              onClick={() => setCurrent(v)}
              aria-label={`Смотреть: ${v.title}`}
            >
              <span className="video-thumb">
                {/* Обложка — обычный img: локальные файлы не нуждаются в оптимизаторе Next. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={v.cover} alt="" loading={i === 0 ? "eager" : "lazy"} width={1280} height={720} />
                <span className="video-play" aria-hidden>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M8 5.5v13l11-6.5z" />
                  </svg>
                </span>
                <span className="video-num" aria-hidden>
                  {i + 1}
                </span>
              </span>
              <span className="video-meta">
                <span className="video-title">{v.title}</span>
                <span className="video-about">{v.about}</span>
                <span className="video-author">
                  {v.author}
                  {v.ownCover && <span className="video-tag">обложка Money Wise</span>}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <p className="video-note">
        Видео открываются с YouTube. Если плеер не запускается,{" "}
        <a href={watchUrl(videos[0].id)} target="_blank" rel="noreferrer noopener">
          смотрите на YouTube
        </a>
        .
      </p>
    </div>
  );
}
