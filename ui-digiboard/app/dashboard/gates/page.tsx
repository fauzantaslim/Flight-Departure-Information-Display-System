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
import type { Gate, GatePagination, GateFormData } from '@/types/gate';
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

export default function GatePage() {
  const [gates, setGates] = useState<Gate[]>([]);
  const [pagination, setPagination] = useState<GatePagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  
  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  
  // Form States
  const [selectedGate, setSelectedGate] = useState<Gate | null>(null);
  const [formData, setFormData] = useState<GateFormData>({
    code: ''
  });
  const [formLoading, setFormLoading] = useState(false);

  // Debounce Search
  useEffect(() => {
    const handler = setTimeout(() => {
      fetchGates(1);
    }, 500);
    return () => clearTimeout(handler);
  }, [search, sortBy, sortDirection]);

  const fetchGates = async (page = 1) => {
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

      const response = await fetchWithAuth(`http://localhost:8000/api/gates?${queryParams}`);

      if (!response.ok) throw new Error('Failed to fetch gates');
      
      const data = await response.json();
      setGates(data.data);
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
      const url = selectedGate 
        ? `http://localhost:8000/api/gates/${selectedGate.id}`
        : 'http://localhost:8000/api/gates';
      
      const method = selectedGate ? 'PUT' : 'POST';

      const response = await fetchWithAuth(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) throw new Error('Operation failed');

      closeModals();
      fetchGates(pagination?.current_page || 1);
    } catch (error) {
      console.error(error);
      alert('Failed to save gate');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedGate) return;
    setFormLoading(true);
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetchWithAuth(`http://localhost:8000/api/gates/${selectedGate.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Delete failed');

      closeModals();
      fetchGates(pagination?.current_page || 1);
    } catch (error) {
      console.error(error);
      alert('Failed to delete gate');
    } finally {
      setFormLoading(false);
    }
  };

  const openAddModal = () => {
    setSelectedGate(null);
    setFormData({ code: '' });
    setIsAddModalOpen(true);
  };

  const openEditModal = (gate: Gate) => {
    setSelectedGate(gate);
    setFormData({ 
      code: gate.code
    });
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (gate: Gate) => {
    setSelectedGate(gate);
    setIsDeleteModalOpen(true);
  };

  const closeModals = () => {
    setIsAddModalOpen(false);
    setIsEditModalOpen(false);
    setIsDeleteModalOpen(false);
    setSelectedGate(null);
  };

  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      <Box sx={{ p: 3 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
          <Box>
            <Typography variant="h4" fontWeight="bold" color="white">
              Gates Management
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Manage airport boarding gates
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={openAddModal}
            sx={{ borderRadius: 2 }}
          >
            Add Gate
          </Button>
        </Box>

        {/* Search */}
        <Paper sx={{ p: 2, mb: 3, borderRadius: 2 }}>
          <TextField
            fullWidth
            placeholder="Search gates by code..."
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
                  onClick={() => handleSort('code')} 
                  sx={{ cursor: 'pointer', fontWeight: 'bold' }}
                >
                  Code {sortBy === 'code' && (sortDirection === 'asc' ? '↑' : '↓')}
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
              ) : gates.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">No gates found.</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                gates.map((gate) => (
                  <TableRow key={gate.id} hover>
                    <TableCell>
                      <Box component="span" sx={{ 
                        bgcolor: 'rgba(255,255,255,0.1)', 
                        px: 1, 
                        py: 0.5, 
                        borderRadius: 1, 
                        fontFamily: 'monospace',
                        fontWeight: 'bold',
                        fontSize: '1.2rem'
                      }}>
                        {gate.code}
                      </Box>
                    </TableCell>
                    <TableCell>{new Date(gate.created_at).toLocaleDateString()}</TableCell>
                    <TableCell align="right">
                      <IconButton 
                        color="primary" 
                        onClick={() => openEditModal(gate)}
                        size="small"
                      >
                        <EditIcon />
                      </IconButton>
                      <IconButton 
                        color="error" 
                        onClick={() => openDeleteModal(gate)}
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
                onChange={(_, page) => fetchGates(page)}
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
              {isAddModalOpen ? 'Add New Gate' : 'Edit Gate'}
            </DialogTitle>
            <DialogContent>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, pt: 2 }}>
                <TextField
                  label="Gate Code"
                  fullWidth
                  required
                  inputProps={{ maxLength: 4, style: { textTransform: 'uppercase' } }}
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  placeholder="e.g. A1"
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
                Are you sure you want to delete gate <strong>{selectedGate?.code}</strong>? 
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
