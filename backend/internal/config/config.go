package config

import "os"

type Config struct {
	Port        string
	JWTSecret   string
	StoragePath string
	CORSOrigin  string
	LogLevel    string
}

func New() *Config {
	return &Config{
		Port:        getEnv("PORT", "8080"),
		JWTSecret:   getEnv("JWT_SECRET", "your-super-secret-jwt-key-change-this-in-production"),
		StoragePath: getEnv("STORAGE_PATH", "./storage"),
		CORSOrigin:  getEnv("CORS_ORIGIN", "http://localhost:3000"),
		LogLevel:    getEnv("LOG_LEVEL", "info"),
	}
}

func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}