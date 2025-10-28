// Centralized API client for session-related endpoints

function normalizeBaseUrl(raw) {
  const fallback = 'https://proctoring-backend-production.up.railway.app';
  let base = (raw || fallback).toString().trim();
  if (!/^https?:\/\//i.test(base)) {
    base = `https://${base}`;
  }
  if (base.endsWith('/')) base = base.slice(0, -1);
  return base;
}

const API_URL = normalizeBaseUrl(process.env.REACT_APP_API_URL);

export async function createSession(candidateName) {
  try {
    const response = await fetch(`${API_URL}/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ candidate_name: candidateName })
    });
    if (!response.ok) {
      throw new Error('Failed to create session');
    }
    const data = await response.json();
    return data.id || data._id || data.session_id;
  } catch (error) {
    console.error('Session creation failed:', error);
    return null; // Allow frontend to proceed without backend
  }
}

export async function logSessionEvent(sessionId, event) {
  // event: { event_type, message, timestamp }
  const response = await fetch(`${API_URL}/sessions/${sessionId}/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(event)
  });
  return response.ok;
}

export async function uploadSessionReport(sessionId, report) {
  // report is JSON; backend endpoint: POST /sessions/{session_id}/report/upload
  const response = await fetch(`${API_URL}/sessions/${sessionId}/report/upload`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(report)
  });
  if (!response.ok) {
    throw new Error('Failed to upload session report');
  }
  return response.json().catch(() => ({}));
}

export { API_URL };


