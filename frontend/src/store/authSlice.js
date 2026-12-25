import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  user: null,
  token: localStorage.getItem('mirro_token') || null,
  pendingEmail: '',
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, action) {
      state.user = action.payload.user
      state.token = action.payload.token
      localStorage.setItem('mirro_token', action.payload.token)
    },
    setPendingEmail(state, action) {
      state.pendingEmail = action.payload
    },
    logout(state) {
      state.user = null
      state.token = null
      state.pendingEmail = ''
      localStorage.removeItem('mirro_token')
    },
  },
})

export const { setCredentials, setPendingEmail, logout } = authSlice.actions
export default authSlice.reducer
