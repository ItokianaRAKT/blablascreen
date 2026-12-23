import type { MuteSwitch } from "./mute";

const POLL_MS = 50;
/**
 * Volume (RMS, 0 to 1) above which a sample counts as speech. Kept low, because a missed word costs
 * a deaf reader more than a useless request. Raise it if a quiet room still sends chunks.
 */
const SPEECH_VOLUME = 0.008;
const MIN_SPEECH_MS = 200;
const PAUSE_MS = 300;

export interface Chunk {
  /** A complete audio file. */
  audio: Blob;
  /** On the clock of performance.now(). */
  startedAt: number;
  seconds: number;
  hasSpeech: boolean;
}

export interface RecorderOptions {
  /** A chunk ends at the first pause after `minMs`, and at `maxMs` at the latest. */
  minMs: number;
  maxMs: number;
  /** How long a chunk goes on after the next one has started. */
  overlapMs: number;
  onChunk: (chunk: Chunk) => void;
  /** The microphone was unplugged or taken away. */
  onLost: () => void;
}

interface Take {
  recorder: MediaRecorder;
  startedAt: number;
  speechMs: number;
}

export function isSpeech(samples: Float32Array): boolean {
  const energy = samples.reduce((sum, sample) => sum + sample * sample, 0);
  return Math.sqrt(energy / samples.length) > SPEECH_VOLUME;
}

/** Records until `signal` aborts, which also delivers the last chunk. */
export async function recordChunks(
  options: RecorderOptions,
  mute: MuteSwitch,
  signal: AbortSignal,
): Promise<void> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      channelCount: 1,
      sampleRate: 16_000,
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });
  const release = () => stream.getTracks().forEach((track) => track.stop());
  if (signal.aborted) return release();

  const context = new AudioContext();
  const analyser = context.createAnalyser();
  context.createMediaStreamSource(stream).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);

  const takes = new Set<Take>();
  function startTake(): Take {
    const recorder = new MediaRecorder(stream, { audioBitsPerSecond: 32_000 });
    const take = { recorder, startedAt: performance.now(), speechMs: 0 };
    recorder.ondataavailable = ({ data }) =>
      options.onChunk({
        audio: data,
        startedAt: take.startedAt,
        seconds: (performance.now() - take.startedAt) / 1000,
        hasSpeech: take.speechMs >= MIN_SPEECH_MS,
      });
    recorder.start();
    takes.add(take);
    return take;
  }
  function endTake(take: Take) {
    if (takes.delete(take) && take.recorder.state !== "inactive") take.recorder.stop();
  }

  let current = mute.isMuted ? undefined : startTake();
  let quietMs = 0;
  let last = performance.now();
  const timer = setInterval(() => {
    const now = performance.now();
    const elapsed = now - last;
    last = now;
    if (!current) return;
    analyser.getFloatTimeDomainData(samples);
    // A suspended context reads as silence, so its chunks count as speech rather than get lost.
    if (context.state !== "running") void context.resume();
    if (context.state !== "running" || isSpeech(samples)) {
      quietMs = 0;
      for (const take of takes) take.speechMs += elapsed;
    } else quietMs += elapsed;

    const age = now - current.startedAt;
    if (age >= options.maxMs || (age >= options.minMs && quietMs >= PAUSE_MS)) {
      const ending = current;
      current = startTake();
      if (options.overlapMs) setTimeout(() => endTake(ending), options.overlapMs);
      else endTake(ending);
    }
  }, POLL_MS);

  const track = stream.getAudioTracks()[0]!;
  track.enabled = !mute.isMuted;
  mute.addEventListener(
    "change",
    () => {
      if (mute.isMuted) {
        // Ends here, so that what was said before the reply is read before it.
        for (const take of takes) endTake(take);
        current = undefined;
      }
      track.enabled = !mute.isMuted;
      if (!mute.isMuted) current = startTake();
      quietMs = 0;
    },
    { signal },
  );
  track.addEventListener("ended", options.onLost);
  signal.addEventListener("abort", () => {
    clearInterval(timer);
    for (const take of takes) endTake(take);
    release();
    void context.close();
  });
}
