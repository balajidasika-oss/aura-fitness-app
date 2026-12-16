import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const router = Router();

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface IZumbaClass {
  id: string;
  title: string;
  instructor: string;
  instructorBio: string;
  instructorAvatar: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  durationMinutes: number;
  style: 'Latin Fusion' | 'Hip Hop' | 'Reggaeton' | 'Salsa' | 'Cumbia' | 'Merengue';
  description: string;
  thumbnail: string;
  maxCapacity: number;
  caloriesBurn: number;
  rating: number;
  reviewCount: number;
}

export interface IZumbaSlot {
  id: string;
  classId: string;
  date: string;
  time: string;
  dayLabel: string;
  spotsAvailable: number;
  totalSpots: number;
}

export interface IZumbaBooking {
  id: string;
  clientId: string;
  clientName: string;
  classId: string;
  className: string;
  instructorName: string;
  slotId: string;
  date: string;
  time: string;
  status: 'confirmed' | 'cancelled';
  bookedAt: string;
  confirmationCode: string;
}

// ---------------------------------------------------------------------------
// ZumbaStore — lightweight JSON persistence (mirrors DurableStore pattern)
// ---------------------------------------------------------------------------

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data');
const ZUMBA_BOOKINGS_FILE = path.join(DATA_DIR, 'zumba_bookings.json');

class ZumbaStore {
  private static bookings: IZumbaBooking[] = [];
  private static isInitialized = false;

  static init(): void {
    if (this.isInitialized) return;
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(ZUMBA_BOOKINGS_FILE)) {
        const raw = fs.readFileSync(ZUMBA_BOOKINGS_FILE, 'utf-8');
        this.bookings = JSON.parse(raw) as IZumbaBooking[];
      } else {
        this.bookings = [];
        this.save();
      }
      this.isInitialized = true;
      console.log(`💃 ZumbaStore initialized: ${this.bookings.length} bookings in ${DATA_DIR}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Failed to initialize ZumbaStore:', msg);
      this.bookings = [];
      this.isInitialized = true;
    }
  }

  private static save(): void {
    try {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(ZUMBA_BOOKINGS_FILE, JSON.stringify(this.bookings, null, 2), 'utf-8');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Error saving zumba bookings to disk:', msg);
    }
  }

  static getAll(): IZumbaBooking[] {
    this.init();
    return this.bookings;
  }

  static findByClient(clientId: string): IZumbaBooking[] {
    this.init();
    return this.bookings.filter((b) => b.clientId === clientId);
  }

  static findById(bookingId: string): IZumbaBooking | undefined {
    this.init();
    return this.bookings.find((b) => b.id === bookingId);
  }

  static findBySlot(slotId: string): IZumbaBooking[] {
    this.init();
    return this.bookings.filter((b) => b.slotId === slotId && b.status === 'confirmed');
  }

  static hasDuplicate(clientId: string, slotId: string): boolean {
    this.init();
    return this.bookings.some(
      (b) => b.clientId === clientId && b.slotId === slotId && b.status === 'confirmed'
    );
  }

  static create(booking: IZumbaBooking): IZumbaBooking {
    this.init();
    this.bookings.push(booking);
    this.save();
    return booking;
  }

  static cancel(bookingId: string): IZumbaBooking | null {
    this.init();
    const idx = this.bookings.findIndex((b) => b.id === bookingId);
    if (idx === -1) return null;
    this.bookings[idx] = { ...this.bookings[idx], status: 'cancelled' };
    this.save();
    return this.bookings[idx];
  }
}

// ---------------------------------------------------------------------------
// Hardcoded Zumba Classes (6 real classes, varied instructors/styles)
// ---------------------------------------------------------------------------

const ZUMBA_CLASSES: IZumbaClass[] = [
  {
    id: 'zmb-001',
    title: 'Salsa Inferno',
    instructor: 'Maria Gonzalez',
    instructorBio:
      'Maria is a certified Zumba instructor with 12 years of experience, former professional salsa dancer who has performed across Latin America and Spain. Her high-energy sessions combine traditional Cuban salsa footwork with modern choreography.',
    instructorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
    difficulty: 'Intermediate',
    durationMinutes: 60,
    style: 'Salsa',
    description:
      'Ignite your passion for dance with Salsa Inferno — a fiery 60-minute session that takes you through authentic Cuban salsa patterns, fast-paced footwork, and energizing turns. Perfect for those who want an intense cardio burn wrapped in pure Latin rhythm.',
    thumbnail:
      'https://images.unsplash.com/photo-1504609813442-a8924e83f76e?w=800&q=80',
    maxCapacity: 20,
    caloriesBurn: 550,
    rating: 4.9,
    reviewCount: 214,
  },
  {
    id: 'zmb-002',
    title: 'Reggaeton Vibes',
    instructor: 'Carlos Rivera',
    instructorBio:
      'Carlos brings the streets of Puerto Rico to the dance floor. A certified Zumba Gold and Zumba Sentao instructor, he blends urban street dance with high-energy reggaeton beats. Known for his magnetic personality and motivating coaching style.',
    instructorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
    difficulty: 'Advanced',
    durationMinutes: 45,
    style: 'Reggaeton',
    description:
      'Feel the bassline drop in Reggaeton Vibes — an explosive 45-minute workout powered by the hottest urban Latin beats. Expect hip rolls, booty pops, and athletic conditioning moves that torch calories while you flow to the rhythm.',
    thumbnail:
      'https://images.unsplash.com/photo-1545205597-3d9d02c29597?w=800&q=80',
    maxCapacity: 18,
    caloriesBurn: 620,
    rating: 4.7,
    reviewCount: 178,
  },
  {
    id: 'zmb-003',
    title: 'Morning Merengue Flow',
    instructor: 'Sofia Perez',
    instructorBio:
      'Sofia is a Dominican Republic native whose love for merengue runs deep in her culture. With 8 years of fitness instruction and a background in physical therapy, she designs classes that are both safe and exhilarating for all fitness levels.',
    instructorAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80',
    difficulty: 'Beginner',
    durationMinutes: 45,
    style: 'Merengue',
    description:
      'Start your morning right with Morning Merengue Flow — a feel-good beginner session set to uplifting merengue music. Sofia keeps the pace welcoming and instructional, focusing on proper hip movement and two-step basics. No experience needed!',
    thumbnail:
      'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&q=80',
    maxCapacity: 25,
    caloriesBurn: 380,
    rating: 4.8,
    reviewCount: 302,
  },
  {
    id: 'zmb-004',
    title: 'Hip Hop Zumba Fusion',
    instructor: 'DeShawn Williams',
    instructorBio:
      'DeShawn grew up breaking in Detroit and transitioned to fitness instruction after a decade in competitive hip hop dance. His Zumba classes fuse classic breakdance fundamentals with aerobic conditioning, creating a workout that feels more like a club than a gym.',
    instructorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop&q=80',
    difficulty: 'Advanced',
    durationMinutes: 60,
    style: 'Hip Hop',
    description:
      'Drop beats, drop calories. Hip Hop Zumba Fusion fuses classic hip hop choreography with Zumba energy principles to create a 60-minute sweat session unlike anything else in the studio. Expect freezes, glides, krump-inspired conditioning, and non-stop good vibes.',
    thumbnail:
      'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?w=800&q=80',
    maxCapacity: 16,
    caloriesBurn: 680,
    rating: 4.6,
    reviewCount: 143,
  },
  {
    id: 'zmb-005',
    title: 'Cumbia Cardio Blast',
    instructor: 'Valentina Cruz',
    instructorBio:
      'Valentina is a Colombian-born fitness coach and certified Zumba SYNC instructor. She competes in regional dance showcases and is passionate about sharing the joy of cumbia — Colombia\'s national dance — with everyone who steps into her class.',
    instructorAvatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&auto=format&fit=crop&q=80',
    difficulty: 'Intermediate',
    durationMinutes: 50,
    style: 'Cumbia',
    description:
      'Cumbia Cardio Blast channels the infectious, swaying energy of Colombian cumbia into a 50-minute aerobic powerhouse. Valentina weaves classic cumbia steps with modern conditioning intervals, making this class a full-body cardio-and-coordination challenge.',
    thumbnail:
      'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=800&q=80',
    maxCapacity: 22,
    caloriesBurn: 490,
    rating: 4.8,
    reviewCount: 189,
  },
  {
    id: 'zmb-006',
    title: 'Latin Fusion Express',
    instructor: 'Isabella Moreno',
    instructorBio:
      'Isabella brings a global perspective to her classes, having trained in Miami, Buenos Aires, and Barcelona. She holds certifications in Zumba, Zumba Gold, and STRONG by Zumba, letting her craft versatile sessions that mix salsa, cumbia, reggaeton, and merengue into one explosive fusion experience.',
    instructorAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&auto=format&fit=crop&q=80',
    difficulty: 'Beginner',
    durationMinutes: 30,
    style: 'Latin Fusion',
    description:
      'Short on time but big on energy? Latin Fusion Express delivers a packed 30-minute whirlwind through salsa, cumbia, and merengue rhythms — the ultimate lunchtime or travel-friendly workout. Isabella keeps the choreography accessible but the heart rate high.',
    thumbnail:
      'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=800&q=80',
    maxCapacity: 30,
    caloriesBurn: 310,
    rating: 4.7,
    reviewCount: 267,
  },
];

// ---------------------------------------------------------------------------
// Schedule helpers
// ---------------------------------------------------------------------------

const SLOT_TIMES = ['06:00', '10:00', '18:00'];

function getDayLabel(date: Date, today: Date): string {
  const d1 = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const d2 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const diffMs = d1.getTime() - d2.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  return date.toLocaleDateString('en-US', { weekday: 'long' });
}

function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function generateSlots(classId: string, maxCapacity: number): IZumbaSlot[] {
  const slots: IZumbaSlot[] = [];
  const now = new Date();
  const todayRef = new Date();

  for (let dayOffset = 0; dayOffset < 8; dayOffset++) {
    const slotDate = new Date();
    slotDate.setDate(slotDate.getDate() + dayOffset);
    const dateStr = formatDate(slotDate);
    const dayLabel = getDayLabel(slotDate, todayRef);

    for (const time of SLOT_TIMES) {
      // Don't offer time slots in the past for today
      if (dayOffset === 0) {
        const [hour, min] = time.split(':').map(Number);
        const slotTimeToday = new Date(slotDate);
        slotTimeToday.setHours(hour, min, 0, 0);
        if (slotTimeToday.getTime() <= now.getTime()) {
          continue;
        }
      }

      const slotId = `${classId}_${dateStr}_${time}`;
      const confirmedCount = ZumbaStore.findBySlot(slotId).length;
      slots.push({
        id: slotId,
        classId,
        date: dateStr,
        time,
        dayLabel,
        spotsAvailable: Math.max(0, maxCapacity - confirmedCount),
        totalSpots: maxCapacity,
      });
    }
  }

  return slots;
}

function generateConfirmationCode(): string {
  return 'ZMB-' + crypto.randomBytes(3).toString('hex').toUpperCase();
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

// GET /api/zumba/classes — List all classes with dynamic upcoming slot availability
router.get('/classes', (req: Request, res: Response) => {
  try {
    ZumbaStore.init();
    const classesWithSlots = ZUMBA_CLASSES.map((cls) => {
      const slots = generateSlots(cls.id, cls.maxCapacity);
      const availableSpots = slots.reduce((sum, s) => sum + s.spotsAvailable, 0);
      return {
        ...cls,
        availableSlots: availableSpots,
      };
    });
    return res.json({ success: true, data: classesWithSlots });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return res.status(500).json({ success: false, error: msg });
  }
});

// GET /api/zumba/classes/:id — Single class with availableSlots
router.get('/classes/:id', (req: Request, res: Response) => {
  try {
    ZumbaStore.init();
    const { id } = req.params;
    const cls = ZUMBA_CLASSES.find((c) => c.id === id);
    if (!cls) {
      return res.status(404).json({ success: false, message: 'Zumba class not found.' });
    }

    const slots = generateSlots(cls.id, cls.maxCapacity);
    const availableSpots = slots.reduce((sum, s) => sum + s.spotsAvailable, 0);

    return res.json({
      success: true,
      data: {
        ...cls,
        availableSlots: availableSpots,
      },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return res.status(500).json({ success: false, error: msg });
  }
});

// GET /api/zumba/schedule?classId=xxx — Time slots for next 7 days
router.get('/schedule', (req: Request, res: Response) => {
  try {
    ZumbaStore.init();
    const { classId } = req.query as { classId?: string };

    if (classId) {
      const cls = ZUMBA_CLASSES.find((c) => c.id === classId);
      if (!cls) {
        return res.status(404).json({ success: false, message: 'Zumba class not found.' });
      }
      const slots = generateSlots(cls.id, cls.maxCapacity);
      return res.json({ success: true, data: slots });
    }

    // No classId — return schedule for all classes
    const allSlots: IZumbaSlot[] = ZUMBA_CLASSES.flatMap((cls) =>
      generateSlots(cls.id, cls.maxCapacity)
    );
    return res.json({ success: true, data: allSlots });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return res.status(500).json({ success: false, error: msg });
  }
});

// POST /api/zumba/book — Create a booking
router.post('/book', (req: Request, res: Response) => {
  try {
    ZumbaStore.init();
    const { clientId, clientName, classId, slotId, date, time } = req.body as {
      clientId?: string;
      clientName?: string;
      classId?: string;
      slotId?: string;
      date?: string;
      time?: string;
    };

    if (!clientId || !clientName || !classId || !slotId || !date || !time) {
      return res.status(400).json({
        success: false,
        message: 'clientId, clientName, classId, slotId, date, and time are all required.',
      });
    }

    const cls = ZUMBA_CLASSES.find((c) => c.id === classId);
    if (!cls) {
      return res.status(404).json({ success: false, message: 'Zumba class not found.' });
    }

    // Duplicate booking guard
    if (ZumbaStore.hasDuplicate(clientId, slotId)) {
      return res.status(409).json({
        success: false,
        message: 'You are already booked for this time slot.',
      });
    }

    // Capacity check
    const confirmedForSlot = ZumbaStore.findBySlot(slotId).length;
    if (confirmedForSlot >= cls.maxCapacity) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is fully booked. Please choose another slot.',
      });
    }

    const booking: IZumbaBooking = {
      id: `zbk_${crypto.randomBytes(6).toString('hex')}`,
      clientId,
      clientName,
      classId,
      className: cls.title,
      instructorName: cls.instructor,
      slotId,
      date,
      time,
      status: 'confirmed',
      bookedAt: new Date().toISOString(),
      confirmationCode: generateConfirmationCode(),
    };

    const created = ZumbaStore.create(booking);
    return res.status(201).json({
      success: true,
      message: 'Booking confirmed! Your spot is reserved. See you in class!',
      data: created,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return res.status(500).json({ success: false, error: msg });
  }
});

// GET /api/zumba/bookings/:clientId — All bookings for a client
router.get('/bookings/:clientId', (req: Request, res: Response) => {
  try {
    ZumbaStore.init();
    const { clientId } = req.params;
    const bookings = ZumbaStore.findByClient(clientId).sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    return res.json({ success: true, data: bookings });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return res.status(500).json({ success: false, error: msg });
  }
});

// DELETE /api/zumba/bookings/:bookingId — Cancel a booking
router.delete('/bookings/:bookingId', (req: Request, res: Response) => {
  try {
    ZumbaStore.init();
    const { bookingId } = req.params;
    const { clientId } = req.body as { clientId?: string };

    const booking = ZumbaStore.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    // Ownership check
    if (clientId && booking.clientId !== clientId) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to cancel this booking.',
      });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'This booking is already cancelled.',
      });
    }

    const cancelled = ZumbaStore.cancel(bookingId);
    return res.json({
      success: true,
      message: 'Booking cancelled successfully.',
      data: cancelled,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return res.status(500).json({ success: false, error: msg });
  }
});

export default router;
