import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiRequestError, isSameBackendOrigin } from './api';
import { clearSession, getAccessToken, saveSession } from './session';

describe('API error and auth handling', () => {
  beforeEach(() => {
    clearSession();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('preserves unavailable classifier errors from HTTP 503 without returning demo macros', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      success: false,
      status: 'unavailable',
      error_code: 'classifier_unavailable',
      error: 'Model is not available.',
    }), { status: 503, headers: { 'Content-Type': 'application/json' } }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(api.classifyMealImage('base64-data')).rejects.toThrow(
      'Request failed (503): classifier_unavailable: Model is not available.',
    );
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('rejects non-2xx read responses rather than returning a success-shaped fallback', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{"message":"unauthorized"}', { status: 401 }));
    saveSession({ token: 'expired-token', user: { id: 'u1', email: 'a@example.com', name: 'A', role: 'athlete' } });
    vi.stubGlobal('fetch', fetchMock);
    await expect(api.getTasks()).rejects.toMatchObject({ status: 401, message: 'Request failed (401): unauthorized' });
    expect(getAccessToken()).toBeNull();
    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).get('Authorization')).toBe('Bearer expired-token');
  });

  it('does not attach bearer tokens to login and attaches them to private requests', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ token: 'session-token', user: { id: 'u1', email: 'a@example.com', name: 'A', role: 'athlete' } }), { status: 200 }))
      .mockResolvedValueOnce(new Response('[]', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await api.login({ email: 'a@example.com', password: 'password' });
    const loginHeaders = new Headers(fetchMock.mock.calls[0][1]?.headers);
    expect(loginHeaders.has('Authorization')).toBe(false);

    saveSession({ token: 'private-token', user: { id: 'u1', email: 'a@example.com', name: 'A', role: 'coach' } });
    await api.getZumbaVideos();
    const privateHeaders = new Headers(fetchMock.mock.calls[1][1]?.headers);
    expect(privateHeaders.get('Authorization')).toBe('Bearer private-token');
  });

  it('sends no Authorization header when no session is stored', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('[]', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await api.getTasks();
    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).has('Authorization')).toBe(false);
  });

  it('restricts bearer-token requests to the configured backend origin', () => {
    expect(isSameBackendOrigin('https://api.example.com/api/classes', 'https://api.example.com', 'https://app.example.com')).toBe(true);
    expect(isSameBackendOrigin('https://attacker.example/api/classes', 'https://api.example.com', 'https://app.example.com')).toBe(false);
    expect(isSameBackendOrigin('/api/classes', '/api', 'https://app.example.com')).toBe(true);
  });

  it('loads video catalog metadata from the authenticated backend API', async () => {
    const videos = [{
      id: 'video-1',
      title: 'Dance workout',
      description: 'Follow along.',
      thumbnailUrl: 'https://i.ytimg.com/vi/video-1/hqdefault.jpg',
      durationSeconds: 1200,
      category: 'Dance Fitness',
      difficulty: null,
      channelTitle: 'Verified channel',
      videoUrl: 'https://www.youtube.com/watch?v=video-1',
    }];
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(videos), { status: 200 }));
    saveSession({ token: 'private-token', user: { id: 'u1', email: 'a@example.com', name: 'A', role: 'athlete' } });
    vi.stubGlobal('fetch', fetchMock);

    await expect(api.getZumbaVideos()).resolves.toEqual(videos);
    expect(fetchMock).toHaveBeenCalledWith('/api/zumba/videos', expect.objectContaining({
      headers: expect.any(Headers),
    }));
  });

  it('preserves HTTP status for feature-specific empty states', async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(
      new Response('{"message":"Nutrition goals not found."}', { status: 404 }),
    ));
    vi.stubGlobal('fetch', fetchMock);

    await expect(api.getNutritionGoals()).rejects.toBeInstanceOf(ApiRequestError);
    await expect(api.getNutritionGoals()).rejects.toMatchObject({ status: 404 });
  });

  it('persists meal type on nutrition meal creation and updates', async () => {
    const savedMeal = {
      id: 'meal-1',
      foodId: 'food-1',
      description: 'Oats',
      servings: 1,
      mealType: 'breakfast',
      calories: 150,
      proteinG: 5,
      carbsG: 27,
      fatsG: 3,
      eatenAt: '2026-09-30T07:00:00.000Z',
    };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(savedMeal), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ...savedMeal, mealType: 'snack' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(api.logFoodMeal({
      foodId: 123456,
      description: 'Oats',
      servings: 1,
      mealType: 'breakfast',
      eatenAt: savedMeal.eatenAt,
    }, 'meal-idempotency-key')).resolves.toMatchObject({ mealType: 'breakfast' });
    await expect(api.updateFoodMeal('meal-1', { mealType: 'snack' })).resolves.toMatchObject({ mealType: 'snack' });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ mealType: 'breakfast' });
    expect(new Headers(fetchMock.mock.calls[0][1].headers).get('Idempotency-Key')).toBe('meal-idempotency-key');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).foodId).toBe(123456);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ mealType: 'snack' });
  });

  it('includes the browser timezone in nutrition daily and history queries', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        date: '2026-09-30',
        meals: [],
        totals: { calories: 0, proteinG: 0, carbsG: 0, fatsG: 0 },
      }), { status: 200 }))
      .mockResolvedValueOnce(new Response('[]', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await api.getDailyFoodLog('2026-09-30');
    await api.getNutritionHistory();
    const dailyUrl = new URL(fetchMock.mock.calls[0][0], window.location.origin);
    const historyUrl = new URL(fetchMock.mock.calls[1][0], window.location.origin);
    const expectedTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    expect(dailyUrl.searchParams.get('date')).toBe('2026-09-30');
    expect(dailyUrl.searchParams.get('timeZone')).toBe(expectedTimeZone);
    expect(historyUrl.searchParams.get('timeZone')).toBe(expectedTimeZone);
  });

  it('rejects a nutrition create without an idempotency key', async () => {
    await expect(api.logFoodMeal({
      foodId: 123456,
      description: 'Oats',
      servings: 1,
      mealType: 'breakfast',
      eatenAt: '2026-09-30T07:00:00.000Z',
    }, '')).rejects.toThrow('An idempotency key is required');
  });

  it('calls the athlete-coach connection endpoints with authenticated JSON mutations', async () => {
    const request = {
      id: 'connection-1',
      athlete: { id: 'athlete-1', name: 'Athlete', email: 'athlete@example.com' },
      coach: { id: 'coach-1', name: 'Coach', email: 'coach@example.com' },
      status: 'pending',
      createdAt: '2026-09-30T00:00:00.000Z',
      updatedAt: '2026-09-30T00:00:00.000Z',
    };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify([{ id: 'coach-1', name: 'Coach' }]), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([request]), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(request), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ...request, status: 'accepted' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    saveSession({ token: 'private-token', user: { id: 'athlete-1', email: 'athlete@example.com', name: 'Athlete', role: 'athlete' } });
    vi.stubGlobal('fetch', fetchMock);

    await expect(api.getConnectionCoaches()).resolves.toEqual([{ id: 'coach-1', name: 'Coach' }]);
    await expect(api.getMyConnections()).resolves.toMatchObject([{ id: 'connection-1', status: 'pending' }]);
    await expect(api.requestCoachConnection('coach-1')).resolves.toMatchObject({ status: 'pending' });
    await expect(api.updateCoachConnection('connection-1', 'accepted')).resolves.toMatchObject({ status: 'accepted' });
    await expect(api.deleteCoachConnection('connection-1')).resolves.toBeUndefined();

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      '/api/connections/directory',
      '/api/connections/me',
      '/api/connections/requests',
      '/api/connections/connection-1',
      '/api/connections/connection-1',
    ]);
    expect(JSON.parse(fetchMock.mock.calls[2][1].body)).toEqual({ coachId: 'coach-1' });
    expect(JSON.parse(fetchMock.mock.calls[3][1].body)).toEqual({ status: 'accepted' });
    expect(new Headers(fetchMock.mock.calls[0][1].headers).get('Authorization')).toMatch(/^Bearer /);
  });
});
