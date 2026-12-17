import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Music2, Play, Pause, Volume2, ChevronDown } from "lucide-react";
const stations = [
  {
    name: "Pop Latino & Éxitos en Español (Cadena Dial)",
    url: "https://playerservices.streamtheworld.com/api/livestream-redirect/CADENADIAL.mp3",
    note: "Cadena Dial · Pop latino",
  },
  {
    name: "Rock Nacional & Clásicos (Aspen 102.3)",
    url: "https://playerservices.streamtheworld.com/api/livestream-redirect/ASPEN.mp3",
    note: "Aspen · Rock y clásicos",
  },
  {
    name: "Románticos & Melódicos (Radio Disney Latino)",
    url: "https://playerservices.streamtheworld.com/api/livestream-redirect/DISNEY_ARG.mp3",
    note: "Radio Disney Latino · Románticos",
  },
  {
    name: "Cumbia, Cuarteto & Fiesta (Radio Popular)",
    url: "https://playerservices.streamtheworld.com/api/livestream-redirect/RADIOPOPULAR.mp3",
    note: "Radio Popular · Cumbia y cuarteto",
  },
  {
    name: "Instrumental & Café Relajado",
    url: "https://ice5.somafm.com/groovesalad-128-mp3",
    note: "SomaFM · Chill y acústico",
  },
];
export function Radio() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [volume, setVolume] = useState(0.35);
  const [error, setError] = useState("");
  const audio = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        audio.current?.pause();
        if (audio.current) audio.current.currentTime = 0;
        setPlaying(false);
        setExpanded(false);
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);
  const station = stations[index] ?? stations[0]!;
  async function toggle() {
    setError("");
    if (!audio.current) return;
    if (playing) {
      audio.current.pause();
      setPlaying(false);
      return;
    }
    if (!station.url) {
      setError("Esta estación no tiene un enlace disponible. Probá otra emisora.");
      return;
    }
    try {
      audio.current.volume = volume;
      await audio.current.play();
      setPlaying(true);
    } catch {
      setError("La emisora no está disponible. Probá otra estación.");
      setPlaying(false);
    }
  }
  return (
    <div className="radio">
      <span className="radio-symbol">
        <Music2 size={18} />
      </span>
      <div className="radio-description">
        <small>UN POQUITO DE MÚSICA</small>
        <button onClick={() => setExpanded(!expanded)}>
          {station.name}
          <ChevronDown size={13} />
        </button>
      </div>
      <span className={`equalizer ${playing ? "is-playing" : ""}`} aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      <button
        className="radio-play"
        aria-label={playing ? "Pausar radio" : "Reproducir radio"}
        onClick={toggle}
      >
        {playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
      </button>
      <button
        className="icon-button radio-volume"
        aria-label="Opciones de radio"
        onClick={() => setExpanded(!expanded)}
      >
        <Volume2 size={17} />
      </button>
      <audio
        ref={audio}
        src={station.url || undefined}
        preload="none"
        onError={() => {
          setPlaying(false);
          setError("La emisora no está disponible. Probá otra estación.");
        }}
      />
      {expanded && (
        <div className="radio-panel">
          <label>
            Tu compañía musical
            <select
              aria-label="Estación de radio"
              value={index}
              onChange={(e) => {
                audio.current?.pause();
                setPlaying(false);
                setIndex(Number(e.target.value));
                setError("");
              }}
            >
              {stations.map((s, i) => (
                <option key={s.name} value={i}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <small>{station.note}</small>
          <label>
            Volumen
            <input
              aria-label="Volumen de radio"
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) => {
                const v = Number(e.target.value);
                setVolume(v);
                if (audio.current) audio.current.volume = v;
              }}
            />
          </label>
        </div>
      )}
      {error && (
        <div className="radio-error" role="status" onClick={() => setError("")}>
          {error}
        </div>
      )}
    </div>
  );
}
