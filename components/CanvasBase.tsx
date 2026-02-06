"use client";

import { useRef, useEffect, useCallback } from "react";

interface CanvasBaseProps {
  onDraw: (ctx: CanvasRenderingContext2D, width: number, height: number, time: number) => void;
  onInit?: (ctx: CanvasRenderingContext2D, width: number, height: number) => void;
  onMouseMove?: (x: number, y: number) => void;
  onMouseDown?: (x: number, y: number) => void;
  onWheel?: (deltaY: number) => void;
  backgroundColor?: string;
  className?: string;
}

export default function CanvasBase({
  onDraw,
  onInit,
  onMouseMove,
  onMouseDown,
  onWheel,
  backgroundColor = "#0a0a0a",
  className = "",
}: CanvasBaseProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);
  const initializedRef = useRef(false);

  const resize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.scale(dpr, dpr);
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    resize();
    window.addEventListener("resize", resize);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (!initializedRef.current && onInit) {
      const rect = canvas.getBoundingClientRect();
      onInit(ctx, rect.width, rect.height);
      initializedRef.current = true;
    }

    const loop = (time: number) => {
      const rect = canvas.getBoundingClientRect();
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, rect.width, rect.height);
      onDraw(ctx, rect.width, rect.height, time);
      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [onDraw, onInit, backgroundColor, resize]);

  return (
    <canvas
      ref={canvasRef}
      className={`w-full h-full ${className}`}
      style={{ display: "block" }}
      onMouseMove={(e) => {
        if (onMouseMove) {
          const rect = canvasRef.current?.getBoundingClientRect();
          if (rect) onMouseMove(e.clientX - rect.left, e.clientY - rect.top);
        }
      }}
      onMouseDown={(e) => {
        if (onMouseDown) {
          const rect = canvasRef.current?.getBoundingClientRect();
          if (rect) onMouseDown(e.clientX - rect.left, e.clientY - rect.top);
        }
      }}
      onWheel={(e) => {
        if (onWheel) onWheel(e.deltaY);
      }}
    />
  );
}
