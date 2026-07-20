import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  // Change appId to your own reverse-domain bundle identifier before submitting.
  appId: 'com.example.workout',
  appName: 'Workout',
  // Capacitor bundles this local build into the app — it does not load the
  // live Vercel URL at runtime.
  webDir: 'dist',
  ios: {
    contentInset: 'always',
    backgroundColor: '#faf9f5',
  },
}

export default config
