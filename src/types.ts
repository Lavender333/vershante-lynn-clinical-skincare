export interface OperatingHours {
  id: string;
  days: {
    [key: string]: {
      open: string;
      close: string;
      closed: boolean;
    };
  };
}

export interface EventPost {
  id?: string;
  storage?: 'events' | 'assessments';
  title: string;
  date: string;
  time: string;
  location: string;
  description: string;
  imageUrl?: string;
  linkUrl?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface ContactMessage {
  id?: string;
  storage?: 'contactMessages' | 'assessments';
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'contacted' | 'follow-up';
  followUpNote?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface BlogPost {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  postType?: 'Article' | 'Education' | 'Treatment Note' | 'Professional Update';
  category: string;
  imageUrl?: string;
  status: 'draft' | 'published';
  featured?: boolean;
  seoTitle?: string;
  seoDescription?: string;
  publishDate: string;
  createdAt?: any;
  updatedAt?: any;
}

export type AssessmentPhotoSide = 'front' | 'left' | 'right';

export type AssessmentPhoto = { storagePath: string } | { firestore: true };

export interface AssessmentData {
  id?: string; // Document ID (assigned by Firestore after creation)
  fullName: string;
  preferredName: string;
  dob: string;
  phoneNumber: string;
  email: string;
  occupation?: string;
  emergencyContact?: string;
  referralSource: string;
  age: string;
  concerns: string[];
  sensitivityLevel: 'Low' | 'Medium' | 'High';
  hormonalStage: 'Standard' | 'Post-Partum' | 'Perimenopause' | 'Menopause' | 'Post-Menopause';
  stressLevel: number; // 1-10
  sleepQuality: 'Poor' | 'Average' | 'Excellent';
  waterIntake: 'Low' | 'Standard' | 'Optimal';
  dietaryProfile: string[];
  activityLevel: 'Sedentary' | 'Moderate' | 'Active';
  caffeineIntake: 'None' | 'Moderate' | 'High';
  currentRoutine: string;
  morningRoutine: string;
  eveningRoutine: string;
  routineDuration: string;
  productChangeFrequency: string;
  productReactions: string;
  professionalHistory: string;
  skinHistorySummary: string;
  treatmentsTried: string;
  temporaryHelp: string;
  worsenedBy: string;
  recurringCycles: string;
  supplements: string;
  exerciseHabits: string;
  lifestyleFactors: string;
  hormonalImbalance: boolean;
  pcos: boolean;
  fibroids: boolean;
  thyroidImbalance: boolean;
  insulinResistance: boolean;
  eczemaPsoriasis: boolean;
  digestiveConcerns: boolean;
  currentMedications: string;
  treatmentHistory: string[];
  previousReactions: string;
  desiredOutcome: string;
  topGoals: string;
  goals?: string;
  investmentPreference?: string;
  linkedAssessmentId?: string | null;
  commitmentLevel: 'Ready' | 'Curious' | 'Committed' | '';
  opennessToCorrectiveCare: 'Yes' | 'Maybe' | 'Prefer guidance' | '';
  frontPhotoNotes: string;
  leftPhotoNotes: string;
  rightPhotoNotes: string;
  photos?: Partial<Record<AssessmentPhotoSide, AssessmentPhoto>>;
  primaryIntent: string;
  clinicalFocus: string[]; // Postpartum, Menopause, Hyperpigmentation
  stepFeedback?: Record<string, string>;
  clinicalResponse?: string;
  meetingId?: string;
  clinicalInsights?: {
    analysis: string;
    solutions: string[];
    recommendedProducts: string[];
    confidenceScore: number;
  };
  professionalPrimaryConcerns?: string;
  professionalSkinBehavior?: string;
  professionalBarrierStatus?: string;
  professionalInflammationLevel?: string;
  professionalPigmentClassification?: string;
  professionalTriggerPatterns?: string;
  professionalRecommendedTreatmentPathway?: string;
  professionalRecommendedHomecare?: string;
  professionalNotes?: string;
  consultationSlot?: {
    id?: string;
    date: string;
    time: string;
    type?: 'Virtual' | 'In-Person';
  };
  status?: 'pending' | 'reviewed' | 'scheduled' | 'completed'; // Assigned by server
  createdAt?: any; // Assigned by Firestore serverTimestamp
  source?: string;
  crmTags?: string[];
  concernCategory?: string;
  emailAutomation?: {
    sequence: string;
    status: 'ready' | 'sent' | 'failed';
    submittedAt?: any;
  };
  bookingIntent?: {
    service: string;
    provider: 'PocketSuite' | 'Internal';
    url: string;
  };
  contactSubject?: string;
  contactMessage?: string;
  messageStatus?: 'new' | 'contacted' | 'follow-up';
  followUpNote?: string;
  eventTitle?: string;
  eventDate?: string;
  eventTime?: string;
  eventLocation?: string;
  eventDescription?: string;
  eventImageUrl?: string;
  eventLinkUrl?: string;
}

export interface ConsultationSlot {
  id: string;
  date: string;
  time: string;
  type: 'Virtual' | 'In-Person';
  available: boolean;
}

export interface BookingData {
  assessmentId: string;
  slotId: string;
  type: 'Virtual' | 'In-Person';
}
