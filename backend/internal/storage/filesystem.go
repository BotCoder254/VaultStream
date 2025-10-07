package storage

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"sort"
	"strings"
	"time"
)

type FileSystemStorage struct {
	basePath string
}

type BucketMetadata struct {
	ID          string            `json:"id"`
	Name        string            `json:"name"`
	CreatedAt   time.Time         `json:"created_at"`
	ObjectCount int               `json:"object_count"`
	TotalSize   int64             `json:"total_size"`
	ACL         BucketACL         `json:"acl"`
	Tags        map[string]string `json:"tags,omitempty"`
}

type BucketACL struct {
	Owner   string   `json:"owner"`
	Tokens  []string `json:"tokens,omitempty"`
	Roles   []string `json:"roles,omitempty"`
	Public  bool     `json:"public"`
}

type Bucket struct {
	Name         string    `json:"name"`
	CreatedAt    time.Time `json:"created_at"`
	ObjectCount  int       `json:"object_count"`
	TotalSize    int64     `json:"total_size"`
}

type Object struct {
	Key          string            `json:"key"`
	Size         int64             `json:"size"`
	LastModified time.Time         `json:"last_modified"`
	ContentType  string            `json:"content_type"`
	ETag         string            `json:"etag"`
	Metadata     map[string]string `json:"metadata,omitempty"`
}

type ObjectDetails struct {
	Key          string            `json:"key"`
	Size         int64             `json:"size"`
	LastModified time.Time         `json:"last_modified"`
	CreatedAt    time.Time         `json:"created_at"`
	ContentType  string            `json:"content_type"`
	ETag         string            `json:"etag"`
	Checksum     string            `json:"checksum"`
	IsPublic     bool              `json:"is_public"`
	Owner        string            `json:"owner"`
	FullPath     string            `json:"full_path"`
	Metadata     map[string]string `json:"metadata,omitempty"`
}

type ObjectVersion struct {
	VersionID       string    `json:"version_id"`
	Size            int64     `json:"size"`
	LastModified    time.Time `json:"last_modified"`
	ETag            string    `json:"etag"`
	IsLatest        bool      `json:"is_latest"`
	Uploader        string    `json:"uploader,omitempty"`
	ContentPreview  string    `json:"content_preview,omitempty"`
}

type ObjectVersionsMetadata struct {
	Versions []ObjectVersion `json:"versions"`
	Current  string          `json:"current"`
}

type limitedReadCloser struct {
	io.Reader
	closer io.Closer
}

func (lrc *limitedReadCloser) Close() error {
	return lrc.closer.Close()
}

func NewFileSystemStorage(basePath string) *FileSystemStorage {
	// Ensure base path exists
	os.MkdirAll(basePath, 0755)
	// Ensure metadata directory exists
	metaPath := filepath.Join(basePath, ".meta", "buckets")
	os.MkdirAll(metaPath, 0755)
	return &FileSystemStorage{
		basePath: basePath,
	}
}

func (fs *FileSystemStorage) ListBuckets() ([]Bucket, error) {
	entries, err := os.ReadDir(fs.basePath)
	if err != nil {
		return nil, err
	}

	var buckets []Bucket
	for _, entry := range entries {
		if entry.IsDir() {
			bucket, err := fs.getBucketInfo(entry.Name())
			if err != nil {
				continue
			}
			buckets = append(buckets, bucket)
		}
	}

	return buckets, nil
}

func (fs *FileSystemStorage) CreateBucket(name string) error {
	bucketPath := filepath.Join(fs.basePath, name)
	if err := os.MkdirAll(bucketPath, 0755); err != nil {
		return err
	}

	// Create bucket metadata
	metadata := BucketMetadata{
		ID:        generateBucketID(name),
		Name:      name,
		CreatedAt: time.Now(),
		ACL: BucketACL{
			Owner:  "default", // TODO: Get from context
			Public: false,
		},
		Tags: make(map[string]string),
	}

	return fs.saveBucketMetadata(name, metadata)
}

func (fs *FileSystemStorage) DeleteBucket(name string) error {
	bucketPath := filepath.Join(fs.basePath, name)
	metaPath := filepath.Join(fs.basePath, ".meta", "buckets", name+".json")
	
	// Remove bucket directory
	if err := os.RemoveAll(bucketPath); err != nil {
		return err
	}
	
	// Remove metadata file
	os.Remove(metaPath) // Ignore error if file doesn't exist
	return nil
}

func (fs *FileSystemStorage) BucketExists(name string) bool {
	bucketPath := filepath.Join(fs.basePath, name)
	_, err := os.Stat(bucketPath)
	return !os.IsNotExist(err)
}

func (fs *FileSystemStorage) ListObjects(bucketName string) ([]Object, error) {
	bucketPath := filepath.Join(fs.basePath, bucketName)
	var objects []Object

	err := filepath.Walk(bucketPath, func(path string, info os.FileInfo, err error) error {
		if err != nil {
			return err
		}

		if !info.IsDir() {
			relPath, _ := filepath.Rel(bucketPath, path)
			key := filepath.ToSlash(relPath)

			object := Object{
				Key:          key,
				Size:         info.Size(),
				LastModified: info.ModTime(),
				ContentType:  getContentType(key),
				ETag:         generateETag(path, info),
			}

			objects = append(objects, object)
		}

		return nil
	})

	return objects, err
}

func (fs *FileSystemStorage) ListObjectsWithOptions(bucketName, search, sortBy, sortOrder, filterType string) ([]Object, error) {
	bucketPath := filepath.Join(fs.basePath, bucketName)
	var objects []Object

	err := filepath.Walk(bucketPath, func(path string, info os.FileInfo, err error) error {
		if err != nil {
			return err
		}

		if !info.IsDir() {
			relPath, _ := filepath.Rel(bucketPath, path)
			key := filepath.ToSlash(relPath)

			object := Object{
				Key:          key,
				Size:         info.Size(),
				LastModified: info.ModTime(),
				ContentType:  getContentType(key),
				ETag:         generateETag(path, info),
			}

			objects = append(objects, object)
		}

		return nil
	})

	if err != nil {
		return nil, err
	}

	// Apply search filter
	if search != "" {
		filtered := make([]Object, 0)
		searchLower := strings.ToLower(search)
		for _, obj := range objects {
			if strings.Contains(strings.ToLower(obj.Key), searchLower) {
				filtered = append(filtered, obj)
			}
		}
		objects = filtered
	}

	// Apply type filter
	if filterType != "" {
		filtered := make([]Object, 0)
		for _, obj := range objects {
			if matchesTypeFilter(obj.ContentType, filterType) {
				filtered = append(filtered, obj)
			}
		}
		objects = filtered
	}

	// Apply sorting
	switch sortBy {
	case "size":
		if sortOrder == "desc" {
			sort.Slice(objects, func(i, j int) bool {
				return objects[i].Size > objects[j].Size
			})
		} else {
			sort.Slice(objects, func(i, j int) bool {
				return objects[i].Size < objects[j].Size
			})
		}
	case "modified":
		if sortOrder == "desc" {
			sort.Slice(objects, func(i, j int) bool {
				return objects[i].LastModified.After(objects[j].LastModified)
			})
		} else {
			sort.Slice(objects, func(i, j int) bool {
				return objects[i].LastModified.Before(objects[j].LastModified)
			})
		}
	case "type":
		if sortOrder == "desc" {
			sort.Slice(objects, func(i, j int) bool {
				return objects[i].ContentType > objects[j].ContentType
			})
		} else {
			sort.Slice(objects, func(i, j int) bool {
				return objects[i].ContentType < objects[j].ContentType
			})
		}
	default: // name
		if sortOrder == "desc" {
			sort.Slice(objects, func(i, j int) bool {
				return strings.ToLower(objects[i].Key) > strings.ToLower(objects[j].Key)
			})
		} else {
			sort.Slice(objects, func(i, j int) bool {
				return strings.ToLower(objects[i].Key) < strings.ToLower(objects[j].Key)
			})
		}
	}

	return objects, nil
}

func matchesTypeFilter(contentType, filterType string) bool {
	switch filterType {
	case "image":
		return strings.HasPrefix(contentType, "image/")
	case "video":
		return strings.HasPrefix(contentType, "video/")
	case "archive":
		return strings.Contains(contentType, "zip") || 
			   strings.Contains(contentType, "tar") || 
			   strings.Contains(contentType, "gzip") ||
			   strings.Contains(contentType, "rar") ||
			   strings.Contains(contentType, "7z")
	case "document":
		return strings.Contains(contentType, "pdf") ||
			   strings.Contains(contentType, "doc") ||
			   strings.Contains(contentType, "text")
	default:
		return true
	}
}

func (fs *FileSystemStorage) GetObject(bucketName, key string) (io.ReadCloser, *Object, error) {
	objectPath := filepath.Join(fs.basePath, bucketName, filepath.FromSlash(key))
	
	info, err := os.Stat(objectPath)
	if err != nil {
		return nil, nil, err
	}

	file, err := os.Open(objectPath)
	if err != nil {
		return nil, nil, err
	}

	object := &Object{
		Key:          key,
		Size:         info.Size(),
		LastModified: info.ModTime(),
		ContentType:  getContentType(key),
		ETag:         generateETag(objectPath, info),
	}

	return file, object, nil
}

func (fs *FileSystemStorage) PutObject(bucketName, key string, data io.Reader) error {
	objectPath := filepath.Join(fs.basePath, bucketName, filepath.FromSlash(key))
	
	// Check if object already exists to create version
	var existingSize int64
	var createVersion bool
	if stat, err := os.Stat(objectPath); err == nil {
		existingSize = stat.Size()
		createVersion = true
	}
	
	// Ensure directory exists
	dir := filepath.Dir(objectPath)
	if err := os.MkdirAll(dir, 0755); err != nil {
		return err
	}

	// Create version if object exists
	if createVersion {
		// Get current versions metadata
		versions, _ := fs.GetObjectVersions(bucketName, key)
		nextVersionID := fmt.Sprintf("%d", len(versions)+1)
		
		// Create version directory
		versionDir := filepath.Join(fs.basePath, ".versions", bucketName)
		os.MkdirAll(versionDir, 0755)
		
		// Copy current object to version
		versionPath := filepath.Join(versionDir, key+".v"+nextVersionID)
		if err := fs.copyFile(objectPath, versionPath); err == nil {
			// Update metadata
			metaPath := filepath.Join(fs.basePath, ".meta", "objects", bucketName, key+".meta.json")
			var metadata ObjectVersionsMetadata
			if data, err := os.ReadFile(metaPath); err == nil {
				json.Unmarshal(data, &metadata)
			}
			
			// Calculate ETag for current version
			file, err := os.Open(objectPath)
			if err == nil {
				hasher := sha256.New()
				io.Copy(hasher, file)
				file.Close()
				etag := hex.EncodeToString(hasher.Sum(nil))

				// Create version entry
				version := ObjectVersion{
					VersionID:    nextVersionID,
					Size:         existingSize,
					LastModified: time.Now(),
					ETag:         etag,
					IsLatest:     false, // Will be updated when new version is created
				}

				// Mark all existing versions as not latest
				for i := range metadata.Versions {
					metadata.Versions[i].IsLatest = false
				}

				metadata.Versions = append([]ObjectVersion{version}, metadata.Versions...)
				fs.saveVersionsMetadata(bucketName, key, metadata)
			}
		}
	}

	// Write new object
	file, err := os.Create(objectPath)
	if err != nil {
		return err
	}
	defer file.Close()

	_, err = io.Copy(file, data)
	if err != nil {
		return err
	}

	// Update version metadata for new current version
	stat, _ := os.Stat(objectPath)
	file.Seek(0, 0)
	hasher := sha256.New()
	io.Copy(hasher, file)
	etag := hex.EncodeToString(hasher.Sum(nil))

	// Get or create metadata
	metaPath := filepath.Join(fs.basePath, ".meta", "objects", bucketName, key+".meta.json")
	var metadata ObjectVersionsMetadata
	if data, err := os.ReadFile(metaPath); err == nil {
		json.Unmarshal(data, &metadata)
	}

	// Create new current version
	newVersionID := "1"
	if len(metadata.Versions) > 0 {
		newVersionID = fmt.Sprintf("%d", len(metadata.Versions)+1)
	}

	currentVersion := ObjectVersion{
		VersionID:    newVersionID,
		Size:         stat.Size(),
		LastModified: stat.ModTime(),
		ETag:         etag,
		IsLatest:     true,
	}

	// Mark all existing versions as not latest
	for i := range metadata.Versions {
		metadata.Versions[i].IsLatest = false
	}

	// Add current version at the beginning
	metadata.Versions = append([]ObjectVersion{currentVersion}, metadata.Versions...)
	metadata.Current = newVersionID
	
	fs.saveVersionsMetadata(bucketName, key, metadata)
	
	// Update bucket statistics
	go fs.updateBucketStats(bucketName)
	return nil
}

func (fs *FileSystemStorage) DeleteObject(bucketName, key string) error {
	objectPath := filepath.Join(fs.basePath, bucketName, filepath.FromSlash(key))
	err := os.Remove(objectPath)
	if err != nil {
		return err
	}
	
	// Update bucket statistics
	go fs.updateBucketStats(bucketName)
	return nil
}

func (fs *FileSystemStorage) GetObjectDetails(bucketName, key string) (*ObjectDetails, error) {
	objectPath := filepath.Join(fs.basePath, bucketName, filepath.FromSlash(key))
	
	info, err := os.Stat(objectPath)
	if err != nil {
		return nil, err
	}

	// Generate checksum
	checksum, err := generateFileChecksum(objectPath)
	if err != nil {
		checksum = ""
	}

	details := &ObjectDetails{
		Key:          key,
		Size:         info.Size(),
		LastModified: info.ModTime(),
		CreatedAt:    info.ModTime(), // Use ModTime as CreatedAt for now
		ContentType:  getContentType(key),
		ETag:         generateETag(objectPath, info),
		Checksum:     checksum,
		IsPublic:     false, // Default to private
		Owner:        "system", // Default owner
		FullPath:     objectPath,
		Metadata: map[string]string{
			"bucket": bucketName,
			"type":   strings.ToLower(filepath.Ext(key)),
		},
	}

	return details, nil
}

func (fs *FileSystemStorage) GetObjectPreview(bucketName, key string) (io.ReadCloser, string, error) {
	objectPath := filepath.Join(fs.basePath, bucketName, filepath.FromSlash(key))
	contentType := getContentType(key)
	
	// Check if thumbnail exists for images/videos
	if strings.HasPrefix(contentType, "image/") || strings.HasPrefix(contentType, "video/") {
		thumbPath := filepath.Join(fs.basePath, ".thumbs", bucketName, generateThumbName(key))
		if thumbFile, err := os.Open(thumbPath); err == nil {
			return thumbFile, "image/jpeg", nil
		}
		
		// Generate thumbnail in background if it doesn't exist
		go fs.generateThumbnail(objectPath, thumbPath, contentType)
	}
	
	// For text files, return first 1KB
	if strings.HasPrefix(contentType, "text/") || contentType == "application/json" {
		file, err := os.Open(objectPath)
		if err != nil {
			return nil, "", err
		}
		
		// Create limited reader for first 1KB
		limitedReader := io.LimitReader(file, 1024)
		return &limitedReadCloser{limitedReader, file}, contentType, nil
	}
	
	// For other files, return the full file
	file, err := os.Open(objectPath)
	if err != nil {
		return nil, "", err
	}
	
	return file, contentType, nil
}

func (fs *FileSystemStorage) GetObjectVersions(bucketName, key string) ([]ObjectVersion, error) {
	// For now, return single version (MVP)
	// This would be enhanced to support actual versioning later
	details, err := fs.GetObjectDetails(bucketName, key)
	if err != nil {
		return nil, err
	}
	
	versions := []ObjectVersion{
		{
			VersionID:    "current",
			Size:         details.Size,
			LastModified: details.LastModified,
			ETag:         details.ETag,
			IsLatest:     true,
		},
	}
	
	return versions, nil
}

func (fs *FileSystemStorage) GetStorageInfo() (map[string]interface{}, error) {
	info := make(map[string]interface{})
	
	// Get total size
	var totalSize int64
	filepath.Walk(fs.basePath, func(path string, info os.FileInfo, err error) error {
		if err == nil && !info.IsDir() {
			totalSize += info.Size()
		}
		return nil
	})

	info["total_size"] = totalSize
	info["base_path"] = fs.basePath
	
	return info, nil
}

func (fs *FileSystemStorage) getBucketInfo(name string) (Bucket, error) {
	bucketPath := filepath.Join(fs.basePath, name)
	info, err := os.Stat(bucketPath)
	if err != nil {
		return Bucket{}, err
	}

	bucket := Bucket{
		Name:      name,
		CreatedAt: info.ModTime(),
	}

	// Try to load metadata first
	metadata, err := fs.loadBucketMetadata(name)
	if err == nil {
		bucket.CreatedAt = metadata.CreatedAt
		bucket.ObjectCount = metadata.ObjectCount
		bucket.TotalSize = metadata.TotalSize
	} else {
		// Fallback: count objects and calculate total size
		filepath.Walk(bucketPath, func(path string, info os.FileInfo, err error) error {
			if err == nil && !info.IsDir() {
				bucket.ObjectCount++
				bucket.TotalSize += info.Size()
			}
			return nil
		})
		
		// Update metadata for future use
		fs.updateBucketStats(name)
	}

	return bucket, nil
}

func getContentType(key string) string {
	ext := strings.ToLower(filepath.Ext(key))
	switch ext {
	case ".jpg", ".jpeg":
		return "image/jpeg"
	case ".png":
		return "image/png"
	case ".gif":
		return "image/gif"
	case ".pdf":
		return "application/pdf"
	case ".txt":
		return "text/plain"
	case ".json":
		return "application/json"
	case ".html":
		return "text/html"
	case ".css":
		return "text/css"
	case ".js":
		return "application/javascript"
	default:
		return "application/octet-stream"
	}
}

func generateETag(path string, info os.FileInfo) string {
	return fmt.Sprintf("%x-%x", info.Size(), info.ModTime().Unix())
}

func generateBucketID(name string) string {
	return fmt.Sprintf("bucket_%s_%d", name, time.Now().Unix())
}

func (fs *FileSystemStorage) saveBucketMetadata(bucketName string, metadata BucketMetadata) error {
	metaPath := filepath.Join(fs.basePath, ".meta", "buckets", bucketName+".json")
	
	// Create temporary file for atomic write
	tempPath := metaPath + ".tmp"
	
	data, err := json.MarshalIndent(metadata, "", "  ")
	if err != nil {
		return err
	}
	
	if err := os.WriteFile(tempPath, data, 0644); err != nil {
		return err
	}
	
	// Atomic rename
	return os.Rename(tempPath, metaPath)
}

func (fs *FileSystemStorage) loadBucketMetadata(bucketName string) (*BucketMetadata, error) {
	metaPath := filepath.Join(fs.basePath, ".meta", "buckets", bucketName+".json")
	
	data, err := os.ReadFile(metaPath)
	if err != nil {
		return nil, err
	}
	
	var metadata BucketMetadata
	if err := json.Unmarshal(data, &metadata); err != nil {
		return nil, err
	}
	
	return &metadata, nil
}

func (fs *FileSystemStorage) updateBucketStats(bucketName string) error {
	metadata, err := fs.loadBucketMetadata(bucketName)
	if err != nil {
		// If metadata doesn't exist, create default
		metadata = &BucketMetadata{
			ID:        generateBucketID(bucketName),
			Name:      bucketName,
			CreatedAt: time.Now(),
			ACL: BucketACL{
				Owner:  "default",
				Public: false,
			},
			Tags: make(map[string]string),
		}
	}
	
	// Recalculate stats
	bucketPath := filepath.Join(fs.basePath, bucketName)
	var objectCount int
	var totalSize int64
	
	filepath.Walk(bucketPath, func(path string, info os.FileInfo, err error) error {
		if err == nil && !info.IsDir() {
			objectCount++
			totalSize += info.Size()
		}
		return nil
	})
	
	metadata.ObjectCount = objectCount
	metadata.TotalSize = totalSize
	
	return fs.saveBucketMetadata(bucketName, *metadata)
}

func generateFileChecksum(filePath string) (string, error) {
	file, err := os.Open(filePath)
	if err != nil {
		return "", err
	}
	defer file.Close()

	hash := sha256.New()
	if _, err := io.Copy(hash, file); err != nil {
		return "", err
	}

	return hex.EncodeToString(hash.Sum(nil)), nil
}

func generateThumbName(key string) string {
	// Generate a safe filename for thumbnail
	name := strings.ReplaceAll(key, "/", "_")
	name = strings.ReplaceAll(name, "\\", "_")
	return name + ".jpg"
}

func (fs *FileSystemStorage) generateThumbnail(sourcePath, thumbPath, contentType string) {
	// Ensure thumbnail directory exists
	if err := os.MkdirAll(filepath.Dir(thumbPath), 0755); err != nil {
		return
	}

	// Simple thumbnail generation using imagemagick or ffmpeg (if available)
	if strings.HasPrefix(contentType, "image/") {
		// Try ImageMagick convert
		cmd := exec.Command("magick", sourcePath, "-thumbnail", "300x300>", thumbPath)
		if err := cmd.Run(); err != nil {
			// Fallback: copy original for now
			fs.copyFile(sourcePath, thumbPath)
		}
	} else if strings.HasPrefix(contentType, "video/") {
		// Try ffmpeg for video thumbnails
		cmd := exec.Command("ffmpeg", "-i", sourcePath, "-vf", "thumbnail,scale=300:300", "-frames:v", "1", thumbPath)
		if err := cmd.Run(); err != nil {
			// Could not generate video thumbnail
			return
		}
	}
}

func (fs *FileSystemStorage) copyFile(src, dst string) error {
	sourceFile, err := os.Open(src)
	if err != nil {
		return err
	}
	defer sourceFile.Close()

	destFile, err := os.Create(dst)
	if err != nil {
		return err
	}
	defer destFile.Close()

	_, err = io.Copy(destFile, sourceFile)
	return err
}

// Versioning methods
func (fs *FileSystemStorage) GetObjectVersions(bucketName, objectKey string) ([]ObjectVersion, error) {
	if !fs.BucketExists(bucketName) {
		return nil, fmt.Errorf("bucket does not exist")
	}

	metaPath := filepath.Join(fs.basePath, ".meta", "objects", bucketName, objectKey+".meta.json")
	
	var metadata ObjectVersionsMetadata
	if data, err := os.ReadFile(metaPath); err == nil {
		json.Unmarshal(data, &metadata)
	}

	// If no metadata exists, create version for current object if it exists
	objectPath := filepath.Join(fs.basePath, bucketName, objectKey)
	if len(metadata.Versions) == 0 {
		if stat, err := os.Stat(objectPath); err == nil {
			// Calculate ETag
			file, err := os.Open(objectPath)
			if err == nil {
				hasher := sha256.New()
				io.Copy(hasher, file)
				file.Close()
				etag := hex.EncodeToString(hasher.Sum(nil))

				version := ObjectVersion{
					VersionID:    "1",
					Size:         stat.Size(),
					LastModified: stat.ModTime(),
					ETag:         etag,
					IsLatest:     true,
				}
				metadata.Versions = []ObjectVersion{version}
				metadata.Current = "1"
				
				// Save metadata
				fs.saveVersionsMetadata(bucketName, objectKey, metadata)
			}
		}
	}

	return metadata.Versions, nil
}

func (fs *FileSystemStorage) RestoreObjectVersion(bucketName, objectKey, versionID string) error {
	if !fs.BucketExists(bucketName) {
		return fmt.Errorf("bucket does not exist")
	}

	versions, err := fs.GetObjectVersions(bucketName, objectKey)
	if err != nil {
		return err
	}

	// Find the version to restore
	var targetVersion *ObjectVersion
	for _, v := range versions {
		if v.VersionID == versionID {
			targetVersion = &v
			break
		}
	}

	if targetVersion == nil {
		return fmt.Errorf("version not found")
	}

	// Copy the version file to current object
	versionPath := filepath.Join(fs.basePath, ".versions", bucketName, objectKey+".v"+versionID)
	objectPath := filepath.Join(fs.basePath, bucketName, objectKey)

	// Ensure object directory exists
	os.MkdirAll(filepath.Dir(objectPath), 0755)

	if err := fs.copyFile(versionPath, objectPath); err != nil {
		return err
	}

	// Create new version entry for the restored content
	metaPath := filepath.Join(fs.basePath, ".meta", "objects", bucketName, objectKey+".meta.json")
	var metadata ObjectVersionsMetadata
	if data, err := os.ReadFile(metaPath); err == nil {
		json.Unmarshal(data, &metadata)
	}

	// Generate new version ID
	newVersionID := fmt.Sprintf("%d", len(metadata.Versions)+1)
	
	// Create new version entry
	newVersion := ObjectVersion{
		VersionID:    newVersionID,
		Size:         targetVersion.Size,
		LastModified: time.Now(),
		ETag:         targetVersion.ETag,
		IsLatest:     true,
		Uploader:     "system", // Could be enhanced to track actual user
	}

	// Update previous versions to not be latest
	for i := range metadata.Versions {
		metadata.Versions[i].IsLatest = false
	}

	// Add new version
	metadata.Versions = append([]ObjectVersion{newVersion}, metadata.Versions...)
	metadata.Current = newVersionID

	return fs.saveVersionsMetadata(bucketName, objectKey, metadata)
}

func (fs *FileSystemStorage) DeleteObjectVersion(bucketName, objectKey, versionID string) error {
	if !fs.BucketExists(bucketName) {
		return fmt.Errorf("bucket does not exist")
	}

	versions, err := fs.GetObjectVersions(bucketName, objectKey)
	if err != nil {
		return err
	}

	// Cannot delete the current version
	for _, v := range versions {
		if v.VersionID == versionID && v.IsLatest {
			return fmt.Errorf("cannot delete current version")
		}
	}

	// Remove version file
	versionPath := filepath.Join(fs.basePath, ".versions", bucketName, objectKey+".v"+versionID)
	os.Remove(versionPath)

	// Update metadata
	metaPath := filepath.Join(fs.basePath, ".meta", "objects", bucketName, objectKey+".meta.json")
	var metadata ObjectVersionsMetadata
	if data, err := os.ReadFile(metaPath); err == nil {
		json.Unmarshal(data, &metadata)
	}

	// Remove version from metadata
	newVersions := make([]ObjectVersion, 0)
	for _, v := range metadata.Versions {
		if v.VersionID != versionID {
			newVersions = append(newVersions, v)
		}
	}
	metadata.Versions = newVersions

	return fs.saveVersionsMetadata(bucketName, objectKey, metadata)
}

func (fs *FileSystemStorage) GetObjectVersion(bucketName, objectKey, versionID string) (io.ReadCloser, error) {
	if !fs.BucketExists(bucketName) {
		return nil, fmt.Errorf("bucket does not exist")
	}

	versionPath := filepath.Join(fs.basePath, ".versions", bucketName, objectKey+".v"+versionID)
	
	file, err := os.Open(versionPath)
	if err != nil {
		// If version file doesn't exist but it's version 1, try current object
		if versionID == "1" {
			objectPath := filepath.Join(fs.basePath, bucketName, objectKey)
			return os.Open(objectPath)
		}
		return nil, err
	}

	return file, nil
}

func (fs *FileSystemStorage) saveVersionsMetadata(bucketName, objectKey string, metadata ObjectVersionsMetadata) error {
	metaDir := filepath.Join(fs.basePath, ".meta", "objects", bucketName)
	os.MkdirAll(metaDir, 0755)
	
	metaPath := filepath.Join(metaDir, objectKey+".meta.json")
	data, err := json.MarshalIndent(metadata, "", "  ")
	if err != nil {
		return err
	}
	
	return os.WriteFile(metaPath, data, 0644)
}

// Search methods
func (fs *FileSystemStorage) SearchObjects(query string, filters []string) ([]Object, error) {
	var results []Object
	
	if query == "" {
		return results, nil
	}
	
	query = strings.ToLower(query)
	filterMap := make(map[string]bool)
	for _, filter := range filters {
		filterMap[filter] = true
	}

	// Search across all buckets
	buckets, err := fs.ListBuckets()
	if err != nil {
		return nil, err
	}

	for _, bucket := range buckets {
		objects, err := fs.ListObjectsInBucket(bucket.Name, "")
		if err != nil {
			continue // Skip bucket if error
		}

		for _, object := range objects {
			// Check if object matches search query
			objectName := strings.ToLower(object.Key)
			if !strings.Contains(objectName, query) {
				continue
			}

			// Apply filters if specified
			if len(filterMap) > 0 {
				objectType := fs.getObjectType(object.Key)
				if !filterMap[objectType] {
					continue
				}
			}

			// Add bucket information
			searchResult := Object{
				Key:          object.Key,
				Size:         object.Size,
				LastModified: object.LastModified,
				ContentType:  object.ContentType,
				ETag:         object.ETag,
				Metadata: map[string]string{
					"bucket": bucket.Name,
				},
			}
			
			results = append(results, searchResult)
		}
	}

	// Sort results by relevance (exact matches first, then by date)
	// For now, just sort by last modified (most recent first)
	sort.Slice(results, func(i, j int) bool {
		return results[i].LastModified.After(results[j].LastModified)
	})

	// Limit results to 100 for performance
	if len(results) > 100 {
		results = results[:100]
	}

	return results, nil
}

func (fs *FileSystemStorage) getObjectType(filename string) string {
	ext := strings.ToLower(filepath.Ext(filename))
	
	imageExts := map[string]bool{
		".jpg": true, ".jpeg": true, ".png": true, ".gif": true, ".bmp": true, 
		".svg": true, ".webp": true, ".tiff": true,
	}
	videoExts := map[string]bool{
		".mp4": true, ".avi": true, ".mov": true, ".wmv": true, ".flv": true, 
		".webm": true, ".mkv": true, ".m4v": true,
	}
	audioExts := map[string]bool{
		".mp3": true, ".wav": true, ".flac": true, ".aac": true, ".ogg": true, 
		".wma": true, ".m4a": true,
	}
	documentExts := map[string]bool{
		".pdf": true, ".doc": true, ".docx": true, ".txt": true, ".rtf": true, 
		".odt": true, ".xls": true, ".xlsx": true, ".ppt": true, ".pptx": true,
	}
	codeExts := map[string]bool{
		".js": true, ".ts": true, ".py": true, ".go": true, ".java": true, ".cpp": true, 
		".c": true, ".html": true, ".css": true, ".json": true, ".xml": true, ".yml": true, ".yaml": true,
	}
	archiveExts := map[string]bool{
		".zip": true, ".rar": true, ".tar": true, ".gz": true, ".7z": true, ".bz2": true,
	}

	if imageExts[ext] {
		return "image"
	}
	if videoExts[ext] {
		return "video"
	}
	if audioExts[ext] {
		return "audio"
	}
	if documentExts[ext] {
		return "document"
	}
	if codeExts[ext] {
		return "code"
	}
	if archiveExts[ext] {
		return "archive"
	}
	
	return "file"
}