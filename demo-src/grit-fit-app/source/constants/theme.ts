// CUSTOMIZE: brand name, colours, spacing live here. Soft-3D dark theme: charcoal surfaces + ember→orchid accents.
export const brand = { name: 'GRIT Fit', user: 'Alex' };
export const colors = {
  bg: '#1B1D21', navy: '#17181C', surface: '#23262C', well: '#17181C',
  amber: '#FFB547', coral: '#FF6A3D', rose: '#FF4D6D', magenta: '#E8408F', violet: '#8B5CF6', periwinkle: '#7C9CFF',
  white: '#F2F3F5', muted: '#8A8F98', ink: '#2A1206',
  border: 'rgba(255,255,255,0.07)', glass: '#23262C',
};
export const gradients = { primary: ['#FFB547', '#FF6A3D'] as const, nav: ['#FF6A3D', '#E8408F', '#8B5CF6'] as const, raised: ['#2D3037', '#1D1F24'] as const };
export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const radius = { md: 18, lg: 24, xl: 26 };
export const type = { metric: { fontSize: 34, fontWeight: '800' as const }, label: { fontSize: 11, letterSpacing: 1, textTransform: 'uppercase' as const } };
