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
  CssBaseline
} from '@mui/material';
import { 
  Add as AddIcon, 
  Search as SearchIcon, 
  Edit as EditIcon, 
  Delete as DeleteIcon
} from '@mui/icons-material';
import type { Airport, AirportPagination, AirportFormData } from '@/types/airport';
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

export default function AirportPage() {
  const [airports, setAirports] = useState<Airport[]>([]);
  const [pagination, setPagination] = useState<AirportPagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  
  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  
  // Form States
  const [selectedAirport, setSelectedAirport] = useState<Airport | null>(null);
  const [formData, setFormData] = useState<AirportFormData>({
    name: '',
    code: '',
    city: '',
    country: ''
  });
  const [formLoading, setFormLoading] = useState(false);

  // Debounce Search
  useEffect(() => {
    const handler = setTimeout(() => {
      fetchAirports(1);
    }, 500);
    return () => clearTimeout(handler);
  }, [search, sortBy, sortDirection]);

  const fetchAirports = async (page = 1) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const queryParams = new URLSearchParams({
        page: page.toString(),
        search,
        sort_by: sortBy,
        sort_direction: sortDirection,
        per_page: '10'
      });

      const response = await fetchWithAuth(`http://localhost:8000/api/airports?${queryParams}`);

      if (!response.ok) throw new Error('Failed to fetch airports');
      
      const data = await response.json();
      setAirports(data.data);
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
      const token = localStorage.getItem('token');
      const url = selectedAirport 
        ? `http://localhost:8000/api/airports/${selectedAirport.id}`
        : 'http://localhost:8000/api/airports';
      
      const method = selectedAirport ? 'PUT' : 'POST';

      const response = await fetchWithAuth(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) throw new Error('Operation failed');

      closeModals();
      fetchAirports(pagination?.current_page || 1);
    } catch (error) {
      console.error(error);
      alert('Failed to save airport');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedAirport) return;
    setFormLoading(true);
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetchWithAuth(`http://localhost:8000/api/airports/${selectedAirport.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Delete failed');

      closeModals();
      fetchAirports(pagination?.current_page || 1);
    } catch (error) {
      console.error(error);
      alert('Failed to delete airport');
    } finally {
      setFormLoading(false);
    }
  };

  const openAddModal = () => {
    setSelectedAirport(null);
    setFormData({ name: '', code: '', city: '', country: '' });
    setIsAddModalOpen(true);
  };

  const openEditModal = (airport: Airport) => {
    setSelectedAirport(airport);
    setFormData({ 
      name: airport.name, 
      code: airport.code, 
      city: airport.city, 
      country: airport.country 
    });
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (airport: Airport) => {
    setSelectedAirport(airport);
    setIsDeleteModalOpen(true);
  };

  const closeModals = () => {
    setIsAddModalOpen(false);
    setIsEditModalOpen(false);
    setIsDeleteModalOpen(false);
    setSelectedAirport(null);
  };

  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      <Box sx={{ p: 3 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
          <Box>
            <Typography variant="h4" fontWeight="bold" color="white">
              Airports Management
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Manage airport destinations and origins
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={openAddModal}
            sx={{ borderRadius: 2 }}
          >
            Add Airport
          </Button>
        </Box>

        {/* Search */}
        <Paper sx={{ p: 2, mb: 3, borderRadius: 2 }}>
          <TextField
            fullWidth
            placeholder="Search airports by name, code, city or country..."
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
                  onClick={() => handleSort('name')} 
                  sx={{ cursor: 'pointer', fontWeight: 'bold' }}
                >
                  Name {sortBy === 'name' && (sortDirection === 'asc' ? '↑' : '↓')}
                </TableCell>
                <TableCell 
                  onClick={() => handleSort('code')}
                  sx={{ cursor: 'pointer', fontWeight: 'bold' }}
                >
                  Code {sortBy === 'code' && (sortDirection === 'asc' ? '↑' : '↓')}
                </TableCell>
                <TableCell 
                  onClick={() => handleSort('city')}
                  sx={{ cursor: 'pointer', fontWeight: 'bold' }}
                >
                  City {sortBy === 'city' && (sortDirection === 'asc' ? '↑' : '↓')}
                </TableCell>
                <TableCell 
                  onClick={() => handleSort('country')}
                  sx={{ cursor: 'pointer', fontWeight: 'bold' }}
                >
                  Country {sortBy === 'country' && (sortDirection === 'asc' ? '↑' : '↓')}
                </TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                    <CircularProgress />
                  </TableCell>
                </TableRow>
              ) : airports.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">No airports found.</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                airports.map((airport) => (
                  <TableRow key={airport.id} hover>
                    <TableCell sx={{ fontWeight: 500 }}>{airport.name}</TableCell>
                    <TableCell>
                      <Box component="span" sx={{ 
                        bgcolor: 'rgba(255,255,255,0.1)', 
                        px: 1, 
                        py: 0.5, 
                        borderRadius: 1, 
                        fontFamily: 'monospace' 
                      }}>
                        {airport.code}
                      </Box>
                    </TableCell>
                    <TableCell>{airport.city}</TableCell>
                    <TableCell>{airport.country}</TableCell>
                    <TableCell align="right">
                      <IconButton 
                        color="primary" 
                        onClick={() => openEditModal(airport)}
                        size="small"
                      >
                        <EditIcon />
                      </IconButton>
                      <IconButton 
                        color="error" 
                        onClick={() => openDeleteModal(airport)}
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
                onChange={(_, page) => fetchAirports(page)}
                color="primary"
              />
            </Box>
          )}
        </TableContainer>

        {/* Add/Edit Modal */}
        <Dialog 
          open={isAddModalOpen || isEditModalOpen} 
          onClose={closeModals}
          maxWidth="sm"
          fullWidth
        >
          <form onSubmit={handleSubmit}>
            <DialogTitle>
              {isAddModalOpen ? 'Add New Airport' : 'Edit Airport'}
            </DialogTitle>
            <DialogContent>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, pt: 2 }}>
                <TextField
                  label="Airport Name"
                  fullWidth
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Soekarno-Hatta International Airport"
                />
                <TextField
                  label="Airport Code (IATA)"
                  fullWidth
                  required
                  inputProps={{ maxLength: 3, style: { textTransform: 'uppercase' } }}
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  placeholder="e.g. CGK"
                />
                <Box sx={{ display: 'flex', gap: 2 }}>
                  <TextField
                    label="City"
                    fullWidth
                    required
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="e.g. Jakarta"
                  />
                  <TextField
                    label="Country"
                    fullWidth
                    required
                    value={formData.country}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    placeholder="e.g. Indonesia"
                  />
                </Box>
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
                {isAddModalOpen ? 'Create' : 'Save Changes'}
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
                Are you sure you want to delete <strong>{selectedAirport?.name}</strong>? 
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
