// A real request, through axios's own HTTP code, to a local server that keeps connections open like Cloudflare does.
// No mock here: index.test.ts mocks axios for every request in its file.
import * as http from 'http';
import { AddressInfo } from 'net';
import axios from 'axios';
import { rembg } from '../index';

type Pool = { [host: string]: unknown[] | undefined };
// Node's connection pool: connections in use, and idle ones kept for the next request.
const agent = http.globalAgent as unknown as { sockets: Pool; freeSockets: Pool; keepAlive: boolean; destroy(): void };
// From Node 19 the pool keeps a finished connection open for the next request; Node 18 closes it.
const IDLE_AFTER_A_REQUEST = agent.keepAlive ? 1 : 0;
const connections = (pool: Pool) =>
  Object.values(pool).reduce((count: number, list) => count + (list?.length ?? 0), 0);

describe('the connection after a request', () => {
  let server: http.Server;
  let interceptor: number;

  beforeAll(async () => {
    server = http.createServer((request, response) => {
      request.resume();
      request.on('end', () => {
        response.setHeader('content-type', 'image/webp');
        response.end('image data');
      });
    });
    server.keepAliveTimeout = 60_000;
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address() as AddressInfo;
    interceptor = axios.interceptors.request.use(config => ({ ...config, url: `http://127.0.0.1:${port}/rmbg` }));
  });

  afterAll(async () => {
    axios.interceptors.request.eject(interceptor);
    agent.destroy();
    await new Promise(resolve => server.close(resolve));
  });

  it('goes back to the pool as idle, so a script ends after its last request', async () => {
    // A photo-sized image. rembg.js 2.0.1 streamed the form with maxBodyLength: Infinity, and with axios 1.23 the
    // connection then stayed in use after the response: Node waited minutes for the server to close it.
    const { image, format } = await rembg({ apiKey: 'test-key', inputImage: Buffer.alloc(200_000, 1) });
    expect(image.toString()).toBe('image data');
    expect(format).toBe('webp');
    await new Promise(resolve => setTimeout(resolve, 50));

    expect(connections(agent.sockets)).toBe(0);
    expect(connections(agent.freeSockets)).toBe(IDLE_AFTER_A_REQUEST);
  });

  it('goes back to the pool as idle with progress callbacks too', async () => {
    // A streamed form sent through axios's progress tracking stranded the connection the same way.
    const uploads: number[] = [];
    const downloads: number[] = [];
    await rembg({
      apiKey: 'test-key', inputImage: Buffer.alloc(200_000, 1),
      onUploadProgress: event => uploads.push(event.loaded), onDownloadProgress: event => downloads.push(event.loaded),
    });
    await new Promise(resolve => setTimeout(resolve, 50));

    expect(uploads.length).toBeGreaterThan(0);
    expect(connections(agent.sockets)).toBe(0);
    expect(connections(agent.freeSockets)).toBe(IDLE_AFTER_A_REQUEST);
  });

  it('logs no progress unless asked to', async () => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});
    const uploads: number[] = [];
    try {
      await rembg({ apiKey: 'test-key', inputImage: Buffer.alloc(200_000, 1) });
      expect(log).not.toHaveBeenCalled();

      await rembg({ apiKey: 'test-key', inputImage: Buffer.alloc(200_000, 1), onUploadProgress: event => uploads.push(event.loaded) });
      expect(uploads.length).toBeGreaterThan(0);
      expect(log).not.toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });
});
