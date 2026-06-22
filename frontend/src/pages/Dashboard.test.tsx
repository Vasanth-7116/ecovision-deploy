import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { Dashboard } from './Dashboard';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Mock recharts to avoid rendering issues in jsdom
vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: any) => <div>{children}</div>,
  PieChart: ({ children }: any) => <div>{children}</div>,
  Pie: ({ children }: any) => <div>{children}</div>,
  Cell: () => <div />,
  LineChart: ({ children }: any) => <div>{children}</div>,
  Line: () => <div />,
  XAxis: () => <div />,
  YAxis: () => <div />,
  CartesianGrid: () => <div />,
  Tooltip: () => <div />,
}));

// Mock the API client
vi.mock('../api/client', () => ({
  api: {
    get: vi.fn().mockImplementation((url) => {
      if (url === '/metrics/dashboard') {
        return Promise.resolve({
          success: true,
          data: {
            totalEnergyKwh: 10000,
            totalWasteKg: 500,
            totalWaterLiters: 2000,
          }
        });
      }
      if (url === '/metrics/trends') {
        return Promise.resolve({
          success: true,
          data: [
            { metricDate: '2026-10-01', carbonKgCo2e: 45000 }
          ]
        });
      }
      return Promise.resolve({ data: null });
    })
  }
}));

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

describe('Dashboard Smoke Test', () => {
  it('renders Carbon Footprint header and loads data', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <Dashboard />
      </QueryClientProvider>
    );
    
    // Check if the title rendered (use findByText since it starts loading)
    expect(await screen.findByText('Carbon Footprint')).toBeDefined();
    
    // Wait for the data to load and check if "Electricity" shows up 
    // (since totalEnergyKwh is mocked to 10000)
    const electricityElement = await screen.findByText('Electricity');
    expect(electricityElement).toBeDefined();
      });
});
