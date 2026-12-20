import { copyFile } from 'node:fs/promises';
import { rembg } from '../dist/index.js';
import 'dotenv/config';

const { outputImagePath, cleanup } = await rembg({
    apiKey: process.env.API_KEY,
    inputImage: './input.jpg',
    options: {
        type: 'auto',              // Detect cars automatically
        shadow: true,              // Omit for cars only, or set false to disable all shadows
        shadow_direction: 120,     // Degrees from 0 to 360
        shadow_elevation: 60,      // Degrees from 45 to 90
        shadow_softness: 4.5,      // Light size from 2 to 8
        shadow_opacity: 70,        // Percent from 0 to 160
        legacy_shadow: false,      // Set true to use the previous model for cars only
        format: 'PNG',             // WEBP (default), PNG, JPEG or BMP
        returnMask: false,         // true returns a mask with no shadow
        returnBase64: false,       // true returns a data URL instead of a file
        w: 800,
        h: 600,
        exact_resize: false,       // Preserve the aspect ratio
        angle: 15,
        expand: true,
        bg_color: '#FF5733',       // Omit for transparency in WebP or PNG
    },
    onUploadProgress: console.log,
    onDownloadProgress: console.log,
});

try {
    await copyFile(outputImagePath, './result.png');
    console.log('Saved result.png');
} finally {
    await cleanup();
}
