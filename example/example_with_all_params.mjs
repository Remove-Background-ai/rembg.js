import { copyFile } from 'node:fs/promises';
import { rembg } from '../dist/index.js';
import 'dotenv/config';

const { outputImagePath, cleanup } = await rembg({
    apiKey: process.env.API_KEY,
    inputImage: './input.jpg',
    options: {
        type: 'auto',              // 'car' forces a car shadow. 'product', 'person' and 'animal' skip it.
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
