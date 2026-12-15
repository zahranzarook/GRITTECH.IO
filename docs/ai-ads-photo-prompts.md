# AI product shoot prompts: /services/ads-video/

These are the prompts for the before/after examples on the AI Ads & Content page. There are 12 images in total: 2 products, each with 1 "before" photo and 5 "after" shoot images.

## How to generate (read first)

1. **Make the BEFORE photo first.** Then attach it as the reference image for all 5 AFTER prompts of that product. This keeps the product identical, which is the whole point of the slider.
   - Best for reference-based shots: **Nano Banana Pro (Gemini 3 Pro Image)**, **GPT Image (ChatGPT)**, **Flux Kontext Pro/Max** or **Seedream 4**. Upload the before photo and paste the prompt.
   - Midjourney v7: put the before photo in as an image prompt, add the `--ar` and `--style raw` shown, and use `--iw 2` so it follows the product closely.
2. **Every prompt repeats the same product description.** Don't shorten it: that text is what stops the model inventing a different necklace or bottle.
3. **Aspect ratio: 16:9 for everything, subject in the centre.** The slider is 16:9 on desktop, and phones and the thumbnails crop the centre to 4:5. Anything important must sit in the middle third.
4. **Size:** generate at the highest resolution you can (at least 2400 × 1350). Upscale if the tool offers it.
5. **Check before saving:** stone count and shape, gold colour, the bottle's shape and cap, and the label text. Fix any mistakes with inpainting rather than regenerating everything.
6. **Negative prompt** (paste into the negative field where the tool has one, otherwise skip):
   `CGI, 3D render, illustration, cartoon, plastic skin, airbrushed skin, extra fingers, deformed hands, warped text, misspelled label, extra stones, melted metal, distorted bottle, duplicate product, watermark, logo of a real brand, oversaturated, HDR halo, blurry product`

## File names

```
public/media/services/ads/shoots/01-jewellery/before.webp
public/media/services/ads/shoots/01-jewellery/1.webp … 5.webp
public/media/services/ads/shoots/02-perfume/before.webp
public/media/services/ads/shoots/02-perfume/1.webp … 5.webp
```
Image `1` is the one that appears first in the slider against `before`, so make it the strongest. Send the files as PNG or JPG and I'll convert them to WebP and resize them.

---

## 01: Jewellery

**Product (used in every prompt):** *an 18k yellow gold necklace and matching drop earrings set; the necklace has a single large emerald-cut green emerald pendant framed by a halo of small round brilliant diamonds on a fine gold chain; each earring is a smaller emerald-cut emerald with a diamond halo hanging from a short gold bar*

### before.webp: the client's phone photo
```
An ordinary, unstyled smartphone photo of a jewellery set lying on a light oak dining table at home: an 18k yellow gold necklace and matching drop earrings set; the necklace has a single large emerald-cut green emerald pendant framed by a halo of small round brilliant diamonds on a fine gold chain; each earring is a smaller emerald-cut emerald with a diamond halo hanging from a short gold bar. The chain is loosely coiled, the earrings lie beside it. Shot from above at a slight angle on an iPhone 15 with the default camera app, flat window daylight from the left, slightly cool white balance, mild phone sharpening, a soft shadow, a coffee mug and a phone charger cable partly visible at the edge of the frame. Sharp and in focus but plain, amateur, no styling. Centred composition, 16:9.
```
Midjourney: `--ar 16:9 --style raw --v 7`

### 1.webp: hero, model portrait (the slider image)
```
High-end luxury jewellery campaign portrait. A woman in her late twenties with sleek dark hair pulled back into a low bun and warm olive skin wears the exact jewellery set from the reference image: an 18k yellow gold necklace and matching drop earrings set; the necklace has a single large emerald-cut green emerald pendant framed by a halo of small round brilliant diamonds on a fine gold chain; each earring is a smaller emerald-cut emerald with a diamond halo hanging from a short gold bar. She wears a black silk off-the-shoulder evening gown, head turned three-quarters, calm confident expression, chin slightly raised so the necklace and one earring catch the light. Deep charcoal seamless studio background. Lighting: large octabox key light high camera-left, a narrow strip light rim from behind-right outlining the shoulder, a small fresnel spot making the emerald glow and the diamonds sparkle with crisp specular highlights. Shot on a Hasselblad X2D 100C with an XCD 90mm f/2.5 lens at f/4, 1/160s, ISO 100. Natural skin texture with visible pores, no retouching gloss, true-to-life gold colour, ultra-detailed gemstone facets. Editorial luxury look like a Cartier or Bulgari campaign. Subject centred, 16:9.
```
Midjourney: `--ar 16:9 --style raw --v 7 --iw 2`

### 2.webp: macro detail on the collarbone
```
Extreme close-up luxury jewellery detail shot: the emerald pendant from the reference image resting on a woman's collarbone. The necklace is an 18k yellow gold necklace with a single large emerald-cut green emerald pendant framed by a halo of small round brilliant diamonds on a fine gold chain. Every facet of the emerald is visible with deep green internal light; the diamonds throw tiny rainbow fire; the gold shows fine polish. Softly lit skin with natural texture and a few fine hairs, a gentle shadow under the collarbone. Background falls off into warm darkness. Lighting: a single softbox with a grid from the top-left plus a small silver reflector below. Shot on a Canon EOS R5 with an RF 100mm f/2.8L Macro IS USM at f/8, focus stacked, 1/200s, ISO 100, studio strobes. Photorealistic, razor sharp on the stone, creamy falloff. Pendant centred, 16:9.
```
Midjourney: `--ar 16:9 --style raw --v 7 --iw 2`

### 3.webp: still life on marble and water
```
Luxury still-life product photograph of the jewellery set from the reference image: an 18k yellow gold necklace and matching drop earrings set; the necklace has a single large emerald-cut green emerald pendant framed by a halo of small round brilliant diamonds on a fine gold chain; each earring is a smaller emerald-cut emerald with a diamond halo hanging from a short gold bar. The necklace is draped over a polished black Nero Marquina marble plinth with fine white veins; the earrings stand upright on a smaller plinth beside it. The base sits in a shallow pool of still dark water with soft ripples and a perfect mirror reflection of the gold and green. Hard, sculpted light: one bare spotlight from high right creating crisp shadows and sparkling highlights, a subtle green-tinted fill bouncing off the water. Shot on a Phase One XF IQ4 150MP with a Schneider Kreuznach 120mm LS f/4 macro at f/11, 1/125s, ISO 50. Minimal, architectural, expensive. Photorealistic, ultra-detailed, no CGI look. Centred, 16:9.
```
Midjourney: `--ar 16:9 --style raw --v 7 --iw 2`

### 4.webp: lifestyle, golden hour on a Dubai terrace
```
Luxury lifestyle campaign photograph at golden hour on a penthouse terrace overlooking the Dubai skyline and the sea, soft out-of-focus towers in the background. A woman in an ivory satin slip dress leans on a glass balustrade, laughing softly, looking away from camera. She wears the exact jewellery set from the reference image: an 18k yellow gold necklace and matching drop earrings set; the necklace has a single large emerald-cut green emerald pendant framed by a halo of small round brilliant diamonds on a fine gold chain; each earring is a smaller emerald-cut emerald with a diamond halo hanging from a short gold bar. The low warm sun backlights her hair and makes the gold glow; a subtle bounce fill keeps her face and the stones clear. Shot on a Sony A1 with an FE 85mm f/1.4 GM lens at f/2, 1/1000s, ISO 100, natural light. Real skin texture, gentle film-like colour, creamy bokeh, the jewellery tack sharp. Photorealistic editorial, subject centred, 16:9.
```
Midjourney: `--ar 16:9 --style raw --v 7 --iw 2`

### 5.webp: profile close-up, earring and hand
```
Close-up beauty profile portrait for a luxury jewellery campaign. A woman's face in side profile, eyes closed, her fingertips lightly touching the earring. She wears the exact earring and necklace from the reference image: an 18k yellow gold drop earring with an emerald-cut green emerald and a diamond halo hanging from a short gold bar, and the matching necklace with a large emerald-cut emerald pendant in a diamond halo on a fine gold chain. Hair slicked back, minimal makeup with a soft bronze glow, elegant manicured nude nails, natural hands with correct anatomy and five fingers. Warm beige seamless background. Lighting: a large diffused key light from the front-left, a hair light from behind, a small hard spot on the earring for sparkle. Shot on a Nikon Z8 with a NIKKOR Z MC 105mm f/2.8 VR S at f/5.6, 1/200s, ISO 64, studio flash. Photorealistic, fine skin pores, high-end beauty retouching that keeps the texture. Subject centred, 16:9.
```
Midjourney: `--ar 16:9 --style raw --v 7 --iw 2`

---

## 02: Perfume

**Product (used in every prompt):** *a 100 ml perfume bottle: a heavy rectangular clear glass bottle with bevelled edges and a thick glass base, filled with deep amber liquid, a square matte black cap, and a small cream rectangular label on the front printed with "VESPER" in black serif capitals and "EAU DE PARFUM" in small letters below*

### before.webp: the client's phone photo
```
An ordinary, unstyled smartphone photo of a perfume bottle standing on a white office desk: a 100 ml perfume bottle, a heavy rectangular clear glass bottle with bevelled edges and a thick glass base, filled with deep amber liquid, a square matte black cap, and a small cream rectangular label on the front printed with "VESPER" in black serif capitals and "EAU DE PARFUM" in small letters below. Shot straight on at desk height on an iPhone 15 with the default camera app, overhead fluorescent office light mixed with window daylight, slightly cool and flat, a hard shadow behind the bottle, a keyboard edge and a sticky note blurred in the background. Sharp and readable but plain, amateur, no styling. Bottle centred, 16:9.
```
Midjourney: `--ar 16:9 --style raw --v 7`

### 1.webp: hero on a stone plinth (the slider image)
```
High-end fragrance campaign product photograph of the exact perfume bottle from the reference image: a 100 ml heavy rectangular clear glass bottle with bevelled edges and a thick glass base, filled with deep amber liquid, a square matte black cap, and a small cream label printed "VESPER" in black serif capitals and "EAU DE PARFUM" below. The bottle stands on a rough-cut dark travertine plinth in a moody dark studio, with a thin veil of low smoke drifting behind it. Lighting: a strip softbox behind the bottle on each side drawing clean white edge lines along the glass, a warm backlight shining through the amber liquid so it glows like honey, a small front fill keeping the label crisp, deep controlled shadows. Shot on a Phase One XF IQ4 150MP with a Schneider Kreuznach 120mm LS f/4 macro at f/16, 1/125s, ISO 50, studio strobes. Perfect glass with no dust, accurate label text, realistic refraction and caustics on the plinth. Like a Tom Ford or Byredo campaign. Bottle centred, 16:9.
```
Midjourney: `--ar 16:9 --style raw --v 7 --iw 2`

### 2.webp: liquid splash
```
High-speed luxury fragrance splash photograph. The exact perfume bottle from the reference image (a 100 ml heavy rectangular clear glass bottle with bevelled edges and a thick glass base, deep amber liquid, a square matte black cap, a small cream label printed "VESPER" in black serif capitals and "EAU DE PARFUM" below) stands upright, untouched, while a crown of golden amber liquid splashes up and around its base, frozen mid-air with individual droplets suspended and sharp. Pure black background. Lighting: two rim strip lights behind at 45 degrees, a gridded warm backlight through the liquid, high-speed flash at 1/10000s duration. Shot on a Hasselblad H6D-100c with an HC Macro 120mm f/4 II at f/11, ISO 100. Photorealistic fluid physics, crisp droplet edges, glass and label perfectly sharp, no CGI look. Bottle centred, 16:9.
```
Midjourney: `--ar 16:9 --style raw --v 7 --iw 2`

### 3.webp: model holding the bottle
```
Luxury fragrance campaign portrait. A woman in her early thirties with short dark tousled hair and deep brown skin, wearing a black tailored blazer with nothing visible beneath the lapels, holds the exact perfume bottle from the reference image close to her neck, label facing camera: a 100 ml heavy rectangular clear glass bottle with bevelled edges and a thick glass base, deep amber liquid, a square matte black cap, a small cream label printed "VESPER" in black serif capitals and "EAU DE PARFUM" below. Direct, magnetic gaze into the lens. Warm dark-brown background. Lighting: a beauty dish key slightly above and camera-right, a kicker light behind-left, a small spot through the bottle so the amber glows. Shot on a Hasselblad X2D 100C with an XCD 90mm f/2.5 at f/5.6, 1/160s, ISO 100. Natural skin texture, correct hands with five fingers, accurate label text, photorealistic editorial. Face and bottle centred, 16:9.
```
Midjourney: `--ar 16:9 --style raw --v 7 --iw 2`

### 4.webp: desert dunes at golden hour
```
Cinematic luxury fragrance photograph in the Arabian desert near Dubai at golden hour. The exact perfume bottle from the reference image (a 100 ml heavy rectangular clear glass bottle with bevelled edges and a thick glass base, deep amber liquid, a square matte black cap, a small cream label printed "VESPER" in black serif capitals and "EAU DE PARFUM" below) stands on the crest of a smooth orange sand dune with wind-carved ripples. The low sun behind it shines through the amber liquid, casting a long glowing shadow and amber caustics across the sand; fine grains of sand drift in the wind. Distant dunes melt into a soft warm haze. Shot on a Sony A7R V with an FE 90mm f/2.8 Macro G OSS at f/8, 1/500s, ISO 100, natural light plus a small reflector on the label. Photorealistic, accurate label text, sharp glass, warm cinematic grade. Bottle centred, 16:9.
```
Midjourney: `--ar 16:9 --style raw --v 7 --iw 2`

### 5.webp: ingredients scene, oud, amber and rose
```
Luxury fragrance ingredients still life. The exact perfume bottle from the reference image (a 100 ml heavy rectangular clear glass bottle with bevelled edges and a thick glass base, deep amber liquid, a square matte black cap, a small cream label printed "VESPER" in black serif capitals and "EAU DE PARFUM" below) stands on dark walnut wood, surrounded by its notes: chunks of agarwood oud, raw golden amber resin, a few deep red rose petals, a cinnamon stick, and a thin ribbon of smoke rising from a smouldering oud chip in a small brass dish. Rich dark-brown background. Lighting: one gridded softbox from high left in a Dutch-painting style, a warm backlight through the bottle, a delicate rim on the smoke. Shot on a Canon EOS R5 with an RF 100mm f/2.8L Macro IS USM at f/9, 1/160s, ISO 100, studio strobes. Photorealistic textures, accurate label text, moody, opulent. Bottle centred, 16:9.
```
Midjourney: `--ar 16:9 --style raw --v 7 --iw 2`
