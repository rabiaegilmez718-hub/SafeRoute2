import React, { useEffect, useRef, useState } from 'react';
import { RouteItem, MapPOI, MapPin } from '../types';
import { ZoomIn, ZoomOut, Compass, Shield, Maximize2 } from 'lucide-react';

interface CanvasMapProps {
  selectedRouteId: string;
  routes: RouteItem[];
  userQuery: string;
  onSelectDestination?: (name: string, routeId?: string) => void;
}

// 600x600 Coord System Simulation
const M_ROADS: [number, number, number, number][] = [
  [40, 60, 560, 60],
  [40, 60, 40, 540],
  [560, 60, 560, 540],
  [40, 540, 560, 540],
  [40, 300, 560, 300],
  [300, 60, 300, 540],
  [40, 180, 560, 180],
  [40, 420, 560, 420],
  [160, 60, 160, 540],
  [420, 60, 420, 540],
];

// Coordinate paths for routes
const MAIN_SAFE_ROUTE: [number, number, number, number][] = [
  [40, 300, 160, 300],
  [160, 300, 160, 180],
  [160, 180, 300, 180],
  [300, 180, 300, 60],
  [300, 60, 420, 60],
  [420, 60, 420, 180],
  [420, 180, 560, 180],
];

const SECONDARY_SAFE_ROUTE: [number, number, number, number][] = [
  [40, 300, 40, 420],
  [40, 420, 160, 420],
  [160, 420, 160, 300],
  [160, 300, 300, 300],
  [300, 300, 300, 540],
  [300, 540, 420, 540],
  [420, 540, 420, 420],
  [420, 420, 560, 420],
];

const M_PINS: MapPin[] = [
  { x: 40, y: 300, label: 'BAŞLANGIÇ', bg: '#0b419c', dot: '#93c5fd' },
  { x: 560, y: 180, label: 'MODA SAHİL', bg: '#065f46', dot: '#6ee7b7' },
  { x: 560, y: 420, label: 'ALT. ROTA', bg: '#9d174d', dot: '#f9a8d4' },
];

const M_POIS: MapPOI[] = [
  { x: 300, y: 180, icon: '🏫', label: 'Okul' },
  { x: 420, y: 300, icon: '🏢', label: 'Ofis' },
  { x: 160, y: 420, icon: '🏠', label: 'Ev' },
  { x: 300, y: 420, icon: '🏥', label: 'Hastane' },
];

export default function CanvasMap({ selectedRouteId, routes, userQuery, onSelectDestination }: CanvasMapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [scale, setScale] = useState(0.85);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [pinchDistance, setPinchDistance] = useState<number | null>(null);
  const [startScale, setStartScale] = useState(1);

  // Auto-centering when userQuery matches any pin or POI
  useEffect(() => {
    if (!userQuery) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const q = userQuery.toLowerCase()
      .replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ı/g, 'i')
      .replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ç/g, 'c');

    let targetLoc: { x: number, y: number } | null = null;

    M_POIS.forEach(poi => {
      const normLab = poi.label.toLowerCase().replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ç/g, 'c');
      if (normLab.includes(q) || q.includes(normLab)) {
        targetLoc = { x: poi.x, y: poi.y };
      }
    });

    M_PINS.forEach(pin => {
      const normLab = pin.label.toLowerCase().replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ç/g, 'c');
      if (normLab.includes(q) || q.includes(normLab)) {
        targetLoc = { x: pin.x, y: pin.y };
      }
    });

    if (targetLoc) {
      const W = canvas.width;
      const H = canvas.height;
      const targetScale = 1.25;
      setScale(targetScale);
      setOffsetX(W / 2 - (targetLoc as any).x * targetScale);
      setOffsetY(H / 2 - (targetLoc as any).y * targetScale);
    }
  }, [userQuery]);

  // Resize listener to adapt canvas size to responsive flex containers
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const rect = container.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;

      // Initial centering
      if (offsetX === 0 && offsetY === 0) {
        setOffsetX((rect.width - 600 * scale) / 2);
        setOffsetY((rect.height - 600 * scale) / 2);
      }
    };

    handleResize();
    const observer = new ResizeObserver(handleResize);
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, [scale]);

  // Main Draw loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    
    // Apply pan and zoom transforms
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // Draw grid map canvas background (gorgeous soft urban environment representation)
    ctx.fillStyle = '#f1f5f9'; // off-white urban canvas
    ctx.fillRect(0, 0, 600, 600);

    // Draw park/foliage background blocks for extreme visual quality
    ctx.fillStyle = '#e2f0d9'; // Parks
    ctx.fillRect(70, 90, 60, 60);
    ctx.fillRect(330, 90, 65, 65);
    ctx.fillRect(200, 330, 70, 60);
    ctx.fillRect(450, 450, 80, 60);
    
    // Write "Moda Parkı" inside the park bounds
    ctx.fillStyle = '#718096';
    ctx.font = 'bold 8px Inter, sans-serif';
    ctx.fillText('Moda Parkı', 80, 125);
    ctx.fillText('Göztepe Parkı', 340, 125);

    // Draw sea element at the bottom-left corner
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(0, 600, 160, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'semibold 9px Inter, sans-serif';
    ctx.fillText('KADIKÖY SAHİLİ', 35, 540);

    // Draw interactive coordinate grid spacing
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 0.5 / scale;
    for (let x = 0; x <= 600; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 600);
      ctx.stroke();
    }
    for (let y = 0; y <= 600; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(600, y);
      ctx.stroke();
    }

    // Street light illumination golden halo glows (rep. SafeRoute's "Good illumination features")
    ctx.fillStyle = 'rgba(251, 191, 36, 0.15)'; // glowing warm yellow streetlight
    const glowPoints = [
      {x: 80, y: 300}, {x: 160, y: 240}, {x: 220, y: 180},
      {x: 300, y: 120}, {x: 360, y: 60}, {x: 420, y: 120}, {x: 500, y: 180}
    ];
    glowPoints.forEach(pt => {
      const gradient = ctx.createRadialGradient(pt.x, pt.y, 5, pt.x, pt.y, 45 / scale);
      gradient.addColorStop(0, 'rgba(253, 224, 71, 0.45)');
      gradient.addColorStop(0.5, 'rgba(253, 224, 71, 0.15)');
      gradient.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 45 / scale, 0, Math.PI * 2);
      ctx.fill();
    });

    // Dark/unlit dangerous alert zones with elegant warning markers
    const darkAlerts = [{x: 160, y: 480}, {x: 480, y: 360}];
    darkAlerts.forEach(pt => {
      const gradient = ctx.createRadialGradient(pt.x, pt.y, 5, pt.x, pt.y, 35 / scale);
      gradient.addColorStop(0, 'rgba(239, 68, 68, 0.14)');
      gradient.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 35 / scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(220, 38, 38, 0.6)';
      ctx.font = 'bold 7px Inter, sans-serif';
      ctx.fillText('⚠️ Işık Yetersiz', pt.x - 22, pt.y + 2);
    });

    // Draw main standard roads (gray)
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 10 / scale;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    M_ROADS.forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    });

    // Draw elegant road center dash lines
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2 / scale;
    ctx.setLineDash([8 / scale, 8 / scale]);
    M_ROADS.forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // DRAW ROUTE HIGHLIGHTS
    // 1. "En Güvenli Rota (Moda Sahili)" - Glowing Emerald Line
    const isMainActive = selectedRouteId === 'route-1' || selectedRouteId === '3';
    ctx.strokeStyle = isMainActive ? '#10b981' : 'rgba(16, 185, 129, 0.35)';
    ctx.lineWidth = isMainActive ? 12 / scale : 7 / scale;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    // Draw outer glow for active route
    if (isMainActive) {
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.3)';
      ctx.lineWidth = 22 / scale;
      ctx.beginPath();
      MAIN_SAFE_ROUTE.forEach(([x1, y1, x2, y2], idx) => {
        if (idx === 0) ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
      });
      ctx.stroke();
    }
    
    ctx.strokeStyle = isMainActive ? '#10b981' : 'rgba(16, 185, 129, 0.55)';
    ctx.lineWidth = isMainActive ? 8 / scale : 5 / scale;
    ctx.beginPath();
    MAIN_SAFE_ROUTE.forEach(([x1, y1, x2, y2], idx) => {
      if (idx === 0) ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
    });
    ctx.stroke();

    // 2. "Ev - Okul / Alternatif" - Glowing Pink Line
    const isSecondaryActive = selectedRouteId === 'route-2' || selectedRouteId === '1' || selectedRouteId === '2';
    ctx.strokeStyle = isSecondaryActive ? '#ec4899' : 'rgba(236, 72, 153, 0.35)';
    ctx.lineWidth = isSecondaryActive ? 12 / scale : 7 / scale;
    
    if (isSecondaryActive) {
      ctx.strokeStyle = 'rgba(236, 72, 153, 0.3)';
      ctx.lineWidth = 20 / scale;
      ctx.beginPath();
      SECONDARY_SAFE_ROUTE.forEach(([x1, y1, x2, y2], idx) => {
        if (idx === 0) ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
      });
      ctx.stroke();
    }

    ctx.strokeStyle = isSecondaryActive ? '#ec4899' : 'rgba(236, 72, 153, 0.55)';
    ctx.lineWidth = isSecondaryActive ? 8 / scale : 5 / scale;
    ctx.beginPath();
    SECONDARY_SAFE_ROUTE.forEach(([x1, y1, x2, y2], idx) => {
      if (idx === 0) ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
    });
    ctx.stroke();

    // Draw POIs icons
    if (scale >= 0.6) {
      ctx.font = `${15 / scale}px sans-serif`;
      ctx.textAlign = 'center';
      M_POIS.forEach(poi => {
        ctx.fillText(poi.icon, poi.x, poi.y + 5);
        ctx.fillStyle = '#475569';
        ctx.font = `bold ${8 / scale}px Inter, sans-serif`;
        ctx.fillText(poi.label, poi.x, poi.y + 16);
      });
    }

    // Draw Custom Map Pins with interactive styling
    M_PINS.forEach(p => {
      const radius = 8 / scale;
      
      // Outer shadow glow
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius + 4 / scale, 0, Math.PI * 2);
      ctx.fillStyle = p.bg + '25';
      ctx.fill();

      // Main pin back circle
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = p.bg;
      ctx.fill();

      // Inner dot
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = p.dot;
      ctx.fill();

      // Label card backing
      if (scale >= 0.5) {
        const fontSize = Math.max(7, 9 / scale);
        ctx.font = `bold ${fontSize}px Inter, sans-serif`;
        const textWidth = ctx.measureText(p.label).width;
        const paddingLeftRight = 6 / scale;
        const cardHeight = 14 / scale;
        const boxX = p.x - textWidth / 2 - paddingLeftRight;
        const boxY = p.y - radius - 18 / scale;
        const boxW = textWidth + paddingLeftRight * 2;
        const radiusBox = 3 / scale;

        ctx.fillStyle = p.bg;
        // Draw elegant rounded rect manually
        ctx.beginPath();
        ctx.moveTo(boxX + radiusBox, boxY);
        ctx.lineTo(boxX + boxW - radiusBox, boxY);
        ctx.arcTo(boxX + boxW, boxY, boxX + boxW, boxY + radiusBox, radiusBox);
        ctx.lineTo(boxX + boxW, boxY + cardHeight - radiusBox);
        ctx.arcTo(boxX + boxW, boxY + cardHeight, boxX + boxW - radiusBox, boxY + cardHeight, radiusBox);
        ctx.lineTo(boxX + radiusBox, boxY + cardHeight);
        ctx.arcTo(boxX, boxY + cardHeight, boxX, boxY + cardHeight - radiusBox, radiusBox);
        ctx.lineTo(boxX, boxY + radiusBox);
        ctx.arcTo(boxX, boxY, boxX + radiusBox, boxY, radiusBox);
        ctx.closePath();
        ctx.fill();

        // White text output
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.fillText(p.label, p.x, boxY + cardHeight - 4 / scale);
      }
    });

    // Draw active user coordinates simulated avatar pin marker
    ctx.beginPath();
    ctx.arc(160, 300, 11 / scale, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(59, 130, 246, 0.25)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(160, 300, 6 / scale, 0, Math.PI * 2);
    ctx.fillStyle = '#3b82f6';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5 / scale;
    ctx.stroke();

    // Draw targeted search visual crosshair guides around matching destinations
    if (userQuery) {
      const q = userQuery.toLowerCase()
        .replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ı/g, 'i')
        .replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ç/g, 'c');
      
      let matchPt: { x: number, y: number, label: string } | null = null;
      M_POIS.forEach(poi => {
        const normLab = poi.label.toLowerCase().replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ç/g, 'c');
        if (normLab.includes(q) || q.includes(normLab)) {
          matchPt = { x: poi.x, y: poi.y, label: poi.label };
        }
      });
      M_PINS.forEach(pin => {
        const normLab = pin.label.toLowerCase().replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ç/g, 'c');
        if (normLab.includes(q) || q.includes(normLab)) {
          matchPt = { x: pin.x, y: pin.y, label: pin.label };
        }
      });

      if (matchPt) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2.5 / scale;
        ctx.beginPath();
        ctx.arc((matchPt as any).x, (matchPt as any).y, 25 / scale, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(239, 68, 68, 0.35)';
        ctx.lineWidth = 1.5 / scale;
        ctx.beginPath();
        ctx.arc((matchPt as any).x, (matchPt as any).y, 38 / scale, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.5 / scale;
        
        ctx.beginPath();
        ctx.moveTo((matchPt as any).x - 45 / scale, (matchPt as any).y);
        ctx.lineTo((matchPt as any).x - 12 / scale, (matchPt as any).y);
        ctx.moveTo((matchPt as any).x + 12 / scale, (matchPt as any).y);
        ctx.lineTo((matchPt as any).x + 45 / scale, (matchPt as any).y);
        
        ctx.moveTo((matchPt as any).x, (matchPt as any).y - 45 / scale);
        ctx.lineTo((matchPt as any).x, (matchPt as any).y - 12 / scale);
        ctx.moveTo((matchPt as any).x, (matchPt as any).y + 12 / scale);
        ctx.lineTo((matchPt as any).x, (matchPt as any).y + 45 / scale);
        ctx.stroke();
      }
    }

    ctx.restore();
  }, [offsetX, offsetY, scale, selectedRouteId, userQuery]);

  // Handle zooming actions
  const zoom = (factor: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    const newScale = Math.min(4.0, Math.max(0.3, scale * factor));
    const wx = (cx - offsetX) / scale;
    const wy = (cy - offsetY) / scale;

    setScale(newScale);
    setOffsetX(cx - wx * newScale);
    setOffsetY(cy - wy * newScale);
  };

  const resetMap = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const initialScale = 0.85;
    setScale(initialScale);
    setOffsetX((canvas.width - 600 * initialScale) / 2);
    setOffsetY((canvas.height - 600 * initialScale) / 2);
  };

  // Mouse pan triggers
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    setOffsetX(prev => prev + dx);
    setOffsetY(prev => prev + dy);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseUpOrLeave = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isDragging) {
      const dist = Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y);
      if (dist < 6 && onSelectDestination) {
        const canvas = canvasRef.current;
        if (canvas) {
          const r = canvas.getBoundingClientRect();
          const px = e.clientX - r.left;
          const py = e.clientY - r.top;
          const vx = (px - offsetX) / scale;
          const vy = (py - offsetY) / scale;

          let closestPt: { x: number, y: number, label: string, routeId?: string } | null = null;
          let minDist = 30; // Proximity threshold

          M_POIS.forEach(p => {
            const d = Math.hypot(p.x - vx, p.y - vy);
            if (d < minDist) {
              minDist = d;
              let rId = 'route-2';
              if (p.label === 'Ofis' || p.label === 'Hastane') {
                rId = 'route-3';
              }
              closestPt = { x: p.x, y: p.y, label: p.label, routeId: rId };
            }
          });

          M_PINS.forEach(p => {
            const d = Math.hypot(p.x - vx, p.y - vy);
            if (d < minDist) {
              minDist = d;
              let rId = 'route-1';
              if (p.label === 'ALT. ROTA') {
                rId = 'route-3';
              }
              closestPt = { x: p.x, y: p.y, label: p.label, routeId: rId };
            }
          });

          if (closestPt) {
            onSelectDestination((closestPt as any).label, (closestPt as any).routeId);
          }
        }
      }
    }
    setIsDragging(false);
  };

  // Touch handlers for genuine mobile compatibility
  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      setDragStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
    } else if (e.touches.length === 2) {
      setIsDragging(false);
      const dist = Math.hypot(
        e.touches[1].clientX - e.touches[0].clientX,
        e.touches[1].clientY - e.touches[0].clientY
      );
      setPinchDistance(dist);
      setStartScale(scale);
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 1 && isDragging) {
      const dx = e.touches[0].clientX - dragStart.x;
      const dy = e.touches[0].clientY - dragStart.y;
      setOffsetX(prev => prev + dx);
      setOffsetY(prev => prev + dy);
      setDragStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
    } else if (e.touches.length === 2 && pinchDistance !== null) {
      const dist = Math.hypot(
        e.touches[1].clientX - e.touches[0].clientX,
        e.touches[1].clientY - e.touches[0].clientY
      );
      const canvas = canvasRef.current;
      if (!canvas) return;
      const r = canvas.getBoundingClientRect();
      const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left;
      const cy = (e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top;

      const factor = dist / pinchDistance;
      const newScale = Math.min(4.0, Math.max(0.3, startScale * factor));
      const wx = (cx - offsetX) / scale;
      const wy = (cy - offsetY) / scale;

      setScale(newScale);
      setOffsetX(cx - wx * newScale);
      setOffsetY(cy - wy * newScale);
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    setPinchDistance(null);
  };

  return (
    <div ref={containerRef} className="relative w-full h-full bg-[#cbd5e1] overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        className="w-full h-full cursor-grab active:cursor-grabbing block"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUpOrLeave}
        onMouseLeave={handleMouseUpOrLeave}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      />

      {/* Street view badge */}
      <div className="absolute top-3 left-3 flex gap-2 z-10">
        <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100/90 backdrop-blur border border-emerald-200 px-2 py-0.5 rounded-full select-none flex items-center gap-1">
          <Shield size={10} /> GPS Aktif
        </span>
        <span className="text-[10px] font-mono font-bold text-slate-700 bg-white/90 backdrop-blur px-2.5 py-0.5 rounded-lg shadow-xs">
          Ölçek: {scale.toFixed(1)}x
        </span>
      </div>

      {/* Floating Controls map indicators */}
      <div className="absolute bottom-3 right-3 flex flex-col gap-1.5 z-10">
        <button
          onClick={() => zoom(1.3)}
          className="w-9 h-9 bg-white rounded-xl shadow-md flex items-center justify-center text-slate-700 hover:text-brand-blue active:scale-90 transition-all cursor-pointer"
          title="Yazınlaştır"
        >
          <ZoomIn size={16} />
        </button>
        <button
          onClick={() => zoom(1 / 1.3)}
          className="w-9 h-9 bg-white rounded-xl shadow-md flex items-center justify-center text-slate-700 hover:text-brand-blue active:scale-90 transition-all cursor-pointer"
          title="Uzaklaştır"
        >
          <ZoomOut size={16} />
        </button>
        <button
          onClick={resetMap}
          className="w-9 h-9 bg-white rounded-xl shadow-md flex items-center justify-center text-slate-600 hover:text-brand-blue active:scale-90 transition-all cursor-pointer"
          title="Merkezle"
        >
          <Compass size={16} />
        </button>
      </div>
    </div>
  );
}
