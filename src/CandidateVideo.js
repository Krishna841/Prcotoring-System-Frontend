
import React, { useRef, useEffect, useState } from 'react';
import jsPDF from 'jspdf';
import * as blazeface from '@tensorflow-models/blazeface';
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import '@tensorflow/tfjs';

const CandidateVideo = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const [recording, setRecording] = useState(false);
  const [recordedChunks, setRecordedChunks] = useState([]);
  const [downloadUrl, setDownloadUrl] = useState(null);
  const [stream, setStream] = useState(null);
  const [faceModel, setFaceModel] = useState(null);
  const [objectModel, setObjectModel] = useState(null);


  // Load video stream
  useEffect(() => {
    const getVideo = async () => {
      try {
        const userStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        setStream(userStream);
        if (videoRef.current) {
          videoRef.current.srcObject = userStream;
        }
      } catch (err) {
        console.error('Error accessing webcam:', err);
      }
    };
    getVideo();
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
    // eslint-disable-next-line
  }, []);

  // Load BlazeFace and coco-ssd models
  useEffect(() => {
    const loadModels = async () => {
      const loadedFaceModel = await blazeface.load();
      setFaceModel(loadedFaceModel);
      const loadedObjectModel = await cocoSsd.load();
      setObjectModel(loadedObjectModel);
    };
    loadModels();
  }, []);


  // Event logging state
  const [eventLog, setEventLog] = useState([]);
  const [candidateName, setCandidateName] = useState('');
  const [interviewStart, setInterviewStart] = useState(null);
  // Store last session's log and duration for report
  const [lastEventLog, setLastEventLog] = useState([]);
  const [lastDuration, setLastDuration] = useState(0);
  // Backend integration state
  const [sessionId, setSessionId] = useState(null);
  // Count event types (for report only)
  const focusLostCount = lastEventLog.filter(e => e.type === 'focus').length;
  const absenceCount = lastEventLog.filter(e => e.type === 'absence').length;
  const suspiciousCount = lastEventLog.filter(e => e.type === 'suspicious').length;
  const deviceCount = lastEventLog.filter(e => e.type === 'device').length;
  // All suspicious events for integrity score
  const allSuspicious = focusLostCount + absenceCount + suspiciousCount + deviceCount;
  const interviewDuration = lastDuration;

  // Export as CSV
  const exportReportCSV = () => {
    let csv = 'Timestamp,Event Type,Message\n';
    eventLog.forEach(e => {
      csv += `"${e.timestamp}","${e.type}","${e.message}"\n`;
    });
    const integrityScore = 100 - (allSuspicious * 10);
    const mins = Math.floor(interviewDuration / 60);
    const secs = interviewDuration % 60;
    const summary = `"Candidate Name","${candidateName || 'N/A'}"\n"Interview Duration","${mins}m ${secs}s"\n"Focus Lost","${focusLostCount}"\n"Absence","${absenceCount}"\n"Suspicious (Multiple Faces)","${suspiciousCount}"\n"Device Events (e.g., Mobile)","${deviceCount}"\n"Final Integrity Score","${integrityScore < 0 ? 0 : integrityScore}"\n\n`;
    const blob = new Blob([summary + csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'proctoring_report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Export as PDF
  const exportReportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('Proctoring Report', 10, 15);
    doc.setFontSize(12);
    let y = 25;
    const integrityScore = 100 - (allSuspicious * 10);
    const mins = Math.floor(interviewDuration / 60);
    const secs = interviewDuration % 60;
    doc.text(`Candidate Name: ${candidateName || 'N/A'}`, 10, y);
    y += 8;
    doc.text(`Interview Duration: ${mins}m ${secs}s`, 10, y);
    y += 8;
    doc.text(`Focus Lost Events: ${focusLostCount}`, 10, y);
    y += 8;
    doc.text(`Absence Events: ${absenceCount}`, 10, y);
    y += 8;
    doc.text(`Suspicious Events (Multiple Faces): ${suspiciousCount}`, 10, y);
    y += 8;
    doc.text(`Device Events (e.g., Mobile): ${deviceCount}`, 10, y);
    y += 8;
    doc.text(`Final Integrity Score: ${integrityScore < 0 ? 0 : integrityScore}`, 10, y);
    y += 12;
    doc.text('Event Log:', 10, y);
    y += 8;
    eventLog.forEach(e => {
      if (y > 270) { doc.addPage(); y = 15; }
      doc.text(`[${e.timestamp}] ${e.type.toUpperCase()}: ${e.message}`, 10, y);
      y += 7;
    });
    doc.save('proctoring_report.pdf');
  };

  // Timers for focus/absence
  // (removed unused focusLostTimer and absenceTimer)
  const lastFaceCount = useRef(0);
  const lastFocusLost = useRef(false);
  const lastAbsence = useRef(false);


  // Only log events if recording is active
  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';
  const logEvent = React.useCallback(async (type, message) => {
    if (!recording) return;
    let timestamp = '0:00';
    if (interviewStart) {
      const elapsed = Math.floor((Date.now() - interviewStart) / 1000);
      const mins = Math.floor(elapsed / 60);
      const secs = elapsed % 60;
      timestamp = `${mins}:${secs.toString().padStart(2, '0')}`;
    }
    setEventLog(prev => [
      ...prev,
      { type, message, timestamp }
    ]);
    // Backend event logging re-enabled
    if (sessionId) {
      try {
        await fetch(`${API_URL}/sessions/${sessionId}/events`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ event_type: type, message, timestamp: new Date().toISOString() })
        });
      } catch (err) {
        console.error('Failed to log event to backend:', err);
      }
    }
  }, [recording, sessionId, API_URL, interviewStart]);


  // Helper: check if face is looking at screen (simple: face present, not turned away)
  const isFaceLooking = (prediction) => {
    // Even more permissive: lower threshold, remove box size, add debug log
    if (!prediction || !prediction.probability) return false;
    const prob = prediction.probability[0];
    // Debug: log probability to console
    console.log('Face probability:', prob);
    return prob > 0.5;
  };

  // Audio noise detection (logs event and alerts if loud noise >2s)
  // Audio noise detection (logs event and alerts if loud noise >2s)
  const noiseStartRef = useRef(null);
  const noiseLoggedRef = useRef(false);
  useEffect(() => {
    if (!recording || !stream) return;
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const source = audioContext.createMediaStreamSource(stream);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);
    noiseStartRef.current = null;
    noiseLoggedRef.current = false;
    const checkVolume = () => {
      if (!recording) return;
      const buffer = new Uint8Array(analyser.fftSize);
      analyser.getByteTimeDomainData(buffer);
      let sum = 0;
      for (let i = 0; i < buffer.length; i++) {
        const val = (buffer[i] - 128) / 128;
        sum += val * val;
      }
      const rms = Math.sqrt(sum / buffer.length);
      // Lowered threshold for more sensitivity
      if (rms > 0.05) {
        if (!noiseStartRef.current) noiseStartRef.current = Date.now();
        if (Date.now() - noiseStartRef.current > 2000 && !noiseLoggedRef.current) {
          logEvent('audio_noise', 'Loud audio/noise detected for >2s');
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
  }, [recording, stream, logEvent]);

  // Run face and object detection, and event logic
  useEffect(() => {
    let animationId;
    let focusLostStart = null;
    let absenceStart = null;
    let lastDeviceDetected = false;
    const detect = async () => {
      if (
        faceModel &&
        objectModel &&
        videoRef.current &&
        videoRef.current.readyState === 4 &&
        canvasRef.current
      ) {
        // Sync canvas size to video size
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Face detection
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

        // Object detection (devices)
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
          logEvent('device', 'Device detected (e.g., mobile, laptop, book)');
          alert('Suspicious activity detected: Device in frame!');
        }
        lastDeviceDetected = deviceDetected;

        // Focus lost: face present but not looking (simulate with low probability)
        if (predictions.length === 1 && !isFaceLooking(predictions[0])) {
          if (!focusLostStart) focusLostStart = Date.now();
          if (Date.now() - focusLostStart > 5000 && !lastFocusLost.current) {
            logEvent('focus', 'User looking away for >5s');
            alert('Suspicious activity detected: User looking away!');
            lastFocusLost.current = true;
          }
        } else {
          focusLostStart = null;
          lastFocusLost.current = false;
        }

        // Absence: no face for >10s
        if (predictions.length === 0) {
          if (!absenceStart) absenceStart = Date.now();
          if (Date.now() - absenceStart > 10000 && !lastAbsence.current) {
            logEvent('absence', 'No face detected for >10s');
            alert('Suspicious activity detected: No face detected!');
            lastAbsence.current = true;
          }
        } else {
          absenceStart = null;
          lastAbsence.current = false;
        }

        // Multiple faces detection with debounce and cooldown
        const now = Date.now();
        if (!window.multipleFacesStart) window.multipleFacesStart = null;
        if (!window.multipleFacesCooldown) window.multipleFacesCooldown = 0;
        if (predictions.length > 1) {
          if (!window.multipleFacesStart) window.multipleFacesStart = now;
          // Only log if detected for >1s and not in cooldown
          if (
            now - window.multipleFacesStart > 1000 &&
            now - window.multipleFacesCooldown > 5000 // 5s cooldown
          ) {
            logEvent('suspicious', 'Multiple faces detected');
            alert('Suspicious activity detected: Multiple faces!');
            window.multipleFacesCooldown = now;
          }
        } else {
          window.multipleFacesStart = null;
        }
        lastFaceCount.current = predictions.length;
      }
      animationId = requestAnimationFrame(detect);
    };
    if (faceModel && objectModel && videoRef.current) {
      animationId = requestAnimationFrame(detect);
    }
    return () => {
      if (animationId) cancelAnimationFrame(animationId);
    };
  }, [faceModel, objectModel, logEvent]);

  const startRecording = async () => {
    if (!stream) return;
    if (!candidateName.trim()) {
      alert('Please enter the candidate name before starting the recording.');
      return;
    }
    // Backend session creation re-enabled
    try {
      const res = await fetch(`${API_URL}/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidate_name: candidateName })
      });
      if (!res.ok) throw new Error('Failed to create session');
      const data = await res.json();
      setSessionId(data.id || data._id || data.session_id); // support various keys
    } catch (err) {
      alert('Failed to create session in backend.');
      return;
    }
    // Clear previous session's logs and duration
    setLastEventLog([]);
    setLastDuration(0);
    setEventLog([]); // Clear current logs
    setInterviewStart(Date.now());
    const options = { mimeType: 'video/webm; codecs=vp9' };
    const mediaRecorder = new window.MediaRecorder(stream, options);
    mediaRecorderRef.current = mediaRecorder;
    setRecordedChunks([]);
    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        setRecordedChunks(prev => [...prev, event.data]);
      }
    };
    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      setDownloadUrl(url);
    };
    mediaRecorder.start();
    setRecording(true);
    setDownloadUrl(null);
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      // Store the session's log and duration for report
      setLastEventLog(eventLog);
      if (interviewStart) {
        setLastDuration(Math.floor((Date.now() - interviewStart) / 1000));
      }
      setInterviewStart(null); // Reset timer
    }
  };

  return (
    <div style={{
      textAlign: 'center',
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      minHeight: '100vh',
      width: '100vw',
      maxWidth: '100vw',
      height: '100vh',
      background: 'linear-gradient(135deg, #e0f7fa 0%, #b2ebf2 100%)',
    }}>
      <h2 style={{ color: '#006064', letterSpacing: 1, fontWeight: 700, marginBottom: 24, fontSize: 32, textShadow: '0 2px 8px #b2ebf2' }}>Proctoring System</h2>
      <div style={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'center',
        marginBottom: 24,
        gap: 48,
        background: 'rgba(255,255,255,0.7)',
        borderRadius: 16,
        boxShadow: '0 4px 24px 0 rgba(0, 96, 100, 0.10)',
        padding: 32,
        maxWidth: 1100,
        width: '100%',
        boxSizing: 'border-box',
      }}>
        <div style={{
          position: 'relative',
          width: 'min(720px, 60vw)',
          height: 'min(500px, 45vw)',
          maxHeight: '500px',
          background: 'linear-gradient(135deg, #4dd0e1 0%, #00bcd4 100%)',
          border: '4px solid #00acc1',
          borderRadius: '16px',
          boxShadow: '0 4px 24px 0 rgba(0, 188, 212, 0.10)',
          overflow: 'hidden',
          flexShrink: 0,
        }}>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            width={720}
            height={500}
            style={{
              borderRadius: '16px',
              width: '100%',
              height: '100%',
              maxHeight: '500px',
              display: 'block',
              boxShadow: '0 2px 16px 0 rgba(0, 172, 193, 0.10)',
              objectFit: 'cover',
              background: '#000',
            }}
          />
          <canvas
            ref={canvasRef}
            width={720}
            height={500}
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              pointerEvents: 'none',
              width: '100%',
              height: '100%',
              maxHeight: '500px',
              borderRadius: '16px',
            }}
          />
        </div>
        <div style={{
          minWidth: 240,
          maxWidth: 320,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          justifyContent: 'flex-start',
          height: '100%',
          background: 'linear-gradient(135deg, #e1f5fe 0%, #b3e5fc 100%)',
          borderRadius: 16,
          boxShadow: '0 2px 12px 0 rgba(33, 150, 243, 0.10)',
          padding: 24,
          boxSizing: 'border-box',
        }}>
          <label htmlFor="candidateName" style={{ fontWeight: 'bold', marginBottom: 8, color: '#01579b', fontSize: 18, letterSpacing: 0.5 }}>Candidate Name:</label>
          <input
            id="candidateName"
            type="text"
            value={candidateName}
            onChange={e => setCandidateName(e.target.value)}
            style={{
              padding: '10px',
              fontSize: '1.1em',
              borderRadius: 8,
              border: '2px solid #4dd0e1',
              width: 200,
              marginBottom: 28,
              background: '#e0f7fa',
              color: '#006064',
              fontWeight: 500,
              outline: 'none',
              boxShadow: '0 1px 4px 0 rgba(0, 188, 212, 0.08)',
              transition: 'border 0.2s',
            }}
            placeholder="Enter name"
            disabled={recording}
          />
          <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 12, width: '100%' }}>
            {!recording ? (
              <button onClick={startRecording} style={{
                width: 200,
                padding: '12px 0',
                fontSize: '1.1em',
                fontWeight: 700,
                background: 'linear-gradient(90deg, #00bcd4 0%, #4dd0e1 100%)',
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                cursor: 'pointer',
                marginBottom: 2,
                boxShadow: '0 2px 8px 0 rgba(0, 188, 212, 0.10)',
                letterSpacing: 0.5,
                transition: 'background 0.2s',
              }}>Start Recording</button>
            ) : (
              <button onClick={stopRecording} style={{
                width: 200,
                padding: '12px 0',
                fontSize: '1.1em',
                fontWeight: 700,
                background: 'linear-gradient(90deg, #d32f2f 0%, #ff8a65 100%)',
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                cursor: 'pointer',
                marginBottom: 2,
                boxShadow: '0 2px 8px 0 rgba(211, 47, 47, 0.10)',
                letterSpacing: 0.5,
                transition: 'background 0.2s',
              }}>Stop Recording</button>
            )}
            {downloadUrl && (
              <a href={downloadUrl} download="candidate_video.webm" style={{
                width: 200,
                textAlign: 'center',
                display: 'inline-block',
                padding: '10px 0',
                background: 'linear-gradient(90deg, #388e3c 0%, #81c784 100%)',
                color: '#fff',
                borderRadius: 8,
                textDecoration: 'none',
                fontWeight: 600,
                fontSize: '1.1em',
                marginTop: 2,
                boxShadow: '0 2px 8px 0 rgba(56, 142, 60, 0.10)',
                letterSpacing: 0.5,
                transition: 'background 0.2s',
              }}>
                Download Video
              </a>
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 24, width: '100%' }}>
            <button
              onClick={exportReportCSV}
              disabled={!downloadUrl}
              style={{
                width: 200,
                padding: '10px 0',
                background: !downloadUrl ? '#b2dfdb' : 'linear-gradient(90deg, #009688 0%, #4db6ac 100%)',
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                fontWeight: 600,
                fontSize: '1em',
                cursor: !downloadUrl ? 'not-allowed' : 'pointer',
                boxShadow: '0 1px 4px 0 rgba(0, 150, 136, 0.10)',
                marginBottom: 2,
                letterSpacing: 0.5,
                transition: 'background 0.2s',
                opacity: !downloadUrl ? 0.6 : 1,
              }}
            >Export CSV</button>
            <button
              onClick={exportReportPDF}
              disabled={!downloadUrl}
              style={{
                width: 200,
                padding: '10px 0',
                background: !downloadUrl ? '#80cbc4' : 'linear-gradient(90deg, #00bfae 0%, #1de9b6 100%)',
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                fontWeight: 600,
                fontSize: '1em',
                cursor: !downloadUrl ? 'not-allowed' : 'pointer',
                boxShadow: '0 1px 4px 0 rgba(0, 191, 174, 0.10)',
                marginBottom: 2,
                letterSpacing: 0.5,
                transition: 'background 0.2s',
                opacity: !downloadUrl ? 0.6 : 1,
              }}
            >Export PDF</button>
          </div>
        </div>
      </div>
      {/* Removed duplicate candidate name and moved export buttons to the side panel */}
    </div>
  );
};

export default CandidateVideo;
