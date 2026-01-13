import React, { useEffect, useRef } from 'react';
import './WaveBackground3D.css';

const WaveBackground3D = ({ onPulse }) => {
  const canvasRef = useRef(null);
  const animationFrameRef = useRef(null);
  const timeRef = useRef(0);
  const pulseIntensityRef = useRef(0);
  const pulsePhaseRef = useRef(0); // 0: idle, 1: rising, 2: falling
  const speedMultiplierRef = useRef(1); // 파동 속도 배수
  const speedPhaseRef = useRef(0); // 0: idle, 1: speeding up, 2: slowing down

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let animationId;
    let waveLayers = [];

    // 파동 레이어 생성 함수
    const createWaveLayers = () => [
      {
        amplitude: 60,
        frequency: 0.002,
        speed: 0.15,
        yOffset: canvas.height * 0.7,
        colorStart: { r: 0, g: 247, b: 165 }, // 초록/시안 시작
        colorEnd: { r: 8, g: 230, b: 255 }, // 초록/시안 끝
        a: 0.6,
        glowIntensity: 1.5,
        zOffset: 0
      },
      {
        amplitude: 75,
        frequency: 0.0015,
        speed: 0.12,
        yOffset: canvas.height * 0.75,
        colorStart: { r: 8, g: 255, b: 247 }, // 파란색 시작
        colorEnd: { r: 2, g: 75, b: 245 }, // 파란색 끝
        a: 0.5,
        glowIntensity: 1.8,
        zOffset: 30
      },
      {
        amplitude: 50,
        frequency: 0.0025,
        speed: 0.18,
        yOffset: canvas.height * 0.65,
        colorStart: { r: 107, g: 3, b: 252 }, // 보라색 시작
        colorEnd: { r: 96, g: 2, b: 150 }, // 보라색 끝
        a: 0.4,
        glowIntensity: 1.3,
        zOffset: -20
      }
    ];

    // 캔버스 크기 설정 및 파동 레이어 업데이트
    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      // 화면 크기 변경 시 파동 레이어 재생성
      waveLayers = createWaveLayers();
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // 펄스 트리거 함수
    const triggerPulse = () => {
      pulsePhaseRef.current = 1; // rising phase
      pulseIntensityRef.current = 0;
      speedPhaseRef.current = 1; // 속도 증가 phase
      speedMultiplierRef.current = 1;
    };

    // onPulse ref가 있으면 외부에서 호출 가능하도록 설정
    if (onPulse) {
      onPulse.current = triggerPulse;
    }

    // 파동 그리기 함수
    const drawWave = (wave, time) => {
      // 펄스 효과 계산 (심장박동 효과) - 먼저 계산
      let pulseMultiplier = 1;
      let whiteGlowIntensity = 0;
      
      if (pulsePhaseRef.current === 1) {
        // 빠르게 올라가는 단계 (0.3초)
        pulseIntensityRef.current = Math.min(1, pulseIntensityRef.current + 0.05);
        if (pulseIntensityRef.current >= 1) {
          pulsePhaseRef.current = 2; // falling phase로 전환
        }
        pulseMultiplier = 1 + pulseIntensityRef.current * 0.8; // 최대 1.8배 (0.5 → 0.8)
        whiteGlowIntensity = pulseIntensityRef.current;
      } else if (pulsePhaseRef.current === 2) {
        // 느리게 가라앉는 단계 (2초)
        pulseIntensityRef.current = Math.max(0, pulseIntensityRef.current - 0.008);
        if (pulseIntensityRef.current <= 0) {
          pulsePhaseRef.current = 0; // idle로 전환
        }
        pulseMultiplier = 1 + pulseIntensityRef.current * 0.8;
        whiteGlowIntensity = pulseIntensityRef.current;
      }

      // 속도 배수 계산 (파동 움직임 속도 증가)
      if (speedPhaseRef.current === 1) {
        // 0.05초 이내 가속 (최대 1.005배속)
        speedMultiplierRef.current = Math.min(1.005, speedMultiplierRef.current + 0.00167);
        if (speedMultiplierRef.current >= 1.005) {
          speedPhaseRef.current = 2; // 바로 감속 phase로 전환
        }
      } else if (speedPhaseRef.current === 2) {
        // 2초 이내 감속 (1.005배에서 1배로 복귀)
        speedMultiplierRef.current = Math.max(1, speedMultiplierRef.current - 0.000042);
        if (speedMultiplierRef.current <= 1) {
          speedPhaseRef.current = 0; // idle로 전환
        }
      }

      const points = [];
      const segments = 200;

      // 속도 배수 적용
      const currentSpeed = wave.speed * speedMultiplierRef.current;

      // 파동 점 계산 (3D 효과를 위한 z-depth 적용)
      for (let i = 0; i <= segments; i++) {
        const x = (i / segments) * canvas.width;
        const normalizedX = x * wave.frequency;
        
        // 기본 파동 (sin) - 시간에 따라 이동 (펄스 효과 적용)
        const baseWave = Math.sin(normalizedX + time * currentSpeed) * wave.amplitude * pulseMultiplier;
        
        // 3D 효과를 위한 추가 파동 (cos, 여러 주기) - 각각 다른 속도로 이동 (변화폭 증가)
        const wave2 = Math.cos(normalizedX * 2 + time * currentSpeed * 1.8) * (wave.amplitude * 0.4 * pulseMultiplier);
        const wave3 = Math.sin(normalizedX * 0.5 + time * currentSpeed * 1.2) * (wave.amplitude * 0.3 * pulseMultiplier);
        
        // 추가 파동 레이어 (더 역동적인 움직임)
        const wave4 = Math.cos(normalizedX * 3 - time * currentSpeed * 0.8) * (wave.amplitude * 0.25 * pulseMultiplier);
        
        // z-depth에 따른 y 좌표 조정 (시간에 따라 변하는 깊이)
        const zFactor = Math.sin(normalizedX * 1.5 + time * currentSpeed * 0.6) * 0.3 + 0.7;
        const depthOffset = wave.zOffset * zFactor;
        
        // yOffset도 약간 움직이게 (상하 움직임) - 변화폭 증가
        const verticalMotion = Math.sin(time * currentSpeed * 0.3) * 15;
        
        const y = wave.yOffset + baseWave + wave2 + wave3 + wave4 + depthOffset + verticalMotion;
        
        points.push({ x, y });
      }

      // 글로우 효과 (빛이 나는 듯한 효과)
      const avgR = Math.floor((wave.colorStart.r + wave.colorEnd.r) / 2);
      const avgG = Math.floor((wave.colorStart.g + wave.colorEnd.g) / 2);
      const avgB = Math.floor((wave.colorStart.b + wave.colorEnd.b) / 2);
      
      // 기본 색상 글로우와 흰색 펄스 글로우 결합
      const baseGlow = 80 * wave.glowIntensity; // 50 → 80
      const whiteGlow = whiteGlowIntensity * 120; // 흰색 글로우 강도 (80 → 120)
      ctx.shadowBlur = baseGlow + whiteGlow;
      
      // 흰색 펄스가 있을 때 색상을 밝게 혼합
      if (whiteGlowIntensity > 0) {
        const mixRatio = whiteGlowIntensity * 0.7;
        const mixedR = Math.floor(avgR * (1 - mixRatio) + 255 * mixRatio);
        const mixedG = Math.floor(avgG * (1 - mixRatio) + 255 * mixRatio);
        const mixedB = Math.floor(avgB * (1 - mixRatio) + 255 * mixRatio);
        ctx.shadowColor = `rgba(${mixedR}, ${mixedG}, ${mixedB}, ${wave.a * (0.8 + whiteGlowIntensity * 0.2)})`;
      } else {
        ctx.shadowColor = `rgba(${avgR}, ${avgG}, ${avgB}, ${wave.a * 0.8})`;
      }

      // 그라데이션 생성 (x축 방향: 왼쪽에서 오른쪽으로)
      const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
      gradient.addColorStop(0, `rgba(${wave.colorStart.r}, ${wave.colorStart.g}, ${wave.colorStart.b}, 0)`);
      gradient.addColorStop(0.3, `rgba(${wave.colorStart.r}, ${wave.colorStart.g}, ${wave.colorStart.b}, ${wave.a * 0.6})`);
      gradient.addColorStop(0.5, `rgba(${Math.floor((wave.colorStart.r + wave.colorEnd.r) / 2)}, ${Math.floor((wave.colorStart.g + wave.colorEnd.g) / 2)}, ${Math.floor((wave.colorStart.b + wave.colorEnd.b) / 2)}, ${wave.a})`);
      gradient.addColorStop(0.7, `rgba(${wave.colorEnd.r}, ${wave.colorEnd.g}, ${wave.colorEnd.b}, ${wave.a * 0.6})`);
      gradient.addColorStop(1, `rgba(${wave.colorEnd.r}, ${wave.colorEnd.g}, ${wave.colorEnd.b}, 0)`);

      // 파동 그리기
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      
      for (let i = 1; i < points.length; i++) {
        const point = points[i];
        const prevPoint = points[i - 1];
        
        // 부드러운 곡선을 위한 제어점 계산
        const cp1x = prevPoint.x + (point.x - prevPoint.x) / 2;
        const cp1y = prevPoint.y;
        const cp2x = cp1x;
        const cp2y = point.y;
        
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, point.x, point.y);
      }

      // 파동 아래 부분 닫기
      ctx.lineTo(canvas.width, canvas.height);
      ctx.lineTo(0, canvas.height);
      ctx.closePath();

      ctx.fillStyle = gradient;
      ctx.fill();

      // 파동 윤곽선 그리기 (더 밝은 선)
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      
      for (let i = 1; i < points.length; i++) {
        const point = points[i];
        const prevPoint = points[i - 1];
        
        const cp1x = prevPoint.x + (point.x - prevPoint.x) / 2;
        const cp1y = prevPoint.y;
        const cp2x = cp1x;
        const cp2y = point.y;
        
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, point.x, point.y);
      }

      // 윤곽선 그라데이션 (x축 방향)
      const strokeGradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
      strokeGradient.addColorStop(0, `rgba(${wave.colorStart.r}, ${wave.colorStart.g}, ${wave.colorStart.b}, ${wave.a * 0.8})`);
      strokeGradient.addColorStop(0.5, `rgba(${Math.floor((wave.colorStart.r + wave.colorEnd.r) / 2)}, ${Math.floor((wave.colorStart.g + wave.colorEnd.g) / 2)}, ${Math.floor((wave.colorStart.b + wave.colorEnd.b) / 2)}, ${wave.a * 0.8})`);
      strokeGradient.addColorStop(1, `rgba(${wave.colorEnd.r}, ${wave.colorEnd.g}, ${wave.colorEnd.b}, ${wave.a * 0.8})`);
      
      ctx.strokeStyle = strokeGradient;
      ctx.lineWidth = 2;
      const strokeWhiteGlow = whiteGlowIntensity * 90; // 60 → 90
      ctx.shadowBlur = 60 * wave.glowIntensity + strokeWhiteGlow; // 40 → 60
      if (whiteGlowIntensity > 0) {
        const mixRatio = whiteGlowIntensity * 0.7;
        const mixedR = Math.floor(avgR * (1 - mixRatio) + 255 * mixRatio);
        const mixedG = Math.floor(avgG * (1 - mixRatio) + 255 * mixRatio);
        const mixedB = Math.floor(avgB * (1 - mixRatio) + 255 * mixRatio);
        ctx.shadowColor = `rgba(${mixedR}, ${mixedG}, ${mixedB}, ${wave.a * (0.7 + whiteGlowIntensity * 0.3)})`;
      } else {
        ctx.shadowColor = `rgba(${avgR}, ${avgG}, ${avgB}, ${wave.a * 0.7})`;
      }
      ctx.stroke();

      // 파동 위에 점들 추가 (데이터 포인트 느낌)
      ctx.shadowBlur = 45; // 30 → 45
      for (let i = 0; i < points.length; i += 5) {
        const point = points[i];
        // 점 크기 변화를 줄여서 파동 움직임이 더 잘 보이도록
        const size = 2 + Math.sin(time * 1 + i * 0.05) * 0.5;
        
        // x 위치에 따른 색상 보간
        const t = point.x / canvas.width;
        const r = Math.floor(wave.colorStart.r + (wave.colorEnd.r - wave.colorStart.r) * t);
        const g = Math.floor(wave.colorStart.g + (wave.colorEnd.g - wave.colorStart.g) * t);
        const b = Math.floor(wave.colorStart.b + (wave.colorEnd.b - wave.colorStart.b) * t);
        
        ctx.shadowColor = `rgba(${r}, ${g}, ${b}, 0.8)`;
        ctx.beginPath();
        ctx.arc(point.x, point.y, size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.9)`;
        ctx.fill();
      }
    };


    // 애니메이션 루프
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // 시간 증가 (더 빠른 업데이트)
      const deltaTime = 0.02;
      timeRef.current += deltaTime;

      // 파동 레이어 그리기 (앞에서 뒤로)
      waveLayers
        .sort((a, b) => b.yOffset - a.yOffset)
        .forEach(wave => {
          drawWave(wave, timeRef.current);
        });

      animationId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
    };
  }, []);

  return (
    <canvas 
      ref={canvasRef} 
      className="wave-background-3d"
    />
  );
};

export default WaveBackground3D;
