package main

import (
	"fmt"
	"log"
	"net/http"

	"vaultstream/internal/auth"
	"vaultstream/internal/config"
	"vaultstream/internal/handlers"
	"vaultstream/internal/storage"

	gorillahandlers "github.com/gorilla/handlers"
	"github.com/gorilla/mux"
	"github.com/joho/godotenv"
)

func main() {
	// Load environment variables
	if err := godotenv.Load(); err != nil {
		log.Printf("Warning: .env file not found: %v", err)
	}

	// Initialize configuration
	cfg := config.New()

	// Initialize storage
	storageService := storage.NewFileSystemStorage(cfg.StoragePath)

	// Initialize auth service
	authService := auth.NewService(cfg.JWTSecret)

	// Initialize handlers
	h := handlers.NewHandlers(storageService, authService, cfg)

	// Setup routes
	router := mux.NewRouter()

	// API routes
	api := router.PathPrefix("/api").Subrouter()

	// Health check
	api.HandleFunc("/health", h.HealthCheck).Methods("GET")

	// Auth routes
	auth := api.PathPrefix("/auth").Subrouter()
	auth.HandleFunc("/login", h.Login).Methods("POST")
	auth.HandleFunc("/register", h.Register).Methods("POST")
	auth.HandleFunc("/logout", h.Logout).Methods("POST")
	auth.HandleFunc("/me", h.AuthMiddleware(h.GetUser)).Methods("GET")
	auth.HandleFunc("/refresh", h.RefreshToken).Methods("POST")

	// Protected routes
	protected := api.PathPrefix("/").Subrouter()
	protected.Use(func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			h.AuthMiddleware(func(w http.ResponseWriter, r *http.Request) {
				next.ServeHTTP(w, r)
			})(w, r)
		})
	})

	// Bucket operations
	buckets := protected.PathPrefix("/buckets").Subrouter()
	buckets.HandleFunc("", h.ListBuckets).Methods("GET")
	buckets.HandleFunc("", h.CreateBucket).Methods("POST")
	buckets.HandleFunc("/{bucketName}", h.GetBucket).Methods("GET")
	buckets.HandleFunc("/{bucketName}", h.DeleteBucket).Methods("DELETE")

	// Object operations
	objects := protected.PathPrefix("/buckets/{bucketName}/objects").Subrouter()
	objects.HandleFunc("", h.ListObjects).Methods("GET")
	objects.HandleFunc("/{objectKey:.*}/details", h.GetObjectDetails).Methods("GET")
	objects.HandleFunc("/{objectKey:.*}/preview", h.GetObjectPreview).Methods("GET")
	objects.HandleFunc("/{objectKey:.*}/versions", h.GetObjectVersions).Methods("GET")
	objects.HandleFunc("/{objectKey:.*}/versions/{version}/restore", h.RestoreObjectVersion).Methods("POST")
	objects.HandleFunc("/{objectKey:.*}/versions/{version}", h.DeleteObjectVersion).Methods("DELETE")
	objects.HandleFunc("/{objectKey:.*}/versions/{version}", h.DownloadObjectVersion).Methods("GET")
	objects.HandleFunc("/{objectKey:.*}/share", h.CreateSignedURL).Methods("POST")
	objects.HandleFunc("/{objectKey:.*}", h.GetObject).Methods("GET")
	objects.HandleFunc("/{objectKey:.*}", h.PutObject).Methods("PUT")
	objects.HandleFunc("/{objectKey:.*}", h.DeleteObject).Methods("DELETE")

	// Search routes
	protected.HandleFunc("/search/objects", h.SearchObjects).Methods("GET")

	// Signed URL serving (public)
	api.HandleFunc("/s/{signature}", h.ServeSignedURL).Methods("GET")

	// Demo routes (read-only)
	demo := api.PathPrefix("/demo").Subrouter()
	demo.HandleFunc("/buckets", h.ListDemoBuckets).Methods("GET")
	demo.HandleFunc("/buckets/{bucketName}/objects", h.ListDemoObjects).Methods("GET")
	demo.HandleFunc("/buckets/{bucketName}/objects/{objectKey:.*}", h.GetDemoObject).Methods("GET")

	// CORS configuration
	corsOrigins := gorillahandlers.AllowedOrigins([]string{cfg.CORSOrigin})
	corsMethods := gorillahandlers.AllowedMethods([]string{"GET", "POST", "PUT", "DELETE", "OPTIONS"})
	corsHeaders := gorillahandlers.AllowedHeaders([]string{"Content-Type", "Authorization", "X-Requested-With"})
	corsCredentials := gorillahandlers.AllowCredentials()

	// Start server
	fmt.Printf("VaultStream server starting on port %s\n", cfg.Port)
	fmt.Printf("Storage path: %s\n", cfg.StoragePath)
	fmt.Printf("CORS origin: %s\n", cfg.CORSOrigin)

	log.Fatal(http.ListenAndServe(":"+cfg.Port, gorillahandlers.CORS(corsOrigins, corsMethods, corsHeaders, corsCredentials)(router)))
}