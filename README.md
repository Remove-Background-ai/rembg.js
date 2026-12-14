# [RemBG](https://www.rembg.com) for Node.js

Remove an image background, get an alpha mask, or [add a ground shadow to a car](#car-shadows) in a single request to [POST /rmbg](https://api.rembg.com/docs#/Background%20Removal/remove_background_rmbg_post).

<img src="https://github.com/Remove-Background-ai/rembg.js/blob/main/media/background-remove-preview.png" alt="Photo before and after background removal" width="400" />

## Quick start

Use Node.js 18.17.0 or later. Get an [API key](https://www.rembg.com/en/api-usage) and set the `API_KEY` environment variable on your server.

```bash
npm install @remove-background-ai/rembg.js
```

Save this as `remove.mjs`, put `input.jpg` in the same directory and run `node remove.mjs`.

```js
import { copyFile } from 'node:fs/promises';
import { rembg } from '@remove-background-ai/rembg.js';

const { outputImagePath, cleanup } = await rembg({
  apiKey: process.env.API_KEY,
  inputImage: './input.jpg',
});

try {
  await copyFile(outputImagePath, './result.webp');
} finally {
  await cleanup();
}
```

The default output is a temporary WebP file. Call `cleanup()` after saving or using the file.

## Car shadows

By default, the API adds a ground shadow only when it detects a car. Leave out `options.type` or set it to `'auto'` for mixed uploads. Since **1.4.0**, you can override detection with `options.type`.

### With and without a shadow

Both requests use the same Fiat 500 photo and white background. Change only `type` and compare the area under the tires and front bumper.

<table>
  <tr>
    <th width="50%">Plain cutout</th>
    <th width="50%">Ground shadow</th>
  </tr>
  <tr>
    <td><a href="./example/fiat-500/no-shadow.webp"><img src="./example/fiat-500/no-shadow.webp" alt="Blue Fiat 500 on white without a shadow" /></a></td>
    <td><a href="./example/fiat-500/with-shadow.webp"><img src="./example/fiat-500/with-shadow.webp" alt="Blue Fiat 500 on white with a soft shadow beneath the tires and front bumper" /></a></td>
  </tr>
  <tr>
    <td align="center"><code>type: 'product'</code></td>
    <td align="center"><code>type: 'car'</code></td>
  </tr>
</table>

Use `'car'` to force a car shadow and `'product'` to skip it, even for a car. The `'person'` and `'animal'` hints also skip shadows. With `returnMask: true`, the API always returns a shadow-free alpha mask.

### Sunset orange in one request

Set `type: 'car'` and `bg_color: '#FF8A4C'` to place the car and its shadow on a solid sunset-orange background.

<table>
  <tr>
    <th width="50%">Original photo</th>
    <th width="50%">Shadow on sunset orange</th>
  </tr>
  <tr>
    <td><a href="./example/fiat-500/fiat-500.jpg"><img src="./example/fiat-500/fiat-500.jpg" alt="Original blue Fiat 500 parked in front of other cars" /></a></td>
    <td><a href="./example/fiat-500/sunset-orange.webp"><img src="./example/fiat-500/sunset-orange.webp" alt="Blue Fiat 500 with a ground shadow on a sunset-orange background" /></a></td>
  </tr>
</table>

```js
import { rembg } from '@remove-background-ai/rembg.js';

const { base64Image } = await rembg({
  apiKey: process.env.API_KEY,
  inputImage: './fiat-500.jpg',
  options: {
    type: 'car',
    bg_color: '#FF8A4C',
    format: 'webp',
    w: 1200,
    returnBase64: true,
  },
});
```

[Download the original photo](./example/fiat-500/fiat-500.jpg) to run this snippet. The [Fiat 500 photograph by Hatsukari715](https://commons.wikimedia.org/wiki/File:2008_Fiat_500_01.JPG) is in the public domain. The three processed images are direct API responses.

### Run all three examples

After installing the package and setting `API_KEY`, run the [comparison script](./example/example_car_shadow.mjs) from your project directory. It uses the bundled photo, makes **three API requests**, and saves the results in `./rembg-results/`. You can also pass your own photo path as the last argument.

```bash
node node_modules/@remove-background-ai/rembg.js/example/example_car_shadow.mjs
```

From a source checkout, run `npm run build` followed by `node example/example_car_shadow.mjs`.

## Input and output

`inputImage` accepts a file path, a Node.js `Buffer`, or an object such as `{ base64: encodedImage }`. The Base64 input can be a raw string or a data URL.

For transparency, choose WebP or PNG and omit `bg_color`. JPEG uses a white background unless you set a color. For example, `{ format: 'jpeg', bg_color: '#E8ECF0' }` places the subject and any generated shadow on a light gray background. BMP output is also supported.

With `returnBase64: true`, the SDK converts the binary response to a data URL such as `data:image/webp;base64,...`. The MIME type follows the response format. This mode returns `{ base64Image }` and creates no temporary file.

## API reference

Only `apiKey` and `inputImage` are required. TypeScript users can import the `RembgOptions` type for the optional `options` object.

| Parameter | Default | Description |
| --- | --- | --- |
| `apiKey` | Required | RemBG API key. |
| `inputImage` | Required | File path, buffer or `{ base64: string }`. |
| `onUploadProgress` | `console.log` | Optional callback receiving an Axios upload progress event. |
| `onDownloadProgress` | `console.log` | Optional callback receiving an Axios download progress event. |
| `options.type` | `auto` | Subject hint. Supports `auto`, `car`, `person`, `product` and `animal`. |
| `options.format` | `webp` | `webp`, `png`, `jpeg` or `bmp`. Uppercase values also work. |
| `options.returnBase64` | `false` | Return the image as a Base64 data URL. |
| `options.returnMask` | `false` | Send `mask=true` to return only the alpha mask, with no background or shadow. |
| `options.w` | `0` | Target width in pixels. Zero leaves width unspecified. |
| `options.h` | `0` | Target height in pixels. Zero leaves height unspecified. |
| `options.exact_resize` | `false` | Force the exact width and height. This can change the aspect ratio. |
| `options.angle` | `0` | Rotate the result in degrees. |
| `options.expand` | `true` | Expand the canvas to fit the rotated image. |
| `options.bg_color` | Omitted | Background color in hex, for example `#FFFFFF`. Omit for masks. |

## Alpha mask example

```js
import { readFile } from 'node:fs/promises';
import { rembg } from '@remove-background-ai/rembg.js';

const { base64Image } = await rembg({
  apiKey: process.env.API_KEY,
  inputImage: await readFile('./input.jpg'),
  options: { returnMask: true, returnBase64: true, format: 'png', w: 800 },
});
```

![Example alpha mask](https://github.com/Remove-Background-ai/rembg.js/blob/main/media/generated_mask.png)

Find more examples in the [example directory](https://github.com/Remove-Background-ai/rembg.js/tree/main/example).
