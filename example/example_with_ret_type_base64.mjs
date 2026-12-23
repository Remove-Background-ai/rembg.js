import { rembg } from '../dist/index.js';
import dotenv from 'dotenv';
import { readFileSync } from 'fs';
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
    onDownloadProgress,
    onUploadProgress,
    options: {
        returnBase64: true
    }

}).then(({ base64Image }) => {
    console.log(`✅🎉 background removed ${base64Image}`);
});