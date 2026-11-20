# CS309 Final Project

A full-stack React and Express application using MongoDB.

## Project structure

```text
backend/    Express API and MongoDB models
frontend/   React application
```

## Prerequisites

- Node.js 18 or newer
- npm
- MongoDB running locally or a MongoDB Atlas connection string

## Setup

1. Install all dependencies:

   ```bash
   npm run install:all
   ```

2. Create backend environment file:

   ```bash
   cp backend/.env.example backend/.env
   ```

3. Create frontend environment file:

   ```bash
   cp frontend/.env.example frontend/.env
   ```

4. Start both applications:

   ```bash
   npm run dev
   ```

Frontend: http://localhost:3000  
Backend: http://localhost:4000

## Available root scripts

- `npm run dev` — starts frontend and backend together
- `npm run build` — creates a production frontend build
- `npm run install:all` — installs dependencies in both applications
- `npm test` — runs the available test suites

## Team workflow

- Work in feature branches from `main`
- Open a pull request for every change
- Keep credentials in environment files; never commit secrets
- Run tests before requesting review
