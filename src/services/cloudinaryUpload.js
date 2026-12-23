export function uploadReceiptToCloudinary(file, options = {}) {
  // Uploads a receipt image to Cloudinary with an unsigned preset.
  // Returns { secure_url, public_id } on success. Used by the wedding gift
  // form; the API secret never reaches the browser (unsigned preset only).
  return new Promise((resolve, reject) => {
    const onProgress = typeof options.onProgress === 'function' ? options.onProgress : null;

    if (!file) return reject(new Error('No file selected for upload.'));

    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
    if (!cloudName || !uploadPreset) {
      return reject(new Error('Cloudinary is not configured.'));
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);

    const CLOUDINARY_BASE_URL = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;

    const xhr = new XMLHttpRequest();
    xhr.open('POST', CLOUDINARY_BASE_URL);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };
    xhr.onload = () => {
      let result = {};
      try { result = JSON.parse(xhr.responseText); } catch { /* not JSON */ }
      if (xhr.status >= 200 && xhr.status < 300 && result.secure_url) {
        resolve({ secure_url: result.secure_url, public_id: result.public_id });
      } else {
        reject(new Error(result.error?.message || `Upload failed (${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new Error('Network error. Please try again.'));
    xhr.ontimeout = () => reject(new Error('Upload timed out. Please try again.'));
    xhr.send(formData);
  });
}

// Builds a Cloudinary URL from a public id (e.g. 'folder/name.jpg').
export function getCloudinaryUrl(publicId) {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  if (!cloudName || !publicId) return '';
  return `https://res.cloudinary.com/${cloudName}/image/upload/${publicId}`;
}
