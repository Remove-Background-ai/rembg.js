import axios from "axios";
import MockAdapter from 'axios-mock-adapter';
import * as tmp from 'tmp-promise';
import FormData from 'form-data';
import { rembg, RembgOptions } from '../index';

const mockAxios = new MockAdapter(axios);

jest.mock('tmp-promise', () => ({
  file: jest.fn().mockResolvedValue({ path: 'path/to/output.png', cleanup: jest.fn() })
}));

jest.mock('fs', () => ({
  createReadStream: jest.fn().mockReturnValue("stream"),
  writeFileSync: jest.fn()
}));


describe('rembg', () => {
  beforeEach(() => {
    mockAxios.reset();
    jest.clearAllMocks();
  });

  it('should throw an error if apiKey is not provided', async () => {
    await expect(rembg({
      apiKey: '',
      inputImage: 'path/to/image.png',
    })).rejects.toThrowError('⚠️⚠️⚠️ WARNING ⚠️⚠️⚠️: API key not provided, trials will be very limited.');
  });

  it('defaults to a WebP data URL when there is no response content type', async () => {
    // Mock the axios request
    const axiosMock = jest.spyOn(axios, 'request').mockResolvedValueOnce({
      data: Buffer.from('image data'),
    });

    const result = await rembg({
      apiKey: 'your-api-key',
      inputImage: 'path/to/image.png',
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

  it('should return output image path and cleanup function if returnBase64 is false', async () => {
    // Mock the axios request
    const axiosMock = jest.spyOn(axios, 'request').mockResolvedValueOnce({
      data: Buffer.from('image data'),
    });
 
    const result = await rembg({
      apiKey: 'your-api-key',
      inputImage: 'path/to/image.png',
      options: {
        returnBase64: false,
        format: "png"
      },
    });

    expect(result).toEqual({
      outputImagePath: 'path/to/output.png',
      cleanup: expect.any(Function),
    });

    expect(axiosMock).toHaveBeenCalledWith(expect.objectContaining({
      responseType: 'arraybuffer',
    }));

    expect(tmp.file).toHaveBeenCalledWith(expect.objectContaining({
      prefix: 'rembg-',
      postfix: '.png',
    }));
    axiosMock.mockRestore();

  });

  it('should return the right format=WEBP', async () => {
    // Mock the axios request
    const axiosMock = jest.spyOn(axios, 'request').mockResolvedValueOnce({
      data: Buffer.from('image data'),
    });
 
    const result = await rembg({
      apiKey: 'your-api-key',
      inputImage: 'path/to/image.png',
      options: {
        returnBase64: false,
        // format: "png"  no format selected => default to WEBP
      },
    });

    expect(result).toEqual({
      outputImagePath: 'path/to/output.png',
      cleanup: expect.any(Function),
    });

    expect(axiosMock).toHaveBeenCalledWith(expect.objectContaining({
      responseType: 'arraybuffer',
    }));

    expect(tmp.file).toHaveBeenCalledWith(expect.objectContaining({
      prefix: 'rembg-',
      postfix: '.WEBP',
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
      inputImage: 'path/to/image.png',
      options: {
        returnBase64: false,
        format: 'PNG'
      },
    });

    expect(result).toEqual({
      outputImagePath: 'path/to/output.png',
      cleanup: expect.any(Function),
    });

    expect(axiosMock).toHaveBeenCalledWith(expect.objectContaining({
      responseType: 'arraybuffer',
    }));

    expect(tmp.file).toHaveBeenCalledWith(expect.objectContaining({
      prefix: 'rembg-',
      postfix: '.PNG',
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
      inputImage: 'path/to/image.png',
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
      inputImage: 'path/to/image.png',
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
      inputImage: 'path/to/image.png',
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
      inputImage: 'path/to/image.png',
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
      inputImage: 'path/to/image.png',
      onUploadProgress: () => {},
      onDownloadProgress: () => {},
      options: {
        returnMask: true,
        returnBase64: false
      },
    });

    // Check if FormData was called with the 'mask' field
    expect(appendSpy).toHaveBeenCalledWith('image', expect.anything());
    expect(appendSpy).toHaveBeenCalledWith('mask', 'true');

    // Check axiosMock to be called with FormData
    expect(axiosMock).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.any(FormData),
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

    expect(result).toEqual({
      outputImagePath: 'path/to/output.png',
      cleanup: expect.any(Function),
    });

    expect(axiosMock).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.any(FormData),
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

    expect(result).toEqual({
      outputImagePath: 'path/to/output.png',
      cleanup: expect.any(Function),
    });

    expect(axiosMock).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.any(FormData),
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
    })).rejects.toThrowError('Invalid input type. Must be a file path, Buffer, or an object with a base64 property.');
  });

  describe('Subject hints, shadows and output formats', () => {
    const input = { apiKey: 'test-key', inputImage: Buffer.from('input') };

    afterEach(() => { jest.restoreAllMocks(); });

    async function capture(options?: RembgOptions) {
      const request = jest.spyOn(axios, 'request').mockResolvedValueOnce({ data: Buffer.from('image data') });
      const result = await rembg({ ...input, options });
      const form = request.mock.calls[0][0].data;
      if (!(form instanceof FormData)) throw new Error('Expected multipart form data');
      return { result, body: form.getBuffer().toString() };
    }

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
      const { body } = await capture({ shadow_opacity: 125, shadow_elevation: undefined });
      expect(body).toContain('name="shadow_opacity"\r\n\r\n125\r\n');
      expect(body).not.toContain('name="shadow"');
      expect(body).not.toContain('name="shadow_elevation"');
      expect(body).not.toContain('name="legacy_shadow"');
    });

    it('supports named light, length and softness presets', async () => {
      const { body } = await capture({
        shadow: true, shadow_light: 'front-left', shadow_length: 'long', shadow_softness: 'soft',
      });
      expect(body).toContain('name="shadow_light"\r\n\r\nfront-left\r\n');
      expect(body).toContain('name="shadow_length"\r\n\r\nlong\r\n');
      expect(body).toContain('name="shadow_softness"\r\n\r\nsoft\r\n');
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

    it('uses the response MIME type for both the data URL and the file extension', async () => {
      jest.spyOn(axios, 'request').mockResolvedValue({
        headers: { 'content-type': 'image/jpeg; charset=binary' },
        data: Buffer.from('image data'),
      });
      const result = await rembg({ ...input, options: { format: 'png', returnBase64: true } });
      expect(result.base64Image).toBe('data:image/jpeg;base64,aW1hZ2UgZGF0YQ==');
      await rembg(input);
      expect(tmp.file).toHaveBeenCalledWith(expect.objectContaining({ postfix: '.jpeg' }));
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
        inputImage: 'path/to/image.png',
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
        inputImage: 'path/to/image.png',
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
        inputImage: 'path/to/image.png',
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
        inputImage: 'path/to/image.png',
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
        inputImage: 'path/to/image.png',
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
        inputImage: 'path/to/image.png',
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
        inputImage: 'path/to/image.png',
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
        inputImage: 'path/to/image.png',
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
        inputImage: 'path/to/image.png',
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
