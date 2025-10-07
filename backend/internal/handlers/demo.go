package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"
	"strings"

	"github.com/gorilla/mux"
)

// Demo data initialization and handlers
func (h *Handlers) initializeDemoData() {
	// Create demo bucket
	h.storage.CreateBucket("demo-bucket")
	
	// Add some demo objects
	demoObjects := []struct {
		key     string
		content string
	}{
		{"documents/sample.txt", "This is a sample text file for demonstration."},
		{"images/logo.png", "PNG image data would be here"},
		{"data/config.json", `{"app": "CloudVault", "version": "1.0.0", "demo": true}`},
		{"reports/monthly-report.pdf", "PDF report data would be here"},
		{"backups/database-backup.sql", "SQL backup data would be here"},
	}

	for _, obj := range demoObjects {
		h.storage.PutObject("demo-bucket", obj.key, strings.NewReader(obj.content))
	}
}

func (h *Handlers) ListDemoBuckets(w http.ResponseWriter, r *http.Request) {
	// Return demo buckets - this could be a subset of actual buckets
	demoBuckets := []map[string]interface{}{
		{
			"name":         "demo-bucket",
			"created_at":   "2024-01-01T00:00:00Z",
			"object_count": 5,
			"total_size":   1024,
			"description":  "Demo bucket with sample files",
		},
		{
			"name":         "sample-images",
			"created_at":   "2024-01-02T00:00:00Z",
			"object_count": 12,
			"total_size":   5242880,
			"description":  "Sample image files",
		},
		{
			"name":         "documents",
			"created_at":   "2024-01-03T00:00:00Z",
			"object_count": 8,
			"total_size":   2097152,
			"description":  "Sample document files",
		},
	}

	response := Response{
		Success: true,
		Data: map[string]interface{}{
			"buckets":    demoBuckets,
			"is_demo":    true,
			"read_only":  true,
		},
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func (h *Handlers) ListDemoObjects(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	bucketName := vars["bucketName"]

	// For demo, we'll return mock objects or real ones from demo bucket
	if bucketName == "demo-bucket" {
		objects, err := h.storage.ListObjects("demo-bucket")
		if err != nil {
			// Return mock objects if demo bucket doesn't exist
			mockObjects := h.getMockObjects()
			response := Response{
				Success: true,
				Data: map[string]interface{}{
					"objects":   mockObjects,
					"total":     len(mockObjects),
					"is_demo":   true,
					"read_only": true,
				},
			}

			w.Header().Set("Content-Type", "application/json")
			json.NewEncoder(w).Encode(response)
			return
		}

		response := Response{
			Success: true,
			Data: map[string]interface{}{
				"objects":   objects,
				"total":     len(objects),
				"is_demo":   true,
				"read_only": true,
			},
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(response)
		return
	}

	// Return mock objects for other demo buckets
	mockObjects := h.getMockObjectsForBucket(bucketName)
	
	response := Response{
		Success: true,
		Data: map[string]interface{}{
			"objects":   mockObjects,
			"total":     len(mockObjects),
			"is_demo":   true,
			"read_only": true,
		},
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

func (h *Handlers) GetDemoObject(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	bucketName := vars["bucketName"]
	objectKey := vars["objectKey"]

	// For demo bucket, try to get real object
	if bucketName == "demo-bucket" {
		if reader, object, err := h.storage.GetObject("demo-bucket", objectKey); err == nil {
			defer reader.Close()
			
			w.Header().Set("Content-Type", object.ContentType)
			w.Header().Set("Content-Length", strconv.FormatInt(object.Size, 10))
			w.Header().Set("ETag", object.ETag)
			w.Header().Set("X-Demo-Mode", "true")
			
			// Copy content
			buf := make([]byte, object.Size)
			reader.Read(buf)
			w.Write(buf)
			return
		}
	}

	// Return demo content for non-existent objects
	demoContent := h.getDemoContent(bucketName, objectKey)
	
	w.Header().Set("Content-Type", "text/plain")
	w.Header().Set("X-Demo-Mode", "true")
	w.Header().Set("Content-Length", strconv.Itoa(len(demoContent)))
	
	w.Write([]byte(demoContent))
}

func (h *Handlers) getMockObjects() []map[string]interface{} {
	return []map[string]interface{}{
		{
			"key":           "documents/sample.txt",
			"size":          45,
			"last_modified": "2024-01-01T10:00:00Z",
			"content_type":  "text/plain",
			"etag":         "abc123",
		},
		{
			"key":           "images/logo.png",
			"size":          2048,
			"last_modified": "2024-01-01T11:00:00Z",
			"content_type":  "image/png",
			"etag":         "def456",
		},
		{
			"key":           "data/config.json",
			"size":          128,
			"last_modified": "2024-01-01T12:00:00Z",
			"content_type":  "application/json",
			"etag":         "ghi789",
		},
	}
}

func (h *Handlers) getMockObjectsForBucket(bucketName string) []map[string]interface{} {
	switch bucketName {
	case "sample-images":
		return []map[string]interface{}{
			{
				"key":           "photos/sunset.jpg",
				"size":          524288,
				"last_modified": "2024-01-02T10:00:00Z",
				"content_type":  "image/jpeg",
				"etag":         "img001",
			},
			{
				"key":           "photos/mountain.jpg",
				"size":          768432,
				"last_modified": "2024-01-02T11:00:00Z",
				"content_type":  "image/jpeg",
				"etag":         "img002",
			},
			{
				"key":           "icons/app-icon.png",
				"size":          4096,
				"last_modified": "2024-01-02T12:00:00Z",
				"content_type":  "image/png",
				"etag":         "img003",
			},
		}
	case "documents":
		return []map[string]interface{}{
			{
				"key":           "reports/annual-report.pdf",
				"size":          1048576,
				"last_modified": "2024-01-03T10:00:00Z",
				"content_type":  "application/pdf",
				"etag":         "doc001",
			},
			{
				"key":           "presentations/demo.pptx",
				"size":          2097152,
				"last_modified": "2024-01-03T11:00:00Z",
				"content_type":  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
				"etag":         "doc002",
			},
		}
	default:
		return []map[string]interface{}{}
	}
}

func (h *Handlers) getDemoContent(bucketName, objectKey string) string {
	return "This is demo content for object: " + objectKey + " in bucket: " + bucketName + "\n\nThis is a read-only demo. Sign in to access full functionality."
}