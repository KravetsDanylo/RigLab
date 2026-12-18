import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../app.js';

describe('Health & Error Envelope API', () => {
  it('GET /api/health returns 200 with standard ApiSuccessResponse envelope', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      data: {
        status: 'ok',
        service: 'riglab-api',
      },
    });
    expect(typeof response.body.data.timestamp).toBe('string');
    expect(typeof response.body.data.uptimeSeconds).toBe('number');
  });

  it('returns 404 with standard ApiErrorResponse envelope for unknown /api routes', async () => {
    const response = await request(app).get('/api/unknown-endpoint');

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({
      error: {
        code: 'NOT_FOUND',
      },
    });
    expect(typeof response.body.error.message).toBe('string');
  });
});
