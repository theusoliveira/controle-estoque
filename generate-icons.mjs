import sharp from 'sharp';
import fs from 'fs';

fs.mkdirSync('./public/icons', { recursive: true });

const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="100" fill="#0d6e60"/>
  <rect x="110" y="148" width="292" height="32" rx="16" fill="white" opacity="0.9"/>
  <rect x="110" y="212" width="220" height="32" rx="16" fill="white" opacity="0.6"/>
  <rect x="110" y="276" width="248" height="32" rx="16" fill="white" opacity="0.6"/>
  <rect x="110" y="340" width="170" height="32" rx="16" fill="white" opacity="0.4"/>
</svg>`);

await Promise.all([
  sharp(svg).resize(192, 192).png().toFile('./public/icons/icon-192x192.png'),
  sharp(svg).resize(512, 512).png().toFile('./public/icons/icon-512x512.png'),
  sharp(svg).resize(180, 180).png().toFile('./public/apple-touch-icon.png'),
]);

console.log('Ícones gerados com sucesso.');
