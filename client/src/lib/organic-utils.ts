/**
 * Organic Shape Utilities
 * Functions for generating organic, hand-drawn style shapes
 */

/**
 * Generate an organic blob path with slight randomization
 */
export function generateBlobPath(
  width: number = 200,
  height: number = 200,
  points: number = 8,
  variance: number = 0.3
): string {
  const centerX = width / 2;
  const centerY = height / 2;
  const radiusX = width / 2;
  const radiusY = height / 2;
  
  const angleStep = (Math.PI * 2) / points;
  const pathPoints: Array<{ x: number; y: number }> = [];
  
  for (let i = 0; i < points; i++) {
    const angle = i * angleStep;
    // Add randomness to radius for organic feel
    const randomRadiusX = radiusX * (1 + (Math.random() - 0.5) * variance);
    const randomRadiusY = radiusY * (1 + (Math.random() - 0.5) * variance);
    
    const x = centerX + Math.cos(angle) * randomRadiusX;
    const y = centerY + Math.sin(angle) * randomRadiusY;
    
    pathPoints.push({ x, y });
  }
  
  // Create smooth path using quadratic curves
  let path = `M ${pathPoints[0].x} ${pathPoints[0].y}`;
  
  for (let i = 0; i < pathPoints.length; i++) {
    const current = pathPoints[i];
    const next = pathPoints[(i + 1) % pathPoints.length];
    const afterNext = pathPoints[(i + 2) % pathPoints.length];
    
    // Control point for smooth curve
    const controlX = (next.x + afterNext.x) / 2;
    const controlY = (next.y + afterNext.y) / 2;
    
    path += ` Q ${next.x} ${next.y} ${controlX} ${controlY}`;
  }
  
  path += " Z";
  return path;
}

/**
 * Generate irregular border radius values
 */
export function generateIrregularRadius(
  base: number = 8,
  variation: number = 0.3
): string {
  const values = [
    base * (1 + (Math.random() - 0.5) * variation),
    base * (1 + (Math.random() - 0.5) * variation),
    base * (1 + (Math.random() - 0.5) * variation),
    base * (1 + (Math.random() - 0.5) * variation),
  ];
  
  return values.map(v => `${v}px`).join(" ");
}

/**
 * Generate hand-drawn style border path
 */
export function generateHandDrawnBorder(
  width: number,
  height: number,
  roughness: number = 0.02
): string {
  const points: Array<{ x: number; y: number }> = [];
  const segments = 20;
  
  // Top edge
  for (let i = 0; i <= segments; i++) {
    const x = (width / segments) * i;
    const y = (Math.random() - 0.5) * height * roughness;
    points.push({ x, y });
  }
  
  // Right edge
  for (let i = 1; i <= segments; i++) {
    const x = width + (Math.random() - 0.5) * width * roughness;
    const y = (height / segments) * i;
    points.push({ x, y });
  }
  
  // Bottom edge
  for (let i = segments - 1; i >= 0; i--) {
    const x = (width / segments) * i;
    const y = height + (Math.random() - 0.5) * height * roughness;
    points.push({ x, y });
  }
  
  // Left edge
  for (let i = segments - 1; i > 0; i--) {
    const x = (Math.random() - 0.5) * width * roughness;
    const y = (height / segments) * i;
    points.push({ x, y });
  }
  
  // Create path
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    path += ` L ${points[i].x} ${points[i].y}`;
  }
  path += " Z";
  
  return path;
}

/**
 * Generate organic shadow offset
 */
export function generateOrganicShadow(
  baseX: number = 0,
  baseY: number = 4,
  variance: number = 0.3
): { x: number; y: number; blur: number } {
  return {
    x: baseX + (Math.random() - 0.5) * variance * 2,
    y: baseY + (Math.random() - 0.5) * variance * 2,
    blur: 8 + (Math.random() - 0.5) * 4,
  };
}

/**
 * Get varying border radius for organic feel
 */
export function getOrganicRadius(size: "sm" | "md" | "lg" = "md"): string {
  const baseSizes = {
    sm: 4,
    md: 8,
    lg: 12,
  };
  
  const base = baseSizes[size];
  return generateIrregularRadius(base, 0.2);
}
