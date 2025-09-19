import { useEffect, useState } from 'react';

export default function useUserMedia(constraints = { video: true, audio: true }) {
  const [stream, setStream] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isActive = true;
    const getStream = async () => {
      try {
        const userStream = await navigator.mediaDevices.getUserMedia(constraints);
        if (!isActive) return;
        setStream(userStream);
      } catch (err) {
        if (!isActive) return;
        setError(err);
        // eslint-disable-next-line no-console
        console.error('Error accessing user media:', err);
      }
    };
    getStream();
    return () => {
      isActive = false;
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { stream, error };
}


