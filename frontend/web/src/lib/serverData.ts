const SERVER_API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

async function fetchJsonWithTimeout<T>(path: string, timeoutMs = 3500): Promise<T | null> {
  try {
    const res = await fetch(`${SERVER_API_URL}${path}`, {
      next: { revalidate: 30 },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data ?? null;
  } catch {
    return null;
  }
}

export async function fetchHomePayloadServer(): Promise<{
  heroSlides?: any[];
  marqueeOffers?: any[];
  plans?: any[];
  testimonials?: any[];
  faqItems?: any[];
} | null> {
  return fetchJsonWithTimeout('/home');
}

export async function fetchProductsServer(): Promise<any[] | null> {
  const data = await fetchJsonWithTimeout<any[]>('/products?limit=100');
  return Array.isArray(data) ? data : null;
}
