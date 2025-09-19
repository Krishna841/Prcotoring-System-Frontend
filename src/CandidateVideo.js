
import React, { useRef, useEffect, useState } from 'react';
import { createSession, logSessionEvent, uploadSessionReport } from './api/sessions';
import { exportReportCSV as exportCSV, exportReportPDF as exportPDF } from './utils/reportExport';
import useUserMedia from './hooks/useUserMedia';
import useMediaRecorder from './hooks/useMediaRecorder';
import useAudioNoise from './hooks/useAudioNoise';
import useProctorDetections from './hooks/useProctorDetections';
import VideoCanvas from './components/VideoCanvas';
import ControlPanel from './components/ControlPanel';

const CandidateVideo = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [recording, setRecording] = useState(false);
  // local recordedChunks state removed; rely on recorder.recordedChunks
  const [downloadUrl, setDownloadUrl] = useState(null);
  const { stream } = useUserMedia({ video: true, audio: true });
  const recorder = useMediaRecorder(stream, { mimeType: 'video/webm; codecs=vp9' });


  // Attach stream to video element
  useEffect(() => {
    if (videoRef.current && stream) {
      // eslint-disable-next-line no-param-reassign
      videoRef.current.srcObject = stream;
    }
  }, [stream]);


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
  const interviewDuration = lastDuration;

  // Export helpers
  const exportReportCSV = () => {
    exportCSV({
      candidateName,
      eventLog,
      duration: interviewDuration,
      counts: { focusLostCount, absenceCount, suspiciousCount, deviceCount }
    });
  };

  const exportReportPDF = () => {
    exportPDF({
      candidateName,
      eventLog,
      duration: interviewDuration,
      counts: { focusLostCount, absenceCount, suspiciousCount, deviceCount }
    });
  };

  // Detections and audio hooks
  useProctorDetections(videoRef, canvasRef, recording, (t, m) => logEvent(t, m));
  useAudioNoise(stream, recording, (t, m) => logEvent(t, m));


  // Only log events if recording is active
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
    if (sessionId) {
      try {
        await logSessionEvent(sessionId, { event_type: type, message, timestamp: new Date().toISOString() });
      } catch (err) {
        console.error('Failed to log event to backend:', err);
      }
    }
  }, [recording, sessionId, interviewStart]);


  // remove inline detection/audio logic (moved to hooks)

  const startRecording = async () => {
    if (!stream) return;
    if (!candidateName.trim()) {
      alert('Please enter the candidate name before starting the recording.');
      return;
    }
    try {
      const newSessionId = await createSession(candidateName);
      setSessionId(newSessionId);
    } catch (err) {
      alert('Failed to create session in backend.');
      return;
    }
    // Clear previous session's logs and duration
    setLastEventLog([]);
    setLastDuration(0);
    setEventLog([]); // Clear current logs
    setInterviewStart(Date.now());
    // start media recorder via hook
    // mirror hook state into local state used by UI
    recorder.start();
    setRecording(true);
    setDownloadUrl(null);
  };

  const stopRecording = async () => {
    recorder.stop();
    setRecording(false);
    // Store the session's log and duration for report
    setLastEventLog(eventLog);
    let durationSeconds = 0;
    if (interviewStart) {
      durationSeconds = Math.floor((Date.now() - interviewStart) / 1000);
      setLastDuration(durationSeconds);
    }
    setInterviewStart(null);

    // Upload report to backend
    if (sessionId) {
      const focusLostCountNow = eventLog.filter(e => e.type === 'focus').length;
      const absenceCountNow = eventLog.filter(e => e.type === 'absence').length;
      const suspiciousCountNow = eventLog.filter(e => e.type === 'suspicious').length;
      const deviceCountNow = eventLog.filter(e => e.type === 'device').length;
      const integrityScore = Math.max(0, 100 - (focusLostCountNow + absenceCountNow + suspiciousCountNow + deviceCountNow) * 10);
      const report = {
        candidate_name: candidateName || 'N/A',
        duration_seconds: durationSeconds,
        counts: {
          focusLost: focusLostCountNow,
          absence: absenceCountNow,
          suspicious: suspiciousCountNow,
          device: deviceCountNow,
        },
        integrity_score: integrityScore,
        events: eventLog,
      };
      try {
        await uploadSessionReport(sessionId, report);
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error('Failed to upload session report:', err);
      }
    }
  };

  // derive download URL when chunks update
  useEffect(() => {
    if (!recorder.recordedChunks || recorder.recordedChunks.length === 0) return;
    const blob = new Blob(recorder.recordedChunks, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);
    setDownloadUrl(url);
    // cleanup previous URLs not tracked here for simplicity
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recorder.recordedChunks]);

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
        <VideoCanvas videoRef={videoRef} canvasRef={canvasRef} />
        <ControlPanel
          candidateName={candidateName}
          setCandidateName={setCandidateName}
          recording={recording}
          onStart={startRecording}
          onStop={stopRecording}
          downloadUrl={downloadUrl}
          onExportCSV={exportReportCSV}
          onExportPDF={exportReportPDF}
        />
      </div>
      {/* Removed duplicate candidate name and moved export buttons to the side panel */}
    </div>
  );
};

export default CandidateVideo;
