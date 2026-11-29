# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## API configuration

The frontend sends API requests to `https://api.samrat.info` by default, with
all API paths prefixed by `/api`. To use a local backend during development,
set `VITE_API_BASE_URL` in a `.env.local` file, for example:

```env
VITE_API_BASE_URL=http://localhost:5000
```

In Vercel, set `VITE_API_BASE_URL` to `https://api.samrat.info` for the
Production environment. The value is the backend origin and should not include
a trailing slash or `/api`.

## Deployment path

The production build is configured to be served from `/MateRank/`. The public
app is available at `https://samrat.info/MateRank` and the admin panel at
`https://samrat.info/MateRank/admin`.

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
