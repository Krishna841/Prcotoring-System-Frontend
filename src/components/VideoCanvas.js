import React from 'react';

export default function VideoCanvas({ videoRef, canvasRef }) {
  return (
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
  );
}


