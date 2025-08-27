#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Create a simple icon generator using base64 PNG data
// This is a fallback since we don't have imagemagick available

const createIconData = (size) => {
  // Simple base64 encoded PNG for different sizes
  // This is a minimal 1x1 PNG that can be scaled
  const canvas = `<svg width="${size}" height="${size}" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="512" height="512" rx="76.8" fill="url(#gradient)"/>
  <rect x="64" y="128" width="384" height="256" rx="16" fill="white" fill-opacity="0.1" stroke="white" stroke-width="2"/>
  <path d="M96 192 L256 304 L416 192" stroke="white" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="128" cy="224" r="8" fill="#22c55e"/>
  <circle cx="160" cy="224" r="8" fill="#eab308"/>
  <circle cx="192" cy="224" r="8" fill="#ef4444"/>
  <rect x="96" y="304" width="48" height="4" rx="2" fill="white" fill-opacity="0.8"/>
  <rect x="96" y="320" width="72" height="4" rx="2" fill="white" fill-opacity="0.6"/>
  <rect x="96" y="336" width="32" height="4" rx="2" fill="white" fill-opacity="0.4"/>
  <defs>
    <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#2563eb"/>
      <stop offset="100%" style="stop-color:#9333ea"/>
    </linearGradient>
  </defs>
</svg>`;
  
  return canvas;
};

const sizes = [16, 32, 57, 60, 72, 76, 114, 120, 144, 152, 180, 192, 512];
const iconsDir = path.join(__dirname, '..', 'public', 'icons');

// Ensure icons directory exists
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

// Generate SVG files for each size
sizes.forEach(size => {
  const svgContent = createIconData(size);
  const filename = `icon-${size}x${size}.svg`;
  const filepath = path.join(iconsDir, filename);
  
  fs.writeFileSync(filepath, svgContent);
  console.log(`Generated ${filename}`);
});

// Copy main icon as favicon
fs.copyFileSync(
  path.join(iconsDir, 'icon-32x32.svg'),
  path.join(__dirname, '..', 'public', 'favicon.ico')
);

console.log('Icon generation complete!');
