// Brand logo URLs using Clearbit Logo API + fallbacks
// These load automatically based on brand name - no manual work needed!

const BRAND_LOGOS = {
  Apple:     'https://logo.clearbit.com/apple.com',
  Dell:      'https://logo.clearbit.com/dell.com',
  HP:        'https://logo.clearbit.com/hp.com',
  Lenovo:    'https://logo.clearbit.com/lenovo.com',
  Asus:      'https://logo.clearbit.com/asus.com',
  Acer:      'https://logo.clearbit.com/acer.com',
  MSI:       'https://logo.clearbit.com/msi.com',
  Samsung:   'https://logo.clearbit.com/samsung.com',
  Microsoft: 'https://logo.clearbit.com/microsoft.com',
  Razer:     'https://logo.clearbit.com/razer.com',
  Other:     null,
};

const BRAND_COLORS = {
  Apple:     { bg:'#f5f5f7', border:'#e5e5e7', text:'#1d1d1f' },
  Dell:      { bg:'#eef3fb', border:'#c8d8f0', text:'#0076ce' },
  HP:        { bg:'#fdf0f0', border:'#f5c8c8', text:'#0096d6' },
  Lenovo:    { bg:'#fff0e6', border:'#f5d5b8', text:'#e2231a' },
  Asus:      { bg:'#f0f7ee', border:'#c5dfc0', text:'#00539b' },
  Acer:      { bg:'#e8f4fd', border:'#b8d8f5', text:'#83b81a' },
  MSI:       { bg:'#fdf0f0', border:'#f5c8c8', text:'#c8001e' },
  Samsung:   { bg:'#eef3fb', border:'#c8d8f0', text:'#1428a0' },
  Microsoft: { bg:'#f0f8ff', border:'#c5dff5', text:'#00a4ef' },
  Razer:     { bg:'#f0fdf0', border:'#b8f0b8', text:'#44d62c' },
  Other:     { bg:'#f8fafc', border:'#e2e8f0', text:'#64748b' },
};

export const getBrandLogo = (brand) => BRAND_LOGOS[brand] || null;
export const getBrandColors = (brand) => BRAND_COLORS[brand] || BRAND_COLORS.Other;

export const BrandLogo = ({ brand, size = 36 }) => {
  const logo = getBrandLogo(brand);
  const colors = getBrandColors(brand);
  const initials = brand ? brand.slice(0, 2).toUpperCase() : '??';

  if (logo) {
    return (
      <div style={{
        width: size, height: size, borderRadius: size > 40 ? 10 : 8,
        background: colors.bg, border: `1px solid ${colors.border}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden', flexShrink: 0,
      }}>
        <img
          src={logo}
          alt={brand}
          width={size * 0.65}
          height={size * 0.65}
          style={{ objectFit: 'contain' }}
          onError={e => {
            e.target.style.display = 'none';
            e.target.nextSibling.style.display = 'flex';
          }}
        />
        <div style={{
          display: 'none', width: '100%', height: '100%',
          alignItems: 'center', justifyContent: 'center',
          fontSize: size * 0.32, fontWeight: 700, color: colors.text,
          fontFamily: 'Inter, sans-serif',
        }}>
          {initials}
        </div>
      </div>
    );
  }

  return (
    <div style={{
      width: size, height: size, borderRadius: 8,
      background: colors.bg, border: `1px solid ${colors.border}`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      flexShrink: 0, fontSize: size * 0.32, fontWeight: 700,
      color: colors.text, fontFamily: 'Inter, sans-serif',
    }}>
      {initials}
    </div>
  );
};

export default BrandLogo;