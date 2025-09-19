import { useEffect, useRef, useState } from 'react';

export default function useMediaRecorder(stream, options = { mimeType: 'video/webm; codecs=vp9' }) {
  const mediaRecorderRef = useRef(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedChunks, setRecordedChunks] = useState([]);

  useEffect(() => {
    setRecordedChunks([]);
  }, [stream]);

  const start = () => {
    if (!stream || isRecording) return;
    const mediaRecorder = new window.MediaRecorder(stream, options);
    mediaRecorderRef.current = mediaRecorder;
    setRecordedChunks([]);
    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        setRecordedChunks(prev => [...prev, event.data]);
      }
    };
    mediaRecorder.start();
    setIsRecording(true);
  };

  const stop = () => {
    if (!mediaRecorderRef.current) return;
    mediaRecorderRef.current.stop();
    setIsRecording(false);
  };

  return { mediaRecorderRef, isRecording, recordedChunks, start, stop };
}


