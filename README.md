# VaultStream - Modern Object Storage System

A professional object storage system built with Go (backend) and React (frontend), featuring JWT authentication, S3-compatible API, and a modern dark-mode enabled UI.

## Features

### Backend (Go)
- **Fast Local Storage**: Uses filesystem as storage engine with optimized performance
- **JWT Authentication**: Secure token-based authentication with refresh tokens
- **S3-Compatible API**: REST API compatible with S3 clients and SDKs
- **CORS Support**: Cross-origin resource sharing for web applications
- **Demo Mode**: Read-only demo endpoints for showcasing features
- **Health Monitoring**: Built-in health check endpoints

### Frontend (React)
- **Modern UI**: Clean, professional interface with Tailwind CSS
- **Dark Mode**: System-aware dark mode with manual toggle
- **Responsive Design**: Works seamlessly on desktop and mobile devices
- **Animations**: Smooth animations using Framer Motion
- **Real-time Updates**: Optimistic updates with TanStack Query
- **File Management**: Drag-and-drop upload, download, and organization
- **Demo Section**: Interactive demo without authentication required

## Tech Stack

### Backend
- **Go 1.21+** - High-performance backend language
- **Gorilla Mux** - HTTP router and URL matcher
- **JWT** - JSON Web Tokens for authentication
- **bcrypt** - Password hashing
- **Gorilla Handlers** - CORS and other HTTP middleware

### Frontend
- **React 19** - Modern JavaScript framework
- **TypeScript** - Type-safe JavaScript (optional)
- **Tailwind CSS** - Utility-first CSS framework
- **Framer Motion** - Animation library
- **TanStack Query** - Data fetching and caching
- **React Router** - Client-side routing
- **Lucide React** - Beautiful icons
- **React Hot Toast** - Toast notifications

## Quick Start

### Prerequisites
- **Go 1.21+** installed
- **Node.js 18+** and npm/yarn installed
- Modern web browser with JavaScript enabled

### 1. Clone and Setup

```bash
# Navigate to project directory
cd getmaoni

# Install frontend dependencies
npm install

# Navigate to backend directory
cd backend

# Initialize Go modules (if needed)
go mod tidy
```

### 2. Start the Backend

```bash
# From the backend directory
cd backend

# Create storage directory
mkdir -p storage

# Run the server
go run cmd/main.go
```

The backend will start on `http://localhost:8080`

### 3. Start the Frontend

```bash
# From the root directory
npm start
```

The frontend will start on `http://localhost:3000`

### 4. Access the Application

Open your browser and navigate to:
- **Application**: http://localhost:3000
- **API Health**: http://localhost:8080/api/health
- **Demo API**: http://localhost:8080/api/demo/buckets

## Demo Account

For testing purposes, you can use the demo account:
- **Email**: demo@vaultstream.com
- **Password**: demo123

## Project Structure

```
getmaoni/
├── backend/                    # Go backend
│   ├── cmd/
│   │   └── main.go            # Application entry point
│   ├── internal/
│   │   ├── auth/              # Authentication logic
│   │   ├── config/            # Configuration management
│   │   ├── handlers/          # HTTP request handlers
│   │   └── storage/           # Storage engine
│   ├── go.mod                 # Go dependencies
│   └── .env                   # Environment variables
├── src/                       # React frontend
│   ├── components/            # Reusable UI components
│   ├── pages/                 # Page components
│   ├── services/              # API clients and queries
│   ├── hooks/                 # Custom React hooks
│   ├── utils/                 # Utility functions
│   └── App.js                 # Main App component
├── public/                    # Static assets
├── package.json              # Frontend dependencies
├── tailwind.config.js        # Tailwind configuration
└── README.md                 # This file
```

## Configuration

### Backend Configuration

Edit `backend/.env`:

```env
PORT=8080
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
STORAGE_PATH=./storage
CORS_ORIGIN=http://localhost:3000
LOG_LEVEL=info
```

### Frontend Configuration

Create `.env` in the root directory (optional):

```env
REACT_APP_API_URL=http://localhost:8080/api
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/auth/me` - Get current user
- `POST /api/auth/refresh` - Refresh token

### Storage (Protected)
- `GET /api/buckets` - List buckets
- `POST /api/buckets` - Create bucket
- `GET /api/buckets/{name}` - Get bucket details
- `DELETE /api/buckets/{name}` - Delete bucket
- `GET /api/buckets/{name}/objects` - List objects
- `PUT /api/buckets/{name}/objects/{key}` - Upload object
- `GET /api/buckets/{name}/objects/{key}` - Download object
- `DELETE /api/buckets/{name}/objects/{key}` - Delete object

### Demo (Public)
- `GET /api/demo/buckets` - List demo buckets
- `GET /api/demo/buckets/{name}/objects` - List demo objects
- `GET /api/demo/buckets/{name}/objects/{key}` - Get demo object

### Health
- `GET /api/health` - Server health check

## Development

### Adding New Features

1. **Backend**: Add handlers in `internal/handlers/`
2. **Frontend**: Create components in `src/components/`
3. **API Integration**: Add queries in `src/services/queries.js`

### Building for Production

#### Backend
```bash
cd backend
go build -o cloudvault cmd/main.go
```

#### Frontend
```bash
npm run build
```

## Security Considerations

### For Production Use:

1. **Change JWT Secret**: Use a strong, random JWT secret
2. **Use HTTPS**: Enable TLS encryption
3. **Secure Cookies**: Set `Secure` and `SameSite` cookie attributes
4. **Environment Variables**: Never commit secrets to version control
5. **CORS Configuration**: Restrict CORS origins to trusted domains
6. **Rate Limiting**: Implement rate limiting for API endpoints
7. **Input Validation**: Validate all user inputs server-side
8. **Storage Permissions**: Secure file system permissions

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License.

## Support

For support, create an issue on GitHub.

---

Built with ❤️ using Go and React
