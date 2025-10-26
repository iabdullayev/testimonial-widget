export const config = {
  app: {
    name: 'TestimonialWidget',
    description: 'Collect and display testimonials with ease',
    version: '0.1.0',
    url: process.env.APP_BASE_URL || 'http://localhost:3000',
  },
  api: {
    version: 'v1',
    baseUrl: '/api',
  },
  clerk: {
    publishableKey: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
  },
  stripe: {
    publicKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
    priceIds: {
      starter: process.env.STRIPE_PRICE_ID_STARTER,
      pro: process.env.STRIPE_PRICE_ID_PRO,
    },
  },
  aws: {
    region: process.env.S3_REGION || 'us-east-1',
    bucket: process.env.S3_BUCKET,
  },
  limits: {
    free: {
      testimonials: 10,
      projects: 1,
      widgets: 2,
    },
    starter: {
      testimonials: 100,
      projects: 3,
      widgets: 10,
    },
    pro: {
      testimonials: 1000,
      projects: 10,
      widgets: 50,
    },
  },
  widgetTypes: [
    { id: 'COLLECT', name: 'Collection Form' },
    { id: 'DISPLAY', name: 'Display Widget' },
  ],
  widgetVariants: {
    COLLECT: [{ id: 'FORM', name: 'Standard Form' }],
    DISPLAY: [
      { id: 'CAROUSEL', name: 'Carousel' },
      { id: 'GRID', name: 'Grid Layout' },
      { id: 'BADGE', name: 'Rating Badge' },
    ],
  },
  testimonialSources: [
    { id: 'MANUAL', name: 'Manual Entry' },
    { id: 'WIDGET', name: 'Widget Submission' },
    { id: 'GOOGLE', name: 'Google Reviews' },
    { id: 'FACEBOOK', name: 'Facebook Reviews' },
    { id: 'TRUSTPILOT', name: 'Trustpilot' },
  ],
  testimonialStatus: [
    { id: 'PENDING', name: 'Pending Review' },
    { id: 'APPROVED', name: 'Approved' },
    { id: 'REJECTED', name: 'Rejected' },
  ],
  eventTypes: [
    { id: 'FORM_VIEW', name: 'Form View' },
    { id: 'FORM_SUBMIT', name: 'Form Submit' },
    { id: 'WIDGET_VIEW', name: 'Widget View' },
    { id: 'WIDGET_CLICK', name: 'Widget Click' },
    { id: 'VIDEO_PLAY', name: 'Video Play' },
  ],
  validation: {
    testimonial: {
      minLength: 10,
      maxLength: 1000,
    },
    author: {
      minLength: 2,
      maxLength: 100,
    },
    company: {
      maxLength: 100,
    },
  },
} as const;