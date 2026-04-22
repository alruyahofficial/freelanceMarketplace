import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { gigAPI } from '../../api';

export const fetchGigs = createAsyncThunk('gigs/fetchAll', async (params, { rejectWithValue }) => {
  try {
    const { data } = await gigAPI.getAll(params);
    return data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

export const fetchGigById = createAsyncThunk('gigs/fetchById', async (id, { rejectWithValue }) => {
  try {
    const { data } = await gigAPI.getById(id);
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

const gigSlice = createSlice({
  name: 'gigs',
  initialState: {
    list: [],
    current: null,
    isLoading: false,
    meta: { page: 1, total: 0, pages: 1 },
    filters: {},
  },
  reducers: {
    setFilters: (state, action) => { state.filters = action.payload; },
    clearCurrent: (state) => { state.current = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchGigs.pending, (state) => { state.isLoading = true; })
      .addCase(fetchGigs.fulfilled, (state, action) => {
        state.isLoading = false;
        state.list = action.payload.data;
        state.meta = action.payload.meta || state.meta;
      })
      .addCase(fetchGigs.rejected, (state) => { state.isLoading = false; })
      .addCase(fetchGigById.pending, (state) => { state.isLoading = true; })
      .addCase(fetchGigById.fulfilled, (state, action) => {
        state.isLoading = false;
        state.current = action.payload;
      })
      .addCase(fetchGigById.rejected, (state) => { state.isLoading = false; });
  },
});

export const { setFilters, clearCurrent } = gigSlice.actions;
export default gigSlice.reducer;
