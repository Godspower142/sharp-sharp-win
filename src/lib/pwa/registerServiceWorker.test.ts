import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { registerServiceWorker } from './registerServiceWorker';

describe('registerServiceWorker', () => {
  let mockRegister: ReturnType<typeof vi.fn>;
  let mockUnregister: ReturnType<typeof vi.fn>;
  let mockGetRegistrations: ReturnType<typeof vi.fn>;
  let mockCachesDelete: ReturnType<typeof vi.fn>;
  let mockCachesKeys: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockRegister = vi.fn().mockResolvedValue({});
    mockUnregister = vi.fn().mockResolvedValue(true);
    mockGetRegistrations = vi.fn().mockResolvedValue([{ unregister: mockUnregister }]);
    mockCachesDelete = vi.fn().mockResolvedValue(true);
    mockCachesKeys = vi.fn().mockResolvedValue(['cache-v1', 'cache-v2']);

    Object.defineProperty(global, 'navigator', {
      value: {
        serviceWorker: {
          register: mockRegister,
          getRegistrations: mockGetRegistrations,
        },
      },
      writable: true,
      configurable: true,
    });

    Object.defineProperty(global, 'caches', {
      value: {
        keys: mockCachesKeys,
        delete: mockCachesDelete,
      },
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('does NOT register when NODE_ENV is development', async () => {
    vi.stubEnv('NODE_ENV', 'development');

    registerServiceWorker();

    // Trigger load event
    window.dispatchEvent(new Event('load'));

    // Wait microtasks
    await new Promise((r) => setTimeout(r, 10));

    expect(mockRegister).not.toHaveBeenCalled();
    expect(mockGetRegistrations).toHaveBeenCalled();
    expect(mockCachesKeys).toHaveBeenCalled();
  });

  it('registers /sw.js when NODE_ENV is production', async () => {
    vi.stubEnv('NODE_ENV', 'production');

    registerServiceWorker();

    // Trigger load event
    window.dispatchEvent(new Event('load'));

    // Wait microtasks
    await new Promise((r) => setTimeout(r, 10));

    expect(mockRegister).toHaveBeenCalledWith('/sw.js');
  });
});

