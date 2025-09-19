import { useEffect, useRef, useState } from 'react';
import * as blazeface from '@tensorflow-models/blazeface';
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import '@tensorflow/tfjs';

export default function useProctorDetections(videoRef, canvasRef, enabled, onEvent) {
  const [modelsReady, setModelsReady] = useState(false);
  const lastFocusLost = useRef(false);
  const lastAbsence = useRef(false);
  const faceModelRef = useRef(null);
  const objectModelRef = useRef(null);

  const isFaceLooking = (prediction) => {
    if (!prediction || !prediction.probability) return false;
    const prob = prediction.probability[0];
    // eslint-disable-next-line no-console
    console.log('Face probability:', prob);
    return prob > 0.5;
  };

  useEffect(() => {
    let isActive = true;
    const loadModels = async () => {
      const face = await blazeface.load();
      const object = await cocoSsd.load();
      if (!isActive) return;
      faceModelRef.current = face;
      objectModelRef.current = object;
      setModelsReady(true);
    };
    loadModels();
    return () => { isActive = false; };
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    let animationId;
    let focusLostStart = null;
    let absenceStart = null;
    let lastDeviceDetected = false;
    const detect = async () => {
      const faceModel = faceModelRef.current;
      const objectModel = objectModelRef.current;
      if (
        faceModel &&
        objectModel &&
        videoRef.current &&
        videoRef.current.readyState === 4 &&
        canvasRef.current
      ) {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const predictions = await faceModel.estimateFaces(video, false);
        if (predictions.length > 0) {
          predictions.forEach(pred => {
            const [x, y, w, h] = [
              pred.topLeft[0],
              pred.topLeft[1],
              pred.bottomRight[0] - pred.topLeft[0],
              pred.bottomRight[1] - pred.topLeft[1],
            ];
            ctx.strokeStyle = 'lime';
            ctx.lineWidth = 2;
            ctx.strokeRect(x, y, w, h);
          });
        }

        const objects = await objectModel.detect(video);
        let deviceDetected = false;
        objects.forEach(obj => {
          if (['cell phone', 'laptop', 'remote', 'mouse', 'keyboard', 'book'].includes(obj.class)) {
            deviceDetected = true;
            ctx.strokeStyle = 'red';
            ctx.lineWidth = 2;
            ctx.strokeRect(obj.bbox[0], obj.bbox[1], obj.bbox[2], obj.bbox[3]);
            ctx.font = '16px Arial';
            ctx.fillStyle = 'red';
            ctx.fillText(obj.class, obj.bbox[0], obj.bbox[1] - 5);
          }
        });
        if (deviceDetected && !lastDeviceDetected) {
          onEvent && onEvent('device', 'Device detected (e.g., mobile, laptop, book)');
          // eslint-disable-next-line no-alert
          alert('Suspicious activity detected: Device in frame!');
        }
        lastDeviceDetected = deviceDetected;

        if (predictions.length === 1 && !isFaceLooking(predictions[0])) {
          if (!focusLostStart) focusLostStart = Date.now();
          if (Date.now() - focusLostStart > 5000 && !lastFocusLost.current) {
            onEvent && onEvent('focus', 'User looking away for >5s');
            // eslint-disable-next-line no-alert
            alert('Suspicious activity detected: User looking away!');
            lastFocusLost.current = true;
          }
        } else {
          focusLostStart = null;
          lastFocusLost.current = false;
        }

        if (predictions.length === 0) {
          if (!absenceStart) absenceStart = Date.now();
          if (Date.now() - absenceStart > 10000 && !lastAbsence.current) {
            onEvent && onEvent('absence', 'No face detected for >10s');
            // eslint-disable-next-line no-alert
            alert('Suspicious activity detected: No face detected!');
            lastAbsence.current = true;
          }
        } else {
          absenceStart = null;
          lastAbsence.current = false;
        }

        const now = Date.now();
        if (!window.multipleFacesStart) window.multipleFacesStart = null;
        if (!window.multipleFacesCooldown) window.multipleFacesCooldown = 0;
        if (predictions.length > 1) {
          if (!window.multipleFacesStart) window.multipleFacesStart = now;
          if (
            now - window.multipleFacesStart > 1000 &&
            now - window.multipleFacesCooldown > 5000
          ) {
            onEvent && onEvent('suspicious', 'Multiple faces detected');
            // eslint-disable-next-line no-alert
            alert('Suspicious activity detected: Multiple faces!');
            window.multipleFacesCooldown = now;
          }
        } else {
          window.multipleFacesStart = null;
        }
      }
      animationId = requestAnimationFrame(detect);
    };
    animationId = requestAnimationFrame(detect);
    return () => { if (animationId) cancelAnimationFrame(animationId); };
  }, [enabled, videoRef, canvasRef, onEvent]);

  return { modelsReady };
}


