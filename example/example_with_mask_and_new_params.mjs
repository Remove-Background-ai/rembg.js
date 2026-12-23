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

console.log('🚀 Testing mask generation with new parameters...');

rembg({
    apiKey: API_KEY,
    inputImage: readFileSync('./input.jpg'), // The image bytes
    options: {
        // Basic parameters
        w: 512,                     // Width of output image
        h: 512,                     // Height of output image
        exact_resize: true,         // Exact resize for square output
        format: "PNG",              // Output format
        
        // Return type options
        returnMask: true,           // Return alpha matte (mask) instead of processed image
        returnBase64: false,        // Return the image bytes
        
        // NEW PARAMETERS - Image processing options
        angle: 45,                  // Rotate 45 degrees
        expand: true,               // Add padding so rotated images aren't cropped
        // The rotation comes after the resize: rotating 512x512 by 45 degrees with padding gives about 726x726.
        // Note: bg_color is ignored when returnMask is true (as per API docs)
    },
    onDownloadProgress,
    onUploadProgress
}).then(({ image, format }) => {
    writeFileSync(`mask.${format}`, image);
    console.log(`✅🎉 Mask generated successfully!`);
    console.log(`📁 Mask saved to: mask.${format}`);
    console.log(`🔄 Parameters used:`);
    console.log(`   - Size: 512x512 (exact resize), then about 726x726 once rotated with padding`);
    console.log(`   - Format: PNG`);
    console.log(`   - Rotation: 45 degrees`);
    console.log(`   - Expand: true (padding added)`);
    console.log(`   - Return type: mask (alpha matte)`);
    console.log(`   - Note: bg_color ignored when generating mask`);
}).catch(error => {
    console.error('❌ Error generating mask:', error);
});
