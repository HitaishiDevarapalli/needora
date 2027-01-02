import { makePainter, type Crop, type Look, type Size } from './picturePaint';

const KINDS = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
/** The kind of video this browser can make. MP4 comes first, because every phone plays it. */
export const videoKind = () => (typeof MediaRecorder === 'undefined' || !('captureStream' in HTMLCanvasElement.prototype) ? '' : KINDS.find((kind) => MediaRecorder.isTypeSupported(kind)) || '');

/** Plays the chosen part once and records it with the crop, colours and words. Takes as long as the part itself. */
export async function recordVideo({ url, name, from, to, sound, picture, frame, crop, look, words, signal, onProgress }: {
  url: string; name: string; from: number; to: number; sound: boolean; picture: Size; frame: Size; crop: Crop; look: Look; words: HTMLCanvasElement | null; signal: AbortSignal; onProgress: (part: number) => void;
}): Promise<File> {
  const kind = videoKind();
  const canvas = document.createElement('canvas');
  canvas.width = frame.width;
  canvas.height = frame.height;
  const painter = kind && makePainter(canvas, [0.016, 0.122, 0.118]);
  if (!painter) throw new Error('This browser can’t edit videos. Please use the latest Chrome.');
  const video = document.createElement('video');
  // Sound can only start from a press, so this has to come before anything is waited for.
  const speaker = sound ? new AudioContext() : null;
  void speaker?.resume();
  try {
    video.playsInline = true;
    video.preload = 'auto';
    video.muted = !sound;
    video.src = url;
    await new Promise<void>((done, failed) => { video.onloadeddata = () => done(); video.onerror = () => failed(new Error('This video can’t be opened. Try another one.')); });
    if (from > 0.02) await new Promise<void>((done) => { video.onseeked = () => done(); video.currentTime = from; });
    if (words) painter.words(words);
    const draw = () => { painter.picture(video); painter.paint(picture, frame, crop, look); };
    draw();
    const stream = canvas.captureStream(30);
    if (speaker) {
      // Recorded, not played aloud.
      const out = speaker.createMediaStreamDestination();
      speaker.createMediaElementSource(video).connect(out);
      out.stream.getAudioTracks().forEach((track) => stream.addTrack(track));
    }
    const recorder = new MediaRecorder(stream, { mimeType: kind, videoBitsPerSecond: 5_000_000, audioBitsPerSecond: 128_000 });
    const parts: Blob[] = [];
    recorder.ondataavailable = (event) => { if (event.data.size) parts.push(event.data); };
    const finished = new Promise<void>((done) => { recorder.onstop = () => done(); });
    recorder.start(1000);
    try {
      await video.play();
      await new Promise<void>((done, failed) => {
        let frameId = 0, moved = performance.now(), last = -1;
        const stop = (problem?: Error) => { cancelAnimationFrame(frameId); if (problem) failed(problem); else done(); };
        const step = () => {
          if (signal.aborted) return stop(new DOMException('Stopped', 'AbortError'));
          if (video.currentTime !== last) { last = video.currentTime; moved = performance.now(); draw(); onProgress(Math.min(1, (last - from) / (to - from))); }
          if (video.ended || video.currentTime >= to) return stop();
          if (video.paused) void video.play().catch(() => undefined);
          if (performance.now() - moved > 12000) return stop(new Error('The video stopped. Keep this page open while it is being made, and try again.'));
          frameId = requestAnimationFrame(step);
        };
        step();
      });
    } finally {
      video.pause();
      if (recorder.state !== 'inactive') recorder.stop();
      await finished;
      stream.getTracks().forEach((track) => track.stop());
    }
    const type = kind.split(';')[0];
    return new File(parts, name.replace(/\.[^.]+$/, '') + (type === 'video/mp4' ? '.mp4' : '.webm'), { type });
  } finally {
    painter.end();
    video.removeAttribute('src');
    video.load();
    void speaker?.close();
  }
}
