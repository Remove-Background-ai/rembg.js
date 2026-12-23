import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';
import { rembg } from '../dist/index.js';

// Run from any directory. Pass a photo path to use your own car instead of the bundled Fiat 500.
const inputPath = process.argv[2] ?? fileURLToPath(new URL('./fiat-500/fiat-500.jpg', import.meta.url));
const inputImage = await readFile(inputPath);
const outputDir = 'rembg-results';
const variants = [
    { file: 'no-shadow.webp', shadow: false, bg_color: '#FFFFFF' },
    { file: 'with-shadow.webp', shadow: true, bg_color: '#FFFFFF' },
    { file: 'sunset-orange.webp', shadow: true, bg_color: '#FF8A4C' },
];

// Each variant makes one API request. The API renders both the shadow and the background.
await mkdir(outputDir, { recursive: true });
for (const { file, shadow, bg_color } of variants) {
    const { image } = await rembg({
        apiKey: process.env.REMBG_API_KEY,
        inputImage,
        options: { type: 'car', shadow, bg_color, format: 'webp', w: 1200 },
        onUploadProgress: () => {},
        onDownloadProgress: () => {},
    });

    const destination = join(outputDir, file);
    await writeFile(destination, image);
    console.log('Saved', destination);
}
