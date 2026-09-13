/**
 * Base API Client for GLIDE
 * 
 * This file establishes a clean boundary for future FastAPI integration.
 * Currently it returns mock data directly without artificial delays,
 * as per the requirement "Do NOT simulate fake backend connectivity."
 * 
 * When FastAPI is ready, replace `apiClient.get` etc. with actual `fetch` or `axios` calls.
 */

export interface ApiResponse<T> {
  data: T;
  error?: string;
  status: number;
}

// In the future, this will hold the actual fetch logic
export const apiClient = {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async get<T>(endpoint: string, mockData?: T): Promise<ApiResponse<T>> {
    // For now, if mockData is provided, return it immediately to avoid fake latency.
    if (mockData !== undefined) {
      return {
        data: mockData,
        status: 200
      };
    }
    
    // Future FastAPI implementation:
    // const response = await fetch(`${API_BASE_URL}${endpoint}`, ...);
    // return response.json();
    
    throw new Error(`Endpoint ${endpoint} not mocked and no backend connected.`);
  },

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async post<T>(endpoint: string, _body: any, mockData?: T): Promise<ApiResponse<T>> {
    if (mockData !== undefined) {
      return {
        data: mockData,
        status: 200
      };
    }
    throw new Error(`Endpoint ${endpoint} not mocked and no backend connected.`);
  },
  
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async put<T>(endpoint: string, _body: any, mockData?: T): Promise<ApiResponse<T>> {
     if (mockData !== undefined) {
      return {
        data: mockData,
        status: 200
      };
    }
    throw new Error(`Endpoint ${endpoint} not mocked and no backend connected.`);
  }
};
