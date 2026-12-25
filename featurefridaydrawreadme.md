Project: "Feature Friday" Car/Motorbike Community Draw & Auto-Post Workflow
- Frontend: GitHub Pages (`featurefriday.html`) with a self-resetting Friday 6 PM countdown, Last 3 Winners box, and entry form (Name, Instagram, Make, Model, Year, compressed photo upload).
- Backend: Google Apps Script bound to Google Sheets (`Entries` and `History` tabs) + Google Drive (`Feature_Friday_Entries` and `Ready_To_Post` folders).
- AI & Rendering Pipeline (`pickRandomWinner` weekly Friday trigger):
  1. Picks an eligible non-repeat winner & non-repeat background from `BACKGROUNDS`.
  2. Uses Gemini API (`gemini-3.5-flash-lite`) to write a build caption and appends `#squadgoals #cargroup #carsofinstagram #carsceneuk #carclub`.
  3. Uses Cloudflare Workers AI (`@cf/black-forest-labs/flux-1-schnell`) to generate the backdrop.
  4. Uses Google Slides REST API (`buildFramedFeatureCard`) to frame the member's original photo (preserving license plates) over the AI backdrop with winner text, exporting `Feature_Friday_FINAL.png` + `Caption.txt` to `Ready_To_Post`.
