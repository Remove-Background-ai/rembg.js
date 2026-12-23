import { rembg } from '../dist/index.js';
import dotenv from 'dotenv';
import { readFileSync, writeFileSync } from 'fs';
// Load environment variables from .env file
dotenv.config();

// REMBG_API_KEY will be loaded from the .env file
const API_KEY = process.env.REMBG_API_KEY;
// log upload and download progress
const onDownloadProgress = console.log;
const onUploadProgress = console.log;

rembg({
    apiKey: API_KEY,
    inputImage: readFileSync('./input.jpg'),
    options: {
        format: "png" // by default it is a WEBP! because it works for most people!
        //returnBase64: true,
        //returnMask: false,
        //h: 300,
        //w: 300,
        //exact_resize: false, !!! Be careful if not used carefully, it can cause image distortion
    },
    onDownloadProgress,
    onUploadProgress
}).then(({ image, format }) => {
    // The image comes back in memory; nothing is written until you save it.
    writeFileSync(`result.${format}`, image);
    console.log(`✅🎉 background is removed and it is saved under this path=result.${format}`);
});