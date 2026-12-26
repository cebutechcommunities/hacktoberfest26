"use client";

import jsQR from "jsqr";
import { useEffect, useRef, useState } from "react";

/** Shows the camera and reports the first QR code it reads. */
export function Scanner({ onRead }: { onRead: (text: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const report = useRef(onRead);
  const [problem, setProblem] = useState("");
  useEffect(() => {
    report.current = onRead;
  });

  useEffect(() => {
    let stream: MediaStream | undefined;
    let timer = 0;
    let stopped = false;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    const look = () => {
      const screen = video.current;
      if (stopped || !screen) return;
      if (screen.videoWidth) {
        const scale = Math.min(1, 640 / Math.max(screen.videoWidth, screen.videoHeight));
        canvas.width = Math.round(screen.videoWidth * scale);
        canvas.height = Math.round(screen.videoHeight * scale);
        context.drawImage(screen, 0, 0, canvas.width, canvas.height);
        const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
        const found = jsQR(data, width, height, { inversionAttempts: "dontInvert" });
        if (found?.data) {
          stopped = true;
          return report.current(found.data);
        }
      }
      timer = window.setTimeout(look, 120);
    };
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (stopped || !video.current) return stream.getTracks().forEach((track) => track.stop());
        video.current.srcObject = stream;
        await video.current.play();
        look();
      } catch {
        if (!stopped) setProblem("The camera didn’t open. Allow it in your browser’s settings, or find the name on the list.");
      }
    })();
    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  if (problem)
    return (
      <p className="tell hot" role="alert">
        {problem}
      </p>
    );
  return (
    <div className="camera">
      <video ref={video} muted playsInline aria-label="Camera" />
    </div>
  );
}
