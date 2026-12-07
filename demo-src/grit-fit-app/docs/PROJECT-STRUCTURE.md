# Structure
`source/app` routes (Expo Router): index (redirect), onboarding, auth/*, (tabs)/{home,activity,workout,progress,profile}, activity/[id], workout/[id]|active|complete, notifications, goals, settings.
`components/` UI · `constants/` theme + demo data · `hooks/useStore.tsx` persisted state · `services/health.ts` data seam · `types/`, `utils/` reserved for your code.
