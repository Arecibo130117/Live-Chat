import React, { useEffect, useRef } from 'react';
import './WaveBackground.css';

function WaveBackground({ pulse }) {
  const canvasRef = useRef(null);
  const animationFrameRef = useRef(null);
  const timeRef = useRef(0);
  const pulseAmplitudeRef = useRef(1);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = window.innerWidth + 'px';
      canvas.style.height = window.innerHeight + 'px';
      ctx.scale(dpr, dpr);
    };
    
    resize();
    window.addEventListener('resize', resize);

    // 심장박동 효과
    if (pulse) {
      pulseAmplitudeRef.current = 1.6;
    }
    
    const waveSpeed = 0.5;
    
    const drawWave = (yOffset, baseAmplitude, frequency, speed, color, opacity, phase, layerIndex) => {
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;
      const time = timeRef.current;
      const pulseMultiplier = pulseAmplitudeRef.current;
      
      // 세밀한 선들로 파동 그리기 (더 많은 선으로 그물 효과)
      const numLines = 30;
      for (let lineIdx = 0; lineIdx < numLines; lineIdx++) {
        ctx.beginPath();
        const lineOpacity = opacity * (0.2 + (lineIdx / numLines) * 0.8);
        ctx.strokeStyle = `rgba(${color}, ${lineOpacity})`;
        ctx.lineWidth = 1;
        ctx.lineCap = 'round';
        
        const lineOffset = (lineIdx - numLines / 2) * 3;
        let firstPoint = true;
        
        for (let i = 0; i < width; i += 1) {
          // 더 큰 곡선을 만들기 위해 amplitude 증가
          const wave1 = Math.sin((i * frequency + time * speed + phase) * Math.PI / 180) * baseAmplitude * pulseMultiplier;
          const wave2 = Math.sin((i * frequency * 2.3 + time * speed * 1.7 + phase * 1.3) * Math.PI / 180) * baseAmplitude * 0.5 * pulseMultiplier;
          const wave3 = Math.cos((i * frequency * 0.7 + time * speed * 0.9 + phase * 0.8) * Math.PI / 180) * baseAmplitude * 0.4 * pulseMultiplier;
          const wave4 = Math.sin((i * frequency * 1.5 + time * speed * 1.2 + phase * 0.6) * Math.PI / 180) * baseAmplitude * 0.3 * pulseMultiplier;
          
          const finalY = yOffset + wave1 + wave2 + wave3 + wave4 + lineOffset;
          
          if (firstPoint) {
            ctx.moveTo(i, finalY);
            firstPoint = false;
          } else {
            ctx.lineTo(i, finalY);
          }
        }
        
        ctx.stroke();
      }
    };

    // 그물 패턴 그리기
    const drawMesh = (time, width, height) => {
      ctx.strokeStyle = 'rgba(100, 150, 255, 0.08)';
      ctx.lineWidth = 0.5;
      
      // 수평선들 (파동에 따라 변형)
      const meshSpacing = 40;
      for (let y = 0; y < height; y += meshSpacing) {
        ctx.beginPath();
        let firstPoint = true;
        for (let x = 0; x < width; x += 5) {
          const wave = Math.sin((x * 0.01 + time * 0.3) * Math.PI / 180) * 15;
          const finalY = y + wave;
          if (firstPoint) {
            ctx.moveTo(x, finalY);
            firstPoint = false;
          } else {
            ctx.lineTo(x, finalY);
          }
        }
        ctx.stroke();
      }
      
      // 수직선들 (약간의 변형)
      for (let x = 0; x < width; x += meshSpacing * 1.5) {
        ctx.beginPath();
        let firstPoint = true;
        for (let y = 0; y < height; y += 5) {
          const wave = Math.cos((y * 0.01 + time * 0.2) * Math.PI / 180) * 10;
          const finalX = x + wave;
          if (firstPoint) {
            ctx.moveTo(finalX, y);
            firstPoint = false;
          } else {
            ctx.lineTo(finalX, y);
          }
        }
        ctx.stroke();
      }
    };

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
      
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;
      const time = timeRef.current;
      
      // 배경
      const bgGradient = ctx.createLinearGradient(0, 0, 0, height);
      bgGradient.addColorStop(0, 'rgba(10, 14, 39, 0.2)');
      bgGradient.addColorStop(1, 'rgba(10, 14, 39, 0.9)');
      ctx.fillStyle = bgGradient;
      ctx.fillRect(0, 0, width, height);
      
      // 그물 패턴 먼저 그리기 (배경)
      drawMesh(time, width, height);
      
      // 심장박동 효과 감소 (느리게 돌아오기)
      if (pulseAmplitudeRef.current > 1) {
        pulseAmplitudeRef.current = Math.max(1, pulseAmplitudeRef.current * 0.95);
      }
      
      // 첫 번째 레이어 - 가장 밝은 청록색 (더 큰 곡선)
      for (let layer = 0; layer < 4; layer++) {
        drawWave(
          height * 0.45 + layer * 70 - 105,
          60 - layer * 10,  // amplitude 증가
          0.015,
          waveSpeed * (1 + layer * 0.08),
          '0, 200, 255',
          0.5 - layer * 0.08,
          layer * 50,
          layer
        );
      }
      
      // 두 번째 레이어 - 파란색 (더 큰 곡선)
      for (let layer = 0; layer < 4; layer++) {
        drawWave(
          height * 0.55 + layer * 65 - 98,
          50 - layer * 8,  // amplitude 증가
          0.013,
          waveSpeed * (0.85 + layer * 0.1),
          '100, 150, 255',
          0.45 - layer * 0.07,
          layer * 65 + 30,
          layer + 4
        );
      }
      
      // 세 번째 레이어 - 보라색 톤 (더 큰 곡선)
      for (let layer = 0; layer < 3; layer++) {
        drawWave(
          height * 0.65 + layer * 80 - 80,
          45 - layer * 7,  // amplitude 증가
          0.011,
          waveSpeed * (0.75 + layer * 0.12),
          '150, 100, 255',
          0.4 - layer * 0.08,
          layer * 85 + 60,
          layer + 8
        );
      }
      
      timeRef.current += 1;
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resize);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [pulse]);

  // pulse가 변경될 때 진동폭 증가
  useEffect(() => {
    if (pulse) {
      pulseAmplitudeRef.current = 1.6;
    }
  }, [pulse]);

  return <canvas ref={canvasRef} className="wave-background-canvas" />;
}

export default WaveBackground;
