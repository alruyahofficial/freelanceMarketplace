# Student Freelance Marketplace ⚡

A production-ready full-stack freelance marketplace platform built exclusively for students.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite, Redux Toolkit, React Router v6 |
| Backend | Node.js, Express.js |
| Database | MongoDB (Mongoose ODM) |
| Real-time | Socket.io |
| Payments | Razorpay |
| File Storage | Cloudinary |
| Auth | JWT (access + refresh tokens) |
| Email | Nodemailer / SendGrid |
| Cache | Redis |

## Project Structure

```
FreelanceMarketplace/
├── client/          # React frontend (Vite)
│   └── src/
│       ├── api/         # Axios API calls
│       ├── components/  # UI components
│       ├── context/     # Socket context
│       ├── hooks/       # Custom hooks
│       ├── pages/       # All pages
│       ├── store/       # Redux slices
│       └── utils/       # Helpers
└── server/          # Express backend
    └── src/
        ├── config/      # DB, Redis, Cloudinary, Razorpay
        ├── middleware/  # Auth, RBAC, upload, errors
        ├── models/      # Mongoose schemas
        ├── routes/      # API routes
        ├── services/    # Business logic
        ├── socket/      # Socket.io handlers
        └── utils/       # JWT, response, logger
```

## Quick Start

### 1. Clone and install dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 2. Configure environment variables

```bash
cd server
cp .env.example .env
# Fill in your values: MongoDB URI, JWT secrets, Razorpay keys, Cloudinary keys
```

### 3. Start development servers

```bash
# Terminal 1 - Backend
cd server && npm run dev

# Terminal 2 - Frontend
cd client && npm run dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:5000

## Features

- ✅ JWT authentication (access + refresh tokens in HttpOnly cookie)
- ✅ Role-based access control (Client, Freelancer, Admin)
- ✅ Gig marketplace with full-text search and filters
- ✅ Order workflow (place → pay → work → deliver → accept)
- ✅ Escrow payment via Razorpay (7-day auto-release)
- ✅ Real-time chat with Socket.io (typing indicators, file sharing)
- ✅ Notification system (real-time + stored)
- ✅ Review system with rating aggregation
- ✅ Admin panel (stats, user management, dispute resolution)
- ✅ File uploads via Cloudinary
- ✅ Email notifications (Nodemailer)
- ✅ Rate limiting, security headers, XSS/NoSQL injection protection

## API Documentation

Base URL: `http://localhost:5000/api`

| Resource | Endpoints |
|---|---|
| Auth | POST /auth/register, /auth/login, /auth/refresh, /auth/logout |
| Users | GET /users/:id, PUT /users/profile, POST /users/avatar |
| Gigs | GET /gigs, GET /gigs/:id, POST /gigs, PUT /gigs/:id |
| Orders | POST /orders, GET /orders/my, PATCH /orders/:id/deliver |
| Messages | GET /conversations, GET /conversations/:id/messages |
| Payments | POST /payments/create-order, POST /payments/verify |
| Reviews | POST /reviews, GET /reviews/gig/:gigId |
| Admin | GET /admin/stats, GET /admin/users, GET /admin/disputes |

## Environment Variables

See `server/.env.example` for a complete list.

## Deployment

- **Frontend**: Vercel or Netlify
- **Backend**: Render, Railway, or AWS
- **Database**: MongoDB Atlas
- **Redis**: Upstash
- **Files**: Cloudinary (free tier)

## License

MIT
