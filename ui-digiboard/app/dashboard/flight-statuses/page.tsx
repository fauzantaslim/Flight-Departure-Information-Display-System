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
  Chip
} from '@mui/material';
import { 
  Add as AddIcon, 
  Search as SearchIcon, 
  Edit as EditIcon, 
  Delete as DeleteIcon
} from '@mui/icons-material';
import type { FlightStatus, FlightStatusPagination, FlightStatusFormData } from '@/types/flight-status';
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

export default function FlightStatusPage() {
  const [statuses, setStatuses] = useState<FlightStatus[]>([]);
  const [pagination, setPagination] = useState<FlightStatusPagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  
  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  
  // Form States
  const [selectedStatus, setSelectedStatus] = useState<FlightStatus | null>(null);
  const [formData, setFormData] = useState<FlightStatusFormData>({
    name: '',
    color: '#000000'
  });
  const [formLoading, setFormLoading] = useState(false);

  // Debounce Search
  useEffect(() => {
    const handler = setTimeout(() => {
      fetchStatuses(1);
    }, 500);
    return () => clearTimeout(handler);
  }, [search, sortBy, sortDirection]);

  const fetchStatuses = async (page = 1) => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        page: page.toString(),
        search,
        sort_by: sortBy,
        sort_direction: sortDirection,
        per_page: '10'
      });

      const response = await fetchWithAuth(`http://localhost:8000/api/flight-statuses?${queryParams}`);

      if (!response.ok) throw new Error('Failed to fetch flight statuses');
      
      const data = await response.json();
      setStatuses(data.data);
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
      const url = selectedStatus 
        ? `http://localhost:8000/api/flight-statuses/${selectedStatus.id}`
        : 'http://localhost:8000/api/flight-statuses';
      
      const method = selectedStatus ? 'PUT' : 'POST';

      const response = await fetchWithAuth(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) throw new Error('Operation failed');

      closeModals();
      fetchStatuses(pagination?.current_page || 1);
    } catch (error) {
      console.error(error);
      alert('Failed to save flight status');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedStatus) return;
    setFormLoading(true);
    
    try {
      const response = await fetchWithAuth(`http://localhost:8000/api/flight-statuses/${selectedStatus.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Delete failed');

      closeModals();
      fetchStatuses(pagination?.current_page || 1);
    } catch (error) {
      console.error(error);
      alert('Failed to delete flight status');
    } finally {
      setFormLoading(false);
    }
  };

  const openAddModal = () => {
    setSelectedStatus(null);
    setFormData({ name: '', color: '#000000' });
    setIsAddModalOpen(true);
  };

  const openEditModal = (status: FlightStatus) => {
    setSelectedStatus(status);
    setFormData({ 
      name: status.name,
      color: status.color
    });
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (status: FlightStatus) => {
    setSelectedStatus(status);
    setIsDeleteModalOpen(true);
  };

  const closeModals = () => {
    setIsAddModalOpen(false);
    setIsEditModalOpen(false);
    setIsDeleteModalOpen(false);
    setSelectedStatus(null);
  };



  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      <Box sx={{ p: 3 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
          <Box>
            <Typography variant="h4" fontWeight="bold" color="white">
              Flight Statuses
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Manage flight status options (e.g. On Time, Delayed, Cancelled)
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={openAddModal}
            sx={{ borderRadius: 2 }}
          >
            Add Status
          </Button>
        </Box>

        {/* Search */}
        <Paper sx={{ p: 2, mb: 3, borderRadius: 2 }}>
          <TextField
            fullWidth
            placeholder="Search flight statuses..."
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
                  Status Name {sortBy === 'name' && (sortDirection === 'asc' ? '↑' : '↓')}
                </TableCell>
                <TableCell 
                  onClick={() => handleSort('created_at')}
                  sx={{ cursor: 'pointer', fontWeight: 'bold' }}
                >
                  Created At {sortBy === 'created_at' && (sortDirection === 'asc' ? '↑' : '↓')}
                </TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={3} align="center" sx={{ py: 4 }}>
                    <CircularProgress />
                  </TableCell>
                </TableRow>
              ) : statuses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">No flight statuses found.</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                statuses.map((status) => (
                  <TableRow key={status.id} hover>
                    <TableCell>
                      <Chip 
                        label={status.name} 
                        sx={{ fontWeight: 'bold', bgcolor: status.color, color: '#fff' }}
                      />
                    </TableCell>
                    <TableCell>{new Date(status.created_at).toLocaleDateString()}</TableCell>
                    <TableCell align="right">
                      <IconButton 
                        color="primary" 
                        onClick={() => openEditModal(status)}
                        size="small"
                      >
                        <EditIcon />
                      </IconButton>
                      <IconButton 
                        color="error" 
                        onClick={() => openDeleteModal(status)}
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
                onChange={(_, page) => fetchStatuses(page)}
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
              {isAddModalOpen ? 'Add New Flight Status' : 'Edit Flight Status'}
            </DialogTitle>
            <DialogContent>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, pt: 2 }}>
                <TextField
                  label="Status Name"
                  fullWidth
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Delayed"
                />
                <TextField
                  label="Color (Hex)"
                  type="color"
                  fullWidth
                  required
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  sx={{ height: 56 }}
                />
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
                Are you sure you want to delete status <strong>{selectedStatus?.name}</strong>? 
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
