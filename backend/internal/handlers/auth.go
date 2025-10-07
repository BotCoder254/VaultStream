package handlers

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"

	authpkg "vaultstream/internal/auth"
	"vaultstream/internal/config"
	"vaultstream/internal/storage"
)

type Handlers struct {
	storage *storage.FileSystemStorage
	auth    *authpkg.Service
	config  *config.Config
	users   map[string]*authpkg.User // Simple in-memory user store for demo
}

type Response struct {
	Success bool        `json:"success"`
	Data    interface{} `json:"data,omitempty"`
	Error   string      `json:"error,omitempty"`
	Message string      `json:"message,omitempty"`
}

type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
	Remember bool   `json:"remember"`
}

type RegisterRequest struct {
	Email    string `json:"email"`
	Username string `json:"username"`
	Password string `json:"password"`
}

func NewHandlers(storage *storage.FileSystemStorage, auth *authpkg.Service, config *config.Config) *Handlers {
	h := &Handlers{
		storage: storage,
		auth:    auth,
		config:  config,
		users:   make(map[string]*authpkg.User),
	}

	// Create demo user
	demoPassword, _ := h.auth.HashPassword("demo123")
	h.users["demo@vaultstream.com"] = &authpkg.User{
		ID:       "demo-user-id",
		Email:    "demo@vaultstream.com",
		Username: "demo",
		Password: demoPassword,
	}

	// Initialize demo data
	h.initializeDemoData()

	return h
}

func (h *Handlers) HealthCheck(w http.ResponseWriter, r *http.Request) {
	storageInfo, _ := h.storage.GetStorageInfo()
	
	response := Response{
		Success: true,
		Data: map[string]interface{}{
			"status":       "healthy",
			"version":      "1.0.0",
			"server_time":  time.Now().UTC(),
			"storage_info": storageInfo,
		},
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func (h *Handlers) Login(w http.ResponseWriter, r *http.Request) {
	var req LoginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		h.sendError(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	user, exists := h.users[req.Email]
	if !exists || !h.auth.VerifyPassword(req.Password, user.Password) {
		h.sendError(w, "Invalid credentials", http.StatusUnauthorized)
		return
	}

	token, err := h.auth.GenerateToken(user)
	if err != nil {
		h.sendError(w, "Failed to generate token", http.StatusInternalServerError)
		return
	}

	// Set HTTP-only cookie
	http.SetCookie(w, &http.Cookie{
		Name:     "auth_token",
		Value:    token,
		HttpOnly: true,
		Secure:   false, // Set to true in production with HTTPS
		SameSite: http.SameSiteLaxMode,
		Path:     "/",
		MaxAge:   24 * 60 * 60, // 24 hours
	})

	response := Response{
		Success: true,
		Data: map[string]interface{}{
			"user": map[string]interface{}{
				"id":       user.ID,
				"email":    user.Email,
				"username": user.Username,
			},
			"token": token,
		},
		Message: "Login successful",
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func (h *Handlers) Register(w http.ResponseWriter, r *http.Request) {
	var req RegisterRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		h.sendError(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	// Check if user already exists
	if _, exists := h.users[req.Email]; exists {
		h.sendError(w, "User already exists", http.StatusConflict)
		return
	}

	// Hash password
	hashedPassword, err := h.auth.HashPassword(req.Password)
	if err != nil {
		h.sendError(w, "Failed to hash password", http.StatusInternalServerError)
		return
	}

	// Create user
	user := &authpkg.User{
		ID:       fmt.Sprintf("user-%d", time.Now().Unix()),
		Email:    req.Email,
		Username: req.Username,
		Password: hashedPassword,
	}

	h.users[req.Email] = user

	// Generate token
	token, err := h.auth.GenerateToken(user)
	if err != nil {
		h.sendError(w, "Failed to generate token", http.StatusInternalServerError)
		return
	}

	// Set HTTP-only cookie
	http.SetCookie(w, &http.Cookie{
		Name:     "auth_token",
		Value:    token,
		HttpOnly: true,
		Secure:   false,
		SameSite: http.SameSiteLaxMode,
		Path:     "/",
		MaxAge:   24 * 60 * 60,
	})

	response := Response{
		Success: true,
		Data: map[string]interface{}{
			"user": map[string]interface{}{
				"id":       user.ID,
				"email":    user.Email,
				"username": user.Username,
			},
			"token": token,
		},
		Message: "Registration successful",
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func (h *Handlers) Logout(w http.ResponseWriter, r *http.Request) {
	// Clear the auth cookie
	http.SetCookie(w, &http.Cookie{
		Name:     "auth_token",
		Value:    "",
		HttpOnly: true,
		Secure:   false,
		SameSite: http.SameSiteLaxMode,
		Path:     "/",
		MaxAge:   -1, // Expire immediately
	})

	response := Response{
		Success: true,
		Message: "Logged out successfully",
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func (h *Handlers) GetUser(w http.ResponseWriter, r *http.Request) {
	claims := r.Context().Value("user").(*authpkg.Claims)
	
	response := Response{
		Success: true,
		Data: map[string]interface{}{
			"id":       claims.UserID,
			"email":    claims.Email,
			"username": claims.Username,
		},
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func (h *Handlers) RefreshToken(w http.ResponseWriter, r *http.Request) {
	// Try to get token from Authorization header first, then fallback to cookie
	var token string
	
	authHeader := r.Header.Get("Authorization")
	if authHeader != "" && strings.HasPrefix(authHeader, "Bearer ") {
		token = strings.TrimPrefix(authHeader, "Bearer ")
	} else {
		// Fallback to cookie
		cookie, err := r.Cookie("auth_token")
		if err != nil {
			h.sendError(w, "No token provided", http.StatusUnauthorized)
			return
		}
		token = cookie.Value
	}

	claims, err := h.auth.ValidateToken(token)
	if err != nil {
		h.sendError(w, "Invalid token", http.StatusUnauthorized)
		return
	}

	// Find user
	user, exists := h.users[claims.Email]
	if !exists {
		h.sendError(w, "User not found", http.StatusNotFound)
		return
	}

	// Generate new token
	newToken, err := h.auth.GenerateToken(user)
	if err != nil {
		h.sendError(w, "Failed to generate token", http.StatusInternalServerError)
		return
	}

	// Set new cookie
	http.SetCookie(w, &http.Cookie{
		Name:     "auth_token",
		Value:    newToken,
		HttpOnly: true,
		Secure:   false,
		SameSite: http.SameSiteLaxMode,
		Path:     "/",
		MaxAge:   24 * 60 * 60,
	})

	response := Response{
		Success: true,
		Data: map[string]interface{}{
			"token": newToken,
		},
		Message: "Token refreshed",
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func (h *Handlers) sendError(w http.ResponseWriter, message string, statusCode int) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(statusCode)
	
	response := Response{
		Success: false,
		Error:   message,
	}
	
	json.NewEncoder(w).Encode(response)
}

func (h *Handlers) AuthMiddleware(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var token string

		// Try to get token from cookie first
		if cookie, err := r.Cookie("auth_token"); err == nil {
			token = cookie.Value
		} else {
			// Fall back to Authorization header
			authHeader := r.Header.Get("Authorization")
			if authHeader == "" {
				h.sendError(w, "No authorization token provided", http.StatusUnauthorized)
				return
			}

			if !strings.HasPrefix(authHeader, "Bearer ") {
				h.sendError(w, "Invalid authorization header format", http.StatusUnauthorized)
				return
			}

			token = strings.TrimPrefix(authHeader, "Bearer ")
		}

		claims, err := h.auth.ValidateToken(token)
		if err != nil {
			h.sendError(w, "Invalid token", http.StatusUnauthorized)
			return
		}

		// Add claims to request context
		ctx := context.WithValue(r.Context(), "user", claims)
		next(w, r.WithContext(ctx))
	}
}