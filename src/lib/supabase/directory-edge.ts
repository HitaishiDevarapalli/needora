import 'server-only';

type DirectoryFunction = 'directory-categories' | 'nearby-merchants';

export async function readDirectoryEdge(
  functionName: DirectoryFunction,
  resultKey: 'categories' | 'items',
  search?: URLSearchParams,
) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (process.env.NEEDORA_EDGE_DIRECTORY !== '1' || !url || !key) return null;

  try {
    const endpoint = new URL(`/functions/v1/${functionName}`, url);
    endpoint.search = search?.toString() ?? '';
    const response = await fetch(endpoint, {
      headers: { Authorization: `Bearer ${key}`, apikey: key },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(1600),
    });
    if (!response.ok) return null;

    const data = await response.json();
    return Array.isArray(data?.[resultKey]) ? data : null;
  } catch {
    return null;
  }
}
