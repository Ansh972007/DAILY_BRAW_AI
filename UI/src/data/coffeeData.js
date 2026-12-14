export const NAV_ITEMS = [
  { id: 'hero', index: '[01]', label: 'Home' },
  { id: 'about', index: '[02]', label: 'About Collection' },
  { id: 'gallery', index: '[03]', label: 'Gallery' },
  { id: 'reviews', index: '[04]', label: 'Reviews' },
  { id: 'ignite', index: '[05]', label: 'How to Ignite' },
  { id: 'footer', index: '[06]', label: 'Contacts' },
];

export const SPECIAL_PHASES = [
  {
    number: '1',
    code: '[01.]',
    title: 'Single-Origin Roast',
    video: '/assets/videos/beans-macro.mp4',
    description:
      'High-altitude Arabica beans roasted dark for clean, bold morning clarity without bitterness.',
  },
  {
    number: '2',
    code: '[02.]',
    title: 'Expansion Phase',
    video: '/assets/videos/espresso-pour.mp4',
    description:
      'Signature matte-black double-wall vessel with white bottom collar and precision-fit black lid.',
  },
  {
    number: '3',
    code: '[03.]',
    title: 'Cold Pour & Ice',
    video: '/assets/videos/coffee-pour.mp4',
    description:
      'Flash-chilled black coffee poured fresh over crystal ice to seal in bright aromatic oils.',
  },
  {
    number: '4',
    code: '[04.]',
    title: 'Morning Ritual',
    video: '/assets/videos/cream-swirl.mp4',
    description:
      'Crafted to deliver instant focus from the very first sip — pure black energy in your hand.',
  },
];

export const WHY_CHOOSE_SLIDES = [
  {
    leftStat: '48%',
    leftText: 'Stronger Aroma: Slow cold-extracted black roast intensity in every cup.',
    rightStat: '10 000+',
    rightText: 'Daily Ritualists: Connect with 10,000+ passionate black coffee drinkers.',
  },
  {
    leftStat: '94%',
    leftText: 'Repeat Morning Orders: Brewed fresh daily with zero sugar or artificial syrups.',
    rightStat: '360°',
    rightText: 'Insulated Craft: Matte-black double wall keeps iced or hot black coffee crisp.',
  },
  {
    leftStat: '100%',
    leftText: 'Pure Arabica: Small-batch dark roast crafted exclusively for black coffee purists.',
    rightStat: '0.4s',
    rightText: 'Instant Ignition: Smooth cold pour over hand-cut ice for immediate morning focus.',
  },
];

export const GALLERY_CELLS = [
  {
    type: 'product',
    id: 'street-mood-032',
    title: 'Front Emblem',
    author: 'Craft • Black Roast',
    number: '#032',
    image: '/assets/cups/angle-1.png',
    cutout: '/assets/cups/cutout-1.png',
    angleIndex: 0,
    glow: 'radial-gradient(circle at 50% 38%, rgba(163, 230, 53, 0.28), rgba(5,5,5,0.97) 72%)',
    accentBorder: 'rgba(163, 230, 53, 0.35)',
    description: 'Direct front studio elevation showcasing the iconic white vintage emblem on matte black.',
  },
  {
    type: 'product',
    id: 'morning-bliss-088',
    title: 'Morning Bliss',
    author: 'Craft • Black Roast',
    number: '#088',
    image: '/assets/cups/angle-3.png',
    cutout: '/assets/cups/cutout-3.png',
    angleIndex: 2,
    glow: 'radial-gradient(circle at 55% 65%, rgba(223, 2, 11, 0.48), rgba(56, 189, 248, 0.18) 42%, rgba(5,5,5,0.97) 76%)',
    accentBorder: 'rgba(223, 2, 11, 0.45)',
    description: 'Three-quarter right angle lit with signature electric crimson and cool cyan rim highlights.',
  },
  {
    type: 'product',
    id: 'ice-ritual-022',
    title: 'Ice Pour Ritual',
    author: 'Live • Cold Pour',
    number: '#022',
    image: '/assets/frames/pour-ice.png',
    video: '/assets/videos/coffee-pour.mp4',
    cutout: '/assets/cups/cutout-2.png',
    angleIndex: 1,
    glow: 'radial-gradient(circle at 50% 45%, rgba(249, 115, 22, 0.32), rgba(5,5,5,0.97) 76%)',
    accentBorder: 'rgba(249, 115, 22, 0.35)',
    description: 'Flash-chilled black coffee cascading into the cup over crystal ice cubes.',
  },
  {
    type: 'product',
    id: 'aurora-pour-089',
    title: 'Espresso Shot',
    author: 'Live • Extraction',
    number: '#089',
    image: '/assets/frames/pour-stream.png',
    video: '/assets/videos/espresso-pour.mp4',
    cutout: '/assets/cups/cutout-8.png',
    angleIndex: 7,
    glow: 'radial-gradient(circle at 50% 45%, rgba(217, 119, 6, 0.34), rgba(5,5,5,0.97) 76%)',
    accentBorder: 'rgba(217, 119, 6, 0.35)',
    description: 'Rich golden crema extraction captured in macro slow motion.',
  },
  {
    type: 'typo-blur',
    text: 'Co',
    colStart: 3,
  },
  {
    type: 'product',
    id: 'blue-bay-064',
    title: 'Left Elevation',
    author: 'Craft • Black Roast',
    number: '#064',
    image: '/assets/cups/angle-4.png',
    cutout: '/assets/cups/cutout-4.png',
    angleIndex: 3,
    glow: 'radial-gradient(circle at 50% 40%, rgba(37, 99, 235, 0.36), rgba(5,5,5,0.97) 76%)',
    accentBorder: 'rgba(59, 130, 246, 0.35)',
    description: 'Deep matte-black side silhouette with white bottom collar and sculpted lid lip.',
  },
  {
    type: 'typo-blur',
    text: 'ff',
    colStart: 2,
  },
  {
    type: 'product',
    id: 'old-iron-042',
    title: 'Cream Swirl',
    author: 'Live • Slow Motion',
    number: '#042',
    image: '/assets/cups/angle-5.png',
    video: '/assets/videos/cream-swirl.mp4#t=2.5',
    cutout: '/assets/cups/cutout-5.png',
    angleIndex: 4,
    glow: 'radial-gradient(circle at 50% 50%, rgba(161, 161, 170, 0.2), rgba(5,5,5,0.97) 74%)',
    accentBorder: 'rgba(217, 217, 217, 0.25)',
    description: 'Silky micro-foam vortex colliding with dark roasted black coffee.',
  },
  {
    type: 'cta-cell',
    label: 'Open 360°\nshowcase',
  },
  {
    type: 'product',
    id: 'silver-art-024',
    title: 'Crimson Edge',
    author: 'Craft • Black Roast',
    number: '#024',
    image: '/assets/cups/angle-6.png',
    cutout: '/assets/cups/cutout-6.png',
    angleIndex: 5,
    glow: 'radial-gradient(circle at 50% 50%, rgba(223, 2, 11, 0.5), rgba(5,5,5,0.96) 76%)',
    accentBorder: 'rgba(223, 2, 11, 0.42)',
    description: 'Rear-right profile bathed in bold Daily Brew crimson ambient light.',
  },
  {
    type: 'product',
    id: 'dawns-embrace-084',
    title: 'Bar Atmosphere',
    author: 'Live • Roastery',
    number: '#084',
    image: '/assets/cups/angle-7.png',
    video: '/assets/videos/cafe-mood.mp4',
    cutout: '/assets/cups/cutout-7.png',
    angleIndex: 6,
    glow: 'radial-gradient(circle at 50% 50%, rgba(234, 88, 12, 0.38), rgba(5,5,5,0.96) 76%)',
    accentBorder: 'rgba(234, 88, 12, 0.36)',
    description: 'Early morning espresso bar glow before the city wakes up.',
  },
  {
    type: 'typo-blur',
    text: 'ee',
    colStart: 1,
  },
  {
    type: 'product',
    id: 'caffeine-spark-014',
    title: 'Caffeine Spark',
    author: 'Craft • Black Roast',
    number: '#014',
    image: '/assets/cups/angle-9.png',
    cutout: '/assets/cups/cutout-9.png',
    angleIndex: 8,
    glow: 'radial-gradient(circle at 50% 35%, rgba(56, 189, 248, 0.28), rgba(223, 2, 11, 0.32) 52%, rgba(5,5,5,0.97) 80%)',
    accentBorder: 'rgba(223, 2, 11, 0.38)',
    description: 'Hero front-right angle with balanced matte grain, white collar, and crisp lid contour.',
  },
  {
    type: 'typo-sharp',
    title: 'Rise',
    subtitle: 'Morning energy',
  },
];

export const TESTIMONIALS = [
  {
    quote: '"Daily Brew Classic Cold Brew is my daily ritual now! Zero bitterness and zero added sugar."',
    author: 'Asha R',
    initials: 'AR',
    accent: '#DF020B',
  },
  {
    quote: '"I\'m thrilled to start every morning with Daily Brew. Clean 150 mg caffeine lift every day."',
    author: 'Rohit K',
    initials: 'RK',
    accent: '#F97316',
  },
  {
    quote: '"Daily Brew Roasted Beans have exceeded my expectations. Smooth, bold Arabica every brew!"',
    author: 'Meera S',
    initials: 'MS',
    accent: '#D9D9D9',
  },
  {
    quote: '"Super fast Delhivery dispatch and the 200 ml cold brew bottles fit right in my fridge door."',
    author: 'Kavya J',
    initials: 'KJ',
    accent: '#38BDF8',
  },
];

export const IGNITE_STEPS = [
  {
    code: '[01.]',
    title: 'Select Roast Profile',
    subSteps: [
      {
        num: '1',
        heading: 'Pick Your Intensity:',
        body: 'Choose between Signature Dark Black, Iced Flash-Brew, or Double Espresso Rise.',
      },
      {
        num: '2',
        heading: 'Whole Bean or Ready:',
        body: 'Order chilled ready-to-pour editions or freshly roasted beans sealed at peak aroma.',
      },
      {
        num: '3',
        heading: 'Pure Black Standard:',
        body: 'Every batch is profiled to shine black — zero syrups, zero shortcuts.',
      },
    ],
  },
  {
    code: '[02.]',
    title: 'Add Morning Ice',
    subSteps: [
      {
        num: '1',
        heading: 'Crystal Ice Cubes:',
        body: 'Large slow-melt cubes preserve full roast body without watering down your brew.',
      },
      {
        num: '2',
        heading: 'Thermal Double-Wall:',
        body: 'Our matte-black cup and white collar keep condensation off your hands.',
      },
      {
        num: '3',
        heading: 'Instant Chill Lock:',
        body: 'Hot extraction hits crystal ice to trap volatile aromatics right in the cup.',
      },
    ],
  },
  {
    code: '[03.]',
    title: 'Pour & Ignite',
    subSteps: [
      {
        num: '1',
        heading: 'Choose Your Pour:',
        body: 'Supported formats include Signature Black Cup, Iced Bottle, and Cold Reserve.',
      },
      {
        num: '2',
        heading: 'Snap the Matte Lid:',
        body: 'Click the precision black sip-lid into place for spill-free morning momentum.',
      },
      {
        num: '3',
        heading: 'Sip & Energize:',
        body: 'Once poured, enjoy crisp dark chocolate notes and clean caffeine lift all morning.',
      },
    ],
  },
  {
    code: '[04.]',
    title: 'Explore 360° Craft',
    subSteps: [
      {
        num: '1',
        heading: 'Tactile Matte Finish:',
        body: 'Engineered paper grain gives a sculpted studio grip from every angle.',
      },
      {
        num: '2',
        heading: 'Iconic White Collar:',
        body: 'Reinforced white bottom sleeve frames the black body with unmistakable contrast.',
      },
      {
        num: '3',
        heading: 'Collector Packaging:',
        body: 'Numbered batch seal guarantees roast date freshness down to the hour.',
      },
    ],
  },
  {
    code: '[05.]',
    title: 'Select Your Edition',
    subSteps: [
      {
        num: '1',
        heading: 'Edition 088:',
        body: 'Our flagship morning roast with deep cocoa, toasted almond, and clean finish.',
      },
      {
        num: '2',
        heading: 'Edition 022:',
        body: 'Bright flash-iced reserve tuned for warm mornings and late creative sprints.',
      },
      {
        num: '3',
        heading: 'Monthly Drops:',
        body: 'Limited single-estate micro-lots released on the first Monday of each month.',
      },
    ],
  },
  {
    code: '[06.]',
    title: 'Place Your Order',
    subSteps: [
      {
        num: '1',
        heading: 'Select Quantity:',
        body: 'Grab a single tasting box or lock in a weekly morning subscription.',
      },
      {
        num: '2',
        heading: 'Same-Day Dispatch:',
        body: 'Roasted and packed in small batches so your coffee arrives at peak vibrancy.',
      },
      {
        num: '3',
        heading: 'Zero Waste Lid:',
        body: 'Recyclable matte-black cup and lid designed for clean everyday carry.',
      },
    ],
  },
  {
    code: '[07.]',
    title: 'Verify Freshness',
    subSteps: [
      {
        num: '1',
        heading: 'Batch Stamp:',
        body: 'Every cup and pack carries an individual roast timestamp and origin code.',
      },
      {
        num: '2',
        heading: 'Direct Trade:',
        body: '100% traceable farms audited for sustainable harvest and wash standards.',
      },
      {
        num: '3',
        heading: 'Lab Tested:',
        body: 'Consistent TDS extraction profile verified across every morning run.',
      },
    ],
  },
  {
    code: '[08.]',
    title: 'Carry Anywhere',
    subSteps: [
      {
        num: '1',
        heading: 'Ergonomic Taper:',
        body: 'Fits seamlessly in studio cup holders, bike cages, and morning commutes.',
      },
      {
        num: '2',
        heading: 'Heat & Cold Shield:',
        body: 'Double-wall insulation stays cool to the touch with hot or iced pours.',
      },
      {
        num: '3',
        heading: 'Bold Presence:',
        body: 'Matte black typography stands out effortlessly on every creative desk.',
      },
    ],
  },
  {
    code: '[09.]',
    title: 'Join the Community',
    subSteps: [
      {
        num: '1',
        heading: 'Morning Check-Ins:',
        body: 'Share your daily black coffee ritual with 10,000+ designers and makers.',
      },
      {
        num: '2',
        heading: 'Early Roast Access:',
        body: 'Community members get first access to limited micro-lot drops.',
      },
      {
        num: '3',
        heading: 'Brew Guides:',
        body: 'Get dial-in recipes for pour-over, AeroPress, and flash-iced black coffee.',
      },
    ],
  },
];

export const ALL_ANGLE_CUTOUTS = Array.from({ length: 9 }, (_, i) => `/assets/cups/cutout-${i + 1}.png`);
export const ALL_ANGLE_FULL = Array.from({ length: 9 }, (_, i) => `/assets/cups/angle-${i + 1}.png`);
