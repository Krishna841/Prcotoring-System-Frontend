import React from 'react';

export default function ControlPanel({
  candidateName,
  setCandidateName,
  recording,
  onStart,
  onStop,
  downloadUrl,
  onExportCSV,
  onExportPDF,
}) {
  return (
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
          <button onClick={onStart} style={{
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
          <button onClick={onStop} style={{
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
          onClick={onExportCSV}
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
          onClick={onExportPDF}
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
  );
}


