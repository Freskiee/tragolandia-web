"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import type { Reel } from "@/types/menu";
import styles from "./Reels.module.css";

export function VideoPlayer({ clip }: { clip: Reel }) {
  const player = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const path = "/media/" + clip.id;
  async function play() {
    const video = player.current;
    if (!video) return;
    setFailed(false);
    video.src = clip.path ?? path + ".mp4";
    setStarted(true);
    try {
      await video.play();
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setStarted(false);
      setFailed(true);
    }
  }
  return (
    <div id={"video-" + clip.id} className={styles.frame} tabIndex={-1}>
      <video
        ref={player}
        playsInline
        controls
        preload="none"
        hidden={!started}
        aria-label={clip.title}
        onError={() => {
          setStarted(false);
          setFailed(true);
        }}
        onPlaying={() => player.current?.focus({ preventScroll: true })}
      />
      {!started && (
        <button type="button" onClick={play} aria-label={"Reproducir video: " + clip.title}>
          {!clip.path || clip.poster ? (
            <Image
              unoptimized={clip.poster?.startsWith('/media/files/')} src={clip.poster ?? path + ".webp"}
              fill
              alt=""
              sizes="(min-width: 800px) 340px, 76vw"
            />
          ) : (
            <video muted playsInline preload="none" src={clip.path} />
          )}
          <span className={styles.play} aria-hidden="true">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor">
              <path d="M7 3 22 12 7 21Z" />
            </svg>
          </span>
          {failed && (
            <span className={styles.error} role="alert">
              No se pudo cargar. Reintentar
            </span>
          )}
        </button>
      )}
    </div>
  );
}
