import * as fs from 'fs';
import axios, { AxiosProgressEvent, AxiosRequestConfig } from 'axios';
import FormData from 'form-data';
import { file as tmpFile } from 'tmp-promise';
import { Buffer } from 'buffer';

const FORMATS = ['webp', 'png', 'jpeg', 'bmp'] as const;
const SHADOW_FIELDS = [
  'shadow', 'shadow_direction', 'shadow_elevation', 'shadow_softness', 'shadow_opacity',
  'legacy_shadow', 'shadow_light', 'shadow_length',
] as const;
type Format = typeof FORMATS[number];
type InputType = string | Buffer | { base64: string };
export type RembgOptions = {
  /** Use 'auto' for car detection or 'car' to apply the car settings explicitly. */
  type?: 'auto' | 'car' | 'person' | 'product' | 'animal';
  /** Omit for automatic car shadows only. Set true for other subjects too, or false to disable shadows. */
  shadow?: boolean;
  /** Light direction in degrees, counterclockwise from the right (0–360, default 90). */
  shadow_direction?: number;
  /** Degrees above the ground (45–90). Defaults to 85 for cars and 90 for other subjects. */
  shadow_elevation?: number;
  /** Light size (2–8, default 5). Non-car subjects also accept named presets. */
  shadow_softness?: number | 'hard' | 'medium' | 'soft';
  /** Strength in percent (0–160). Defaults to 80 for cars and 100 for other subjects. */
  shadow_opacity?: number;
  /** Use the previous car model, which ignores light and opacity controls. Only affects cars. */
  legacy_shadow?: boolean;
  /** Non-car light preset. Numeric direction and elevation take precedence. */
  shadow_light?: 'front' | 'front-left' | 'front-right' | 'left' | 'right' | 'back' | 'back-left' | 'back-right' | 'top';
  /** Non-car length preset. Ignored for overhead light or an explicit shadow_elevation. */
  shadow_length?: 'short' | 'medium' | 'long';
  /** A mask never includes a generated shadow, even with type set to car. */
  returnMask?: boolean;
  returnBase64?: boolean;
  w?: number;
  h?: number;
  exact_resize?: boolean;
  /** WebP (default), PNG, JPEG or BMP. JPEG uses white unless bg_color is set. */
  format?: Format | Uppercase<Format>;
  angle?: number; // Rotation angle in degrees
  expand?: boolean; // Add padding so rotated images aren't cropped
  bg_color?: string;
}

/**
 * Removes the background from an image using the rembg.com API.
 * 
 * @param apiKey - The API key for rembg.com.
 * @param inputImage - file path, Buffer, or an object with a { base64: string } property.
 * @param onUploadProgress - A callback function to handle upload progress events. Defaults to console.log.
 * @param onDownloadProgress - A callback function to handle download progress events. Defaults to console.log.
 * @param options - Optional image processing and output settings.
 * @param options.type - Subject hint. Defaults to auto detection.
 * @param options.shadow - Enable shadows for all subjects, disable them, or omit for cars only.
 * @param options.shadow_direction - Light direction in degrees (0–360).
 * @param options.shadow_elevation - Light elevation in degrees (45–90).
 * @param options.shadow_softness - Light size (2–8) or a non-car preset.
 * @param options.shadow_opacity - Shadow strength in percent (0–160).
 * @param options.legacy_shadow - Select the previous car model for cars only.
 * @param options.shadow_light - Non-car light position preset.
 * @param options.shadow_length - Non-car shadow length preset.
 * @param options.returnMask - If true, returns only the alpha mask, without a shadow.
 * @param options.returnBase64 - If true, returns the output image as a Base64 data URL.
 * @param options.w - The width of the output image.
 * @param options.h - The height of the output image.
 * @param options.exact_resize - If true, the output image will be resized to the specified width and height.
 * @param options.format - WebP (default), PNG, JPEG or BMP. JPEG defaults to a white background.
 * @param options.angle - Rotation angle in degrees (optional).
 * @param options.expand - Add padding so rotated images aren't cropped (optional, defaults to true).
 * @param options.bg_color - Optional background color in hex (e.g. #FFFFFF).
 * @returns If returnBase64 is true, returns an object with the base64Image property containing the image data URL.
 *          If returnBase64 is false, returns an object with the outputImagePath property containing the path to the output image file,
 *          and the cleanup function to delete the temporary file.
 * @throws Throws an error if the API key is not provided or if the request fails.
 */
export const rembg = async ({
  apiKey,
  inputImage,
  options,
  onUploadProgress = console.log,
  onDownloadProgress = console.log,
}: {
  apiKey: string;
  inputImage: InputType;
  options?: RembgOptions;
  onUploadProgress?: (progressEvent: AxiosProgressEvent) => void;
  onDownloadProgress?: (progressEvent: AxiosProgressEvent) => void;
}) => {
  if (!apiKey) throw new Error(' ⚠️⚠️⚠️ WARNING ⚠️⚠️⚠️: API key not provided, trials will be very limited.');

  const {
    type,
    returnMask = false,
    returnBase64 = false,
    w = 0,
    h = 0,
    exact_resize = false,
    angle,
    expand = true,
    format,
    bg_color
  } = options || {};

  const url = "https://api.rembg.com/rmbg";
  const API_KEY_HEADER = "x-api-key";

  const data = new FormData();

  // Handle different input types
  if (typeof inputImage === 'string') {
    // Input is a file path
    data.append('image', fs.createReadStream(inputImage));
  } else if (Buffer.isBuffer(inputImage)) {
    // Input is a Buffer
    data.append('image', inputImage, { filename: 'image.png' });
  } else if (typeof inputImage === 'object' && 'base64' in inputImage) {
    // Input is a base64 string
    let base64Data = inputImage.base64;
    
    // Remove data URL prefix if present
    if (base64Data.startsWith('data:')) {
      base64Data = base64Data.split(',')[1];
    }
    
    const buffer = Buffer.from(base64Data, 'base64');
    data.append('image', buffer, { filename: 'image.png', contentType: 'image/png' });

  } else {
    throw new Error('Invalid input type. Must be a file path, Buffer, or an object with a base64 property.');
  }


  data.append('exact_resize', exact_resize.toString());
  data.append('w', w);
  data.append('h', h);
  data.append('mask', returnMask.toString());
  if (type !== undefined) {
    data.append('type', type);
  }

  // The API selects defaults after detection. Preserve explicit false and zero overrides.
  for (const field of SHADOW_FIELDS) {
    const value = options?.[field];
    if (value !== undefined) data.append(field, String(value));
  }

  if (angle !== undefined) {
    data.append('angle', angle.toString());
  }
  data.append('expand', expand.toString());
  if (bg_color !== undefined) {
    data.append('bg_color', bg_color);
  }
  
  const requested = format && FORMATS.some(f => f === format.toLowerCase()) ? format : undefined;
  if (requested) data.append('format', requested);

  const config = {
    method: 'post',
    maxBodyLength: Infinity,
    url,
    headers: {
      [API_KEY_HEADER]: apiKey,
      ...data.getHeaders()
    },
    data,
    responseType: 'arraybuffer',
    onUploadProgress,
    onDownloadProgress
  } as AxiosRequestConfig<FormData>;
  try {
    const response = await axios.request(config);
    const contentType = String(response.headers?.['content-type'] ?? '').split(';')[0].trim().toLowerCase();
    const received = FORMATS.find(f => contentType === `image/${f}`);
    const outputFormat = received ?? requested?.toLowerCase() ?? 'webp';
    if (returnBase64) {
      const base64Image = `data:image/${outputFormat};base64,${Buffer.from(response.data).toString('base64')}`;
      return { base64Image };
    } else {
      // Preserve the caller's extension casing when it matches the returned image.
      const extension = requested ?? 'WEBP';
      const postfix = '.' + (extension.toLowerCase() === outputFormat ? extension : outputFormat);
      const { path: outputImagePath, cleanup } = await tmpFile({ prefix: 'rembg-', postfix });
      fs.writeFileSync(outputImagePath, response.data);
      return { outputImagePath, cleanup };
    }
  } catch (error: any) {

    if (error.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      throw new Error(`❌ ${error.response.status} ${error.response.data.toString()}`);
    } else if (error.request) {
      // The request was made but no response was received
      throw new Error(`❌ ${error.message}`);

    } else {
      // Something happened in setting up the request that triggered an Error
      throw new Error(`❌ Request failed ${error.message}`);
    }
  }
}

export default rembg;
