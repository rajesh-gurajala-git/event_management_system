import React from "react";

export default function SVGChart({ data = [], type = "line", height = 200 }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex-center" style={{ height: `${height}px`, color: "var(--text-muted)", fontSize: "14px" }}>
        No analytics data available
      </div>
    );
  }

  const values = data.map((d) => d.value);
  const maxValue = Math.max(...values, 10); // Guarantee max is at least 10 for display
  const minValue = 0;
  
  const width = 500;
  const padding = { top: 20, right: 20, bottom: 30, left: 40 };
  
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  // Map values to coordinates
  const points = data.map((d, index) => {
    const x = padding.left + (index / Math.max(data.length - 1, 1)) * chartWidth;
    // Prevent division by zero
    const relativeVal = maxValue === minValue ? 0.5 : (d.value - minValue) / (maxValue - minValue);
    const y = padding.top + chartHeight - (relativeVal * chartHeight);
    return { x, y, label: d.label, value: d.value };
  });

  const renderLineChart = () => {
    if (points.length < 2) return null;
    
    // Build path description
    let pathD = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      pathD += ` L ${points[i].x} ${points[i].y}`;
    }

    // Build area fill path description
    const fillD = `${pathD} L ${points[points.length - 1].x} ${padding.top + chartHeight} L ${points[0].x} ${padding.top + chartHeight} Z`;

    return (
      <>
        <defs>
          <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-purple)" stopOpacity="0.4" />
            <stop offset="100%" stopColor="var(--color-purple)" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        
        {/* Under-line fill */}
        <path d={fillD} fill="url(#chartGradient)" />

        {/* Glowing stroke path */}
        <path 
          d={pathD} 
          fill="none" 
          stroke="var(--color-purple)" 
          strokeWidth="3" 
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ filter: "drop-shadow(0px 0px 5px rgba(168, 85, 247, 0.4))" }}
        />

        {/* Data points */}
        {points.map((pt, i) => (
          <g key={i} className="chart-dot">
            <circle 
              cx={pt.x} 
              cy={pt.y} 
              r="4" 
              fill="var(--bg-secondary)" 
              stroke="var(--color-purple)" 
              strokeWidth="2.5" 
            />
            <title>{`${pt.label}: $${pt.value.toFixed(2)}`}</title>
          </g>
        ))}
      </>
    );
  };

  const renderBarChart = () => {
    const barWidth = Math.max(5, (chartWidth / data.length) * 0.6);
    
    return (
      <>
        {points.map((pt, i) => {
          const relativeVal = maxValue === minValue ? 0.5 : (pt.value - minValue) / (maxValue - minValue);
          const barHeight = relativeVal * chartHeight;
          const x = pt.x - barWidth / 2;
          const y = padding.top + chartHeight - barHeight;

          return (
            <g key={i}>
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={Math.max(barHeight, 2)} // Guarantee at least a thin line
                rx={Math.min(4, barWidth / 2)}
                fill="url(#barGradient)"
                style={{ filter: "drop-shadow(0px 0px 4px rgba(6, 182, 212, 0.3))" }}
              />
              <title>{`${pt.label}: ${pt.value} tickets`}</title>
            </g>
          );
        })}
        <defs>
          <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-teal)" />
            <stop offset="100%" stopColor="var(--color-indigo)" />
          </linearGradient>
        </defs>
      </>
    );
  };

  // Generate grid values for Y-axis
  const gridCount = 4;
  const gridY = Array.from({ length: gridCount }).map((_, i) => {
    const ratio = i / (gridCount - 1);
    const value = maxValue - ratio * (maxValue - minValue);
    const y = padding.top + ratio * chartHeight;
    return { y, value };
  });

  return (
    <div style={{ width: "100%", overflowX: "auto" }}>
      <svg 
        viewBox={`0 0 ${width} ${height}`} 
        width="100%" 
        height={height}
        style={{ overflow: "visible" }}
      >
        {/* Horizontal Grid lines */}
        {gridY.map((gy, i) => (
          <g key={i}>
            <line 
              x1={padding.left} 
              y1={gy.y} 
              x2={width - padding.right} 
              y2={gy.y} 
              stroke="rgba(255, 255, 255, 0.05)" 
              strokeWidth="1"
            />
            {/* Y axis text */}
            <text 
              x={padding.left - 10} 
              y={gy.y + 4} 
              fill="var(--text-muted)" 
              fontSize="9" 
              textAnchor="end"
              fontWeight="600"
            >
              {type === "line" ? `$${Math.round(gy.value)}` : Math.round(gy.value)}
            </text>
          </g>
        ))}

        {/* X axis labels */}
        {points.map((pt, i) => {
          // Show every label if small data, or alternate to prevent congestion
          if (data.length > 7 && i % 2 !== 0 && i !== data.length - 1) return null;
          
          return (
            <text
              key={i}
              x={pt.x}
              y={height - 8}
              fill="var(--text-muted)"
              fontSize="9"
              textAnchor="middle"
              fontWeight="600"
            >
              {pt.label}
            </text>
          );
        })}

        {/* Render actual visual graphs */}
        {type === "line" ? renderLineChart() : renderBarChart()}
      </svg>
    </div>
  );
}
