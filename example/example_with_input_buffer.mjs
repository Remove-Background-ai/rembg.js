import { rembg } from '../dist/index.js';
import dotenv from 'dotenv';
import { readFileSync, writeFileSync } from 'fs';

// Load environment variables from .env file
dotenv.config();

const imageBuffer = readFileSync('./input.jpg');

// REMBG_API_KEY will be loaded from the .env file
const API_KEY = process.env.REMBG_API_KEY;
// log upload and download progress
const onDownloadProgress = console.log;
const onUploadProgress = console.log;

rembg({
    apiKey: API_KEY,
    inputImage: imageBuffer,
    onDownloadProgress,
    onUploadProgress
}).then(({ image, format }) => {
    // The result is returned in memory: save it wherever you want.
    writeFileSync(`result.${format}`, image);
    console.log(`✅🎉 background removed and saved under path=result.${format}`);
}).catch(error => {
    console.error('Error removing background:', error);
});