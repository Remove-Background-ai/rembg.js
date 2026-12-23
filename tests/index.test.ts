import axios from "axios";
import MockAdapter from 'axios-mock-adapter';
import FormData from 'form-data';
import { readFileSync } from 'fs';
import { join } from 'path';
import { rembg, RembgOptions } from '../index';

const mockAxios = new MockAdapter(axios);


describe('rembg', () => {
  beforeEach(() => {
    mockAxios.reset();
    jest.clearAllMocks();
  });

  it('should throw an error if apiKey is not provided', async () => {
    await expect(rembg({
      apiKey: '',
      inputImage: Buffer.from('input image'),
    })).rejects.toThrowError('⚠️⚠️⚠️ WARNING ⚠️⚠️⚠️: API key not provided, trials will be very limited.');
  });

  it('defaults to a WebP data URL when there is no response content type', async () => {
    // Mock the axios request
    const axiosMock = jest.spyOn(axios, 'request').mockResolvedValueOnce({
      data: Buffer.from('image data'),
    });

    const result = await rembg({
      apiKey: 'your-api-key',
      inputImage: Buffer.from('input image'),
      options: {
        returnBase64: true,
      },
    });

    expect(result).toEqual({
      base64Image: 'data:image/webp;base64,aW1hZ2UgZGF0YQ==',
    });

    expect(axiosMock).toHaveBeenCalledWith(expect.objectContaining({
      responseType: 'arraybuffer',
    }));
  });

  it('returns the image bytes and their format for the caller to save', async () => {
    // Mock the axios request
    const axiosMock = jest.spyOn(axios, 'request').mockResolvedValueOnce({
      data: Buffer.from('image data'),
    });
 
    const result = await rembg({
      apiKey: 'your-api-key',
      inputImage: Buffer.from('input image'),
      options: {
        returnBase64: false,
        format: "png"
      },
    });

    expect(result).toEqual({ image: Buffer.from('image data'), format: 'png' });
    expect(Buffer.isBuffer(result.image)).toBe(true);

    expect(axiosMock).toHaveBeenCalledWith(expect.objectContaining({
      responseType: 'arraybuffer',
    }));
    axiosMock.mockRestore();

  });

  it('never reads or writes files itself', () => {
    const source = readFileSync(join(__dirname, '../index.ts'), 'utf8');
    expect(source).not.toMatch(/from ['"](?:node:)?fs(?:\/promises)?['"]|require\(['"](?:node:)?fs|tmp-promise/);
  });

  it('refuses a file path and says how to pass the bytes instead', async () => {
    const axiosMock = jest.spyOn(axios, 'request');
    await expect(rembg({
      apiKey: 'your-api-key',
      // @ts-expect-error Version 1 accepted a path; JavaScript callers may still pass one.
      inputImage: './input.jpg',
    })).rejects.toThrowError('rembg.js no longer reads files: pass the image bytes, e.g. inputImage: await readFile(path)');
    expect(axiosMock).not.toHaveBeenCalled();
    axiosMock.mockRestore();
  });

  it('should return the right format=WEBP', async () => {
    // Mock the axios request
    const axiosMock = jest.spyOn(axios, 'request').mockResolvedValueOnce({
      data: Buffer.from('image data'),
    });
 
    const result = await rembg({
      apiKey: 'your-api-key',
      inputImage: Buffer.from('input image'),
      options: {
        returnBase64: false,
        // format: "png"  no format selected => default to WEBP
      },
    });

    expect(result).toEqual({ image: Buffer.from('image data'), format: 'webp' });

    expect(axiosMock).toHaveBeenCalledWith(expect.objectContaining({
      responseType: 'arraybuffer',
    }));
    axiosMock.mockRestore();
  });

  it('should return the right format=PNG', async () => {
    // Mock the axios request
    const axiosMock = jest.spyOn(axios, 'request').mockResolvedValueOnce({
      data: Buffer.from('image data'),
    });
 
    const result = await rembg({
      apiKey: 'your-api-key',
      inputImage: Buffer.from('input image'),
      options: {
        returnBase64: false,
        format: 'PNG'
      },
    });

    // The returned format is always lowercase, ready for a file extension.
    expect(result).toEqual({ image: Buffer.from('image data'), format: 'png' });

    expect(axiosMock).toHaveBeenCalledWith(expect.objectContaining({
      responseType: 'arraybuffer',
    }));
    axiosMock.mockRestore();
  });


  it('should throw an error if the request fails', async () => {
    // Mock the axios request
    const axiosMock = jest.spyOn(axios, 'request').mockRejectedValueOnce({
      message: 'Request failed',
    });

    await expect(rembg({
      apiKey: 'your-api-key',
      inputImage: Buffer.from('input image'),
    })).rejects.toThrowError('❌ Request failed');

    expect(axiosMock).toHaveBeenCalledWith(expect.objectContaining({
      responseType: 'arraybuffer',
    }));
  });

  it('should throw an error if the server responds with an error status code', async () => {
    // Mock the axios request
    const axiosMock = jest.spyOn(axios, 'request').mockRejectedValueOnce({
      response: {
        status: 500,
        data: 'Internal Server Error',
      },
    });

    await expect(rembg({
      apiKey: 'your-api-key',
      inputImage: Buffer.from('input image'),
    })).rejects.toThrowError('❌ 500 Internal Server Error');

    expect(axiosMock).toHaveBeenCalledWith(expect.objectContaining({
      responseType: 'arraybuffer',
    }));
  });

  it('should throw an error if no response is received', async () => {
    // Mock the axios request
    const axiosMock = jest.spyOn(axios, 'request').mockRejectedValueOnce({
      request: {},
    });

    await expect(rembg({
      apiKey: 'your-api-key',
      inputImage: Buffer.from('input image'),
    })).rejects.toThrowError();

    expect(axiosMock).toHaveBeenCalledWith(expect.objectContaining({
      responseType: 'arraybuffer',
    }));
  });

  // test if a request contains "x-api-key" header with the provided API key
  it('should send a request with the API key header', async () => {
    // Mock the axios request
    const axiosMock = jest.spyOn(axios, 'request').mockResolvedValueOnce({
      data: Buffer.from('image data'),
    });

    await rembg({
      apiKey: 'your-api-key',
      inputImage: Buffer.from('input image'),
    });

    expect(axiosMock).toHaveBeenCalledWith(expect.objectContaining({
      headers: expect.objectContaining({
        'x-api-key': 'your-api-key',
      }),
    }));
  });
  it('should send a request with the mask field in the form data', async () => {
    // Spy on FormData.prototype.append
    const appendSpy = jest.spyOn(FormData.prototype, 'append');

    // Mock the axios request
    const axiosMock = jest.spyOn(axios, 'request').mockResolvedValueOnce({
      data: Buffer.from('image data'),
    });

    await rembg({
      apiKey: 'your-api-key',
      inputImage: Buffer.from('input image'),
      onUploadProgress: () => {},
      onDownloadProgress: () => {},
      options: {
        returnMask: true,
        returnBase64: false
      },
    });

    // Check if FormData was called with the 'mask' field
    expect(appendSpy).toHaveBeenCalledWith('image', expect.any(Buffer), { filename: 'image.png' });
    expect(appendSpy).toHaveBeenCalledWith('mask', 'true');

    // The form is sent as one Buffer
    expect(axiosMock).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.any(Buffer),
    }));

    // Restore mocks
    jest.restoreAllMocks();
  });

  it('should handle buffer input', async () => {
    const axiosMock = jest.spyOn(axios, 'request').mockResolvedValueOnce({
      data: Buffer.from('processed image data'),
    });

    const inputBuffer = Buffer.from('input image data');

    // Mock FormData
    const mockAppend = jest.fn();
    jest.spyOn(FormData.prototype, 'append').mockImplementation(mockAppend);

    const result = await rembg({
      apiKey: 'your-api-key',
      inputImage: inputBuffer,
    });

    expect(result).toEqual({ image: Buffer.from('processed image data'), format: 'webp' });

    expect(axiosMock).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.any(Buffer),
    }));

    // Check if the FormData.append was called with the correct arguments
    expect(mockAppend).toHaveBeenCalledWith('image', inputBuffer, { filename: 'image.png' });


    axiosMock.mockRestore();
  });


  // New tests for base64 input
  it('should handle base64 input', async () => {
    const axiosMock = jest.spyOn(axios, 'request').mockResolvedValueOnce({
      data: Buffer.from('processed image data'),
    });

    const base64Input = { base64: 'aW5wdXQgaW1hZ2UgZGF0YQ==' }; // "input image data" in base64

    const result = await rembg({
      apiKey: 'your-api-key',
      inputImage: base64Input,
    });

    expect(result).toEqual({ image: Buffer.from('processed image data'), format: 'webp' });

    expect(axiosMock).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.any(Buffer),
    }));

    // Check if the FormData was created with the buffer from base64
    const formDataAppendSpy = jest.spyOn(FormData.prototype, 'append');
    expect(formDataAppendSpy).toHaveBeenCalledWith(
      'image', 
      expect.any(Buffer), 
      { filename: 'image.png', contentType: "image/png"},
    );

    axiosMock.mockRestore();
    formDataAppendSpy.mockRestore();
  });

  // Test for invalid input type
  it('should throw an error for invalid input type', async () => {
    await expect(rembg({
      apiKey: 'your-api-key',
      // @ts-expect-error Check invalid JavaScript input at runtime.
      inputImage: 123,
    })).rejects.toThrowError('Invalid input type. Must be a Buffer or an object with a base64 property.');
  });

  it.each([null, undefined, {}])('refuses %p as input with the same message', async (inputImage) => {
    await expect(rembg({
      apiKey: 'your-api-key',
      // @ts-expect-error Check invalid JavaScript input at runtime.
      inputImage,
    })).rejects.toThrowError('Invalid input type. Must be a Buffer or an object with a base64 property.');
  });

  describe('Subject hints, shadows and output formats', () => {
    const input = { apiKey: 'test-key', inputImage: Buffer.from('input') };

    afterEach(() => { jest.restoreAllMocks(); });

    async function capture(options?: RembgOptions) {
      const request = jest.spyOn(axios, 'request').mockResolvedValueOnce({ data: Buffer.from('image data') });
      const result = await rembg({ ...input, options });
      const { data, headers } = request.mock.calls[0][0];
      if (!Buffer.isBuffer(data)) throw new Error('Expected the multipart body as one Buffer');
      return { result, body: data.toString(), headers: headers as Record<string, unknown>, length: data.length };
    }

    it('sends the form as one Buffer with its boundary and exact length', async () => {
      const { body, headers, length } = await capture({ shadow: true, shadow_softness: 3 });
      const boundary = String(headers['content-type']).match(/^multipart\/form-data; boundary=(\S+)$/)?.[1];
      expect(boundary).toBeTruthy();
      expect(body.startsWith(`--${boundary}\r\n`)).toBe(true);
      expect(body.endsWith(`--${boundary}--\r\n`)).toBe(true);
      expect(headers['Content-Length']).toBe(length);
      expect(headers['x-api-key']).toBe('test-key');
    });

    it('leaves detection and format selection to the server by default', async () => {
      const { body } = await capture();
      expect(body).not.toContain('name="type"');
      expect(body).not.toContain('name="format"');
      expect(body).not.toMatch(/name="(?:legacy_)?shadow/);
    });

    it.each(['auto', 'car', 'person', 'product', 'animal'] as const)(
      'sends type=%s as a multipart field', async (type) => {
        const { body } = await capture({ type });
        expect(body).toContain(`name="type"\r\n\r\n${type}\r\n`);
      }
    );

    it('sends numeric lighting controls without changing the product hint', async () => {
      const { body } = await capture({
        type: 'product', shadow: true, shadow_direction: 0, shadow_elevation: 60,
        shadow_softness: 3.5, shadow_opacity: 0, legacy_shadow: false,
      });
      expect(body).toContain('name="type"\r\n\r\nproduct\r\n');
      expect(body).toContain('name="shadow"\r\n\r\ntrue\r\n');
      expect(body).toContain('name="shadow_direction"\r\n\r\n0\r\n');
      expect(body).toContain('name="shadow_elevation"\r\n\r\n60\r\n');
      expect(body).toContain('name="shadow_softness"\r\n\r\n3.5\r\n');
      expect(body).toContain('name="shadow_opacity"\r\n\r\n0\r\n');
      expect(body).toContain('name="legacy_shadow"\r\n\r\nfalse\r\n');
    });

    it('allows disabling an automatic car shadow', async () => {
      const { body } = await capture({ type: 'car', shadow: false });
      expect(body).toContain('name="shadow"\r\n\r\nfalse\r\n');
      expect(body).not.toContain('name="shadow_');
    });

    it('can select the legacy car model without forcing detection or shadow defaults', async () => {
      const { body } = await capture({ legacy_shadow: true });
      expect(body).toContain('name="legacy_shadow"\r\n\r\ntrue\r\n');
      expect(body).not.toContain('name="type"');
      expect(body).not.toContain('name="shadow');
    });

    it('leaves other settings to the server for partial overrides', async () => {
      const { body } = await capture({ shadow_opacity: 70, shadow_elevation: undefined });
      expect(body).toContain('name="shadow_opacity"\r\n\r\n70\r\n');
      expect(body).not.toContain('name="shadow"');
      expect(body).not.toContain('name="shadow_elevation"');
      expect(body).not.toContain('name="legacy_shadow"');
    });

    it('preserves the mask request even with explicit shadow settings', async () => {
      const { body } = await capture({ type: 'car', shadow: true, returnMask: true });
      expect(body).toContain('name="mask"\r\n\r\ntrue\r\n');
    });

    it.each(['webp', 'WEBP', 'png', 'PNG', 'jpeg', 'JPEG', 'bmp', 'BMP'] as const)(
      'sends %s and uses that MIME type when the header is missing', async (format) => {
        const { body, result } = await capture({ format, returnBase64: true });
        expect(body).toContain(`name="format"\r\n\r\n${format}\r\n`);
        expect(body).not.toContain('name="return_base64"');
        expect(result.base64Image).toBe(`data:image/${format.toLowerCase()};base64,aW1hZ2UgZGF0YQ==`);
      }
    );

    it('uses the response MIME type for both the data URL and the returned format', async () => {
      jest.spyOn(axios, 'request').mockResolvedValue({
        headers: { 'content-type': 'image/jpeg; charset=binary' },
        data: Buffer.from('image data'),
      });
      const result = await rembg({ ...input, options: { format: 'png', returnBase64: true } });
      expect(result.base64Image).toBe('data:image/jpeg;base64,aW1hZ2UgZGF0YQ==');
      const { format } = await rembg({ ...input, options: { format: 'png' } });
      expect(format).toBe('jpeg');
    });
  });

  // Tests for new parameters: angle, expand, bg_color
  describe('New parameters (angle, expand, bg_color)', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should send angle parameter when provided', async () => {
      const appendSpy = jest.spyOn(FormData.prototype, 'append');
      const axiosMock = jest.spyOn(axios, 'request').mockResolvedValueOnce({
        data: Buffer.from('image data'),
      });

      await rembg({
        apiKey: 'your-api-key',
        inputImage: Buffer.from('input image'),
        onUploadProgress: () => {},
        onDownloadProgress: () => {},
        options: {
          angle: 90,
        },
      });

      expect(appendSpy).toHaveBeenCalledWith('angle', '90');
      axiosMock.mockRestore();
      appendSpy.mockRestore();
    });

    it('should NOT send angle parameter when not provided', async () => {
      const appendSpy = jest.spyOn(FormData.prototype, 'append');
      const axiosMock = jest.spyOn(axios, 'request').mockResolvedValueOnce({
        data: Buffer.from('image data'),
      });

      await rembg({
        apiKey: 'your-api-key',
        inputImage: Buffer.from('input image'),
        onUploadProgress: () => {},
        onDownloadProgress: () => {},
        options: {},
      });

      expect(appendSpy).not.toHaveBeenCalledWith('angle', expect.anything());
      axiosMock.mockRestore();
      appendSpy.mockRestore();
    });

    it('should send expand parameter when explicitly provided as true', async () => {
      const appendSpy = jest.spyOn(FormData.prototype, 'append');
      const axiosMock = jest.spyOn(axios, 'request').mockResolvedValueOnce({
        data: Buffer.from('image data'),
      });

      await rembg({
        apiKey: 'your-api-key',
        inputImage: Buffer.from('input image'),
        onUploadProgress: () => {},
        onDownloadProgress: () => {},
        options: {
          expand: true,
        },
      });

      expect(appendSpy).toHaveBeenCalledWith('expand', 'true');
      axiosMock.mockRestore();
      appendSpy.mockRestore();
    });

    it('should send expand parameter when explicitly provided as false', async () => {
      const appendSpy = jest.spyOn(FormData.prototype, 'append');
      const axiosMock = jest.spyOn(axios, 'request').mockResolvedValueOnce({
        data: Buffer.from('image data'),
      });

      await rembg({
        apiKey: 'your-api-key',
        inputImage: Buffer.from('input image'),
        onUploadProgress: () => {},
        onDownloadProgress: () => {},
        options: {
          expand: false,
        },
      });

      expect(appendSpy).toHaveBeenCalledWith('expand', 'false');
      axiosMock.mockRestore();
      appendSpy.mockRestore();
    });

    it('should send expand parameter with default value "true" when not provided', async () => {
      const appendSpy = jest.spyOn(FormData.prototype, 'append');
      const axiosMock = jest.spyOn(axios, 'request').mockResolvedValueOnce({
        data: Buffer.from('image data'),
      });

      await rembg({
        apiKey: 'your-api-key',
        inputImage: Buffer.from('input image'),
        onUploadProgress: () => {},
        onDownloadProgress: () => {},
        options: {},
      });

      expect(appendSpy).toHaveBeenCalledWith('expand', 'true');
      axiosMock.mockRestore();
      appendSpy.mockRestore();
    });

    it('should send bg_color parameter when provided', async () => {
      const appendSpy = jest.spyOn(FormData.prototype, 'append');
      const axiosMock = jest.spyOn(axios, 'request').mockResolvedValueOnce({
        data: Buffer.from('image data'),
      });

      await rembg({
        apiKey: 'your-api-key',
        inputImage: Buffer.from('input image'),
        onUploadProgress: () => {},
        onDownloadProgress: () => {},
        options: {
          bg_color: 'blue',
        },
      });

      expect(appendSpy).toHaveBeenCalledWith('bg_color', 'blue');
      axiosMock.mockRestore();
      appendSpy.mockRestore();
    });

    it('should send bg_color parameter with hex color when provided', async () => {
      const appendSpy = jest.spyOn(FormData.prototype, 'append');
      const axiosMock = jest.spyOn(axios, 'request').mockResolvedValueOnce({
        data: Buffer.from('image data'),
      });

      await rembg({
        apiKey: 'your-api-key',
        inputImage: Buffer.from('input image'),
        onUploadProgress: () => {},
        onDownloadProgress: () => {},
        options: {
          bg_color: '#FF5733',
        },
      });

      expect(appendSpy).toHaveBeenCalledWith('bg_color', '#FF5733');
      axiosMock.mockRestore();
      appendSpy.mockRestore();
    });

    it('should NOT send bg_color parameter when not provided', async () => {
      const appendSpy = jest.spyOn(FormData.prototype, 'append');
      const axiosMock = jest.spyOn(axios, 'request').mockResolvedValueOnce({
        data: Buffer.from('image data'),
      });

      await rembg({
        apiKey: 'your-api-key',
        inputImage: Buffer.from('input image'),
        onUploadProgress: () => {},
        onDownloadProgress: () => {},
        options: {},
      });

      expect(appendSpy).not.toHaveBeenCalledWith('bg_color', expect.anything());
      axiosMock.mockRestore();
      appendSpy.mockRestore();
    });

    it('should send all three new parameters when all are provided', async () => {
      const appendSpy = jest.spyOn(FormData.prototype, 'append');
      const axiosMock = jest.spyOn(axios, 'request').mockResolvedValueOnce({
        data: Buffer.from('image data'),
      });

      await rembg({
        apiKey: 'your-api-key',
        inputImage: Buffer.from('input image'),
        onUploadProgress: () => {},
        onDownloadProgress: () => {},
        options: {
          angle: 45,
          expand: false,
          bg_color: 'red',
        },
      });

      expect(appendSpy).toHaveBeenCalledWith('angle', '45');
      expect(appendSpy).toHaveBeenCalledWith('expand', 'false');
      expect(appendSpy).toHaveBeenCalledWith('bg_color', 'red');
      axiosMock.mockRestore();
      appendSpy.mockRestore();
    });
  });


});
