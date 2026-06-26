# Online Art Gallery and Live Auction House

An internship MVP for independent artists to publish portfolios and auction original artworks to global buyers.

## Features

- Artist portfolio and artwork showcase
- Live auctions with countdown timers
- Real-time bid feed using WebSockets
- JWT authentication with Passport.js
- MongoDB-ready models for users, artworks, auctions, and bids
- Certificate of authenticity PDF download for winning bidders
- Responsive React and Bootstrap interface

## Run Locally

1. Install dependencies:

```bash
npm install
```

2. Create an environment file:

```bash
copy .env.example .env
```

3. Optional: add a real `MONGODB_URI` in `.env`. If you leave it blank, the MVP runs with sample in-memory data.

4. Start the app:

```bash
npm run dev
```

Frontend: http://127.0.0.1:5173  
Backend: http://127.0.0.1:5000

## Demo Login

When running without MongoDB, use:

- Artist: `artist@example.com` / `password123`
- Buyer: `buyer@example.com` / `password123`

## API Overview

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/artworks`
- `POST /api/artworks`
- `GET /api/auctions`
- `GET /api/auctions/:id`
- `POST /api/auctions/:id/bids`
- `GET /api/auctions/:id/certificate`

## WebSocket Events

- Client emits `joinAuction` with an auction id
- Server emits `auctionUpdated` after a bid
- Server emits `bidRejected` when a bid is invalid
