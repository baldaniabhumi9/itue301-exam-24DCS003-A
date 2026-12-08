# Task 1: React Component Architecture, Routing and State

## Run
    cd frontend
    npm install
    npm run dev        # open http://localhost:5173

Needs Node.js 20.19+ or 22.12+.

## Files
| File (frontend/src) | Purpose |
|---|---|
| main.jsx, App.jsx | BrowserRouter, AuthProvider and the four routes |
| context/AuthContext.jsx | { user, token, role } with login() and logout() |
| components/AppointmentCard.jsx | Presentational card, status colour map, VIDEO tag, Cancel button |
| components/NavBar.jsx | Navigation using Link |
| components/ProtectedRoute.jsx | Redirects to / without a token; optional role check |
| pages/LoginPage.jsx | Login form |
| pages/BookAppointmentPage.jsx | Controlled form and live payable fee |
| pages/MyAppointmentsPage.jsx | List of cards, handles onCancel |
| pages/DoctorPanel.jsx | Lazy-loaded page for role doctor |
| utils/fee.js, utils/formatDate.js | Fee rule, time slots, DD/MM/YYYY |
| api/doctors.js, api/appointments.js | Data access (temporary sample data) |

## Temporary until the backend exists
- Login accepts any email and password; you pick the role.
- Doctors come from GET /api/v1/doctors, falling back to sample data.
- Appointments are kept in memory and reset on page refresh.

## Viva points
- Payable fee is not in useState: it is calculated on each render from doctorId and visitType.
- AppointmentCard never calls the API: the parent passes data and onCancel.
- role is derived from user, so the two cannot disagree.
- ProtectedRoute only protects the UI. The server must also check the token and role.
