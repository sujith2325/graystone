# Graystone Logistics

Graystone Logistics is a smart logistics and supply chain management platform designed to streamline shipment tracking, fleet operations, warehouse management, and delivery coordination through real-time monitoring, analytics, and automation.

## Features

- Real-time shipment tracking
- Fleet management system
- Warehouse inventory management
- Delivery coordination dashboard
- Secure authentication & authorization
- Analytics and reporting
- Responsive modern UI
- Scalable full-stack architecture

## Tech Stack

### Frontend
- React.js
- Vite
- Tailwind CSS

### Backend
- Node.js
- Express.js

### Database
- PostgreSQL

## Project Structure

```bash
graystone/
│
├── client/        # Frontend React application
├── server/        # Backend Node.js API
├── database/      # Database schema and configs
└── README.md
```

## Installation

### Clone the repository

```bash
git clone https://github.com/sujith2325/graystone.git
cd graystone
```

### Install dependencies

Frontend:

```bash
cd client
npm install
```

Backend:

```bash
cd ../server
npm install
```

## Environment Variables

Create a `.env` file in the server folder:

```env
PORT=5000
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_secret_key
```

## Run the Project

Frontend:

```bash
npm run dev
```

Backend:

```bash
npm start
```

## Future Enhancements

- AI-based route optimization
- Live GPS integration
- Driver management system
- Payment integration
- Cloud deployment
- Advanced analytics dashboard

