import { useEffect, useRef } from 'react';

export default function useAudioNoise(stream, enabled, onEvent) {
  const noiseStartRef = useRef(null);
  const noiseLoggedRef = useRef(false);

  useEffect(() => {
    if (!enabled || !stream) return undefined;
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const source = audioContext.createMediaStreamSource(stream);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);
    noiseStartRef.current = null;
    noiseLoggedRef.current = false;
    const checkVolume = () => {
      if (!enabled) return;
      const buffer = new Uint8Array(analyser.fftSize);
      analyser.getByteTimeDomainData(buffer);
      let sum = 0;
      for (let i = 0; i < buffer.length; i++) {
        const val = (buffer[i] - 128) / 128;
        sum += val * val;
      }
      const rms = Math.sqrt(sum / buffer.length);
      if (rms > 0.05) {
        if (!noiseStartRef.current) noiseStartRef.current = Date.now();
        if (Date.now() - noiseStartRef.current > 2000 && !noiseLoggedRef.current) {
          onEvent && onEvent('audio_noise', 'Loud audio/noise detected for >2s');
          // eslint-disable-next-line no-alert
          alert('Suspicious activity detected: Loud audio/noise!');
          noiseLoggedRef.current = true;
        }
      } else {
        noiseStartRef.current = null;
        noiseLoggedRef.current = false;
      }
      requestAnimationFrame(checkVolume);
    };
    requestAnimationFrame(checkVolume);
    return () => {
      audioContext.close();
    };
  }, [enabled, stream, onEvent]);
}


