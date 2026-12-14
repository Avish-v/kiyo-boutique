# Claude Code — KIYO BOUTIQUE

## Run locally
1. Extract the ZIP.
2. Open the `kiyo-boutique` folder in VS Code.
3. Open a terminal and run:
   ```bash
   npm install
   npm run dev
   ```
4. Open the local URL printed by Vite.

## Add the Higgsfield video
Generate a 16:9 MP4 using `prompts/HIGGSFIELD_VIDEO_PROMPTS.md`.
Save it as `public/videos/hero.mp4`. The hero has a CSS motion fallback until the video is added.

## Claude Code master prompt
You are a senior creative frontend engineer. Inspect this existing React + Vite project before editing.
Preserve the KIYO BOUTIQUE identity and the three-colour palette:
- Burgundy `#713b43`
- Champagne beige `#e9dcc8`
- Ivory `#f9f5ef`

The project already contains a responsive fashion boutique storefront with:
- animated opening screen
- cinematic video hero at `/videos/hero.mp4` plus CSS fallback
- touch / wheel / arrow-controlled circular trending showcase
- 200 product records in `src/products.js`
- 20 image-backed product entries
- category filters, search, price sorting and load-more
- product details with dress name, fabric, price and sizes
- WhatsApp enquiry action

Tasks:
1. Run `npm install` and `npm run build`; fix all errors.
2. Check all 200 product records and ensure every product has a unique ID, dress name, category, fabric, price and sizes.
3. Improve mobile touch usability and keyboard accessibility without removing features.
4. Add a tasteful GSAP ScrollTrigger reveal system only if it improves performance and respects `prefers-reduced-motion`.
5. Keep the circular trending carousel draggable by touch and mouse; ensure it does not block normal page scrolling.
6. Replace any broken product image URLs with suitable licensed images supplied by the project owner. Do not invent local asset paths.
7. Do not add neon colours, loud gradients, fake checkout, fake stock counts or unimplemented login.
8. Keep WhatsApp enquiry configurable from one constant in `src/main.jsx`.
9. Explain how to deploy to Vercel.

Before making large changes, explain the planned files. Implement in small steps and verify the production build.

## Product data editing
Edit `src/products.js`. Each product follows this shape:
```js
{
  id: 1,
  name: "Kanjivaram Silk Saree",
  category: "Sarees",
  fabric: "Pure Kanjivaram Silk",
  price: 2499,
  sizes: "Free Size",
  image: "https://...",
  trending: true
}
```

## Important before going live
- Replace the demo product images with your own product photography or properly licensed images.
- Set the boutique's real WhatsApp number in the WhatsApp links.
- Add real address, social links, shipping, returns and privacy information.
- The 200 catalogue records are starter demo products, not verified inventory.
