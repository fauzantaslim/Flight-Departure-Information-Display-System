'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import type { FlightData } from '@/types/flight';


export default function Home() {
  const [flightData, setFlightData] = useState<FlightData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const fetchFlights = async () => {
      try {
        const response = await fetch('http://localhost:8000/api/digital-board');
        if (!response.ok) {
          throw new Error('Failed to fetch flight data');
        }
        const data = await response.json();
        setFlightData(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchFlights();
    const interval = setInterval(fetchFlights, 30000); // Refresh every 30 seconds

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);



  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-2xl font-semibold animate-pulse">Loading Flight Information...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center">
        <div className="text-red-400 text-xl">Error: {error}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white/10 backdrop-blur-md rounded-t-2xl p-6 border-b-2 border-yellow-400">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">
                ✈️ Flight Departure Information
              </h1>
              <p className="text-blue-200 text-lg">
                {flightData && formatDate(flightData.date)}
              </p>
            </div>
            <div className="text-right flex items-center gap-4">
              <div>
                <div className="text-3xl font-mono text-white">
                  {currentTime.toLocaleTimeString('en-US', { hour12: false })}
                </div>
                <div className="text-blue-200 mt-1">
                  Total Flights: <span className="font-bold text-yellow-400">{flightData?.total_flights}</span>
                </div>
              </div>
              
            </div>
          </div>
        </div>

        {/* Flight Board */}
        <div className="bg-white/5 backdrop-blur-md rounded-b-2xl overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-800/80 text-yellow-400 uppercase text-sm">
                  <th className="px-4 py-4 text-left font-semibold">Time</th>
                  <th className="px-4 py-4 text-left font-semibold">Flight</th>
                  <th className="px-4 py-4 text-left font-semibold">Airline</th>
                  <th className="px-4 py-4 text-left font-semibold">Destination</th>
                  <th className="px-4 py-4 text-center font-semibold">Gate</th>
                  <th className="px-4 py-4 text-center font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {flightData?.flights.map((flight, index) => (
                  <tr 
                    key={flight.id}
                    className={`border-b border-white/10 hover:bg-white/10 transition-colors ${
                      index % 2 === 0 ? 'bg-slate-800/40' : 'bg-slate-800/20'
                    }`}
                  >
                    <td className="px-4 py-5 text-white font-mono text-lg font-semibold">
                      {flight.departure_time.substring(0, 5)}
                    </td>
                    <td className="px-4 py-5">
                      <div className="text-white font-bold text-lg">{flight.flight_number}</div>
                    </td>
                    <td className="px-4 py-5">
                      <div className="flex items-center gap-3">
                        <div className="bg-white rounded-md p-1.5 w-12 h-12 flex items-center justify-center">
                          <Image
                            src={`http://localhost:8000/storage/${flight.airline.logo}`}
                            alt={flight.airline.name}
                            width={40}
                            height={40}
                            className="object-contain"
                            unoptimized
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.style.display = 'none';
                            }}
                          />
                        </div>
                        <div>
                          <div className="text-white font-medium">{flight.airline.name}</div>
                          <div className="text-blue-300 text-sm">{flight.airline.code}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-5">
                      <div className="text-white font-semibold text-lg">{flight.destination.city}</div>
                      <div className="text-blue-300 text-sm">{flight.destination.name}</div>
                      <div className="text-yellow-400 text-xs font-mono mt-0.5">{flight.destination.code}</div>
                    </td>
                    <td className="px-4 py-5 text-center">
                      <div className="inline-block bg-slate-700 text-white px-4 py-2 rounded-lg font-bold text-lg">
                        {flight.gate}
                      </div>
                    </td>
                    <td className="px-4 py-5 text-center">
                      <span 
                        className="inline-block px-4 py-2 rounded-full font-semibold text-sm uppercase tracking-wider"
                        style={{ backgroundColor: flight.status.color, color: '#ffffff' }}
                      >
                        {flight.status.name}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 text-center text-blue-200 text-sm">
          <p>Last updated: {currentTime.toLocaleTimeString()} • Auto-refresh every 30 seconds</p>
        </div>
      </div>
    </div>
  );
}
