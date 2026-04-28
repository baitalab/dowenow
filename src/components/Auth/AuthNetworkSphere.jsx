import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Box } from '@mui/material';

function createNodes() {
  const rings = [
    { radius: 42, count: 9, amplitude: 5, speed: 0.9 },
    { radius: 76, count: 14, amplitude: 7, speed: 0.65 },
    { radius: 108, count: 18, amplitude: 9, speed: 0.45 },
  ];

  return rings.flatMap((ring, ringIndex) =>
    Array.from({ length: ring.count }, (_, pointIndex) => ({
      id: `${ringIndex}-${pointIndex}`,
      ringIndex,
      pointIndex,
      radius: ring.radius,
      count: ring.count,
      amplitude: ring.amplitude,
      speed: ring.speed,
      angle: (Math.PI * 2 * pointIndex) / ring.count,
      wobble: ((pointIndex % 5) + 1) * 0.35,
    }))
  );
}

function createEdges(nodes) {
  const edges = [];
  const ringMap = nodes.reduce((acc, item) => {
    if (!acc[item.ringIndex]) acc[item.ringIndex] = [];
    acc[item.ringIndex].push(item);
    return acc;
  }, {});

  Object.values(ringMap).forEach((ringNodes) => {
    ringNodes.forEach((node, index) => {
      const next = ringNodes[(index + 1) % ringNodes.length];
      edges.push([node.id, next.id]);

      if (index % 3 === 0) {
        const far = ringNodes[(index + 3) % ringNodes.length];
        edges.push([node.id, far.id]);
      }
    });
  });

  Object.values(ringMap).forEach((ringNodes, ringIndex) => {
    const nextRingNodes = ringMap[ringIndex + 1];
    if (!nextRingNodes) return;

    ringNodes.forEach((node, index) => {
      const target = nextRingNodes[Math.floor((index / ringNodes.length) * nextRingNodes.length)];
      if (target) edges.push([node.id, target.id]);

      if ((index + ringIndex) % 4 === 0) {
        const altTarget = nextRingNodes[(index * 2 + ringIndex) % nextRingNodes.length];
        if (altTarget) edges.push([node.id, altTarget.id]);
      }
    });
  });

  return edges.filter((edge, index, list) => list.findIndex((item) => item.join('-') === edge.join('-')) === index);
}

const AuthNetworkSphere = () => {
  const nodes = useMemo(createNodes, []);
  const edges = useMemo(() => createEdges(nodes), [nodes]);
  const [frame, setFrame] = useState(0);
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0 });

  useEffect(() => {
    let rafId;
    const start = performance.now();

    const tick = (timestamp) => {
      pointer.current.x += (pointer.current.tx - pointer.current.x) * 0.05;
      pointer.current.y += (pointer.current.ty - pointer.current.y) * 0.05;
      setFrame((timestamp - start) / 1000);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const renderedNodes = useMemo(() => {
    return nodes.map((node) => {
      const orbital = frame * node.speed + node.wobble;
      const radius = node.radius + Math.sin(orbital * 1.35) * node.amplitude;
      const pull = 1 + node.ringIndex * 0.32;
      const x =
        Math.cos(node.angle + Math.sin(orbital) * 0.06) * radius + pointer.current.x * pull * 14;
      const y =
        Math.sin(node.angle + Math.cos(orbital * 0.8) * 0.06) * radius + pointer.current.y * pull * 14;

      return {
        ...node,
        x,
        y,
      };
    });
  }, [frame, nodes]);

  const nodeMap = useMemo(
    () => Object.fromEntries(renderedNodes.map((item) => [item.id, item])),
    [renderedNodes]
  );

  return (
    <Box
      onMouseMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        pointer.current.tx = (event.clientX - rect.left - rect.width / 2) / rect.width;
        pointer.current.ty = (event.clientY - rect.top - rect.height / 2) / rect.height;
      }}
      onMouseLeave={() => {
        pointer.current.tx = 0;
        pointer.current.ty = 0;
      }}
      sx={{
        position: 'relative',
        aspectRatio: '1 / 1',
        width: 'min(100%, 420px)',
        mx: 'auto',
        borderRadius: '50%',
        background:
          'radial-gradient(circle at 50% 50%, rgba(130, 185, 255, 0.18), rgba(130, 185, 255, 0.02) 42%, transparent 65%)',
      }}
    >
      <svg viewBox="-160 -160 320 320" width="100%" height="100%">
        <defs>
          <radialGradient id="orb-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.95)" />
            <stop offset="45%" stopColor="rgba(133,183,255,0.7)" />
            <stop offset="100%" stopColor="rgba(133,183,255,0)" />
          </radialGradient>
        </defs>

        <circle cx="0" cy="0" r="134" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="0.8" />
        <circle cx="0" cy="0" r="100" fill="none" stroke="rgba(136,184,255,0.08)" strokeWidth="0.8" />
        <circle cx="0" cy="0" r="68" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />

        {edges.map(([sourceId, targetId]) => {
          const source = nodeMap[sourceId];
          const target = nodeMap[targetId];
          if (!source || !target) return null;

          return (
            <line
              key={`${sourceId}-${targetId}`}
              x1={source.x}
              y1={source.y}
              x2={target.x}
              y2={target.y}
              stroke={source.ringIndex === target.ringIndex ? 'rgba(255,255,255,0.18)' : 'rgba(135,187,255,0.22)'}
              strokeWidth="1"
            />
          );
        })}

        {renderedNodes.map((node) => (
          <g key={node.id}>
            <circle cx={node.x} cy={node.y} r={node.ringIndex === 0 ? 3.2 : 2.5} fill="rgba(255,255,255,0.96)" />
            <circle cx={node.x} cy={node.y} r={node.ringIndex === 0 ? 9 : 7} fill="url(#orb-glow)" opacity="0.7" />
          </g>
        ))}
      </svg>
    </Box>
  );
};

export default AuthNetworkSphere;
