'use client';

import { useState, useEffect, FormEvent } from 'react';
import { 
  Box, 
  Button, 
  Typography, 
  TextField, 
  Paper, 
  Table, 
  TableBody, 
  TableCell, 
  TableContainer, 
  TableHead, 
  TableRow, 
  IconButton, 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions, 
  Pagination,
  InputAdornment,
  CircularProgress,
  ThemeProvider,
  createTheme,
  CssBaseline,
  MenuItem,
  Chip
} from '@mui/material';
import { 
  Add as AddIcon, 
  Search as SearchIcon, 
  Edit as EditIcon, 
  Delete as DeleteIcon
} from '@mui/icons-material';
import type { Flight, FlightPagination, FlightFormData } from '@/types/flight';
import type { Airline } from '@/types/airline';
import type { Airport } from '@/types/airport';
import type { Gate } from '@/types/gate';
import type { FlightStatus } from '@/types/flight-status';
import { fetchWithAuth } from '@/utils/api';

// Create a dark theme to match the dashboard
const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#3b82f6', // blue-500
    },
    background: {
      paper: '#1e293b', // slate-800
      default: '#0f172a', // slate-900
    },
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
  },
});

export default function FlightPage() {
  const [flights, setFlights] = useState<Flight[]>([]);
  const [pagination, setPagination] = useState<FlightPagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('departure_date');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Resource Data for Dropdowns
  const [airlines, setAirlines] = useState<Airline[]>([]);
  const [airports, setAirports] = useState<Airport[]>([]);
  const [gates, setGates] = useState<Gate[]>([]);
  const [statuses, setStatuses] = useState<FlightStatus[]>([]);
  
  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  
  // Form States
  const [selectedFlight, setSelectedFlight] = useState<Flight | null>(null);
  const [formData, setFormData] = useState<FlightFormData>({
    flight_number: '',
    departure_time: '',
    departure_date: '',
    airline_id: '',
    destination_airport_id: '',
    gate_id: '',
    status_id: ''
  });
  const [formLoading, setFormLoading] = useState(false);

  // Load resources once
  useEffect(() => {
    fetchResources();
  }, []);

  // Debounce Search
  useEffect(() => {
    const handler = setTimeout(() => {
      fetchFlights(1);
    }, 500);
    return () => clearTimeout(handler);
  }, [search, sortBy, sortDirection]);

  const fetchResources = async () => {
    try {
      const [airlinesRes, airportsRes, gatesRes, statusesRes] = await Promise.all([
        fetchWithAuth('http://localhost:8000/api/airlines?per_page=100'),
        fetchWithAuth('http://localhost:8000/api/airports?per_page=100'),
        fetchWithAuth('http://localhost:8000/api/gates?per_page=100'),
        fetchWithAuth('http://localhost:8000/api/flight-statuses?per_page=100'),
      ]);

      const [airlinesData, airportsData, gatesData, statusesData] = await Promise.all([
        airlinesRes.json(),
        airportsRes.json(),
        gatesRes.json(),
        statusesRes.json()
      ]);

      setAirlines(airlinesData.data);
      setAirports(airportsData.data);
      setGates(gatesData.data);
      setStatuses(statusesData.data);
    } catch (error) {
      console.error('Failed to load resources', error);
    }
  };

  const fetchFlights = async (page = 1) => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        page: page.toString(),
        search,
        sort_by: sortBy,
        sort_direction: sortDirection,
        per_page: '10'
      });

      const response = await fetchWithAuth(`http://localhost:8000/api/flights?${queryParams}`);

      if (!response.ok) throw new Error('Failed to fetch flights');
      
      const data = await response.json();
      setFlights(data.data);
      setPagination(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortDirection('asc');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormLoading(true);

    try {
      const url = selectedFlight 
        ? `http://localhost:8000/api/flights/${selectedFlight.id}`
        : 'http://localhost:8000/api/flights';
      
      const method = selectedFlight ? 'PUT' : 'POST';

      const response = await fetchWithAuth(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.message || 'Operation failed');
      }

      closeModals();
      fetchFlights(pagination?.current_page || 1);
    } catch (error) {
      console.error(error);
      alert('Failed to save flight');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedFlight) return;
    setFormLoading(true);
    
    try {
      const response = await fetchWithAuth(`http://localhost:8000/api/flights/${selectedFlight.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Delete failed');

      closeModals();
      fetchFlights(pagination?.current_page || 1);
    } catch (error) {
      console.error(error);
      alert('Failed to delete flight');
    } finally {
      setFormLoading(false);
    }
  };

  const openAddModal = () => {
    setSelectedFlight(null);
    setFormData({
      flight_number: '',
      departure_time: '',
      departure_date: '',
      airline_id: '',
      destination_airport_id: '',
      gate_id: '',
      status_id: ''
    });
    setIsAddModalOpen(true);
  };

  const openEditModal = (flight: Flight) => {
    setSelectedFlight(flight);
    setFormData({ 
      flight_number: flight.flight_number,
      departure_time: flight.departure_time,
      departure_date: flight.departure_date,
      airline_id: flight.airline_id,
      destination_airport_id: flight.destination_airport_id,
      gate_id: flight.gate_id,
      status_id: flight.status_id
    });
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (flight: Flight) => {
    setSelectedFlight(flight);
    setIsDeleteModalOpen(true);
  };

  const closeModals = () => {
    setIsAddModalOpen(false);
    setIsEditModalOpen(false);
    setIsDeleteModalOpen(false);
    setSelectedFlight(null);
  };



  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      <Box sx={{ p: 3 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
          <Box>
            <Typography variant="h4" fontWeight="bold" color="white">
              Flights Management
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Schedule and manage flight departures
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={openAddModal}
            sx={{ borderRadius: 2 }}
          >
            Schedule Flight
          </Button>
        </Box>

        {/* Search */}
        <Paper sx={{ p: 2, mb: 3, borderRadius: 2 }}>
          <TextField
            fullWidth
            placeholder="Search flights by number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon color="action" />
                </InputAdornment>
              ),
            }}
            variant="outlined"
            size="small"
          />
        </Paper>

        {/* Table */}
        <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: 3 }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell 
                  onClick={() => handleSort('departure_date')} 
                  sx={{ cursor: 'pointer', fontWeight: 'bold' }}
                >
                  Date/Time {sortBy === 'departure_date' && (sortDirection === 'asc' ? '↑' : '↓')}
                </TableCell>
                <TableCell 
                  onClick={() => handleSort('flight_number')}
                  sx={{ cursor: 'pointer', fontWeight: 'bold' }}
                >
                  Flight No. {sortBy === 'flight_number' && (sortDirection === 'asc' ? '↑' : '↓')}
                </TableCell>
                <TableCell>Airline</TableCell>
                <TableCell>Destination</TableCell>
                <TableCell>Gate</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                    <CircularProgress />
                  </TableCell>
                </TableRow>
              ) : flights.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">No flights found.</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                flights.map((flight) => (
                  <TableRow key={flight.id} hover>
                    <TableCell>
                      <Box>
                        <Typography variant="body2" fontWeight="bold">
                          {flight.departure_time}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {new Date(flight.departure_date).toLocaleDateString()}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell sx={{ fontWeight: 500, fontFamily: 'monospace' }}>
                      {flight.flight_number}
                    </TableCell>
                    <TableCell>{flight.airline?.name || '-'}</TableCell>
                    <TableCell>
                      <Box>
                        <Typography variant="body2">{flight.destination_airport?.city}</Typography>
                        <Typography variant="caption" color="text.secondary">{flight.destination_airport?.code}</Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box component="span" sx={{ 
                        bgcolor: 'rgba(255,255,255,0.1)', 
                        px: 1, 
                        py: 0.5, 
                        borderRadius: 1, 
                        fontFamily: 'monospace'
                      }}>
                        {flight.gate?.code || '-'}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={flight.status?.name || 'Unknown'} 
                        sx={{ fontWeight: 'bold', bgcolor: flight.status?.color || '#999', color: '#fff' }}
                        size="small"
                      />
                    </TableCell>
                    <TableCell align="right">
                      <IconButton 
                        color="primary" 
                        onClick={() => openEditModal(flight)}
                        size="small"
                      >
                        <EditIcon />
                      </IconButton>
                      <IconButton 
                        color="error" 
                        onClick={() => openDeleteModal(flight)}
                        size="small"
                      >
                        <DeleteIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          
          {/* Pagination */}
          {pagination && (
            <Box sx={{ p: 2, display: 'flex', justifyContent: 'center' }}>
              <Pagination
                count={pagination.last_page}
                page={pagination.current_page}
                onChange={(_, page) => fetchFlights(page)}
                color="primary"
              />
            </Box>
          )}
        </TableContainer>

        {/* Add/Edit Modal */}
        <Dialog 
          open={isAddModalOpen || isEditModalOpen} 
          onClose={closeModals}
          maxWidth="md"
          fullWidth
        >
          <form onSubmit={handleSubmit}>
            <DialogTitle>
              {isAddModalOpen ? 'Schedule New Flight' : 'Edit Flight Details'}
            </DialogTitle>
            <DialogContent>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3, pt: 2 }}>
                
                {/* Flight Info */}
                <Box sx={{ gridColumn: 'span 2' }}>
                  <Typography variant="subtitle2" color="primary" gutterBottom>Flight Info</Typography>
                </Box>
                
                <TextField
                  label="Flight Number"
                  required
                  value={formData.flight_number}
                  onChange={(e) => setFormData({ ...formData, flight_number: e.target.value })}
                  placeholder="e.g. GA123"
                  helperText={selectedFlight ? "Changing this ensures uniqueness" : ""}
                />
                
                <TextField
                  label="Airline"
                  select
                  required
                  value={formData.airline_id}
                  onChange={(e) => setFormData({ ...formData, airline_id: Number(e.target.value) })}
                >
                  {airlines.map((option) => (
                    <MenuItem key={option.id} value={option.id}>
                      {option.name} ({option.code})
                    </MenuItem>
                  ))}
                </TextField>

                {/* Schedule & Location */}
                <Box sx={{ gridColumn: 'span 2', mt: 1 }}>
                  <Typography variant="subtitle2" color="primary" gutterBottom>Schedule & Location</Typography>
                </Box>

                <TextField
                  label="Departure Date"
                  type="date"
                  required
                  InputLabelProps={{ shrink: true }}
                  value={formData.departure_date}
                  onChange={(e) => setFormData({ ...formData, departure_date: e.target.value })}
                />

                <TextField
                  label="Departure Time"
                  type="time"
                  required
                  InputLabelProps={{ shrink: true }}
                  inputProps={{ step: 1 }}
                  value={formData.departure_time}
                  onChange={(e) => setFormData({ ...formData, departure_time: e.target.value })}
                />

                <TextField
                  label="Destination Airport"
                  select
                  required
                  value={formData.destination_airport_id}
                  onChange={(e) => setFormData({ ...formData, destination_airport_id: Number(e.target.value) })}
                >
                  {airports.map((option) => (
                    <MenuItem key={option.id} value={option.id}>
                      {option.city} - {option.name} ({option.code})
                    </MenuItem>
                  ))}
                </TextField>

                <TextField
                  label="Gate"
                  select
                  required
                  value={formData.gate_id}
                  onChange={(e) => setFormData({ ...formData, gate_id: Number(e.target.value) })}
                >
                  {gates.map((option) => (
                    <MenuItem key={option.id} value={option.id}>
                      Gate {option.code}
                    </MenuItem>
                  ))}
                </TextField>

                 {/* Status */}
                 <Box sx={{ gridColumn: 'span 2', mt: 1 }}>
                  <Typography variant="subtitle2" color="primary" gutterBottom>Status</Typography>
                </Box>

                <TextField
                  label="Current Status"
                  select
                  required
                  fullWidth
                  value={formData.status_id}
                  onChange={(e) => setFormData({ ...formData, status_id: Number(e.target.value) })}
                  sx={{ gridColumn: 'span 2' }}
                >
                  {statuses.map((option) => (
                    <MenuItem key={option.id} value={option.id}>
                      {option.name}
                    </MenuItem>
                  ))}
                </TextField>

              </Box>
            </DialogContent>
            <DialogActions sx={{ p: 3 }}>
              <Button onClick={closeModals} color="inherit">
                Cancel
              </Button>
              <Button 
                type="submit" 
                variant="contained" 
                disabled={formLoading}
                startIcon={formLoading && <CircularProgress size={20} />}
              >
                {isAddModalOpen ? 'Schedule Flight' : 'Save Changes'}
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        {/* Delete Confirmation Modal */}
        <Dialog
          open={isDeleteModalOpen}
          onClose={closeModals}
          maxWidth="xs"
          fullWidth
        >
          <DialogTitle sx={{ textAlign: 'center', pt: 3 }}>
            Confirm Deletion
          </DialogTitle>
          <DialogContent>
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
              <Box sx={{ 
                width: 60, 
                height: 60, 
                borderRadius: '50%', 
                bgcolor: 'error.main', 
                opacity: 0.1,
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                mb: 1
              }}>
                <DeleteIcon color="error" fontSize="large" sx={{ opacity: 10 }} />
              </Box>
              <Typography align="center">
                Are you sure you want to delete flight <strong>{selectedFlight?.flight_number}</strong>? 
                This action cannot be undone.
              </Typography>
            </Box>
          </DialogContent>
          <DialogActions sx={{ justifyContent: 'center', pb: 3, px: 3, gap: 2 }}>
            <Button onClick={closeModals} variant="outlined" color="inherit" fullWidth>
              Cancel
            </Button>
            <Button 
              onClick={handleDelete} 
              variant="contained" 
              color="error" 
              fullWidth
              disabled={formLoading}
              startIcon={formLoading && <CircularProgress size={20} />}
            >
              Delete
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </ThemeProvider>
  );
}
