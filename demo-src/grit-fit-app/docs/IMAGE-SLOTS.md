# Image slots & AI image prompts
The theme ships with drawn placeholders so it runs without any photos. Replace them with your own images (AI-generated, stock or photographed — check each licence) to get the full look.

**Style line (prepend to every prompt):** "Soft 3D clay render, matte charcoal and coral-amber-magenta-violet palette (#FFB547, #FF6A3D, #E8408F, #8B5CF6), soft studio lighting from top-left, subtle neumorphic shadows, premium fitness app aesthetic, ultra clean, no text, no logos."
**Negative:** "text, watermark, logo, extra fingers, distorted anatomy, busy background, neon blue or green."

| # | File (put in `source/assets/images/`) | Size | Used by | Prompt |
|---|---|---|---|---|
| 1 | avatar.png | 1024² | ProfileAvatar | Head-and-shoulders portrait of a fit young adult, side-lit, strong rim light, coral-red duotone, near-black background |
| 2 | tip-1-chest.jpg | 900×1200 | PhotoCard | Athlete mid bench press, torso and arms in focus, grayscale skin with coral-red geometric colour block, gritty editorial poster look, empty lower third |
| 3 | tip-2-lift.jpg | 900×1200 | PhotoCard | Dramatic profile of an athlete, tied-back hair, chin up, flat coral background, black silhouette shading, magazine-cover feel, space at bottom |
| 4 | tip-3-core.jpg | 900×1200 | PhotoCard | Athlete holding a plank, low angle, amber-to-rose gradient backdrop, high-contrast duotone, empty bottom |
| 5 | tip-4-run.jpg | 900×1200 | PhotoCard | Runner mid-stride from behind, motion blur, violet-to-magenta gradient backdrop, duotone grain |
| 6–13 | cat-strength / running / hiit / cycling / yoga / core / mobility / fullbody.png | 1024², transparent | Workout categories (optional icons) | 3D clay icons: dumbbell with gradient plates; running shoe; thick bevelled lightning bolt; road-bike wheel and handlebar; lotus from smooth petals; ab-roller with target ring; twisted resistance band; kettlebell with polished handle. Three-quarter view, soft contact shadow |
| 14–19 | badge-5k / streak / 100 / 10k-steps / early-bird / champion.png | 1024², transparent | AchievementBadge (optional) | Embossed 3D medal, bevelled rim, glossy highlight, emblem: running shoe / flame / dumbbell / footprints / sunrise / trophy. Add "locked version in dark gunmetal, no colour" for the greyed state |
| 20–22 | onb-1-move / onb-2-habits / onb-3-best-self.png | 1200², transparent | Onboarding (optional) | 3D shoe on a ring path; stack of three calendar tiles with a flame; podium with trophy and rising bar chart |
| 23 | welcome-hero.png | 1200×1600 | Welcome (optional) | Dumbbell, kettlebell and a 3D donut ring on a charcoal pedestal, centred, top-left light |

How to use: `PhotoCard` accepts `image={require(...)}`. For the others, replace the `<Icon/>` or gradient block in `components/ui.tsx`, `app/onboarding.tsx`, `app/auth/welcome.tsx` with an `<Image/>`.
