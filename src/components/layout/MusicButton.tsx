"use client";
/**
 * The music dock: bottom-left, on the same edge as the social rail. The circle plays and
 * pauses; beside it, a pill opens with skip, mute and a volume slider.
 *   Desktop: the pill opens on hover or keyboard focus.
 *   Touch: the first tap plays and opens the pill; it tucks away after a few seconds so it
 *   never sits over the page; tap to bring it back, tap again to pause.
 * Starts by itself when the site loads (Clint 2026-12-11). Browsers hold sound back until the
 * visitor has interacted, so if the first try is blocked it starts on the first click, tap
 * or key anywhere (outside the dock, which has its own button). Pausing holds for the rest
 * of the visit (sessionStorage); the next visit starts the music again. Data Saver: no
 * autoplay. Play, pause and skip are faded, never cut. Volume is remembered; the music
 * carries on across pages (the dock lives in the layout). Files: public/music/*.mp3 (128k, loudness matched; sources in assets/music).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { asset } from "@/lib/base";

const TRACKS = [
  { src: asset("/music/lofi-chill-vibe.mp3"), title: "Lofi Chill Vibe" },
  { src: asset("/music/lofi-hip-hop-chill.mp3"), title: "Lofi Hip-Hop Chill" },
];
const KEY = "ksana:music";
const VOL_KEY = "ksana:music-volume";
const TUCK_MS = 3500;

const store = (k: string, v: string, s: Storage | undefined = globalThis.localStorage) => {
  try {
    s?.setItem(k, v);
  } catch {}
};
const read = (k: string, s: Storage | undefined = globalThis.localStorage) => {
  try {
    return s?.getItem(k) ?? null;
  } catch {
    return null;
  }
};
const session = () => (typeof window === "undefined" ? undefined : window.sessionStorage);

export function MusicButton() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const track = useRef(0);
  const fade = useRef(0);
  const tuck = useRef(0);
  const dock = useRef<HTMLDivElement>(null);
  const vol = useRef(0.5);
  const mute = useRef(false);
  const [on, setOn] = useState(false);
  const [open, setOpen] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [muted, setMuted] = useState(false);
  const [title, setTitle] = useState(TRACKS[0].title);
  // Phones: the dock moves into the header (beside the bag) so it never covers a link or a
  // button on the page; the audio stays in this component, so nothing restarts.
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)"); // below lg the page margin is too narrow for a floating dock
    const place = () => setSlot(mq.matches ? document.getElementById("nav-music") : null);
    place();
    mq.addEventListener("change", place);
    return () => mq.removeEventListener("change", place);
  }, []);

  const touch = () => typeof window !== "undefined" && !window.matchMedia("(hover: hover)").matches;
  const level = () => (mute.current ? 0 : vol.current);

  const ramp = useCallback((to: number, ms: number, done?: () => void) => {
    const a = audio.current;
    if (!a) return;
    cancelAnimationFrame(fade.current);
    const from = a.volume;
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      a.volume = Math.min(1, Math.max(0, from + (to - from) * (1 - Math.pow(1 - k, 3)))); // ease out, kept in range
      if (k < 1) fade.current = requestAnimationFrame(step);
      else done?.();
    };
    fade.current = requestAnimationFrame(step);
  }, []);

  const ensure = () => {
    if (audio.current) return audio.current;
    const a = new Audio(TRACKS[track.current].src);
    a.preload = "none";
    a.volume = 0;
    a.addEventListener("ended", () => load(track.current + 1, true));
    audio.current = a;
    return a;
  };

  /** Switch to a track (wrapping) and, if asked, play it with a fade in. */
  const load = (i: number, autoplay: boolean) => {
    const a = ensure();
    track.current = (i + TRACKS.length) % TRACKS.length;
    a.src = TRACKS[track.current].src;
    setTitle(TRACKS[track.current].title);
    if (autoplay) {
      a.volume = 0;
      a.play()
        .then(() => ramp(level(), 900))
        .catch(() => setOn(false));
    }
  };

  const play = async () => {
    const a = ensure();
    try {
      await a.play();
      ramp(level(), 1200);
      setOn(true);
      store(KEY, "on", session());
      return true;
    } catch {
      setOn(false); // blocked until the visitor interacts: the dock stays ready
      return false;
    }
  };

  const pause = () => {
    setOn(false);
    store(KEY, "off", session());
    ramp(0, 800, () => audio.current?.pause());
  };

  const skip = () => {
    if (!on) {
      load(track.current + 1, false);
      void play();
    } else ramp(0, 400, () => load(track.current + 1, true));
    keepOpen();
  };

  const setLevel = (v: number) => {
    vol.current = v;
    setVolume(v);
    store(VOL_KEY, String(v));
    if (v > 0 && mute.current) {
      mute.current = false;
      setMuted(false);
    }
    if (audio.current && on) {
      cancelAnimationFrame(fade.current);
      audio.current.volume = v;
    }
    keepOpen();
  };

  const toggleMute = () => {
    const next = !mute.current;
    mute.current = next;
    setMuted(next);
    if (audio.current && on) ramp(next ? 0 : vol.current, 400);
    keepOpen();
  };

  // Touch: the pill stays open while it is being used, then tucks away.
  const keepOpen = () => {
    if (!touch()) return;
    setOpen(true);
    window.clearTimeout(tuck.current);
    tuck.current = window.setTimeout(() => setOpen(false), TUCK_MS);
  };

  const onCircle = () => {
    if (!touch()) return on ? pause() : play();
    if (!on) {
      void play();
      keepOpen();
    } else if (!open) keepOpen();
    else {
      pause();
      setOpen(false);
    }
  };

  // Restore the volume and start the music, unless the visitor paused it earlier in this
  // visit or is on Data Saver. If the browser blocks sound, the first interaction starts it.
  useEffect(() => {
    const saved = parseFloat(read(VOL_KEY) ?? "");
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    const wanted = read(KEY, session()) !== "off" && !saveData;
    const EVENTS = ["pointerup", "touchend", "keydown"] as const;
    const disarm = () => EVENTS.forEach((ev) => document.removeEventListener(ev, onFirst, true));
    function onFirst(e: Event) {
      if (dock.current?.contains(e.target as Node)) return disarm(); // the dock's own button decides
      if (e instanceof KeyboardEvent && (e.key === "Escape" || e.metaKey || e.ctrlKey || e.altKey)) return;
      disarm();
      if (read(KEY, session()) !== "off") void play();
    }
    const t = window.setTimeout(async () => {
      if (!Number.isNaN(saved)) {
        vol.current = Math.min(1, Math.max(0, saved));
        setVolume(vol.current);
      }
      if (wanted && !(await play())) EVENTS.forEach((ev) => document.addEventListener(ev, onFirst, true));
    }, 0);
    // Touch: a tap anywhere else tucks the pill away.
    const away = (e: PointerEvent) => {
      if (dock.current && !dock.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => {
      window.clearTimeout(t);
      disarm();
      window.clearTimeout(tuck.current);
      document.removeEventListener("pointerdown", away);
      cancelAnimationFrame(fade.current);
      audio.current?.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pct = Math.round((muted ? 0 : volume) * 100);

  const ui = (
    <div ref={dock} data-inline={slot ? "" : undefined} className="music-dock" data-open={open || undefined} data-on={on || undefined} role="group" aria-label="Music">
      <button type="button" onClick={onCircle} aria-pressed={on} aria-label={on ? "Pause music" : "Play music"} title={on ? "Pause music" : "Play music"} className="music-btn">
        {/* Always the music note (Clint 2026-12-11); paused adds a slash. */}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 18V5.5l11-2V16" />
          <circle cx="6.5" cy="18" r="2.5" fill="currentColor" stroke="none" />
          <circle cx="17.5" cy="16" r="2.5" fill="currentColor" stroke="none" />
          {!on && <path className="music-btn__slash" d="M3.5 3.5l17 17" />}
        </svg>
      </button>

      <div className="music-more">
        <button type="button" onClick={skip} className="music-ctl" aria-label={`Next track (now ${title})`} title="Next track">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M5 6.2v11.6a.8.8 0 0 0 1.2.7l8.6-5.8a.8.8 0 0 0 0-1.4L6.2 5.5a.8.8 0 0 0-1.2.7z" />
            <rect x="16.6" y="5.5" width="2.4" height="13" rx="0.8" />
          </svg>
        </button>
        <button type="button" onClick={toggleMute} className="music-ctl" aria-pressed={muted} aria-label={muted ? "Unmute" : "Mute"} title={muted ? "Unmute" : "Mute"}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" stroke="none" />
            {muted || pct === 0 ? (
              <path d="M16 9.5l5 5m0-5l-5 5" />
            ) : (
              <>
                <path d="M15.5 9.2a4 4 0 0 1 0 5.6" />
                {pct > 50 && <path d="M18.2 6.8a7.5 7.5 0 0 1 0 10.4" />}
              </>
            )}
          </svg>
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={muted ? 0 : volume}
          onChange={(e) => setLevel(parseFloat(e.target.value))}
          className="music-vol"
          aria-label="Volume"
          aria-valuetext={`${pct}%`}
          style={{ "--v": `${pct}%` } as React.CSSProperties}
        />
      </div>
      <span className="sr-only" aria-live="polite">
        {on ? `Now playing: ${title}` : ""}
      </span>
    </div>
  );

  return slot ? createPortal(ui, slot) : ui;
}
