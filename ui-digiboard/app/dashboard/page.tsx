'use client';

import { useEffect, useState } from 'react';
import type { DashboardStatistics, TodayFlightsResponse } from '@/types/dashboard';
import { fetchWithAuth } from '@/utils/api';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatistics | null>(null);
  const [recentFlights, setRecentFlights] = useState<TodayFlightsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [statsRes, flightsRes] = await Promise.all([
          fetchWithAuth('http://localhost:8000/api/dashboard/statistics'),
          fetchWithAuth('http://localhost:8000/api/dashboard/today-flights')
        ]);

        if (!statsRes.ok || !flightsRes.ok) {
          throw new Error('Failed to fetch dashboard data');
        }

        const statsData = await statsRes.json();
        const flightsData = await flightsRes.json();

        setStats(statsData);
        setRecentFlights(flightsData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-400">Loading Dashboard Data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center bg-red-500/10 rounded-xl border border-red-500/20">
        <h3 className="text-xl font-bold text-red-500 mb-2">Error Loading Dashboard</h3>
        <p className="text-red-300">{error}</p>
      </div>
    );
  }

  return (
    <>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Dashboard Overview</h1>
        <p className="text-slate-400">Welcome to the Flight Information Management System</p>
      </div>

      {/* Summary Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Total Flights Card */}
        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 shadow-lg relative overflow-hidden group">
          <div className="absolute -right-6 -top-6 w-24 h-24 bg-blue-500/10 rounded-full group-hover:scale-150 transition-transform duration-500"></div>
          <div className="flex items-center justify-between relative z-10">
            <div>
              <p className="text-slate-400 text-sm font-medium">Flights Today</p>
              <p className="text-3xl font-bold text-white mt-2">
                {stats?.summary.total_flights_today || 0}
              </p>
            </div>
            <div className="bg-blue-500/20 text-blue-500 rounded-lg p-3">
              <span className="text-2xl">✈️</span>
            </div>
          </div>
          <p className="text-blue-400 text-xs mt-4 flex items-center gap-1">
            <span className="w-2 h-2 bg-blue-500 rounded-full inline-block animate-pulse"></span>
            Live Updates
          </p>
        </div>

        {/* Total Airlines Card */}
        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 shadow-lg relative overflow-hidden group">
          <div className="absolute -right-6 -top-6 w-24 h-24 bg-green-500/10 rounded-full group-hover:scale-150 transition-transform duration-500"></div>
          <div className="flex items-center justify-between relative z-10">
            <div>
              <p className="text-slate-400 text-sm font-medium">Airlines</p>
              <p className="text-3xl font-bold text-white mt-2">
                {stats?.summary.total_airlines || 0}
              </p>
            </div>
            <div className="bg-green-500/20 text-green-500 rounded-lg p-3">
              <span className="text-2xl">🏢</span>
            </div>
          </div>
          <p className="text-slate-500 text-xs mt-4">Active Carriers</p>
        </div>

        {/* Total Gates Card */}
        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 shadow-lg relative overflow-hidden group">
          <div className="absolute -right-6 -top-6 w-24 h-24 bg-yellow-500/10 rounded-full group-hover:scale-150 transition-transform duration-500"></div>
          <div className="flex items-center justify-between relative z-10">
            <div>
              <p className="text-slate-400 text-sm font-medium">Active Gates</p>
              <p className="text-3xl font-bold text-white mt-2">
                {stats?.summary.active_gates_today || 0}
                <span className="text-lg text-slate-500 font-normal ml-1">
                   / {stats?.summary.total_gates || 0}
                </span>
              </p>
            </div>
            <div className="bg-yellow-500/20 text-yellow-500 rounded-lg p-3">
              <span className="text-2xl">🚪</span>
            </div>
          </div>
          <p className="text-yellow-400 text-xs mt-4">
            {stats ? Math.round((stats.summary.active_gates_today / stats.summary.total_gates) * 100) : 0}% Utilization
          </p>
        </div>

        {/* Flight Status Distribution - Replaces Active Users */}
        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 shadow-lg">
          <p className="text-slate-400 text-sm font-medium mb-3">Status Overview</p>
          <div className="space-y-2">
            {stats?.flights_by_status.slice(0, 3).map((status, idx) => (
              <div key={idx} className="flex justify-between items-center text-sm">
                <span className="text-slate-300">{status.status}</span>
                <span className="font-bold text-white bg-slate-700 px-2 py-0.5 rounded text-xs">{status.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Recent Flights Table */}
        <div className="lg:col-span-2 bg-slate-800 rounded-xl border border-slate-700 shadow-lg overflow-hidden">
          <div className="p-6 border-b border-slate-700 flex justify-between items-center">
            <h3 className="text-lg font-bold text-white">Today's Flights</h3>
            <span className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-xs font-medium">
              {recentFlights?.date || new Date().toLocaleDateString()}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-400 uppercase bg-slate-700/50">
                <tr>
                  <th className="px-6 py-3">Time</th>
                  <th className="px-6 py-3">Flight</th>
                  <th className="px-6 py-3">Destination</th>
                  <th className="px-6 py-3">Gate</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentFlights?.flights.slice(0, 5).map((flight) => (
                  <tr key={flight.id} className="border-b border-slate-700 hover:bg-slate-700/30 transition-colors">
                    <td className="px-6 py-4 font-mono text-white">{flight.departure_time.substring(0, 5)}</td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-white">{flight.flight_number}</div>
                      <div className="text-xs text-slate-500">{flight.airline}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-white">{flight.destination_city}</div>
                      <div className="text-xs text-slate-500">{flight.destination_code}</div>
                    </td>
                    <td className="px-6 py-4 text-center border-l border-slate-700/50">
                      <span className="bg-slate-700 text-white px-2 py-1 rounded font-mono font-bold">
                        {flight.gate}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold
                        ${flight.status === 'On Time' ? 'bg-green-500/20 text-green-400' : 
                          flight.status === 'Delayed' ? 'bg-yellow-500/20 text-yellow-400' :
                          flight.status === 'Cancelled' ? 'bg-red-500/20 text-red-400' :
                          flight.status === 'Boarding' ? 'bg-blue-500/20 text-blue-400' :
                          'bg-slate-600/50 text-slate-300'
                        }`}>
                        {flight.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {recentFlights?.flights && recentFlights.flights.length > 5 && (
            <div className="p-4 text-center border-t border-slate-700">
              <button className="text-blue-400 hover:text-blue-300 text-sm font-medium transition-colors">
                View All {recentFlights.total} Flights →
              </button>
            </div>
          )}
        </div>

        {/* Airline Distribution & Upcoming */}
        <div className="space-y-6">
          {/* Top Airlines */}
          <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 shadow-lg">
            <h3 className="text-lg font-bold text-white mb-4">Top Airlines Today</h3>
            <div className="space-y-4">
              {stats?.flights_by_airline.slice(0, 4).map((item, idx) => (
                <div key={idx} className="relative">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-white font-medium">{item.airline}</span>
                    <span className="text-slate-400">{item.count} flights</span>
                  </div>
                  <div className="w-full bg-slate-700 rounded-full h-2">
                    <div 
                      className="bg-blue-500 h-2 rounded-full" 
                      style={{ width: `${(item.count / (stats?.summary.total_flights_today || 1)) * 100}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Gate Utilization Mini-Chart */}
          <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 shadow-lg">
            <h3 className="text-lg font-bold text-white mb-4">Busiest Gates</h3>
            <div className="flex flex-wrap gap-2">
              {stats?.gate_utilization.slice(0, 8).map((gate, idx) => (
                <div key={idx} className="bg-slate-700/50 p-2 rounded-lg text-center flex-1 min-w-[60px]">
                  <div className="text-xs text-slate-400">Gate</div>
                  <div className="text-lg font-bold text-white">{gate.gate}</div>
                  <div className="text-xs text-blue-400">{gate.flights} flights</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
