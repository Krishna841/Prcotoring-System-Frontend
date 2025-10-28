# Proctoring System — Frontend

**Live Demo:** [Netlify Link](https://proctoringsystemfrontend.netlify.app/)

## 🎯 Project Title

Focus & Object Detection in Video Interviews — **Frontend**

## 📌 Overview

This is the frontend of a video proctoring system built for monitoring online interviews. It provides the interviewer with a live video feed of the candidate, performs real-time focus & object detection in-browser, records the session, and logs suspicious events.

---

## ✨ Features

* Live candidate video preview
* Video recording using MediaRecorder API
* Real-time **focus detection**:

  * Looking away > 5s
  * No face detected > 10s
  * Multiple faces detected
* Real-time **object detection** (phones, books/notes, extra devices)
* Event timeline with timestamps
* Clean and simple UI for interviewers

---

## 🛠 Tech Stack

* **React** (frontend framework)
* **TensorFlow\.js** (object detection)
* **OpenCV.js** (optional low-level CV ops)
* **TailwindCSS** (styling)

---

## 🚀 Setup

1. Clone the repo:

```bash
git clone https://github.com/<your-username>/proctoring-frontend.git
cd proctoring-frontend
```

2. Install dependencies:

```bash
npm install
```

3. Run development server:

```bash
npm run dev   # Vite
# or
npm start     # CRA
```

4. Open in browser:

```
http://localhost:5173   # Vite
http://localhost:3000   # CRA
```


## 📝 Detection Flow

1. Capture webcam feed using `getUserMedia`.
2. Run **face detection** (MediaPipe) each frame.
3. Approximate gaze → flag if looking away > 5s.
4. Flag absence if no face > 10s.
5. Run **object detection** (TF.js COCO-SSD or YOLO tiny) periodically for phones/books/devices.
6. Log all suspicious events with timestamps.
7. Record video with `MediaRecorder`.

---

## 📊 Sample Report Fields

* Candidate Name
* Session ID
* Start & End Time
* Focus Lost Count
* Absence Count
* Multiple Faces Count
* Phones / Notes / Devices Detected
* Final Integrity Score

