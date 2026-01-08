'use client';

import { useState, useEffect, useRef, FormEvent } from 'react';
import Image from 'next/image';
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
  Delete as DeleteIcon, 
  CloudUpload as CloudUploadIcon 
} from '@mui/icons-material';
import type { Airline, AirlinePagination, AirlineFormData } from '@/types/airline';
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

export default function AirlinePage() {
  const [airlines, setAirlines] = useState<Airline[]>([]);
  const [pagination, setPagination] = useState<AirlinePagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  
  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  
  // Form States
  const [selectedAirline, setSelectedAirline] = useState<Airline | null>(null);
  const [formData, setFormData] = useState<AirlineFormData>({
    name: '',
    code: '',
    logo: null
  });
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Debounce Search
  useEffect(() => {
    const handler = setTimeout(() => {
      fetchAirlines(1);
    }, 500);
    return () => clearTimeout(handler);
  }, [search, sortBy, sortDirection]);

  const fetchAirlines = async (page = 1) => {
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

      const response = await fetchWithAuth(`http://localhost:8000/api/airlines?${queryParams}`);

      if (!response.ok) throw new Error('Failed to fetch airlines');
      
      const data = await response.json();
      setAirlines(data.data);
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData({ ...formData, logo: file });
      setLogoPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormLoading(true);

    try {
      const token = localStorage.getItem('token');
      const data = new FormData();
      data.append('name', formData.name);
      data.append('code', formData.code);
      if (formData.logo) {
        data.append('logo', formData.logo);
      }

      const url = selectedAirline 
        ? `http://localhost:8000/api/airlines/${selectedAirline.id}?_method=PUT`
        : 'http://localhost:8000/api/airlines';

      const response = await fetchWithAuth(url, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
        },
        body: data
      });

      if (!response.ok) throw new Error('Operation failed');

      closeModals();
      fetchAirlines(pagination?.current_page || 1);
    } catch (error) {
      console.error(error);
      alert('Failed to save airline');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedAirline) return;
    setFormLoading(true);
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetchWithAuth(`http://localhost:8000/api/airlines/${selectedAirline.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Delete failed');

      closeModals();
      fetchAirlines(pagination?.current_page || 1);
    } catch (error) {
      console.error(error);
      alert('Failed to delete airline');
    } finally {
      setFormLoading(false);
    }
  };

  const openAddModal = () => {
    setSelectedAirline(null);
    setFormData({ name: '', code: '', logo: null });
    setLogoPreview(null);
    setIsAddModalOpen(true);
  };

  const openEditModal = (airline: Airline) => {
    setSelectedAirline(airline);
    setFormData({ name: airline.name, code: airline.code, logo: null });
    setLogoPreview(airline.logo ? `http://localhost:8000/storage/${airline.logo}` : null);
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (airline: Airline) => {
    setSelectedAirline(airline);
    setIsDeleteModalOpen(true);
  };

  const closeModals = () => {
    setIsAddModalOpen(false);
    setIsEditModalOpen(false);
    setIsDeleteModalOpen(false);
    setSelectedAirline(null);
    setLogoPreview(null);
  };

  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      <Box sx={{ p: 3 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
          <Box>
            <Typography variant="h4" fontWeight="bold" color="white">
              Airlines Management
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Manage your airline partners and fleets
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={openAddModal}
            sx={{ borderRadius: 2 }}
          >
            Add Airline
          </Button>
        </Box>

        {/* Search */}
        <Paper sx={{ p: 2, mb: 3, borderRadius: 2 }}>
          <TextField
            fullWidth
            placeholder="Search airlines by name or code..."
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
                <TableCell>Logo</TableCell>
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
                <TableCell>Created At</TableCell>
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
              ) : airlines.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">No airlines found.</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                airlines.map((airline) => (
                  <TableRow key={airline.id} hover>
                    <TableCell>
                      <Box sx={{ 
                        width: 48, 
                        height: 48, 
                        bgcolor: 'white', 
                        borderRadius: 1, 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        p: 0.5
                      }}>
                        {airline.logo ? (
                          <Image
                            src={`http://localhost:8000/storage/${airline.logo}`}
                            alt={airline.name}
                            width={40}
                            height={40}
                            style={{ objectFit: 'contain', width: '100%', height: '100%' }}
                            unoptimized
                          />
                        ) : (
                          <Typography variant="caption" color="text.secondary">No Logo</Typography>
                        )}
                      </Box>
                    </TableCell>
                    <TableCell sx={{ fontWeight: 500 }}>{airline.name}</TableCell>
                    <TableCell>
                      <Box component="span" sx={{ 
                        bgcolor: 'rgba(255,255,255,0.1)', 
                        px: 1, 
                        py: 0.5, 
                        borderRadius: 1, 
                        fontFamily: 'monospace' 
                      }}>
                        {airline.code}
                      </Box>
                    </TableCell>
                    <TableCell>
                      {new Date(airline.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell align="right">
                      <IconButton 
                        color="primary" 
                        onClick={() => openEditModal(airline)}
                        size="small"
                      >
                        <EditIcon />
                      </IconButton>
                      <IconButton 
                        color="error" 
                        onClick={() => openDeleteModal(airline)}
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
                onChange={(_, page) => fetchAirlines(page)}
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
              {isAddModalOpen ? 'Add New Airline' : 'Edit Airline'}
            </DialogTitle>
            <DialogContent>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, pt: 2 }}>
                <TextField
                  label="Airline Name"
                  fullWidth
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Garuda Indonesia"
                />
                <TextField
                  label="Airline Code (IATA)"
                  fullWidth
                  required
                  inputProps={{ maxLength: 3, style: { textTransform: 'uppercase' } }}
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  placeholder="e.g. GA"
                />
                
                <Box>
                  <Typography variant="subtitle2" gutterBottom>Airline Logo</Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    {logoPreview && (
                      <Box sx={{ 
                        width: 80, 
                        height: 80, 
                        borderRadius: 2, 
                        border: '1px border #ccc',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        bgcolor: 'background.paper',
                        overflow: 'hidden'
                      }}>
                        <Image 
                          src={logoPreview} 
                          alt="Preview" 
                          width={60} 
                          height={60} 
                          style={{ objectFit: 'contain' }}
                          unoptimized 
                        />
                      </Box>
                    )}
                    <Button
                      component="label"
                      variant="outlined"
                      startIcon={<CloudUploadIcon />}
                    >
                      Upload Logo
                      <input
                        type="file"
                        hidden
                        ref={fileInputRef}
                        accept="image/*"
                        onChange={handleFileChange}
                      />
                    </Button>
                  </Box>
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
                Are you sure you want to delete <strong>{selectedAirline?.name}</strong>? 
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
