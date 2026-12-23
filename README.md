# [RemBG](https://www.rembg.com) for Node.js

Remove an image background, get an alpha mask, or [add a ground shadow](#ground-shadows) in a single request to [POST /rmbg](https://api.rembg.com/docs#/Background%20Removal/remove_background_rmbg_post).

<img src="https://github.com/Remove-Background-ai/rembg.js/blob/main/media/background-remove-preview.png" alt="Photo before and after background removal" width="400" />

## Quick start

Use Node.js 18.17.0 or later. Get an [API key](https://www.rembg.com/en/api-usage) and set the `REMBG_API_KEY` environment variable on your server.

```bash
npm install @remove-background-ai/rembg.js
```

Save this as `remove.mjs`, put `input.jpg` in the same directory and run `node remove.mjs`.

```js
import { readFile, writeFile } from 'node:fs/promises';
import { rembg } from '@remove-background-ai/rembg.js';

const { image, format } = await rembg({
  apiKey: process.env.REMBG_API_KEY,
  inputImage: await readFile('./input.jpg'),
});

await writeFile(`./result.${format}`, image); // result.webp
```

You pass the image bytes and get the result back in memory: `image` is a `Buffer` and `format` is
`webp` by default. The SDK never reads or writes files, so you decide where the result goes, or
whether it goes to disk at all (an upload, a database, an HTTP response).

## Ground shadows

### Product shadows from any direction

With **shadowNet V5**, you can move the light a full 360° around a product. Lower the light to stretch the shadow, raise it for a tighter contact shadow, or fine-tune the softness and opacity independently.

Set `shadow: true` to get started. The gallery shows just a few of the possible combinations. Each row keeps the same cutout and varies only the light direction and elevation. Select any image to see it at full size.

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

We ran **shadowNet V5** locally on AI-generated product cutouts. All nine examples use `shadow_softness: 0.5` and `shadow_opacity: 75`.

The first column uses the settings below. Change `shadow_direction` to `150` to move the shadow to the right, or raise `shadow_elevation` to `90` for a short shadow under the product.

```js
import { readFile } from 'node:fs/promises';
import { rembg } from '@remove-background-ai/rembg.js';

const { base64Image } = await rembg({
  apiKey: process.env.REMBG_API_KEY,
  inputImage: await readFile('./product.png'),
  options: {
    shadow: true,
    shadow_direction: 30,
    shadow_elevation: 60,
    shadow_softness: 0.5,
    shadow_opacity: 75,
    bg_color: '#FBE5E2', // Use #F2F4DB for the sneaker or #E0EAFF for the headphones.
    returnBase64: true,
  },
});
```

### Shadow defaults

`type` specifies the subject category.

`shadow` controls whether a ground shadow is generated.

- Omitted — shadows are enabled for cars only.
- `true` — enables shadows for all supported subjects.
- `false` — disables shadows for all subjects.

`mask=true` (`returnMask: true`) always returns a shadow-free alpha mask.

Starting with **1.5.0**, you can adjust the light and opacity independently. The SDK sends only the settings you supply. The API selects the remaining defaults after identifying the subject.

| Subject | Direction | Elevation | Softness | Opacity |
| --- | ---: | ---: | ---: | ---: |
| Car | 90° | 85° | 3 | 75% |
| Other subjects with `shadow: true` | 90° | 90° | 3 | 90% |

Softness goes from 0 (hard edges) to 6 (very soft). Opacity goes from 0 to 100: at 100 the shadow's darkest point is black. Use numbers without degree or percent signs.

Non-car subjects cut off by the bottom edge of the photo get no ground shadow.

## Car shadows

Cars use **shadowNet V5** by default. To use the previous car model, pass `{ legacy_shadow: true }` as `options`. It applies only to cars and ignores lighting and opacity controls.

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
import { readFile } from 'node:fs/promises';
import { rembg } from '@remove-background-ai/rembg.js';

const { base64Image } = await rembg({
  apiKey: process.env.REMBG_API_KEY,
  inputImage: await readFile('./fiat-500.jpg'),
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

After installing the package and setting `REMBG_API_KEY`, run the [comparison script](./example/example_car_shadow.mjs) from your project directory. It uses the bundled photo, makes **three API requests**, and saves the results in `./rembg-results/`. You can also pass your own photo path as the last argument.

```bash
node node_modules/@remove-background-ai/rembg.js/example/example_car_shadow.mjs
```

From a source checkout, run `npm run build` followed by `node example/example_car_shadow.mjs`.

## Input and output

`inputImage` accepts a Node.js `Buffer` or an object such as `{ base64: encodedImage }`. The Base64 input can be a raw string or a data URL. To process a file, read it first with `readFile`.

The result is `{ image, format }`: the processed image as a `Buffer` and the format the API returned, in lowercase (`webp`, `png`, `jpeg` or `bmp`), ready to use as a file extension.

For transparency, choose WebP or PNG and omit `bg_color`. JPEG uses a white background unless you set a color. For example, `{ format: 'jpeg', bg_color: '#E8ECF0' }` places the subject and any generated shadow on a light gray background. BMP output is also supported.

With `returnBase64: true`, the SDK converts the binary response to a data URL such as `data:image/webp;base64,...`. The MIME type follows the response format. This mode returns `{ base64Image }` instead.

### Upgrading from 1.x

Version 2 no longer touches the file system: it creates no temporary files, so there is nothing to clean up. The call and every option are unchanged. Two things move to your code:

- **Input:** pass the bytes instead of a path: `inputImage: await readFile('./input.jpg')`. A path now throws an error saying so.
- **Output:** save the returned image instead of copying a temporary file: replace `outputImagePath` and `cleanup()` with ``await writeFile(`result.${format}`, image)``.

`returnBase64: true` works exactly as before.

## API reference

Only `apiKey` and `inputImage` are required. TypeScript users can import the `RembgOptions` type for the optional `options` object.

| Parameter | Default | Description |
| --- | --- | --- |
| `apiKey` | Required | RemBG API key. |
| `inputImage` | Required | Image bytes: a `Buffer` or `{ base64: string }`. |
| `onUploadProgress` | None | Optional callback receiving an Axios upload progress event, e.g. `console.log`. Nothing is logged without it. |
| `onDownloadProgress` | None | Optional callback receiving an Axios download progress event, e.g. `console.log`. Nothing is logged without it. |
| `options.type` | `auto` | Specifies the subject category: `auto`, `car`, `person`, `product` or `animal`. |
| `options.shadow` | Cars only | Controls whether a ground shadow is generated. Omitted — shadows are enabled for cars only. `true` — enables shadows for all supported subjects. `false` — disables shadows for all subjects. |
| `options.shadow_direction` | 90 | Light direction in degrees from 0 to 360, counterclockwise from the right. |
| `options.shadow_elevation` | 85 for cars, 90 otherwise | Light angle above the ground in degrees from 45 to 90. Lower light casts a longer shadow. |
| `options.shadow_softness` | 3 | How soft the shadow's edges are, from 0 (hard) to 6 (soft). |
| `options.shadow_opacity` | 75 for cars, 90 otherwise | How dark the shadow is, in percent from 0 to 100. At 100 its darkest point is black; 0 adds no shadow. |
| `options.legacy_shadow` | `false` | Use the previous car shadow model for cars. It ignores the light settings. |
| `options.format` | `webp` | `webp`, `png`, `jpeg` or `bmp`. Uppercase values also work. |
| `options.returnBase64` | `false` | Return `{ base64Image }`, a Base64 data URL, instead of `{ image, format }`. |
| `options.returnMask` | `false` | Sends `mask=true`, which always returns a shadow-free alpha mask. |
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
  apiKey: process.env.REMBG_API_KEY,
  inputImage: await readFile('./input.jpg'),
  options: { returnMask: true, returnBase64: true, format: 'png', w: 800 },
});
```

![Example alpha mask](https://github.com/Remove-Background-ai/rembg.js/blob/main/media/generated_mask.png)

Find more examples in the [example directory](https://github.com/Remove-Background-ai/rembg.js/tree/main/example).
