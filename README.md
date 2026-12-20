# [RemBG](https://www.rembg.com) for Node.js

Remove an image background, get an alpha mask, or [add a ground shadow](#ground-shadows) in a single request to [POST /rmbg](https://api.rembg.com/docs#/Background%20Removal/remove_background_rmbg_post).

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

## Ground shadows

### Product shadows from any direction

With **shadowNet V5**, you can move the light a full 360° around a product. Lower the light to stretch the shadow, raise it for a tighter contact shadow, or fine-tune the softness and opacity independently.

Set `type: 'product'` and `shadow: true` to get started. The gallery shows just a few of the possible combinations. Each row keeps the same cutout and varies only the light direction and elevation. Select any image to see it at full size.

<table>
  <tr>
    <th width="33.33%">Light from the right<br><sub>30° direction · 60° elevation</sub></th>
    <th width="33.33%">Overhead light<br><sub>90° direction · 90° elevation</sub></th>
    <th width="33.33%">Light from the left<br><sub>150° direction · 60° elevation</sub></th>
  </tr>
  <tr>
    <td><a href="./example/product-shadows/handbag-30.webp"><img src="./example/product-shadows/handbag-30.webp" alt="Cherry-red leather handbag with a shadow cast to the left" /></a></td>
    <td><a href="./example/product-shadows/handbag-90.webp"><img src="./example/product-shadows/handbag-90.webp" alt="Cherry-red leather handbag with a shadow directly underneath" /></a></td>
    <td><a href="./example/product-shadows/handbag-150.webp"><img src="./example/product-shadows/handbag-150.webp" alt="Cherry-red leather handbag with a shadow cast to the right" /></a></td>
  </tr>
  <tr>
    <td><a href="./example/product-shadows/sneaker-30.webp"><img src="./example/product-shadows/sneaker-30.webp" alt="Ivory sneaker with a lime heel with a shadow cast to the left" /></a></td>
    <td><a href="./example/product-shadows/sneaker-90.webp"><img src="./example/product-shadows/sneaker-90.webp" alt="Ivory sneaker with a lime heel with a shadow directly underneath" /></a></td>
    <td><a href="./example/product-shadows/sneaker-150.webp"><img src="./example/product-shadows/sneaker-150.webp" alt="Ivory sneaker with a lime heel with a shadow cast to the right" /></a></td>
  </tr>
  <tr>
    <td><a href="./example/product-shadows/headphones-30.webp"><img src="./example/product-shadows/headphones-30.webp" alt="Cobalt-blue headphones with a shadow cast to the left" /></a></td>
    <td><a href="./example/product-shadows/headphones-90.webp"><img src="./example/product-shadows/headphones-90.webp" alt="Cobalt-blue headphones with a shadow directly underneath" /></a></td>
    <td><a href="./example/product-shadows/headphones-150.webp"><img src="./example/product-shadows/headphones-150.webp" alt="Cobalt-blue headphones with a shadow cast to the right" /></a></td>
  </tr>
</table>

We ran **shadowNet V5** locally on AI-generated product cutouts. All nine examples use `shadow_softness: 2.5` and `shadow_opacity: 85`.

The first column uses the settings below. Change `shadow_direction` to `150` to move the shadow to the right, or raise `shadow_elevation` to `90` for a short shadow under the product.

```js
import { rembg } from '@remove-background-ai/rembg.js';

const { base64Image } = await rembg({
  apiKey: process.env.API_KEY,
  inputImage: './product.png',
  options: {
    type: 'product',
    shadow: true,
    shadow_direction: 30,
    shadow_elevation: 60,
    shadow_softness: 2.5,
    shadow_opacity: 85,
    bg_color: '#FBE5E2', // Use #F2F4DB for the sneaker or #E0EAFF for the headphones.
    returnBase64: true,
  },
});
```

### Shadow defaults

The API adds a shadow to cars automatically. Leave out `type` for automatic detection or set `type: 'car'` to apply the car settings explicitly. For other subjects, set `shadow: true`. Use `shadow: false` for a plain cutout of any subject. Masks never include shadows.

Starting with **1.5.0**, you can adjust the light and opacity independently. The SDK sends only the settings you supply. The API selects the remaining defaults after identifying the subject.

| Subject | Direction | Elevation | Softness | Opacity |
| --- | ---: | ---: | ---: | ---: |
| Car | 90° | 85° | 5 | 80% |
| Other subjects with `shadow: true` | 90° | 90° | 5 | 100% |

Use numbers without degree or percent signs.

Non-car subjects cut off by the bottom edge of the photo get no ground shadow. For a preset, try `{ shadow: true, shadow_light: 'front-left', shadow_length: 'long', shadow_softness: 'soft' }`. Numeric direction and elevation override the corresponding presets.

## Car shadows

Cars use **shadowNet V5** by default. To use the previous car model, pass `{ type: 'car', legacy_shadow: true }` as `options`. The previous model ignores lighting and opacity controls. With `type: 'auto'`, the legacy option applies only to detected cars.

### With and without a shadow

Compare the area under the tires and front bumper. The bundled photos show the previous car model. The example script uses the current default.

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
    <td align="center"><code>shadow: false</code></td>
    <td align="center"><code>shadow: true</code></td>
  </tr>
</table>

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
| `options.shadow` | Cars only | Set `true` for other subjects too or `false` to disable shadows. |
| `options.shadow_direction` | 90 | Light direction from 0 to 360° counterclockwise from the right. |
| `options.shadow_elevation` | 85 for cars, 90 otherwise | Angle above the ground from 45 to 90°. |
| `options.shadow_softness` | 5 | Light size from 2 to 8. Higher values soften the edges. Non-car presets `hard`, `medium` and `soft` correspond to 2, 5 and 8. |
| `options.shadow_opacity` | 80 for cars, 100 otherwise | Strength from 0 to 160%. Values above 100 darken the shadow. |
| `options.legacy_shadow` | `false` | Use the previous car model for cars only. |
| `options.shadow_light` | Omitted | Non-car preset. Use `front`, `front-left`, `front-right`, `left`, `right`, `back`, `back-left`, `back-right` or `top`. |
| `options.shadow_length` | Omitted | Non-car preset. Use `short` (85°), `medium` (65°) or `long` (45°). Ignored with `shadow_light: 'top'` or an explicit elevation. |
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
