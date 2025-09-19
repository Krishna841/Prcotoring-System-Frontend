import jsPDF from 'jspdf';

export function exportReportCSV({ candidateName, eventLog, duration, counts }) {
  const { focusLostCount, absenceCount, suspiciousCount, deviceCount } = counts;
  const allSuspicious = focusLostCount + absenceCount + suspiciousCount + deviceCount;
  let csv = 'Timestamp,Event Type,Message\n';
  eventLog.forEach(e => {
    csv += `"${e.timestamp}","${e.type}","${e.message}"\n`;
  });
  const integrityScore = 100 - (allSuspicious * 10);
  const mins = Math.floor(duration / 60);
  const secs = duration % 60;
  const summary = `"Candidate Name","${candidateName || 'N/A'}"\n"Interview Duration","${mins}m ${secs}s"\n"Focus Lost","${focusLostCount}"\n"Absence","${absenceCount}"\n"Suspicious (Multiple Faces)","${suspiciousCount}"\n"Device Events (e.g., Mobile)","${deviceCount}"\n"Final Integrity Score","${integrityScore < 0 ? 0 : integrityScore}"\n\n`;
  const blob = new Blob([summary + csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'proctoring_report.csv';
  a.click();
  URL.revokeObjectURL(url);
}

export function exportReportPDF({ candidateName, eventLog, duration, counts }) {
  const { focusLostCount, absenceCount, suspiciousCount, deviceCount } = counts;
  const allSuspicious = focusLostCount + absenceCount + suspiciousCount + deviceCount;
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text('Proctoring Report', 10, 15);
  doc.setFontSize(12);
  let y = 25;
  const integrityScore = 100 - (allSuspicious * 10);
  const mins = Math.floor(duration / 60);
  const secs = duration % 60;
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
}


