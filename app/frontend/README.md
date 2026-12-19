## Run guide

To start the frontend, run the following command:

`npm run start`

The API base URL is configured with the Vite environment variable
`VITE_API_BASE_URL` (including the `/api` path). For local development, copy
`.env.example` to `.env` and set the URL for your backend. The Docker image is
built with `VITE_API_BASE_URL=/api`, so the load balancer sends API calls to the backend.

## App structure

```text
frontend/
├── src/
│   ├── components/
│   │   ├── ui/     - ui components
│   │   └── Navbar/
│   │       ├── Navbar.jsx
│   │       └── Navbar.css
│   ├── pages/      - full pages
│   │   └── Page/
│   │       ├── Page.jsx
│   │       └── Page.css
│   ├── services/   - api services
│   └── utils/      - utility functions
├── public/         - public files
│   └── index.html  - entry point
├── .gitignore
├── package.json
└── README.md
```
