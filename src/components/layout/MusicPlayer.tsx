"use client";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/hooks/useCart";
import styles from "./MusicPlayer.module.css";

export function MusicPlayer({ onOpen }: { onOpen?: () => void }) {
  const { song, music } = useCart();
  const audio = useRef<HTMLAudioElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(music.volume / 100);
  const [error, setError] = useState("");
  const gain = useRef<GainNode | null>(null);

  const needsGesture = useRef(false);

  useEffect(() => {
    const player = audio.current;
    // Al volver, incluso desde la caché de navegación, solo el botón puede reanudar.
    function suspend() {
      needsGesture.current = true;
      player?.pause();
    }
    function visibility() {
      if (document.hidden) suspend();
    }
    function guardPlayback() {
      if (needsGesture.current || document.hidden) suspend();
    }
    document.addEventListener("visibilitychange", visibility);
    document.addEventListener("freeze", suspend);
    window.addEventListener("pagehide", suspend);
    player?.addEventListener("play", guardPlayback);

    // El evento play no burbujea. Con captura también llega el de los controles nativos.
    function coordinate(event: Event) {
      const current = event.target;
      if (!(current instanceof HTMLMediaElement) || current.paused) return;
      document.querySelectorAll<HTMLMediaElement>("audio,video").forEach((player) => {
        if (player !== current && !player.paused) player.pause();
      });
    }
    // En móvil, cerrar antes del clic desplaza el enlace que se acaba de tocar.
    function outside(event: Event) {
      if (
        event.type === "focusin" &&
        event.target instanceof Element &&
        !event.target.matches(":focus-visible")
      )
        return;
      if (event.target instanceof Node && !container.current?.contains(event.target))
        setOpen(false);
    }
    document.addEventListener("play", coordinate, true);
    document.addEventListener("click", outside, true);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      document.removeEventListener("freeze", suspend);
      window.removeEventListener("pagehide", suspend);
      player?.removeEventListener("play", guardPlayback);
      player?.pause();
      document.removeEventListener("play", coordinate, true);
      document.removeEventListener("click", outside, true);
      document.removeEventListener("focusin", outside);
      if (gain.current) void (gain.current.context as AudioContext).close();
    };
  }, []);

  function adjustVolume(value: number) {
    const player = audio.current;
    if (!player) return;
    if (!gain.current) {
      player.volume = value;
      // Algunos navegadores móviles reservan el volumen nativo para los botones físicos.
      if (player.volume !== value && window.AudioContext) {
        const context = new AudioContext();
        gain.current = context.createGain();
        context
          .createMediaElementSource(player)
          .connect(gain.current)
          .connect(context.destination);
      }
    }
    if (gain.current) gain.current.gain.value = value;
    setVolume(value);
  }

  async function playOrPause() {
    const player = audio.current;
    if (!player) return;
    if (!player.paused) {
      player.pause();
      return;
    }
    if (!song || document.hidden) return;
    needsGesture.current = false;
    setError("");
    try {
      if (player.getAttribute("src") !== song || player.error) player.src = song;
      adjustVolume(volume);
      if (gain.current) void (gain.current.context as AudioContext).resume();
      await player.play();
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError"))
        setError("No se pudo reproducir. Vuelve a intentarlo.");
    }
  }

  return (
    <div
      ref={container}
      className={styles.music}
      data-playing={playing}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          event.stopPropagation();
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <audio
        ref={audio}
        preload="none"
        onPlaying={(event) => setPlaying(!event.currentTarget.paused)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      />
      <button
        ref={toggle}
        className={styles.toggle}
        type="button"
        aria-label={
          playing ? "Sintoniza la feria, reproduciendo" : "Sintoniza la feria, en pausa"
        }
        title="Sintoniza la feria"
        aria-controls="song-panel"
        aria-expanded={open}
        onClick={() => {
          if (!open) {
            onOpen?.();
            toggle.current?.focus({ preventScroll: true });
          }
          setOpen(!open);
        }}
      >
        <span className={styles.symbol} aria-hidden="true">
          {playing ? (
            <span className={styles.meter}>
              <i />
              <i />
              <i />
              <i />
            </span>
          ) : (
            <svg
              aria-hidden="true"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M9 4 21 2v14a4 3 0 1 1-2-2.6V7L10 8.5V18a4 3 0 1 1-2-2.6V5a1 1 0 0 1 1-1Z" />
            </svg>
          )}
        </span>
        <span className={styles.caption}>
          Sintoniza <span>la feria</span>
        </span>
      </button>
      <div id="song-panel" hidden={!open} className={styles.panel}>
        <div className={styles.heading}>
          <p>{music.title}</p>
          <button
            type="button"
            aria-label="Cerrar reproductor"
            onClick={() => {
              setOpen(false);
              toggle.current?.focus();
            }}
          >
            ×
          </button>
        </div>
        <button
          className={styles.play}
          disabled={!song && !playing}
          type="button"
          onClick={playOrPause}
        >
          <span aria-hidden="true">{playing ? "Ⅱ" : "▶"}</span>{" "}
          {playing ? "Pausar canción" : song ? "Reproducir canción" : "Música no disponible"}
        </button>
        <label>
          Volumen
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            aria-valuetext={Math.round(volume * 100) + " %"}
            onChange={(e) => adjustVolume(e.target.valueAsNumber)}
          />
        </label>
        {error && <p role="alert">{error}</p>}
      </div>
    </div>
  );
}
