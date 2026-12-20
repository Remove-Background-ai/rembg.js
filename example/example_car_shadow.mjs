import { copyFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';
import { rembg } from '../dist/index.js';

// Run from any directory. Pass a photo path to use your own car instead of the bundled Fiat 500.
const inputImage = process.argv[2] ?? fileURLToPath(new URL('./fiat-500/fiat-500.jpg', import.meta.url));
const outputDir = 'rembg-results';
const variants = [
    { file: 'no-shadow.webp', shadow: false, bg_color: '#FFFFFF' },
    { file: 'with-shadow.webp', shadow: true, bg_color: '#FFFFFF' },
    { file: 'sunset-orange.webp', shadow: true, bg_color: '#FF8A4C' },
];

// Each variant makes one API request. The API renders both the shadow and the background.
await mkdir(outputDir, { recursive: true });
for (const { file, shadow, bg_color } of variants) {
    const { outputImagePath, cleanup } = await rembg({
        apiKey: process.env.API_KEY,
        inputImage,
        options: { type: 'car', shadow, bg_color, format: 'webp', w: 1200 },
        onUploadProgress: () => {},
        onDownloadProgress: () => {},
    });

    try {
        const destination = join(outputDir, file);
        await copyFile(outputImagePath, destination);
        console.log('Saved', destination);
    } finally {
        await cleanup();
    }
}
