# Duplicate File Detector (Hash-Based)

A backend system for detecting duplicate files by generating SHA-256 hashes and storing them in an SQLite database. 

------>> Features
- **Hash Generation**: Computes a unique SHA-256 hash for every file uploaded.
- **Duplicate Detection**: Instantly compares hashes against the database to find identical file contents.
- **RESTful API**: Simple endpoints for file uploads, checks, and history.

## Hashing Logic
The system uses **SHA-256** (Secure Hash Algorithm 256-bit) to create a "digital fingerprint" of the file contents. 
- **Method**: Every byte of the file contributes to the final hash. Identical content always produces the same hash string.
- **Fast Comparisons**: Instead of Comparing file contents directly (Disk/Memory intensive), the system compares 64-character hash strings (Fast indexed lookup).

## Storage Approach
The system uses **SQLite** for lightweight persistence.
- **Schema**:
  - `id`: Unique identifier (Primary Key).
  - `filename`: Original name of the uploaded file.
  - `file_hash`: SHA-256 hash string (Indexed and Unique).
  - `size`: File size in bytes.
  - `upload_date`: ISO timestamp.

## API Usage

### 1. Upload & Index a File
`POST /upload`
- **Request Body**: `multipart/form-data` with a key `file`.
- **Response**: Returns 201 (Success) if new, or 200 (Duplicate) if a match is found.

### 2. Check for Duplicates (No Storage)
`POST /check`
- **Request Body**: `multipart/form-data` with a key `file`.
- **Response**: Returns whether the file exists in the index without saving it.

### 3. List All Uploaded Files
`GET /files`
- **Response**: A JSON array of all file records currently stored in the database.

---

## Getting Started
1. Install dependencies:
   ```bash
   npm install
   ```
2. Run the application:
   ```bash
   node server.js
   ```
3. Test using `curl` or Postman:
   ```bash
   curl -X POST -F "file=@test_file1.txt" http://localhost:3000/upload
   ```
