import { readFile, writeFile } from 'node:fs/promises';
import { rembg } from '../dist/index.js';
import 'dotenv/config';

const { image, format } = await rembg({
    apiKey: process.env.REMBG_API_KEY,
    inputImage: await readFile('./input.jpg'),
    options: {
        type: 'auto',              // Subject category; auto detects cars
        shadow: true,              // Omitted: cars only; true: all supported subjects; false: none
        shadow_direction: 120,     // Degrees from 0 to 360
        shadow_elevation: 60,      // Degrees from 45 to 90
        shadow_softness: 4.5,      // 0 (hard) to 6 (soft), default 3
        shadow_opacity: 70,        // Percent from 0 to 100: at 100 the darkest point is black
        legacy_shadow: false,      // Set true to use the previous model for cars only
        format: 'PNG',             // WEBP (default), PNG, JPEG or BMP
        returnMask: false,         // true returns a mask with no shadow
        returnBase64: false,       // true returns a data URL instead of the image bytes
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

// format is the one the API returned, in lowercase: png here.
await writeFile(`./result.${format}`, image);
console.log(`Saved result.${format}`);
