package handlers

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"

	"github.com/gorilla/mux"
)

func (h *Handlers) ListBuckets(w http.ResponseWriter, r *http.Request) {
	buckets, err := h.storage.ListBuckets()
	if err != nil {
		h.sendError(w, "Failed to list buckets", http.StatusInternalServerError)
		return
	}

	response := Response{
		Success: true,
		Data:    buckets,
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func (h *Handlers) CreateBucket(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Name string `json:"name"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		h.sendError(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	if req.Name == "" {
		h.sendError(w, "Bucket name is required", http.StatusBadRequest)
		return
	}

	if h.storage.BucketExists(req.Name) {
		h.sendError(w, "Bucket already exists", http.StatusConflict)
		return
	}

	if err := h.storage.CreateBucket(req.Name); err != nil {
		h.sendError(w, "Failed to create bucket", http.StatusInternalServerError)
		return
	}

	response := Response{
		Success: true,
		Message: "Bucket created successfully",
		Data: map[string]interface{}{
			"name": req.Name,
		},
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(response)
}

func (h *Handlers) GetBucket(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	bucketName := vars["bucketName"]

	if !h.storage.BucketExists(bucketName) {
		h.sendError(w, "Bucket not found", http.StatusNotFound)
		return
	}

	objects, err := h.storage.ListObjects(bucketName)
	if err != nil {
		h.sendError(w, "Failed to list objects", http.StatusInternalServerError)
		return
	}

	response := Response{
		Success: true,
		Data: map[string]interface{}{
			"name":    bucketName,
			"objects": objects,
		},
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func (h *Handlers) DeleteBucket(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	bucketName := vars["bucketName"]

	if !h.storage.BucketExists(bucketName) {
		h.sendError(w, "Bucket not found", http.StatusNotFound)
		return
	}

	if err := h.storage.DeleteBucket(bucketName); err != nil {
		h.sendError(w, "Failed to delete bucket", http.StatusInternalServerError)
		return
	}

	response := Response{
		Success: true,
		Message: "Bucket deleted successfully",
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func (h *Handlers) ListObjects(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	bucketName := vars["bucketName"]

	if !h.storage.BucketExists(bucketName) {
		h.sendError(w, "Bucket not found", http.StatusNotFound)
		return
	}

	// Parse query parameters
	search := r.URL.Query().Get("search")
	sortBy := r.URL.Query().Get("sort_by") // name, size, modified, type
	sortOrder := r.URL.Query().Get("sort_order") // asc, desc
	filterType := r.URL.Query().Get("filter_type") // image, video, archive, document
	cursor := r.URL.Query().Get("cursor")

	// Default sorting
	if sortBy == "" {
		sortBy = "name"
	}
	if sortOrder == "" {
		sortOrder = "asc"
	}

	// Parse pagination parameters
	limit := 50 // default limit
	if l := r.URL.Query().Get("limit"); l != "" {
		if parsed, err := strconv.Atoi(l); err == nil && parsed > 0 && parsed <= 1000 {
			limit = parsed
		}
	}

	start := 0
	if s := r.URL.Query().Get("start"); s != "" {
		if parsed, err := strconv.Atoi(s); err == nil && parsed >= 0 {
			start = parsed
		}
	}

	// Get and filter objects
	objects, err := h.storage.ListObjectsWithOptions(bucketName, search, sortBy, sortOrder, filterType)
	if err != nil {
		h.sendError(w, "Failed to list objects", http.StatusInternalServerError)
		return
	}

	// Handle cursor-based pagination if provided
	if cursor != "" {
		for i, obj := range objects {
			if obj.Key == cursor {
				start = i + 1
				break
			}
		}
	}

	end := start + limit
	if end > len(objects) {
		end = len(objects)
	}

	if start >= len(objects) {
		start = len(objects)
		end = len(objects)
	}

	// Calculate next cursor
	var nextCursor string
	if end < len(objects) && end > 0 {
		nextCursor = objects[end-1].Key
	}

	response := Response{
		Success: true,
		Data: map[string]interface{}{
			"objects":     objects[start:end],
			"total":       len(objects),
			"start":       start,
			"limit":       limit,
			"has_more":    end < len(objects),
			"next_cursor": nextCursor,
			"search":      search,
			"sort_by":     sortBy,
			"sort_order":  sortOrder,
			"filter_type": filterType,
		},
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func (h *Handlers) GetObject(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	bucketName := vars["bucketName"]
	objectKey := vars["objectKey"]

	// URL decode the object key
	if decodedKey, err := url.QueryUnescape(objectKey); err == nil {
		objectKey = decodedKey
	}

	if !h.storage.BucketExists(bucketName) {
		h.sendError(w, "Bucket not found", http.StatusNotFound)
		return
	}

	reader, object, err := h.storage.GetObject(bucketName, objectKey)
	if err != nil {
		h.sendError(w, "Object not found", http.StatusNotFound)
		return
	}
	defer reader.Close()

	// Set headers
	w.Header().Set("Content-Type", object.ContentType)
	w.Header().Set("Content-Length", strconv.FormatInt(object.Size, 10))
	w.Header().Set("ETag", object.ETag)
	w.Header().Set("Last-Modified", object.LastModified.UTC().Format(http.TimeFormat))

	// Copy object data to response
	io.Copy(w, reader)
}

func (h *Handlers) PutObject(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	bucketName := vars["bucketName"]
	objectKey := vars["objectKey"]

	// URL decode the object key
	if decodedKey, err := url.QueryUnescape(objectKey); err == nil {
		objectKey = decodedKey
	}

	if !h.storage.BucketExists(bucketName) {
		h.sendError(w, "Bucket not found", http.StatusNotFound)
		return
	}

	if err := h.storage.PutObject(bucketName, objectKey, r.Body); err != nil {
		h.sendError(w, "Failed to store object", http.StatusInternalServerError)
		return
	}

	response := Response{
		Success: true,
		Message: "Object stored successfully",
		Data: map[string]interface{}{
			"bucket": bucketName,
			"key":    objectKey,
		},
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(response)
}

func (h *Handlers) DeleteObject(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	bucketName := vars["bucketName"]
	objectKey := vars["objectKey"]

	// URL decode the object key
	if decodedKey, err := url.QueryUnescape(objectKey); err == nil {
		objectKey = decodedKey
	}

	if !h.storage.BucketExists(bucketName) {
		h.sendError(w, "Bucket not found", http.StatusNotFound)
		return
	}

	if err := h.storage.DeleteObject(bucketName, objectKey); err != nil {
		h.sendError(w, "Failed to delete object", http.StatusInternalServerError)
		return
	}

	response := Response{
		Success: true,
		Message: "Object deleted successfully",
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func (h *Handlers) GetObjectDetails(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	bucketName := vars["bucketName"]
	objectKey := vars["objectKey"]

	// URL decode the object key
	originalKey := objectKey
	if decodedKey, err := url.QueryUnescape(objectKey); err == nil {
		objectKey = decodedKey
	}

	// Add debug logging
	fmt.Printf("DEBUG GetObjectDetails: bucket=%s, originalKey=%s, decodedKey=%s\n", bucketName, originalKey, objectKey)

	if !h.storage.BucketExists(bucketName) {
		fmt.Printf("DEBUG: Bucket %s not found\n", bucketName)
		h.sendError(w, "Bucket not found", http.StatusNotFound)
		return
	}

	object, err := h.storage.GetObjectDetails(bucketName, objectKey)
	if err != nil {
		fmt.Printf("DEBUG: Object %s not found in bucket %s: %v\n", objectKey, bucketName, err)
		h.sendError(w, "Object not found", http.StatusNotFound)
		return
	}

	response := Response{
		Success: true,
		Data:    object,
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func (h *Handlers) GetObjectPreview(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	bucketName := vars["bucketName"]
	objectKey := vars["objectKey"]

	// URL decode the object key
	if decodedKey, err := url.QueryUnescape(objectKey); err == nil {
		objectKey = decodedKey
	}

	if !h.storage.BucketExists(bucketName) {
		h.sendError(w, "Bucket not found", http.StatusNotFound)
		return
	}

	preview, contentType, err := h.storage.GetObjectPreview(bucketName, objectKey)
	if err != nil {
		h.sendError(w, "Preview not available", http.StatusNotFound)
		return
	}
	defer preview.Close()

	w.Header().Set("Content-Type", contentType)
	io.Copy(w, preview)
}

func (h *Handlers) GetObjectVersions(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	bucketName := vars["bucketName"]
	objectKey := vars["objectKey"]

	// URL decode the object key
	if decodedKey, err := url.QueryUnescape(objectKey); err == nil {
		objectKey = decodedKey
	}

	if !h.storage.BucketExists(bucketName) {
		h.sendError(w, "Bucket not found", http.StatusNotFound)
		return
	}

	versions, err := h.storage.GetObjectVersions(bucketName, objectKey)
	if err != nil {
		h.sendError(w, "Failed to get versions", http.StatusInternalServerError)
		return
	}

	response := Response{
		Success: true,
		Data: map[string]interface{}{
			"versions": versions,
		},
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func (h *Handlers) CreateSignedURL(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	bucketName := vars["bucketName"]
	objectKey := vars["objectKey"]

	// URL decode the object key
	if decodedKey, err := url.QueryUnescape(objectKey); err == nil {
		objectKey = decodedKey
	}

	var req struct {
		ExpiryHours  int  `json:"expiry_hours"`
		ReadOnly     bool `json:"read_only"`
		MaxDownloads int  `json:"max_downloads"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		h.sendError(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	// Default values
	if req.ExpiryHours <= 0 {
		req.ExpiryHours = 24 // Default to 24 hours
	}
	if req.ExpiryHours > 168 { // Max 1 week
		req.ExpiryHours = 168
	}

	if !h.storage.BucketExists(bucketName) {
		h.sendError(w, "Bucket not found", http.StatusNotFound)
		return
	}

	// Check if object exists
	_, _, err := h.storage.GetObject(bucketName, objectKey)
	if err != nil {
		h.sendError(w, "Object not found", http.StatusNotFound)
		return
	}

	// Generate signed URL
	signedURL, signature, expiresAt, err := h.generateSignedURL(bucketName, objectKey, req.ExpiryHours, req.ReadOnly, req.MaxDownloads)
	if err != nil {
		h.sendError(w, "Failed to generate signed URL", http.StatusInternalServerError)
		return
	}

	response := Response{
		Success: true,
		Data: map[string]interface{}{
			"signed_url":    signedURL,
			"signature":     signature,
			"expires_at":    expiresAt,
			"expiry_hours":  req.ExpiryHours,
			"read_only":     req.ReadOnly,
			"max_downloads": req.MaxDownloads,
		},
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func (h *Handlers) ServeSignedURL(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	signature := vars["signature"]

	// Validate signature and extract metadata
	bucketName, objectKey, isValid, errorMsg := h.validateSignature(signature)
	if !isValid {
		if errorMsg == "expired" {
			h.sendErrorWithMessage(w, "This link has expired. Please request a new download link.", http.StatusGone)
		} else if errorMsg == "max_downloads_exceeded" {
			h.sendErrorWithMessage(w, "This link has reached its maximum download limit.", http.StatusForbidden)
		} else {
			h.sendErrorWithMessage(w, "Invalid or malformed download link.", http.StatusForbidden)
		}
		return
	}

	// Stream the file
	reader, object, err := h.storage.GetObject(bucketName, objectKey)
	if err != nil {
		h.sendError(w, "File not found", http.StatusNotFound)
		return
	}
	defer reader.Close()

	// Set headers for download
	filename := objectKey
	if lastSlash := strings.LastIndex(objectKey, "/"); lastSlash != -1 {
		filename = objectKey[lastSlash+1:]
	}

	w.Header().Set("Content-Type", object.ContentType)
	w.Header().Set("Content-Disposition", fmt.Sprintf(`attachment; filename="%s"`, filename))
	w.Header().Set("Content-Length", fmt.Sprintf("%d", object.Size))
	w.Header().Set("Cache-Control", "no-cache")

	// Support range requests for resumable downloads
	if rangeHeader := r.Header.Get("Range"); rangeHeader != "" {
		h.serveRangeRequest(w, r, reader, object.Size, object.ContentType)
		return
	}

	// Stream the file
	io.Copy(w, reader)
}

// Helper functions for signed URLs
func (h *Handlers) generateSignedURL(bucketName, objectKey string, expiryHours int, readOnly bool, maxDownloads int) (string, string, time.Time, error) {
	expiresAt := time.Now().Add(time.Duration(expiryHours) * time.Hour)
	
	// Create payload
	payload := map[string]interface{}{
		"bucket":        bucketName,
		"object":        objectKey,
		"expires_at":    expiresAt.Unix(),
		"read_only":     readOnly,
		"max_downloads": maxDownloads,
		"created_at":    time.Now().Unix(),
	}

	// Serialize payload
	payloadBytes, err := json.Marshal(payload)
	if err != nil {
		return "", "", time.Time{}, err
	}

	// Encode payload
	encodedPayload := base64.URLEncoding.EncodeToString(payloadBytes)

	// Create signature using HMAC-SHA256
	secret := []byte("your-secret-key-here") // TODO: Move to config
	mac := hmac.New(sha256.New, secret)
	mac.Write([]byte(encodedPayload))
	signature := base64.URLEncoding.EncodeToString(mac.Sum(nil))

	// Combine payload and signature
	fullSignature := encodedPayload + "." + signature

	// Create full URL
	signedURL := fmt.Sprintf("%s/api/s/%s", getBaseURL(), fullSignature)

	return signedURL, fullSignature, expiresAt, nil
}

func (h *Handlers) validateSignature(fullSignature string) (string, string, bool, string) {
	parts := strings.Split(fullSignature, ".")
	if len(parts) != 2 {
		return "", "", false, "invalid_format"
	}

	encodedPayload := parts[0]
	receivedSignature := parts[1]

	// Verify signature
	secret := []byte("your-secret-key-here") // TODO: Move to config
	mac := hmac.New(sha256.New, secret)
	mac.Write([]byte(encodedPayload))
	expectedSignature := base64.URLEncoding.EncodeToString(mac.Sum(nil))

	if !hmac.Equal([]byte(receivedSignature), []byte(expectedSignature)) {
		return "", "", false, "invalid_signature"
	}

	// Decode payload
	payloadBytes, err := base64.URLEncoding.DecodeString(encodedPayload)
	if err != nil {
		return "", "", false, "invalid_payload"
	}

	var payload map[string]interface{}
	if err := json.Unmarshal(payloadBytes, &payload); err != nil {
		return "", "", false, "invalid_payload"
	}

	// Check expiry
	expiresAt := int64(payload["expires_at"].(float64))
	if time.Now().Unix() > expiresAt {
		return "", "", false, "expired"
	}

	// TODO: Check max downloads if implemented
	maxDownloads, _ := payload["max_downloads"].(float64)
	if maxDownloads > 0 {
		// For now, we'll skip this check but you could implement a counter system
	}

	bucketName := payload["bucket"].(string)
	objectKey := payload["object"].(string)

	return bucketName, objectKey, true, ""
}

func (h *Handlers) serveRangeRequest(w http.ResponseWriter, r *http.Request, reader io.ReadCloser, contentLength int64, contentType string) {
	// Parse Range header
	rangeHeader := r.Header.Get("Range")
	if !strings.HasPrefix(rangeHeader, "bytes=") {
		http.Error(w, "Invalid Range header", http.StatusRequestedRangeNotSatisfiable)
		return
	}

	ranges := strings.Split(rangeHeader[6:], "-")
	if len(ranges) != 2 {
		http.Error(w, "Invalid Range header", http.StatusRequestedRangeNotSatisfiable)
		return
	}

	var start, end int64
	var err error

	if ranges[0] == "" {
		// Suffix range: -500 (last 500 bytes)
		if end, err = strconv.ParseInt(ranges[1], 10, 64); err != nil {
			http.Error(w, "Invalid Range header", http.StatusRequestedRangeNotSatisfiable)
			return
		}
		start = contentLength - end
		end = contentLength - 1
	} else {
		// Start range: 0-499 or 0-
		if start, err = strconv.ParseInt(ranges[0], 10, 64); err != nil {
			http.Error(w, "Invalid Range header", http.StatusRequestedRangeNotSatisfiable)
			return
		}
		if ranges[1] == "" {
			end = contentLength - 1
		} else {
			if end, err = strconv.ParseInt(ranges[1], 10, 64); err != nil {
				http.Error(w, "Invalid Range header", http.StatusRequestedRangeNotSatisfiable)
				return
			}
		}
	}

	if start < 0 || end >= contentLength || start > end {
		http.Error(w, "Invalid Range", http.StatusRequestedRangeNotSatisfiable)
		return
	}

	// Set headers for partial content
	w.Header().Set("Content-Range", fmt.Sprintf("bytes %d-%d/%d", start, end, contentLength))
	w.Header().Set("Content-Length", fmt.Sprintf("%d", end-start+1))
	w.Header().Set("Content-Type", contentType)
	w.Header().Set("Accept-Ranges", "bytes")
	w.WriteHeader(http.StatusPartialContent)

	// TODO: Implement proper range seeking for the reader
	// For now, this is a simplified version
	io.Copy(w, reader)
}

func (h *Handlers) sendErrorWithMessage(w http.ResponseWriter, message string, statusCode int) {
	response := Response{
		Success: false,
		Error:   message,
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(statusCode)
	json.NewEncoder(w).Encode(response)
}

func getBaseURL() string {
	// TODO: Get from config or request
	return "http://localhost:8080"
}

// Versioning handlers
func (h *Handlers) GetObjectVersions(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	bucketName := vars["bucket"]
	objectKey := vars["object"]

	// Decode object key
	decodedKey, err := url.QueryUnescape(objectKey)
	if err != nil {
		h.sendError(w, "Invalid object key", http.StatusBadRequest)
		return
	}

	versions, err := h.storage.GetObjectVersions(bucketName, decodedKey)
	if err != nil {
		h.sendError(w, "Failed to get object versions", http.StatusInternalServerError)
		return
	}

	response := Response{
		Success: true,
		Data: map[string]interface{}{
			"versions": versions,
		},
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func (h *Handlers) RestoreObjectVersion(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	bucketName := vars["bucket"]
	objectKey := vars["object"]
	versionID := vars["version"]

	// Decode object key
	decodedKey, err := url.QueryUnescape(objectKey)
	if err != nil {
		h.sendError(w, "Invalid object key", http.StatusBadRequest)
		return
	}

	err = h.storage.RestoreObjectVersion(bucketName, decodedKey, versionID)
	if err != nil {
		h.sendError(w, fmt.Sprintf("Failed to restore version: %v", err), http.StatusInternalServerError)
		return
	}

	response := Response{
		Success: true,
		Message: "Version restored successfully",
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func (h *Handlers) DeleteObjectVersion(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	bucketName := vars["bucket"]
	objectKey := vars["object"]
	versionID := vars["version"]

	// Decode object key
	decodedKey, err := url.QueryUnescape(objectKey)
	if err != nil {
		h.sendError(w, "Invalid object key", http.StatusBadRequest)
		return
	}

	err = h.storage.DeleteObjectVersion(bucketName, decodedKey, versionID)
	if err != nil {
		h.sendError(w, fmt.Sprintf("Failed to delete version: %v", err), http.StatusInternalServerError)
		return
	}

	response := Response{
		Success: true,
		Message: "Version deleted successfully",
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func (h *Handlers) DownloadObjectVersion(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	bucketName := vars["bucket"]
	objectKey := vars["object"]
	versionID := vars["version"]

	// Decode object key
	decodedKey, err := url.QueryUnescape(objectKey)
	if err != nil {
		h.sendError(w, "Invalid object key", http.StatusBadRequest)
		return
	}

	reader, err := h.storage.GetObjectVersion(bucketName, decodedKey, versionID)
	if err != nil {
		h.sendError(w, "Object version not found", http.StatusNotFound)
		return
	}
	defer reader.Close()

	// Set headers
	w.Header().Set("Content-Disposition", fmt.Sprintf("attachment; filename=\"%s_v%s\"", 
		strings.ReplaceAll(decodedKey, "/", "_"), versionID))
	w.Header().Set("Content-Type", "application/octet-stream")

	// Copy content
	_, err = io.Copy(w, reader)
	if err != nil {
		// Log error but response might already be started
		fmt.Printf("Error copying object version content: %v\n", err)
	}
}

// Search handler
func (h *Handlers) SearchObjects(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query().Get("q")
	filtersParam := r.URL.Query().Get("filters")
	
	var filters []string
	if filtersParam != "" {
		filters = strings.Split(filtersParam, ",")
	}

	results, err := h.storage.SearchObjects(query, filters)
	if err != nil {
		h.sendError(w, "Failed to search objects", http.StatusInternalServerError)
		return
	}

	response := Response{
		Success: true,
		Data:    results,
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

