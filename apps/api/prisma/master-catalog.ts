export type MasterSubcategory = {
  name: string;
  slug: string;
  services: string[];
};

export type MasterCategory = {
  code: string;
  name: string;
  slug: string;
  bookingModel: string;
  subcategories: MasterSubcategory[];
};

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const RAW_CATALOG: Array<{
  code: string;
  name: string;
  bookingModel: string;
  subs: Array<{ name: string; services: string[] }>;
}> = [
  {
    code: '01',
    name: 'Home Repair & Maintenance',
    bookingModel: 'Fixed price / inspection',
    subs: [
      {
        name: 'Electrical',
        services: ['Switch replacement', 'Ceiling fan installation', 'Light fixture fitting', 'Electrical fault diagnosis'],
      },
      {
        name: 'Plumbing',
        services: ['Tap replacement', 'Drain unclogging', 'Pipe leak repair', 'Toilet fitting'],
      },
      {
        name: 'Carpentry & Handyman',
        services: ['Door hinge repair', 'Curtain rod fitting', 'Cabinet adjustment', 'Wall shelf installation'],
      },
    ],
  },
  {
    code: '02',
    name: 'Appliance Repair & Servicing',
    bookingModel: 'Inspection / fixed price',
    subs: [
      {
        name: 'Cooling & Climate',
        services: ['AC servicing', 'AC installation', 'Refrigerator repair', 'Air cooler repair'],
      },
      {
        name: 'Kitchen Appliances',
        services: ['Microwave repair', 'Chimney servicing', 'Dishwasher repair', 'Mixer grinder repair'],
      },
      {
        name: 'Home Appliances',
        services: ['Washing machine repair', 'Water purifier servicing', 'Geyser repair', 'Vacuum cleaner repair'],
      },
    ],
  },
  {
    code: '03',
    name: 'Cleaning & Hygiene',
    bookingModel: 'Fixed price / recurring',
    subs: [
      {
        name: 'Residential Cleaning',
        services: ['Full home cleaning', 'Bathroom cleaning', 'Kitchen deep cleaning', 'Move-in cleaning'],
      },
      {
        name: 'Specialized Cleaning',
        services: ['Sofa cleaning', 'Carpet cleaning', 'Mattress cleaning', 'Water tank cleaning'],
      },
      {
        name: 'Commercial Cleaning',
        services: ['Office deep cleaning', 'Glass facade cleaning', 'Floor polishing', 'Commercial washroom cleaning'],
      },
    ],
  },
  {
    code: '04',
    name: 'Pest Control',
    bookingModel: 'Inspection / fixed price / recurring',
    subs: [
      {
        name: 'Insect Control',
        services: ['Cockroach treatment', 'Ant control', 'Bed bug treatment', 'Mosquito control'],
      },
      {
        name: 'Wood & Rodent Protection',
        services: ['Termite inspection', 'Anti-termite treatment', 'Rodent exclusion', 'Wood borer treatment'],
      },
      {
        name: 'Commercial Pest Programs',
        services: ['Restaurant pest inspection', 'Warehouse pest monitoring', 'Scheduled pest service', 'Pre-construction termite protection'],
      },
    ],
  },
  {
    code: '05',
    name: 'Construction & Renovation',
    bookingModel: 'Quotation / project',
    subs: [
      {
        name: 'Civil Work',
        services: ['Masonry work', 'Partition construction', 'Concrete repair', 'Structural assessment'],
      },
      {
        name: 'Finishes & Protection',
        services: ['Wall painting', 'Waterproofing', 'Tile installation', 'Ceiling installation'],
      },
      {
        name: 'Building Projects',
        services: ['Home remodeling', 'Bathroom renovation', 'Site supervision', 'Building refurbishment'],
      },
    ],
  },
  {
    code: '06',
    name: 'Interior Design & Furniture',
    bookingModel: 'Quotation / project',
    subs: [
      {
        name: 'Interior Planning',
        services: ['Space planning', 'Interior consultation', '3D interior visualization', 'Lighting design'],
      },
      {
        name: 'Custom Interiors',
        services: ['Modular kitchen design', 'Wardrobe fabrication', 'Custom furniture making', 'Office interior fit-out'],
      },
      {
        name: 'Furniture Care',
        services: ['Sofa upholstery', 'Furniture polishing', 'Furniture assembly', 'Wooden furniture restoration'],
      },
    ],
  },
  {
    code: '07',
    name: 'Gardening & Landscaping',
    bookingModel: 'Fixed price / recurring / project',
    subs: [
      {
        name: 'Garden Care',
        services: ['Lawn mowing', 'Hedge trimming', 'Garden maintenance', 'Plant pruning'],
      },
      {
        name: 'Landscape Design',
        services: ['Terrace garden setup', 'Landscape planning', 'Vertical garden installation', 'Garden irrigation installation'],
      },
      {
        name: 'Plant Services',
        services: ['Plant repotting', 'Indoor plant maintenance', 'Soil improvement', 'Tree care assessment'],
      },
    ],
  },
  {
    code: '08',
    name: 'Utilities & Energy Services',
    bookingModel: 'Inspection / quotation',
    subs: [
      {
        name: 'Solar & Power',
        services: ['Rooftop solar installation', 'Solar panel cleaning', 'Inverter installation', 'UPS maintenance'],
      },
      {
        name: 'Water Systems',
        services: ['Water pump installation', 'Borewell servicing', 'Rainwater harvesting setup', 'Water softener installation'],
      },
      {
        name: 'Energy & Utility Support',
        services: ['Home energy audit', 'EV charger installation', 'Generator servicing', 'Utility meter consultation'],
      },
    ],
  },
  {
    code: '09',
    name: 'Beauty & Personal Grooming',
    bookingModel: 'Appointment / fixed price',
    subs: [
      {
        name: 'Hair & Grooming',
        services: ['Haircut', 'Hair coloring', 'Beard grooming', 'Hair styling'],
      },
      {
        name: 'Skin & Nail Care',
        services: ['Facial', 'Manicure', 'Pedicure', 'Waxing'],
      },
      {
        name: 'Makeup & Styling',
        services: ['Party makeup', 'Bridal makeup', 'Saree draping', 'Personal styling'],
      },
    ],
  },
  {
    code: '10',
    name: 'Fitness & Sports',
    bookingModel: 'Appointment / membership',
    subs: [
      {
        name: 'Fitness Training',
        services: ['Personal training', 'Group fitness class', 'Strength training', 'Functional training'],
      },
      {
        name: 'Mind-Body Activity',
        services: ['Yoga class', 'Pilates class', 'Meditation class', 'Mobility coaching'],
      },
      {
        name: 'Sports Coaching',
        services: ['Cricket coaching', 'Football coaching', 'Swimming instruction', 'Badminton coaching'],
      },
    ],
  },
  {
    code: '11',
    name: 'Healthcare & Clinical Support',
    bookingModel: 'Appointment / verified referral',
    subs: [
      {
        name: 'Clinical Appointments',
        services: ['General physician appointment', 'Dental appointment', 'Eye care appointment', 'Specialist appointment'],
      },
      {
        name: 'Home Health & Diagnostics',
        services: ['Home nursing', 'Physiotherapy session', 'Sample collection booking', 'Diagnostic imaging booking'],
      },
      {
        name: 'Rehabilitation Support',
        services: ['Occupational therapy appointment', 'Speech therapy appointment', 'Post-discharge care coordination', 'Medical equipment setup support'],
      },
    ],
  },
  {
    code: '12',
    name: 'Wellness & Preventive Care',
    bookingModel: 'Appointment / program',
    subs: [
      {
        name: 'General Wellness',
        services: ['Wellness consultation', 'Relaxation massage', 'Stress management session', 'Sleep education session'],
      },
      {
        name: 'Qualified Nutrition Services',
        services: ['Dietitian consultation', 'Nutrition education', 'Meal planning consultation', 'Sports nutrition consultation'],
      },
      {
        name: 'Mental Health Support',
        services: ['Counselor appointment', 'Clinical psychologist appointment', 'Mindfulness coaching', 'Employee wellbeing session'],
      },
    ],
  },
  {
    code: '13',
    name: 'Childcare & Family Support',
    bookingModel: 'Appointment / hourly / recurring',
    subs: [
      {
        name: 'Childcare',
        services: ['Babysitting', 'Nanny placement', 'After-school supervision', 'Daycare booking'],
      },
      {
        name: 'Family Assistance',
        services: ['New-parent support', 'School pickup assistance', 'Family errand support', 'Homework supervision'],
      },
      {
        name: 'Child Development Activities',
        services: ['Art activity session', 'Playgroup booking', 'Music activity class', 'Storytelling session'],
      },
    ],
  },
  {
    code: '14',
    name: 'Elder Care & Daily Living',
    bookingModel: 'Hourly / recurring / verified referral',
    subs: [
      {
        name: 'Daily Assistance',
        services: ['Senior companionship', 'Grocery assistance for seniors', 'Meal assistance', 'Personal care aide booking'],
      },
      {
        name: 'Mobility & Accessibility',
        services: ['Wheelchair assistance', 'Assisted outing', 'Accessible transport coordination', 'Home accessibility assessment'],
      },
      {
        name: 'Care Coordination',
        services: ['Caregiver placement', 'Respite care booking', 'Appointment accompaniment', 'Family care scheduling'],
      },
    ],
  },
  {
    code: '15',
    name: 'Personal Assistance & Errands',
    bookingModel: 'Task / hourly',
    subs: [
      {
        name: 'Daily Tasks',
        services: ['Grocery pickup', 'Gift delivery coordination', 'Queue assistance', 'Local errands'],
      },
      {
        name: 'Home Support',
        services: ['House sitting', 'Personal organizer', 'Household inventory assistance', 'Mail collection'],
      },
      {
        name: 'Documentation Assistance',
        services: ['Document pickup', 'Form filling assistance', 'Appointment scheduling', 'Photocopy collection'],
      },
    ],
  },
  {
    code: '16',
    name: 'Laundry, Tailoring & Textile Care',
    bookingModel: 'Fixed price / pickup',
    subs: [
      {
        name: 'Laundry',
        services: ['Wash and fold', 'Steam ironing', 'Dry cleaning', 'Curtain laundering'],
      },
      {
        name: 'Tailoring',
        services: ['Garment stitching', 'Trouser alteration', 'Blouse stitching', 'Zip replacement'],
      },
      {
        name: 'Textile Care',
        services: ['Shoe cleaning', 'Bag cleaning', 'Leather cleaning', 'Stain removal service'],
      },
    ],
  },
  {
    code: '17',
    name: 'Pet Care & Animal Services',
    bookingModel: 'Appointment / recurring',
    subs: [
      {
        name: 'Pet Grooming',
        services: ['Pet bathing', 'Nail trimming', 'Coat grooming', 'Ear cleaning service'],
      },
      {
        name: 'Daily Pet Support',
        services: ['Dog walking', 'Pet sitting', 'Pet boarding', 'Pet training'],
      },
      {
        name: 'Animal Health Coordination',
        services: ['Veterinary appointment booking', 'Vaccination appointment booking', 'Pet transport', 'Pet recovery care coordination'],
      },
    ],
  },
  {
    code: '18',
    name: 'Food & Meal Services',
    bookingModel: 'Order / subscription / quotation',
    subs: [
      {
        name: 'Daily Meals',
        services: ['Tiffin delivery', 'Home chef booking', 'Household cook placement', 'Office meal subscription'],
      },
      {
        name: 'Food Preparation',
        services: ['Meal prep service', 'Regional cuisine chef', 'Healthy meal catering', 'Bakery pre-order'],
      },
      {
        name: 'Food Service Operations',
        services: ['Pantry staffing', 'Canteen management', 'Food stall setup', 'Menu development'],
      },
    ],
  },
  {
    code: '19',
    name: 'Events & Wedding Services',
    bookingModel: 'Quotation / project',
    subs: [
      {
        name: 'Event Management',
        services: ['Wedding planning', 'Birthday planning', 'Corporate event planning', 'Conference coordination'],
      },
      {
        name: 'Decor & Entertainment',
        services: ['Stage decoration', 'Floral decoration', 'DJ booking', 'Live performer booking'],
      },
      {
        name: 'Event Infrastructure',
        services: ['Tent and canopy setup', 'Event lighting setup', 'Sound system setup', 'Banquet catering'],
      },
    ],
  },
  {
    code: '20',
    name: 'Photography, Video & Studios',
    bookingModel: 'Appointment / project',
    subs: [
      {
        name: 'Photography',
        services: ['Wedding photography', 'Portrait photography', 'Product photography', 'Real estate photography'],
      },
      {
        name: 'Video Production',
        services: ['Event videography', 'Corporate video production', 'Short-form video production', 'Drone filming coordination'],
      },
      {
        name: 'Studio & Post-Production',
        services: ['Photo studio booking', 'Audio recording studio booking', 'Photo retouching', 'Video editing'],
      },
    ],
  },
  {
    code: '21',
    name: 'Travel & Tourism',
    bookingModel: 'Reservation / quotation',
    subs: [
      {
        name: 'Reservations',
        services: ['Hotel reservation assistance', 'Flight booking assistance', 'Train reservation assistance', 'Bus ticket booking assistance'],
      },
      {
        name: 'Tours',
        services: ['Local sightseeing tour', 'Holiday package planning', 'Pilgrimage tour coordination', 'Group tour planning'],
      },
      {
        name: 'Travel Support',
        services: ['Travel itinerary preparation', 'Visa documentation assistance', 'Travel guide booking', 'Airport meet-and-assist'],
      },
    ],
  },
  {
    code: '22',
    name: 'Passenger Transport',
    bookingModel: 'Trip / hourly / contract',
    subs: [
      {
        name: 'Local Travel',
        services: ['Cab booking', 'Auto-rickshaw booking', 'Driver-on-demand', 'Local shuttle booking'],
      },
      {
        name: 'Intercity Travel',
        services: ['Outstation taxi', 'Chauffeur service', 'Intercity bus charter', 'Airport transfer'],
      },
      {
        name: 'Institutional Transport',
        services: ['Employee shuttle', 'School transport coordination', 'Event transportation', 'Accessible vehicle booking'],
      },
    ],
  },
  {
    code: '23',
    name: 'Courier & Logistics',
    bookingModel: 'Shipment / quotation / contract',
    subs: [
      {
        name: 'Local Delivery',
        services: ['Parcel pickup', 'Same-day local delivery', 'Document courier', 'Store-to-customer delivery'],
      },
      {
        name: 'Freight',
        services: ['Mini-truck booking', 'Commercial goods transport', 'Bulk freight coordination', 'Intercity parcel shipment'],
      },
      {
        name: 'Fulfillment & Storage',
        services: ['Order fulfillment', 'Warehouse handling', 'Inventory transfer', 'Cold-chain delivery coordination'],
      },
    ],
  },
  {
    code: '24',
    name: 'Automobile Services',
    bookingModel: 'Appointment / inspection',
    subs: [
      {
        name: 'Vehicle Maintenance',
        services: ['Car servicing', 'Motorcycle servicing', 'Vehicle diagnostics', 'Battery replacement'],
      },
      {
        name: 'Vehicle Appearance',
        services: ['Car wash', 'Car detailing', 'Paint correction', 'Bike washing'],
      },
      {
        name: 'Workshop Services',
        services: ['Tyre replacement', 'Wheel alignment', 'Car AC repair', 'Vehicle dent repair'],
      },
    ],
  },
  {
    code: '25',
    name: 'Packers, Movers & Relocation',
    bookingModel: 'Quotation / project',
    subs: [
      {
        name: 'Household Shifting',
        services: ['Local home moving', 'Intercity home moving', 'Furniture packing', 'Fragile-item packing'],
      },
      {
        name: 'Business Relocation',
        services: ['Office relocation', 'Equipment moving', 'Commercial packing', 'Shop relocation'],
      },
      {
        name: 'Relocation Support',
        services: ['Loading and unloading', 'Temporary storage booking', 'Unpacking assistance', 'Move planning'],
      },
    ],
  },
  {
    code: '26',
    name: 'Equipment & Asset Rentals',
    bookingModel: 'Duration / reservation',
    subs: [
      {
        name: 'Home & Personal Rentals',
        services: ['Furniture rental', 'Appliance rental', 'Medical equipment rental coordination', 'Clothing rental'],
      },
      {
        name: 'Mobility & Recreation Rentals',
        services: ['Self-drive car rental', 'Bike rental', 'Bicycle rental', 'Camping equipment rental'],
      },
      {
        name: 'Business & Event Rentals',
        services: ['Tool rental', 'Construction equipment rental', 'Projector rental', 'Event furniture rental'],
      },
    ],
  },
  {
    code: '27',
    name: 'Real Estate & Property',
    bookingModel: 'Lead / quotation / contract',
    subs: [
      {
        name: 'Property Brokerage',
        services: ['Residential rental assistance', 'Residential sale assistance', 'Commercial lease assistance', 'Commercial sale assistance'],
      },
      {
        name: 'Property Management',
        services: ['Tenant coordination', 'Rent collection administration', 'Property inspection', 'Vacant-property management'],
      },
      {
        name: 'Property Advisory',
        services: ['Property search assistance', 'Site visit coordination', 'Property valuation referral', 'Handover inspection'],
      },
    ],
  },
  {
    code: '28',
    name: 'Space & Venue Booking',
    bookingModel: 'Hourly / daily / reservation',
    subs: [
      {
        name: 'Work & Study Spaces',
        services: ['Coworking desk booking', 'Private office booking', 'Meeting room booking', 'Study room booking'],
      },
      {
        name: 'Event Venues',
        services: ['Banquet hall booking', 'Wedding venue booking', 'Conference hall booking', 'Outdoor event venue booking'],
      },
      {
        name: 'Recreation Spaces',
        services: ['Sports ground booking', 'Badminton court booking', 'Indoor activity room booking', 'Training hall booking'],
      },
    ],
  },
  {
    code: '29',
    name: 'Office & Facility Management',
    bookingModel: 'Recurring / contract',
    subs: [
      {
        name: 'Workplace Operations',
        services: ['Office housekeeping staffing', 'Facility helpdesk management', 'Pantry management', 'Mailroom management'],
      },
      {
        name: 'Workplace Setup',
        services: ['Office workstation installation', 'Office signage setup', 'Workspace relocation coordination', 'Reception desk setup'],
      },
      {
        name: 'Facility Contracts',
        services: ['Building maintenance contract', 'HVAC maintenance contract', 'Lift service coordination', 'Washroom supply management'],
      },
    ],
  },
  {
    code: '30',
    name: 'Security & Safety Services',
    bookingModel: 'Contract / inspection',
    subs: [
      {
        name: 'Guarding',
        services: ['Residential guard deployment', 'Commercial guard deployment', 'Event security staffing', 'Visitor management staffing'],
      },
      {
        name: 'Electronic Security',
        services: ['CCTV installation', 'Access control installation', 'Alarm system installation', 'Video doorbell installation'],
      },
      {
        name: 'Workplace Safety',
        services: ['Fire extinguisher servicing', 'Fire safety inspection coordination', 'Safety training', 'Emergency evacuation drill coordination'],
      },
    ],
  },
  {
    code: '31',
    name: 'IT, Electronics & Networking',
    bookingModel: 'Fixed price / inspection / contract',
    subs: [
      {
        name: 'Computer Support',
        services: ['Laptop repair', 'Desktop repair', 'Operating system setup', 'Printer repair'],
      },
      {
        name: 'Networking',
        services: ['Wi-Fi setup', 'Office network installation', 'Router troubleshooting', 'Network cabling'],
      },
      {
        name: 'Managed IT',
        services: ['IT helpdesk', 'Data backup setup', 'Device fleet administration', 'Authorized cybersecurity assessment'],
      },
    ],
  },
  {
    code: '32',
    name: 'Digital, Creative & Marketing',
    bookingModel: 'Project / subscription',
    subs: [
      {
        name: 'Software Development',
        services: ['Website development', 'Mobile app development', 'E-commerce store development', 'Business software integration'],
      },
      {
        name: 'Design & Branding',
        services: ['Logo design', 'Graphic design', 'UI/UX design', 'Brand identity design'],
      },
      {
        name: 'Digital Growth',
        services: ['SEO service', 'Social media management', 'Paid advertising management', 'Email marketing setup'],
      },
    ],
  },
  {
    code: '33',
    name: 'Business & Startup Support',
    bookingModel: 'Consultation / project',
    subs: [
      {
        name: 'Business Setup',
        services: ['Registration assistance', 'Business plan preparation', 'Licensing coordination', 'Startup advisory'],
      },
      {
        name: 'Operations Consulting',
        services: ['Process consulting', 'Vendor sourcing', 'Quality management consulting', 'Project management consulting'],
      },
      {
        name: 'Sales Support',
        services: ['Market research', 'Lead generation', 'CRM implementation', 'Sales training'],
      },
    ],
  },
  {
    code: '34',
    name: 'Finance, Tax & Accounting',
    bookingModel: 'Consultation / recurring',
    subs: [
      {
        name: 'Accounting',
        services: ['Bookkeeping', 'Payroll processing', 'Financial statement preparation', 'Accounts reconciliation'],
      },
      {
        name: 'Tax & Compliance',
        services: ['GST filing assistance', 'Income tax filing assistance', 'Tax registration assistance', 'Audit coordination'],
      },
      {
        name: 'Financial Advisory Referrals',
        services: ['Financial planning consultation', 'Insurance advisory referral', 'Business loan consultation referral', 'Investment advisory referral'],
      },
    ],
  },
  {
    code: '35',
    name: 'Legal & Documentation',
    bookingModel: 'Consultation / verified referral',
    subs: [
      {
        name: 'Legal Services',
        services: ['Lawyer consultation', 'Contract drafting', 'Legal notice assistance', 'Dispute mediation referral'],
      },
      {
        name: 'Documentation',
        services: ['Notary appointment coordination', 'Affidavit preparation assistance', 'Document translation certification coordination', 'Document authentication assistance'],
      },
      {
        name: 'Business Legal',
        services: ['Trademark filing assistance', 'Employment agreement review', 'Company compliance consultation', 'Intellectual property consultation'],
      },
    ],
  },
  {
    code: '36',
    name: 'Education & Skill Development',
    bookingModel: 'Appointment / course / subscription',
    subs: [
      {
        name: 'Academic Support',
        services: ['Home tutoring', 'Online tutoring', 'Exam preparation coaching', 'Subject-specific classes'],
      },
      {
        name: 'Professional Skills',
        services: ['Computer basics training', 'Programming classes', 'Spoken English classes', 'Accounting software training'],
      },
      {
        name: 'Creative Learning',
        services: ['Painting classes', 'Music lessons', 'Dance classes', 'Public speaking coaching'],
      },
    ],
  },
  {
    code: '37',
    name: 'Career & Recruitment',
    bookingModel: 'Consultation / project',
    subs: [
      {
        name: 'Candidate Support',
        services: ['Resume writing', 'Interview coaching', 'Career counseling', 'LinkedIn profile optimization'],
      },
      {
        name: 'Recruitment',
        services: ['Candidate sourcing', 'Interview coordination', 'Recruitment agency referral', 'Background verification coordination'],
      },
      {
        name: 'Workforce Development',
        services: ['Employee onboarding support', 'Corporate training', 'Leadership coaching', 'Job readiness training'],
      },
    ],
  },
  {
    code: '38',
    name: 'Personal Goods Repair',
    bookingModel: 'Inspection / fixed price',
    subs: [
      {
        name: 'Electronics & Accessories',
        services: ['Mobile phone repair', 'Tablet repair', 'Smartwatch repair', 'Headphone repair'],
      },
      {
        name: 'Personal Items',
        services: ['Watch repair', 'Eyeglass frame repair', 'Shoe repair', 'Bag repair'],
      },
      {
        name: 'Specialty Repairs',
        services: ['Musical instrument repair', 'Camera repair', 'Bicycle repair', 'Luggage repair'],
      },
    ],
  },
  {
    code: '39',
    name: 'Industrial & Technical Services',
    bookingModel: 'Inspection / project / contract',
    subs: [
      {
        name: 'Machine Maintenance',
        services: ['Industrial motor servicing', 'CNC machine maintenance', 'Compressor servicing', 'Pump overhaul'],
      },
      {
        name: 'Fabrication & Installation',
        services: ['Metal fabrication', 'Industrial welding', 'Machinery installation', 'Industrial piping installation'],
      },
      {
        name: 'Industrial Operations',
        services: ['Equipment calibration', 'Preventive maintenance program', 'Industrial inspection coordination', 'Production line troubleshooting'],
      },
    ],
  },
  {
    code: '40',
    name: 'Agriculture & Rural Services',
    bookingModel: 'Seasonal / quotation',
    subs: [
      {
        name: 'Farm Support',
        services: ['Farm labor coordination', 'Soil testing coordination', 'Farm irrigation maintenance', 'Crop advisory consultation'],
      },
      {
        name: 'Equipment Services',
        services: ['Tractor servicing', 'Farm implement repair', 'Farm machinery operator booking', 'Harvesting equipment booking'],
      },
      {
        name: 'Rural Enterprise',
        services: ['Produce grading service', 'Farm storage coordination', 'Livestock care coordination', 'Farm produce collection'],
      },
    ],
  },
  {
    code: '41',
    name: 'Waste, Recycling & Sustainability',
    bookingModel: 'Pickup / recurring / contract',
    subs: [
      {
        name: 'Waste Collection',
        services: ['Dry waste pickup', 'Bulk waste pickup', 'Construction debris removal', 'Green waste pickup'],
      },
      {
        name: 'Recycling Services',
        services: ['Scrap collection', 'E-waste collection', 'Textile recycling pickup', 'Used furniture collection'],
      },
      {
        name: 'Sustainability',
        services: ['Composting setup', 'Waste segregation training', 'Waste audit', 'Recycling program management'],
      },
    ],
  },
  {
    code: '42',
    name: 'Emergency & Urgent Assistance',
    bookingModel: 'Urgent dispatch / verified referral',
    subs: [
      {
        name: 'Roadside Support',
        services: ['Vehicle towing', 'Battery jump-start', 'Flat tyre assistance', 'Emergency fuel delivery'],
      },
      {
        name: 'Urgent Property Assistance',
        services: ['Emergency locksmith referral', 'Urgent water leak response', 'Electrical hazard response referral', 'Storm damage cleanup coordination'],
      },
      {
        name: 'Incident Coordination',
        services: ['Emergency ambulance referral', 'Verified urgent medical transport coordination', 'Emergency shelter referral', 'Disaster recovery assistance coordination'],
      },
    ],
  },
  {
    code: '43',
    name: 'Accessibility & Inclusive Services',
    bookingModel: 'Appointment / quotation',
    subs: [
      {
        name: 'Communication Access',
        services: ['Sign language interpretation', 'Captioning support', 'Braille transcription', 'Accessible document conversion'],
      },
      {
        name: 'Assistive Technology',
        services: ['Assistive device setup', 'Screen reader configuration', 'Hearing aid service coordination', 'Adaptive computer training'],
      },
      {
        name: 'Inclusive Planning',
        services: ['Accessibility audit', 'Accessible event planning', 'Inclusive workplace consultation', 'Accessible travel planning'],
      },
    ],
  },
  {
    code: '44',
    name: 'Language, Translation & Localization',
    bookingModel: 'Project / hourly',
    subs: [
      {
        name: 'Translation',
        services: ['Document translation', 'Website localization', 'Technical translation', 'Subtitle translation'],
      },
      {
        name: 'Interpretation',
        services: ['Meeting interpretation', 'Conference interpretation', 'Telephonic interpretation', 'Regional language interpretation'],
      },
      {
        name: 'Language Production',
        services: ['Transcription', 'Proofreading', 'Copyediting', 'Voice-over recording'],
      },
    ],
  },
  {
    code: '45',
    name: 'Print, Signage & Promotional Services',
    bookingModel: 'Order / quotation',
    subs: [
      {
        name: 'Print Production',
        services: ['Business card printing', 'Brochure printing', 'Document binding', 'Poster printing'],
      },
      {
        name: 'Signage',
        services: ['Shop signboard fabrication', 'Directional signage production', 'Vinyl branding', 'Exhibition banner production'],
      },
      {
        name: 'Promotional Products',
        services: ['Custom merchandise printing', 'Corporate gift customization', 'ID card printing', 'Packaging label printing'],
      },
    ],
  },
];

export const MASTER_CATALOG: MasterCategory[] = RAW_CATALOG.map((cat) => ({
  code: cat.code,
  name: cat.name,
  slug: slugify(cat.name),
  bookingModel: cat.bookingModel,
  subcategories: cat.subs.map((sub) => ({
    name: sub.name,
    slug: `${slugify(cat.name)}--${slugify(sub.name)}`,
    services: sub.services,
  })),
}));
