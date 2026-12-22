const API_URL = 'https://script.google.com/macros/s/AKfycbyOwlNL0lVwy519qOozEZVU9t1wB84RD9rAs0xzETYQ3AAjRcQiyhL4ndBG_tduHAn_/exec';

// Compresses images to max 800px wide JPEG before sending to Google Drive
function compressImage(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (e) => {
      const img = new Image();
      img.src = e.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxWidth = 800;
        const scale = Math.min(1, maxWidth / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        // Return raw base64 string without the data:image/jpeg;base64, prefix
        const base64 = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
        resolve(base64);
      };
    };
  });
}
