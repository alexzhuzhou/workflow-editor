import type { HttpRequestConfig } from '../../types/workflow';

/**
 * Executes an HTTP request based on the provided configuration
 *
 * @param config - HTTP request configuration
 * @param inputs - Upstream node outputs (not used for HTTP requests)
 * @returns The response data from the HTTP request
 */
export async function executeHttpRequest(
  config: HttpRequestConfig,
  inputs: Record<string, any>
): Promise<any> {
  const { method, url, headers, body } = config;

  // Validate URL
  if (!url || url.trim() === '') {
    throw new Error('URL is required for HTTP request');
  }

  // Prepare fetch options
  const options: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers
    }
  };

  // Add body for POST/PUT requests
  if ((method === 'POST' || method === 'PUT') && body) {
    options.body = body;
  }

  try {
    // Make the HTTP request
    const response = await fetch(url, options);

    // Check if response is ok
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    // Parse response as JSON
    const data = await response.json();
    return data;
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`HTTP request failed: ${error.message}`);
    }
    throw new Error('HTTP request failed with unknown error');
  }
}
