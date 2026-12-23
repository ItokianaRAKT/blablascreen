import { recordChunks, type MuteSwitch, type RecorderOptions } from "@blablascreen/ai-core";

/** Records the microphone until `signal` aborts. */
export async function recordMicrophone(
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
  recordChunks(stream, options, mute, signal);
  // Added last, so that the recorder delivers its last chunk first.
  signal.addEventListener("abort", release);
}
