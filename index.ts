import axios, { AxiosProgressEvent, AxiosRequestConfig } from 'axios';
import FormData from 'form-data';
import { Buffer } from 'buffer';

const FORMATS = ['webp', 'png', 'jpeg', 'bmp'] as const;
const SHADOW_FIELDS = [
  'shadow', 'shadow_direction', 'shadow_elevation', 'shadow_softness', 'shadow_opacity',
  'legacy_shadow',
] as const;
type Format = typeof FORMATS[number];
/** The library never reads or writes files: pass the image bytes, and save the result yourself. */
type InputType = Buffer | { base64: string };
export type RembgOptions = {
  /** Specifies the subject category. 'auto', the API default, detects cars. */
  type?: 'auto' | 'car' | 'person' | 'product' | 'animal';
  /**
   * Controls whether a ground shadow is generated. Omitted: shadows are enabled for cars only.
   * true: enables shadows for all supported subjects. false: disables shadows for all subjects.
   */
  shadow?: boolean;
  /** Light direction in degrees, counterclockwise from the right (0–360, default 90). */
  shadow_direction?: number;
  /** Light angle above the ground in degrees (45–90). Lower light casts a longer shadow. Defaults to 85 for cars, 90 otherwise. */
  shadow_elevation?: number;
  /** How soft the shadow's edges are, from 0 (hard) to 6 (soft). Default 3. */
  shadow_softness?: number;
  /** How dark the shadow is, in percent (0–100): at 100 its darkest point is black, 0 adds no shadow. Defaults to 75 for cars, 90 otherwise. */
  shadow_opacity?: number;
  /** Use the previous car shadow model for cars. It ignores the light settings. */
  legacy_shadow?: boolean;
  /** Sends mask=true, which always returns a shadow-free alpha mask. */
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

/** The processed image, ready to save or send on. `format` is the format the API returned. */
export type RembgImage = { image: Buffer; format: Format; base64Image?: undefined };
/** With `returnBase64: true`: the processed image as a data URL. */
export type RembgBase64Image = { base64Image: string; image?: undefined; format?: undefined };

export type RembgArgs = {
  apiKey: string;
  inputImage: InputType;
  options?: RembgOptions;
  onUploadProgress?: (progressEvent: AxiosProgressEvent) => void;
  onDownloadProgress?: (progressEvent: AxiosProgressEvent) => void;
};

/**
 * Removes the background from an image using the rembg.com API.
 * 
 * @param apiKey - The API key for rembg.com.
 * @param inputImage - The image bytes: a Buffer, or an object with a { base64: string } property.
 *                     To use a file, read it first, e.g. `await readFile('photo.jpg')`.
 * @param onUploadProgress - Optional callback for upload progress events, e.g. console.log. Nothing is logged without it.
 * @param onDownloadProgress - Optional callback for download progress events, e.g. console.log. Nothing is logged without it.
 * @param options - Optional image processing and output settings.
 * @param options.type - Specifies the subject category. Defaults to auto, which detects cars.
 * @param options.shadow - Controls whether a ground shadow is generated: omitted for cars only, true for all supported subjects, false for none.
 * @param options.shadow_direction - Light direction in degrees (0–360).
 * @param options.shadow_elevation - Light elevation in degrees (45–90).
 * @param options.shadow_softness - Edge softness, 0 (hard) to 6 (soft).
 * @param options.shadow_opacity - Shadow darkness in percent (0–100); 100 makes its darkest point black.
 * @param options.legacy_shadow - Use the previous car shadow model for cars.
 * @param options.returnMask - If true, sends mask=true, which always returns a shadow-free alpha mask.
 * @param options.returnBase64 - If true, returns the output image as a Base64 data URL.
 * @param options.w - The width of the output image.
 * @param options.h - The height of the output image.
 * @param options.exact_resize - If true, the output image will be resized to the specified width and height.
 * @param options.format - WebP (default), PNG, JPEG or BMP. JPEG defaults to a white background.
 * @param options.angle - Rotation angle in degrees (optional).
 * @param options.expand - Add padding so rotated images aren't cropped (optional, defaults to true).
 * @param options.bg_color - Optional background color in hex (e.g. #FFFFFF).
 * @returns `{ image, format }`: the processed image as a Buffer and its format, for you to save, e.g.
 *          `await writeFile(`result.${format}`, image)`. Nothing is written to disk.
 *          If returnBase64 is true, `{ base64Image }` with the image as a data URL instead.
 * @throws Throws an error if the API key is not provided, the input is not image bytes, or the request fails.
 */
export function rembg(args: RembgArgs & { options: RembgOptions & { returnBase64: true } }): Promise<RembgBase64Image>;
export function rembg(args: RembgArgs & { options?: RembgOptions & { returnBase64?: false } }): Promise<RembgImage>;
export function rembg(args: RembgArgs): Promise<RembgImage | RembgBase64Image>;
export async function rembg({
  apiKey,
  inputImage,
  options,
  onUploadProgress,
  onDownloadProgress,
}: RembgArgs): Promise<RembgImage | RembgBase64Image> {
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
    // Version 1 read file paths itself. Say how to pass the bytes instead of failing obscurely.
    throw new Error('Invalid input type. rembg.js no longer reads files: pass the image bytes, e.g. inputImage: await readFile(path), or { base64 }.');
  } else if (Buffer.isBuffer(inputImage)) {
    // Input is a Buffer
    data.append('image', inputImage, { filename: 'image.png' });
  } else if (typeof inputImage === 'object' && inputImage !== null && 'base64' in inputImage) {
    // Input is a base64 string
    let base64Data = inputImage.base64;
    
    // Remove data URL prefix if present
    if (base64Data.startsWith('data:')) {
      base64Data = base64Data.split(',')[1];
    }
    
    const buffer = Buffer.from(base64Data, 'base64');
    data.append('image', buffer, { filename: 'image.png', contentType: 'image/png' });

  } else {
    throw new Error('Invalid input type. Must be a Buffer or an object with a base64 property.');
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

  // The form goes as one Buffer, not as a stream. With axios 1.23 a streamed form, sent through a progress
  // callback or a maxBodyLength (even Infinity), left the connection in use after the response, and a script then
  // kept running for minutes after its last request. The image is in memory already, so nothing is lost.
  const body = data.getBuffer();
  const config = {
    method: 'post',
    url,
    headers: {
      [API_KEY_HEADER]: apiKey,
      ...data.getHeaders(),
      'Content-Length': body.length,
    },
    data: body,
    responseType: 'arraybuffer',
    onUploadProgress,
    onDownloadProgress
  } as AxiosRequestConfig<Buffer>;
  try {
    const response = await axios.request(config);
    const contentType = String(response.headers?.['content-type'] ?? '').split(';')[0].trim().toLowerCase();
    const received = FORMATS.find(f => contentType === `image/${f}`);
    const outputFormat: Format = received ?? (requested?.toLowerCase() as Format | undefined) ?? 'webp';
    const image = Buffer.isBuffer(response.data) ? response.data : Buffer.from(response.data);
    if (returnBase64) {
      return { base64Image: `data:image/${outputFormat};base64,${image.toString('base64')}` };
    }
    // The caller decides where, and whether, to save it: no temporary file is created.
    return { image, format: outputFormat };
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
