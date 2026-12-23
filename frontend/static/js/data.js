/**
 * HomeMaade Temporary Sample Data
 * Used only during frontend development when HOMEMAADE_CONFIG.USE_MOCK_API === true.
 * Replace with live Flask API responses in production.
 */
(function (global) {
  'use strict';

  const IMG = (global.HOMEMAADE_CONFIG && global.HOMEMAADE_CONFIG.STATIC_PREFIX
    ? global.HOMEMAADE_CONFIG.STATIC_PREFIX
    : '../static') + '/images';

  function addDaysIso(offset) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  const CATEGORIES = [
    {
      id: 'cleaning',
      name: 'Home Cleaning',
      shortName: 'Cleaning',
      description: 'Thoughtful routine and deep cleaning for bedrooms, kitchens, bathrooms, and shared living spaces.',
      image: `${IMG}/service-cleaning.jpg`,
      icon: 'bi-stars',
      requiresVerification: false,
      highlights: ['Room cleaning', 'Kitchen cleaning', 'Bathroom cleaning', 'General home cleaning']
    },
    {
      id: 'cooking',
      name: 'Cooking Assistance',
      shortName: 'Cooking',
      description: 'Everyday home-style meal preparation, cooking help, and kitchen prep tailored to your household diet.',
      image: `${IMG}/service-cooking.jpg`,
      icon: 'bi-cup-hot',
      requiresVerification: false,
      highlights: ['Meal preparation', 'Daily cooking assistance', 'Kitchen assistance']
    },
    {
      id: 'childcare',
      name: 'Childcare Assistance',
      shortName: 'Childcare',
      description: 'Attentive non-medical supervision and general childcare support aligned with your family routine.',
      image: `${IMG}/service-childcare.jpg`,
      icon: 'bi-people',
      requiresVerification: true,
      verificationNotice: 'Childcare requests require identity verification, reference review, and pre-visit confirmation. This service is non-medical and is not a substitute for professional medical care or licensed childcare.',
      highlights: ['General childcare requests', 'Supervision assistance', 'Customer-provided requirements']
    },
    {
      id: 'elderly',
      name: 'Elderly Care Assistance',
      shortName: 'Elderly Care',
      description: 'Dignified daily assistance, warm companionship, and light household support for older family members.',
      image: `${IMG}/service-elderly.jpg`,
      icon: 'bi-heart-pulse',
      requiresVerification: true,
      verificationNotice: 'Elderly care requests require enhanced helper verification and a pre-visit briefing. HomeMaade provides non-medical household support only and is not a substitute for professional medical care, nursing, or emergency services.',
      highlights: ['Daily assistance', 'Companionship', 'Basic household support']
    }
  ];

  const SERVICES = [
    /* Home Cleaning */
    {
      id: 'svc-room-cleaning',
      slug: 'room-cleaning',
      category: 'cleaning',
      name: 'Room Cleaning',
      shortDescription: 'Dusting, bed linen straightening, floor sweeping, mopping, and tidy-up for bedrooms and living rooms.',
      description: 'A calm, thorough reset for up to two bedrooms and a living room. Our helper dusts surfaces, clears cobwebs, straightens bed linens, wipes door handles and light switches, and sweeps and mops floors using household-safe products you provide.',
      price: 450,
      unit: 'per hour',
      defaultDuration: 2,
      minDuration: 1,
      maxDuration: 6,
      durationOptions: [1, 2, 3, 4],
      availability: 'Daily, 7:00 AM – 7:00 PM',
      active: true,
      featured: false,
      requiresVerification: false,
      image: `${IMG}/svc-room-cleaning.jpg`,
      included: [
        'Sweeping and wet mopping of all floor areas',
        'Dusting furniture, window sills, fans (reachable), and shelves',
        'Making beds and folding light throw linens',
        'Emptying bedroom and living room waste bins'
      ],
      notIncluded: [
        'Exterior window facade cleaning at height',
        'Deep sofa shampooing or carpet extraction',
        'Moving heavy wardrobes or appliances'
      ],
      prepNote: 'Please keep a mop, broom, clean microfiber cloth, and preferred floor cleaner available.'
    },
    {
      id: 'svc-kitchen-cleaning',
      slug: 'kitchen-cleaning',
      category: 'cleaning',
      name: 'Kitchen Cleaning',
      shortDescription: 'Degreasing countertops, stovetop, sink, backsplash tiles, and exterior cabinet doors.',
      description: 'Focused care for the busiest room in the house. Covers stovetop grates, oil-splashed backsplash tiles, granite or quartz countertops, sink descaling, and wiping down refrigerator and cabinet fronts.',
      price: 650,
      unit: 'per session',
      defaultDuration: 2,
      minDuration: 2,
      maxDuration: 4,
      durationOptions: [2, 3, 4],
      availability: 'Daily, 8:00 AM – 6:30 PM',
      active: true,
      featured: false,
      requiresVerification: false,
      image: `${IMG}/service-cleaning.jpg`,
      included: [
        'Countertop, sink, faucet, and backsplash degreasing',
        'Stovetop burner and hob surface wiping',
        'Exterior wiping of chimney hood, fridge, and microwave',
        'Cabinet exterior wipe-down and floor mopping'
      ],
      notIncluded: [
        'Motor dismantling inside electric chimneys',
        'Pest control chemical treatment'
      ],
      prepNote: 'Kindly clear fragile cookware from the hob area before the helper arrives.'
    },
    {
      id: 'svc-bathroom-cleaning',
      slug: 'bathroom-cleaning',
      category: 'cleaning',
      name: 'Bathroom Cleaning',
      shortDescription: 'Scrubbing tiles, fittings, mirrors, basins, and commodes for fresh, hygienic bathrooms.',
      description: 'Detailed scrubbing and rinsing for one to two residential bathrooms. Includes floor and wall tile cleaning, mirror polishing, chrome tap descaling, washbasin sanitizing, and commode cleaning.',
      price: 550,
      unit: 'per session',
      defaultDuration: 2,
      minDuration: 1.5,
      maxDuration: 4,
      durationOptions: [1.5, 2, 3],
      availability: 'Daily, 8:00 AM – 6:00 PM',
      active: true,
      featured: false,
      requiresVerification: false,
      image: `${IMG}/svc-bathroom-cleaning.jpg`,
      included: [
        'Floor and lower wall tile scrubbing',
        'Commode, washbasin, and drain cleaning',
        'Mirror wiping and tap hard-water stain treatment',
        'Final rinse and dry wipe of wet fixtures'
      ],
      notIncluded: [
        'Acid-based stain removal on natural marble',
        'Plumbing repairs or tile regrouting'
      ],
      prepNote: 'Let us know in instructions if any bathroom has natural stone flooring so gentle cleaners are used.'
    },
    {
      id: 'svc-general-cleaning',
      slug: 'general-home-cleaning',
      category: 'cleaning',
      name: 'General Home Cleaning',
      shortDescription: 'Whole-home upkeep combining rooms, living areas, kitchen surfaces, and bathrooms in one visit.',
      description: 'Ideal for weekly upkeep or preparing your home before family visits. Combines bedroom tidying, living room dusting, basic kitchen counter wipe-down, bathroom freshening, and full-floor sweeping and mopping.',
      price: 1200,
      unit: 'per session',
      defaultDuration: 3,
      minDuration: 3,
      maxDuration: 6,
      durationOptions: [3, 4, 5, 6],
      availability: 'Daily, 7:30 AM – 6:00 PM',
      active: true,
      featured: true,
      requiresVerification: false,
      image: `${IMG}/svc-general-cleaning.jpg`,
      included: [
        'Dusting and floor care across living room, dining, and bedrooms',
        'Kitchen countertop, sink, and hob wipe-down',
        'Routine cleaning of up to 2 bathrooms',
        'Waste bin emptying and surface straightening'
      ],
      notIncluded: [
        'Post-renovation paint or cement scraping',
        'High ladder chandelier cleaning'
      ],
      prepNote: 'For homes larger than 3 BHK, we recommend selecting 4 hours or longer.'
    },

    /* Cooking Assistance */
    {
      id: 'svc-meal-prep',
      slug: 'meal-preparation',
      category: 'cooking',
      name: 'Meal Preparation',
      shortDescription: 'Washing, chopping vegetables, kneading dough, grinding batters, and prepping meals ahead.',
      description: 'Save weekday cooking time with organized ingredient preparation. Helpers wash and chop vegetables, soak grains, prepare fresh chutneys or spice pastes, portion tiffin boxes, and label containers for your refrigerator.',
      price: 600,
      unit: 'per session',
      defaultDuration: 2,
      minDuration: 2,
      maxDuration: 4,
      durationOptions: [2, 3, 4],
      availability: 'Daily, 7:00 AM – 7:00 PM',
      active: true,
      featured: false,
      requiresVerification: false,
      image: `${IMG}/service-cooking.jpg`,
      included: [
        'Vegetable washing, peeling, and chopping to preference',
        'Dough kneading, lentil soaking, and spice prep',
        'Portioning prepped items into household containers',
        'Countertop wipe-down after prep'
      ],
      notIncluded: [
        'Grocery purchasing unless separately arranged',
        'Commercial event catering'
      ],
      prepNote: 'Share spice, oil, or dietary preferences in special instructions so prep matches your kitchen routine.'
    },
    {
      id: 'svc-daily-cooking',
      slug: 'daily-cooking-assistance',
      category: 'cooking',
      name: 'Daily Cooking Assistance',
      shortDescription: 'Fresh home-style breakfast, lunch, or dinner cooked in your own kitchen with your ingredients.',
      description: 'Wholesome daily meals cooked to your family palate. Suitable for vegetarian or non-vegetarian households across South Indian, North Indian, and simple continental staples.',
      price: 500,
      unit: 'per session',
      defaultDuration: 2,
      minDuration: 2,
      maxDuration: 4,
      durationOptions: [2, 3, 4],
      availability: 'Daily, 6:30 AM – 8:30 PM',
      active: true,
      featured: true,
      requiresVerification: false,
      image: `${IMG}/svc-daily-cooking.jpg`,
      included: [
        'Cooking 1 full meal (e.g., sabzi, dal, rice, rotis) for up to 4 members',
        'Adjusting salt, spice, and oil levels per household instruction',
        'Safe food covering and stove wipe-down after cooking',
        'Basic serving dish setup on counter'
      ],
      notIncluded: [
        'Groceries and cooking ingredients',
        'Deep utensil scrubbing beyond prep bowls used for cooking'
      ],
      prepNote: 'Mention household member count, allergies, and preferred meal menu when booking.'
    },
    {
      id: 'svc-kitchen-assist',
      slug: 'kitchen-assistance',
      category: 'cooking',
      name: 'Kitchen Assistance',
      shortDescription: 'Hands-on support alongside you during busy dinners, meal hosting, or pantry sorting.',
      description: 'An extra calm pair of hands in the kitchen. Useful when hosting family gatherings, cooking batch meals, rinsing and drying cookware, putting away clean vessels, and keeping work surfaces orderly.',
      price: 380,
      unit: 'per session',
      defaultDuration: 2,
      minDuration: 1.5,
      maxDuration: 5,
      durationOptions: [1.5, 2, 3, 4],
      availability: 'Daily, 8:00 AM – 8:30 PM',
      active: true,
      featured: false,
      requiresVerification: false,
      image: `${IMG}/svc-kitchen-assist.jpg`,
      included: [
        'Assisting primary cook with chopping, stirring, and plating',
        'Clearing and wiping prep counters during cooking',
        'Putting away dry utensils and organizing pantry shelves',
        'Light dish rinsing during and after preparation'
      ],
      notIncluded: [
        'Full deep chimney cleaning',
        'Waitstaff service for large outdoor events'
      ],
      prepNote: 'Tell us if you need help primarily before, during, or after meal service.'
    },

    /* Childcare Assistance */
    {
      id: 'svc-general-childcare',
      slug: 'general-childcare-requests',
      category: 'childcare',
      name: 'General Childcare Requests',
      shortDescription: 'In-home non-medical support for reading, quiet play, meal assistance, and tidy routines.',
      description: 'Verified helpers assist parents at home with day-to-day childcare routines such as engaging play, assisting with pre-prepared snacks, story time, and keeping play spaces safe and tidy while following parent instructions.',
      price: 450,
      unit: 'per hour',
      defaultDuration: 3,
      minDuration: 2,
      maxDuration: 8,
      durationOptions: [2, 3, 4, 6],
      availability: 'Daily, 7:30 AM – 8:00 PM (by verification)',
      active: true,
      featured: true,
      requiresVerification: true,
      image: `${IMG}/service-childcare.jpg`,
      included: [
        'Engaging age-appropriate indoor play and reading',
        'Serving snacks or meals prepared by parents',
        'Tidying toys and keeping play areas clear',
        'Following family-specified rest and screen-time guidelines'
      ],
      notIncluded: [
        'Administering prescription medication or medical monitoring',
        'Overnight sole care without prior written review',
        'Transporting children in private vehicles'
      ],
      prepNote: 'A brief phone confirmation and parent-provided routine sheet are required before your first visit.'
    },
    {
      id: 'svc-child-supervision',
      slug: 'supervision-assistance',
      category: 'childcare',
      name: 'Supervision Assistance',
      shortDescription: 'Attentive home supervision while parents work from home, attend calls, or handle errands.',
      description: 'Dedicated watchful presence for school-age or younger children in your home environment. Supports homework sitting, calm activities, snack breaks, and ensuring parents stay updated with timely check-ins.',
      price: 400,
      unit: 'per hour',
      defaultDuration: 3,
      minDuration: 2,
      maxDuration: 6,
      durationOptions: [2, 3, 4, 6],
      availability: 'Mon – Sat, 8:00 AM – 7:30 PM',
      active: true,
      featured: false,
      requiresVerification: true,
      image: `${IMG}/svc-child-supervision.jpg`,
      included: [
        'Continuous indoor supervision during the booked window',
        'Keeping children settled with quiet study or drawing',
        'Routine updates to parents by phone or message',
        'Emergency contact adherence as listed by the family'
      ],
      notIncluded: [
        'Formal academic tutoring or therapy services',
        'Medical care or emergency clinical intervention'
      ],
      prepNote: 'Emergency contact numbers and house safety guidelines should be shared in advance.'
    },
    {
      id: 'svc-child-custom',
      slug: 'custom-childcare-requirements',
      category: 'childcare',
      name: 'Customer-Provided Requirements',
      shortDescription: 'Tailored non-medical childcare assistance matched to your specific family schedule and notes.',
      description: 'Share your household schedule, preferred caregiver language, sibling routines, dietary reminders, and activity preferences. Our team verifies availability and confirms every detail before assigning a helper.',
      price: 520,
      unit: 'per hour',
      defaultDuration: 3,
      minDuration: 2,
      maxDuration: 8,
      durationOptions: [2, 3, 4, 6, 8],
      availability: 'Scheduled with 24-hour verification',
      active: true,
      featured: false,
      requiresVerification: true,
      image: `${IMG}/svc-child-custom.jpg`,
      included: [
        'Pre-booking review of parent-written routine checklist',
        'Preference matching for language and prior experience',
        'Coordinated handover notes at the end of the session',
        'Dedicated support contact from the HomeMaade desk'
      ],
      notIncluded: [
        'Clinical pediatric care or special-needs nursing',
        'Legal guardianship or unapproved outdoor travel'
      ],
      prepNote: 'Because custom requests require helper matching, bookings remain Pending until verified by phone.'
    },

    /* Elderly Care Assistance */
    {
      id: 'svc-elderly-daily',
      slug: 'elderly-daily-assistance',
      category: 'elderly',
      name: 'Daily Assistance',
      shortDescription: 'Non-medical support with meals, tea service, light room upkeep, and calm daily routines.',
      description: 'Thoughtful everyday assistance designed to keep older family members comfortable and independent at home. Covers serving warm meals, reminding about household hydration and meal schedules, light laundry folding, and room tidying.',
      price: 500,
      unit: 'per hour',
      defaultDuration: 3,
      minDuration: 2,
      maxDuration: 8,
      durationOptions: [2, 3, 4, 6, 8],
      availability: 'Daily, 7:00 AM – 8:00 PM (by verification)',
      active: true,
      featured: true,
      requiresVerification: true,
      image: `${IMG}/service-elderly.jpg`,
      included: [
        'Preparing and serving warm tea, water, and light meals',
        'Maintaining a neat, obstacle-free living space',
        'Light help with organizing daily essentials and laundry',
        'Courteous check-in update to family contact'
      ],
      notIncluded: [
        'Clinical nursing, injections, wound care, or physiotherapy',
        'Prescribing or altering medication doses',
        'Heavy patient lifting requiring trained medical staff'
      ],
      prepNote: 'Please share mobility notes and an immediate family emergency contact when requesting this service.'
    },
    {
      id: 'svc-elderly-companion',
      slug: 'elderly-companionship',
      category: 'elderly',
      name: 'Companionship',
      shortDescription: 'Warm conversation, reading aloud, light indoor games, and gentle accompanied walks.',
      description: 'Reliable social presence for parents and grandparents who spend daytime hours at home. Helpers share unhurried conversation, read newspapers or books, assist with phone calls to relatives, and accompany short walks on flat premises.',
      price: 400,
      unit: 'per hour',
      defaultDuration: 2,
      minDuration: 2,
      maxDuration: 6,
      durationOptions: [2, 3, 4, 6],
      availability: 'Daily, 8:00 AM – 7:00 PM',
      active: true,
      featured: false,
      requiresVerification: true,
      image: `${IMG}/svc-elderly-companion.jpg`,
      included: [
        'Friendly conversation and attentive listening',
        'Reading books, news, or religious texts aloud',
        'Short accompanied walks inside society premises',
        'Assisting with video calls to family members'
      ],
      notIncluded: [
        'Psychological therapy or dementia clinical care',
        'Medical escort or ambulance replacement'
      ],
      prepNote: 'Mention preferred spoken languages and interests in special instructions for better matching.'
    },
    {
      id: 'svc-elderly-support',
      slug: 'basic-household-support',
      category: 'elderly',
      name: 'Basic Household Support',
      shortDescription: 'Light dusting, bed-making, linen changing, grocery unpacking, and kitchen straightening.',
      description: 'Practical, low-disruption household help focused on keeping an older adult’s home orderly, calm, and safe to move around. Avoids strong chemical odors and noisy equipment schedules.',
      price: 420,
      unit: 'per hour',
      defaultDuration: 2,
      minDuration: 2,
      maxDuration: 5,
      durationOptions: [2, 3, 4],
      availability: 'Daily, 8:00 AM – 6:30 PM',
      active: true,
      featured: false,
      requiresVerification: true,
      image: `${IMG}/svc-elderly-support.jpg`,
      included: [
        'Changing bed sheets and organizing clean clothing',
        'Light sweeping, wiping walkways, and clearing clutter',
        'Unpacking delivered groceries into accessible shelves',
        'Checking that everyday items remain within easy reach'
      ],
      notIncluded: [
        'Electrical or plumbing maintenance work',
        'Professional medical equipment operation'
      ],
      prepNote: 'Let us know any fragrance sensitivities or quiet-hour preferences before arrival.'
    }
  ];

  const DEFAULT_CUSTOMERS = [
    {
      id: 'cust-101',
      name: 'Divya Krishnan',
      email: 'divya.krishnan@example.com',
      phone: '+91 98450 22148',
      joinedDate: '2026-08-14',
      city: 'Chennai',
      status: 'active',
      notes: 'Prefers morning slots between 8:00 AM and 11:00 AM.'
    },
    {
      id: 'cust-102',
      name: 'Aravind Subramanian',
      email: 'aravind.s@example.com',
      phone: '+91 98201 55412',
      joinedDate: '2026-09-03',
      city: 'Coimbatore',
      status: 'active',
      notes: 'Books weekly kitchen and general cleaning.'
    },
    {
      id: 'cust-103',
      name: 'Meenakshi Sundaram',
      email: 'meenakshi.s@example.com',
      phone: '+91 99400 71823',
      joinedDate: '2026-09-22',
      city: 'Chennai',
      status: 'active',
      notes: 'Elderly care companionship for mother (prefers morning visits between 9 AM and 12 PM).'
    },
    {
      id: 'cust-104',
      name: 'Senthil Nathan',
      email: 'senthil.n@example.com',
      phone: '+91 97654 88320',
      joinedDate: '2026-10-10',
      city: 'Madurai',
      status: 'active',
      notes: 'Two school-age children; after-school supervision requests.'
    },
    {
      id: 'cust-105',
      name: 'Janani Murugan',
      email: 'janani.m@example.com',
      phone: '+91 98111 30495',
      joinedDate: '2026-11-02',
      city: 'Salem',
      status: 'active',
      notes: 'Low-spice vegetarian daily cooking.'
    }
  ];

  const DEFAULT_ADDRESSES = [
    {
      id: 'addr-1',
      label: 'Home',
      recipient: 'Divya Krishnan',
      phone: '+91 98450 22148',
      line1: 'Flat 302, Banyan Court, 2nd Avenue',
      line2: 'Adyar',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pincode: '600020',
      landmark: 'Near Gandhi Nagar 1st Main Road',
      isDefault: true
    },
    {
      id: 'addr-2',
      label: 'Parents Home',
      recipient: 'Saraswathi Krishnan',
      phone: '+91 98450 61904',
      line1: 'House 18, 4th Cross Street',
      line2: 'Thiruvanmiyur',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pincode: '600041',
      landmark: 'Near Marundeeswarar Temple East Gate',
      isDefault: false
    }
  ];

  const DEFAULT_BOOKINGS = [
    {
      id: 'HM-2026-1048',
      customerId: 'cust-101',
      customerName: 'Divya Krishnan',
      phone: '+91 98450 22148',
      serviceId: 'svc-daily-cooking',
      serviceName: 'Daily Cooking Assistance',
      category: 'cooking',
      date: addDaysIso(1),
      time: '08:00',
      duration: 2,
      address: 'Flat 302, Banyan Court, 2nd Avenue, Adyar, Chennai 600020',
      instructions: 'Vegetarian breakfast and lunch for three adults. Mild spice, minimal oil.',
      careAcknowledgement: false,
      requiresVerification: false,
      status: 'confirmed',
      assignedHelper: 'Selvi Rajendran',
      unitPrice: 500,
      estimatedTotal: 500,
      createdAt: addDaysIso(-2) + 'T09:15:00',
      history: [
        { status: 'pending', timestamp: addDaysIso(-2) + 'T09:15:00', note: 'Booking request submitted by customer.' },
        { status: 'confirmed', timestamp: addDaysIso(-2) + 'T11:40:00', note: 'Confirmed. Helper Selvi Rajendran assigned.' }
      ]
    },
    {
      id: 'HM-2026-1047',
      customerId: 'cust-101',
      customerName: 'Divya Krishnan',
      phone: '+91 98450 22148',
      serviceId: 'svc-elderly-companion',
      serviceName: 'Companionship',
      category: 'elderly',
      date: addDaysIso(3),
      time: '10:30',
      duration: 3,
      address: 'No. 18, 4th Cross Street, Thiruvanmiyur, Chennai 600041',
      instructions: 'Companionship for my mother (76). Prefers gentle conversation in Tamil or English and morning tea.',
      careAcknowledgement: true,
      requiresVerification: true,
      status: 'pending',
      assignedHelper: 'Verification in progress',
      unitPrice: 400,
      estimatedTotal: 1200,
      createdAt: addDaysIso(-1) + 'T16:20:00',
      history: [
        { status: 'pending', timestamp: addDaysIso(-1) + 'T16:20:00', note: 'Request received. Awaiting verification call before confirmation.' }
      ]
    },
    {
      id: 'HM-2026-1045',
      customerId: 'cust-102',
      customerName: 'Aravind Subramanian',
      phone: '+91 98201 55412',
      serviceId: 'svc-kitchen-cleaning',
      serviceName: 'Kitchen Cleaning',
      category: 'cleaning',
      date: addDaysIso(0),
      time: '11:00',
      duration: 2,
      address: '404, Silver Oak Residency, D.B. Road, R.S. Puram, Coimbatore 641002',
      instructions: 'Focus on hob grease and tile backsplash near sink.',
      careAcknowledgement: false,
      requiresVerification: false,
      status: 'in_progress',
      assignedHelper: 'Lakshmi Venkatesh',
      unitPrice: 650,
      estimatedTotal: 650,
      createdAt: addDaysIso(-3) + 'T14:00:00',
      history: [
        { status: 'pending', timestamp: addDaysIso(-3) + 'T14:00:00', note: 'Booking request submitted.' },
        { status: 'confirmed', timestamp: addDaysIso(-2) + 'T10:15:00', note: 'Helper Lakshmi Venkatesh confirmed.' },
        { status: 'in_progress', timestamp: addDaysIso(0) + 'T11:02:00', note: 'Helper checked in at address.' }
      ]
    },
    {
      id: 'HM-2026-1043',
      customerId: 'cust-101',
      customerName: 'Divya Krishnan',
      phone: '+91 98450 22148',
      serviceId: 'svc-general-cleaning',
      serviceName: 'General Home Cleaning',
      category: 'cleaning',
      date: addDaysIso(-5),
      time: '09:00',
      duration: 3,
      address: 'Flat 302, Banyan Court, 2nd Avenue, Adyar, Chennai 600020',
      instructions: 'Use mild wood cleaner in the living area. Guest bedroom needs fresh bedsheet tucked in.',
      careAcknowledgement: false,
      requiresVerification: false,
      status: 'completed',
      assignedHelper: 'Padma Saravanan',
      unitPrice: 1200,
      estimatedTotal: 1200,
      createdAt: addDaysIso(-8) + 'T12:10:00',
      history: [
        { status: 'pending', timestamp: addDaysIso(-8) + 'T12:10:00', note: 'Booking request submitted.' },
        { status: 'confirmed', timestamp: addDaysIso(-7) + 'T09:30:00', note: 'Confirmed with helper Padma Saravanan.' },
        { status: 'in_progress', timestamp: addDaysIso(-5) + 'T09:04:00', note: 'Service started.' },
        { status: 'completed', timestamp: addDaysIso(-5) + 'T12:08:00', note: 'Service completed and marked done.' }
      ]
    },
    {
      id: 'HM-2026-1041',
      customerId: 'cust-104',
      customerName: 'Senthil Nathan',
      phone: '+91 97654 88320',
      serviceId: 'svc-child-supervision',
      serviceName: 'Supervision Assistance',
      category: 'childcare',
      date: addDaysIso(2),
      time: '15:30',
      duration: 3,
      address: 'B-12, Palm Meadows Enclave, Anna Nagar, Madurai 625020',
      instructions: 'Two children aged 6 and 9. Homework reading until 5 PM, snacks already kept in kitchen.',
      careAcknowledgement: true,
      requiresVerification: true,
      status: 'pending',
      assignedHelper: 'Verification in progress',
      unitPrice: 400,
      estimatedTotal: 1200,
      createdAt: addDaysIso(-1) + 'T11:05:00',
      history: [
        { status: 'pending', timestamp: addDaysIso(-1) + 'T11:05:00', note: 'Childcare verification checklist sent to family.' }
      ]
    },
    {
      id: 'HM-2026-1039',
      customerId: 'cust-101',
      customerName: 'Divya Krishnan',
      phone: '+91 98450 22148',
      serviceId: 'svc-bathroom-cleaning',
      serviceName: 'Bathroom Cleaning',
      category: 'cleaning',
      date: addDaysIso(-12),
      time: '10:00',
      duration: 2,
      address: 'Flat 302, Banyan Court, 2nd Avenue, Adyar, Chennai 600020',
      instructions: 'Gentle cleaner only on master bath limestone tiles.',
      careAcknowledgement: false,
      requiresVerification: false,
      status: 'completed',
      assignedHelper: 'Padma Saravanan',
      unitPrice: 550,
      estimatedTotal: 550,
      createdAt: addDaysIso(-15) + 'T18:22:00',
      history: [
        { status: 'pending', timestamp: addDaysIso(-15) + 'T18:22:00', note: 'Booking request submitted.' },
        { status: 'confirmed', timestamp: addDaysIso(-14) + 'T09:00:00', note: 'Confirmed with Padma Saravanan.' },
        { status: 'completed', timestamp: addDaysIso(-12) + 'T12:00:00', note: 'Completed successfully.' }
      ]
    },
    {
      id: 'HM-2026-1037',
      customerId: 'cust-103',
      customerName: 'Meenakshi Sundaram',
      phone: '+91 99400 71823',
      serviceId: 'svc-elderly-daily',
      serviceName: 'Daily Assistance',
      category: 'elderly',
      date: addDaysIso(1),
      time: '09:30',
      duration: 4,
      address: '21, Luz Church Road, Mylapore, Chennai 600004',
      instructions: 'Non-medical meal serving and light room tidying. Prefers Tamil speaker.',
      careAcknowledgement: true,
      requiresVerification: true,
      status: 'confirmed',
      assignedHelper: 'Revathi Natarajan',
      unitPrice: 500,
      estimatedTotal: 2000,
      createdAt: addDaysIso(-4) + 'T15:10:00',
      history: [
        { status: 'pending', timestamp: addDaysIso(-4) + 'T15:10:00', note: 'Request logged for elderly care review.' },
        { status: 'confirmed', timestamp: addDaysIso(-3) + 'T13:20:00', note: 'Verification complete. Revathi assigned.' }
      ]
    },
    {
      id: 'HM-2026-1034',
      customerId: 'cust-101',
      customerName: 'Divya Krishnan',
      phone: '+91 98450 22148',
      serviceId: 'svc-meal-prep',
      serviceName: 'Meal Preparation',
      category: 'cooking',
      date: addDaysIso(-18),
      time: '16:00',
      duration: 2,
      address: 'Flat 302, Banyan Court, 2nd Avenue, Adyar, Chennai 600020',
      instructions: 'Chopping vegetables for the week and kneading chapati dough.',
      careAcknowledgement: false,
      requiresVerification: false,
      status: 'cancelled',
      assignedHelper: 'Not assigned',
      unitPrice: 600,
      estimatedTotal: 600,
      createdAt: addDaysIso(-21) + 'T10:45:00',
      history: [
        { status: 'pending', timestamp: addDaysIso(-21) + 'T10:45:00', note: 'Booking request submitted.' },
        { status: 'cancelled', timestamp: addDaysIso(-20) + 'T08:30:00', note: 'Cancelled by customer — travel schedule changed.' }
      ]
    },
    {
      id: 'HM-2026-1032',
      customerId: 'cust-105',
      customerName: 'Janani Murugan',
      phone: '+91 98111 30495',
      serviceId: 'svc-room-cleaning',
      serviceName: 'Room Cleaning',
      category: 'cleaning',
      date: addDaysIso(-2),
      time: '14:00',
      duration: 2,
      address: '702, Jasmine Court, Fairlands, Salem 636016',
      instructions: 'Two bedrooms and study desk dusting.',
      careAcknowledgement: false,
      requiresVerification: false,
      status: 'completed',
      assignedHelper: 'Kalaivani Muthu',
      unitPrice: 450,
      estimatedTotal: 900,
      createdAt: addDaysIso(-6) + 'T13:05:00',
      history: [
        { status: 'pending', timestamp: addDaysIso(-6) + 'T13:05:00', note: 'Booking request submitted.' },
        { status: 'confirmed', timestamp: addDaysIso(-5) + 'T11:00:00', note: 'Confirmed with Kalaivani Muthu.' },
        { status: 'completed', timestamp: addDaysIso(-2) + 'T16:04:00', note: 'Service completed.' }
      ]
    }
  ];

  const DEFAULT_PROFILE = {
    id: 'cust-101',
    name: 'Divya Krishnan',
    email: 'divya.krishnan@example.com',
    phone: '+91 98450 22148',
    emergencyContactName: 'Karthik Krishnan',
    emergencyContactPhone: '+91 98450 33019',
    householdSize: '3 adults',
    preferredLanguage: 'English',
    communicationPreference: 'Phone & SMS updates',
    defaultInstructions: 'Please ring the main bell once. Shoe rack is outside the entrance door.',
    joinedDate: '2026-08-14',
    role: 'customer'
  };

  global.HOMEMAADE_MOCK_DATA = {
    version: 2,
    categories: CATEGORIES,
    services: SERVICES,
    customers: DEFAULT_CUSTOMERS,
    addresses: DEFAULT_ADDRESSES,
    bookings: DEFAULT_BOOKINGS,
    profile: DEFAULT_PROFILE,
    bookingSequence: 1049
  };
})(window);
