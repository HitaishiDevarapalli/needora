'use client';

import { useEffect, useRef, useState } from 'react';

/** Whether the picture on screen is one flat colour, as when a video fades in from white. */
function isBlank(video: HTMLVideoElement) {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 24;
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  if (!pen) return false;
  pen.drawImage(video, 0, 0, 16, 24);
  const { data } = pen.getImageData(0, 0, 16, 24);
  const lights = Array.from({ length: data.length / 4 }, (_, at) => (data[at * 4] + data[at * 4 + 1] + data[at * 4 + 2]) / 3).sort((a, b) => a - b);
  // A logo or a few specks on white still count as empty.
  return lights[Math.floor(lights.length * 0.92)] - lights[Math.floor(lights.length * 0.08)] < 14;
}
const PLACES = [0.1, 1, 2, 3];

const moments = new Map<string, number>();
/** Where in the video its still picture was taken, so that playing can go on from there. */
export const coverMoment = (src: string) => moments.get(src) || 0;

/** The first real picture of a video, or nothing when every one is empty or can't be read. */
function pictureOf(src: string) {
  return new Promise<string>((done) => {
    const video = document.createElement('video');
    let tried = 0;
    const finish = (picture: string) => {
      clearTimeout(limit);
      video.onseeked = video.onerror = video.onloadedmetadata = null;
      video.removeAttribute('src');
      video.load();
      done(picture);
    };
    const limit = setTimeout(() => finish(''), 15000);
    const seek = () => {
      if (tried >= PLACES.length) return finish('');
      const place = tried ? ((Number.isFinite(video.duration) ? video.duration : 4) * PLACES[tried]) / 4 : Math.min(PLACES[0], video.duration / 2);
      tried += 1;
      if (!Number.isFinite(place)) return finish('');
      video.currentTime = place;
    };
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.onloadedmetadata = seek;
    video.onerror = () => finish('');
    video.onseeked = () => {
      try {
        if (isBlank(video)) return seek();
        const canvas = document.createElement('canvas');
        const part = Math.min(1, 540 / video.videoWidth);
        canvas.width = Math.round(video.videoWidth * part);
        canvas.height = Math.round(video.videoHeight * part);
        canvas.getContext('2d')!.drawImage(video, 0, 0, canvas.width, canvas.height);
        moments.set(src, video.currentTime);
        finish(canvas.toDataURL('image/jpeg', 0.82));
      } catch { finish(''); }
    };
    video.src = src;
  });
}
// One look at each video is enough, however many cards show it.
const pictures = new Map<string, Promise<string>>();

/** A still picture for a reel without a cover. Nothing is drawn while there is none, so give it something to lie on. */
export default function ClipCover({ src }: { src: string }) {
  const [picture, setPicture] = useState('');
  useEffect(() => {
    let live = true;
    if (!pictures.has(src)) pictures.set(src, pictureOf(src));
    void pictures.get(src)!.then((found) => { if (live) setPicture(found); });
    return () => { live = false; };
  }, [src]);
  return picture ? <img src={picture} alt="" draggable={false} /> : null;
}
