# Task 2: API Consumption, Lazy Loading and Measured Performance

## Run locally

Start MongoDB, then start the Task 3 API in a first terminal:

```sh
cd task3/backend
cp .env.example .env
# Set a private JWT_SECRET in .env
npm install
npm run seed:doctors
npm run dev
```

In a second terminal, start the frontend:

```sh
cd task2/frontend
npm install
cp .env.example .env
npm run dev
```

The frontend `.env.example` points to the API at `http://127.0.0.1:5050`.

## Implemented

- Loads the signed-in patient's appointments from the API and handles loading, error, and unauthorized states.
- Combines status and visit-type filters on the fetched appointments; cancellation updates the matching appointment from the API response.
- Books appointments through the API and displays the returned appointment number or server error.
- Loads `DoctorPanel` only on the doctor route with a Suspense fallback; non-doctors are redirected.
- Login offers Patient and Doctor choices while the server remains the source of the account role.
- The seed script adds clearly labelled demo provider profiles for local booking. These are not doctor login accounts.

## Bundle measurements

Measured with Vite 8.4.1 using the same current app source. The baseline statically imports `DoctorPanel`; the lazy build uses `React.lazy` and `Suspense`.

| Build | Main JS bundle | DoctorPanel JS chunk |
|---|---:|---:|
| Before lazy loading | 278.53 kB (87.53 kB gzip) | Included in main bundle |
| After lazy loading | 279.75 kB (88.13 kB gzip) | 0.78 kB (0.40 kB gzip) |

Build with `npm run build` from `task2/frontend`; Vite reports the separate `DoctorPanel` chunk.
