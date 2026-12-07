// DEMO DATA ONLY — replace with HealthKit / Health Connect via services/health.ts
export const demo = {
  rings: [{ label: 'Move', value: 420, goal: 600, unit: 'kcal', color: '#FFB547' }, { label: 'Exercise', value: 38, goal: 60, unit: 'min', color: '#7C9CFF' }, { label: 'Stand', value: 9, goal: 12, unit: 'h', color: '#8B5CF6' }],
  steps: { value: 8432, goal: 10000, km: 6.2, kcal: 320 },
  week: [{ d: 'Mon', v: 62 }, { d: 'Tue', v: 80 }, { d: 'Wed', v: 45 }, { d: 'Thu', v: 91 }, { d: 'Fri', v: 70 }, { d: 'Sat', v: 55 }, { d: 'Sun', v: 84 }],
  heart: { current: 72, resting: 58 },
  workout: { title: 'Upper Body Strength', minutes: 45, exercises: 6 },
};

// ---- Workouts (CUSTOMIZE categories/exercises here) ----
const mk = (a: string[], reps = 12) => a.map(n => ({ n, sets: 3, reps }));
export const categories = [
  { id: 'strength', name: 'Strength Training', color: '#FFB547', icon: 'Dumbbell' },
  { id: 'running', name: 'Running', color: '#7C9CFF', icon: 'Footprints' },
  { id: 'hiit', name: 'HIIT', color: '#FF4D6D', icon: 'Zap' },
  { id: 'cycling', name: 'Cycling', color: '#FF6A3D', icon: 'Bike' },
  { id: 'yoga', name: 'Yoga', color: '#8B5CF6', icon: 'Flower2' },
  { id: 'core', name: 'Core Training', color: '#FFB547', icon: 'Target' },
  { id: 'mobility', name: 'Mobility', color: '#7C9CFF', icon: 'Move' },
  { id: 'full', name: 'Full Body', color: '#FF6A3D', icon: 'PersonStanding' },
];
const meta: Record<string, any> = {
  strength: ['Upper Body Strength', 'Build chest, back and arm strength with controlled compound lifts.', 'Intermediate', 45, 320, ['Dumbbells', 'Bench'], ['Bench Press', 'Bent-over Row', 'Shoulder Press', 'Lat Pulldown', 'Bicep Curl', 'Tricep Dip']],
  running: ['Interval Run', 'Alternate steady and fast pacing to build endurance.', 'Beginner', 30, 280, ['Running shoes'], ['Warm-up Jog', 'Fast Interval', 'Recovery Jog', 'Fast Interval', 'Cool-down Walk']],
  hiit: ['HIIT Burner', 'Short explosive rounds with brief rests.', 'Advanced', 25, 300, ['None'], ['Burpees', 'Jump Squats', 'Mountain Climbers', 'High Knees', 'Plank Jacks']],
  cycling: ['Endurance Ride', 'Steady cadence ride with climbing efforts.', 'Intermediate', 50, 420, ['Bike or trainer'], ['Warm-up Spin', 'Steady Cadence', 'Hill Climb', 'Sprint', 'Cool-down Spin']],
  yoga: ['Morning Flow', 'Gentle flow to wake up the body.', 'Beginner', 30, 120, ['Yoga mat'], ['Cat-Cow', 'Downward Dog', 'Warrior II', 'Pigeon Pose', 'Child Pose']],
  core: ['Core Crusher', 'Targeted abs and stability work.', 'Intermediate', 20, 150, ['Mat'], ['Plank', 'Bicycle Crunch', 'Leg Raise', 'Russian Twist', 'Dead Bug']],
  mobility: ['Mobility Reset', 'Open hips, shoulders and spine.', 'Beginner', 15, 70, ['Mat'], ['Hip Opener', 'Thoracic Rotation', 'Shoulder Circles', 'Hamstring Stretch']],
  full: ['Full Body Circuit', 'Whole-body circuit for balanced fitness.', 'Intermediate', 40, 350, ['Dumbbells', 'Mat'], ['Goblet Squat', 'Push-up', 'Deadlift', 'Lunge', 'Plank', 'Kettlebell Swing']],
};
export const workouts = categories.map(c => { const m = meta[c.id]; return { id: c.id, cat: c, title: m[0], desc: m[1], level: m[2], min: m[3], kcal: m[4], equip: m[5] as string[], ex: mk(m[6]) }; });
export const activities = [
  { id: 'a1', type: 'Running', icon: 'Footprints', time: '06:45', min: 32, km: 5.1, kcal: 310, pace: "6'16\" /km", hr: 152 },
  { id: 'a2', type: 'Walking', icon: 'Footprints', time: '12:20', min: 25, km: 2.1, kcal: 95, pace: "11'55\" /km", hr: 104 },
  { id: 'a3', type: 'Cycling', icon: 'Bike', time: '17:10', min: 40, km: 14.3, kcal: 280, pace: '21.4 km/h', hr: 138 },
  { id: 'a4', type: 'Gym Workout', icon: 'Dumbbell', time: '19:00', min: 45, km: 0, kcal: 320, pace: '-', hr: 128 },
];
export const ranges: Record<string, any> = {
  Day: { steps: 8432, km: 6.2, kcal: 420, min: 38, hr: 96, label: 'Calories by hour', chart: ['6a', '9a', '12p', '3p', '6p', '9p'].map((d, i) => ({ d, v: [70, 25, 40, 30, 80, 45][i] })) },
  Week: { steps: 52140, km: 38.4, kcal: 2910, min: 264, hr: 98, label: 'Daily activity', chart: demo.week },
  Month: { steps: 221800, km: 162, kcal: 12400, min: 1130, hr: 97, label: 'Weekly activity', chart: ['W1', 'W2', 'W3', 'W4'].map((d, i) => ({ d, v: [72, 85, 64, 90][i] })) },
};
export const weights = [82.4, 82.0, 81.5, 81.1, 80.6, 80.2, 79.8, 79.6, 79.2, 78.9, 78.8, 78.6];
export const heartTrend = [61, 60, 59, 59, 58, 58, 58];
export const monthlyCalories = [9800, 10400, 11200, 10900, 12100, 12400];
export const achievements = [
  { t: 'First 5K', c: '#FFB547', on: true }, { t: '7-Day Streak', c: '#7C9CFF', on: true }, { t: '100 Workouts', c: '#8B5CF6', on: false },
  { t: '10K Steps', c: '#FF6A3D', on: true }, { t: 'Early Bird', c: '#FF4D6D', on: true }, { t: 'Consistency Champion', c: '#FFB547', on: false },
];
export const records = [['Longest run', '10.2 km'], ['Highest daily steps', '19,840'], ['Most calories burned', '812 kcal'], ['Longest workout', '1h 32m'], ['Best workout streak', '9 days']];
export const notifications = [
  { id: 'n1', t: 'Time to hydrate', b: 'You are 1 L away from your water goal.', k: 'Daily reminder', go: '/(tabs)/home' },
  { id: 'n2', t: 'Workout at 6:00 PM', b: 'Upper Body Strength is scheduled.', k: 'Workout reminder', go: '/workout/strength' },
  { id: 'n3', t: 'Goal achieved: 10K steps', b: 'Nice work yesterday!', k: 'Achievement', go: '/(tabs)/progress' },
  { id: 'n4', t: 'Weekly summary ready', b: '264 active minutes this week.', k: 'Activity summary', go: '/(tabs)/activity' },
  { id: 'n5', t: 'Adjust your targets?', b: 'You hit every goal 3 weeks in a row.', k: 'Goals', go: '/goals' },
];
