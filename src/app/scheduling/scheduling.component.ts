import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

type TimePeriod = 'morning' | 'afternoon';

interface TimeSlot {
  label: string;
  period: TimePeriod;
}

interface SubmissionSummary {
  name: string;
  email: string;
  phone: string;
  dateLabel: string;
  slot: string;
}

@Component({
  selector: 'app-scheduling',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './scheduling.component.html',
  styleUrls: ['./scheduling.component.scss']
})
export class SchedulingComponent {
  readonly timezoneLabel = '(GMT-03:00) America - Sao Paulo';
  readonly timeSlots: TimeSlot[] = [
    { label: '9:00 - 9:30 am', period: 'morning' },
    { label: '9:30 - 10:00 am', period: 'morning' },
    { label: '10:00 - 10:30 am', period: 'morning' },
    { label: '10:30 - 11:00 am', period: 'morning' },
    { label: '11:00 - 11:30 am', period: 'morning' },
    { label: '11:30 - 12:00 pm', period: 'morning' },
    { label: '12:00 - 12:30 pm', period: 'afternoon' },
    { label: '12:30 - 1:00 pm', period: 'afternoon' },
    { label: '1:00 - 1:30 pm', period: 'afternoon' },
    { label: '1:30 - 2:00 pm', period: 'afternoon' },
    { label: '2:00 - 2:30 pm', period: 'afternoon' },
    { label: '2:30 - 3:00 pm', period: 'afternoon' },
    { label: '3:00 - 3:30 pm', period: 'afternoon' },
    { label: '3:30 - 4:00 pm', period: 'afternoon' },
    { label: '4:00 - 4:30 pm', period: 'afternoon' },
    { label: '4:30 - 5:00 pm', period: 'afternoon' }
  ];

  scheduleForm: FormGroup;
  selectedDate: Date;
  visibleStartDate: Date;
  selectedTimeSlot: string | null = null;
  submittedSummary: SubmissionSummary | null = null;

  private readonly monthFormatter = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric'
  });

  private readonly fullDateFormatter = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });

  constructor(private readonly formBuilder: FormBuilder) {
    const today = this.toDateOnly(new Date());
    this.selectedDate = today;
    this.visibleStartDate = this.getStartOfWeek(today);
    this.scheduleForm = this.formBuilder.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', Validators.required]
    });
  }

  get visibleDays(): Date[] {
    return Array.from({ length: 7 }, (_, index) => this.addDays(this.visibleStartDate, index));
  }

  get monthLabel(): string {
    return this.monthFormatter.format(this.visibleStartDate);
  }

  get selectedDateLabel(): string {
    return this.fullDateFormatter.format(this.selectedDate);
  }

  get morningSlots(): TimeSlot[] {
    return this.getSlotsByPeriod('morning');
  }

  get afternoonSlots(): TimeSlot[] {
    return this.getSlotsByPeriod('afternoon');
  }

  get isSubmitDisabled(): boolean {
    return this.scheduleForm.invalid || !this.selectedTimeSlot;
  }

  selectDate(day: Date): void {
    this.selectedDate = this.toDateOnly(day);
  }

  selectTimeSlot(slot: string): void {
    this.selectedTimeSlot = slot;
  }

  goToPreviousWeek(): void {
    this.visibleStartDate = this.addDays(this.visibleStartDate, -7);
    this.ensureSelectedDateWithinView();
  }

  goToNextWeek(): void {
    this.visibleStartDate = this.addDays(this.visibleStartDate, 7);
    this.ensureSelectedDateWithinView();
  }

  goToPreviousMonth(): void {
    const previousMonth = new Date(this.visibleStartDate);
    previousMonth.setMonth(previousMonth.getMonth() - 1);
    this.visibleStartDate = this.getStartOfWeek(previousMonth);
    this.ensureSelectedDateWithinView();
  }

  goToNextMonth(): void {
    const nextMonth = new Date(this.visibleStartDate);
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    this.visibleStartDate = this.getStartOfWeek(nextMonth);
    this.ensureSelectedDateWithinView();
  }

  submit(): void {
    this.submittedSummary = null;
    if (this.scheduleForm.invalid || !this.selectedTimeSlot) {
      this.scheduleForm.markAllAsTouched();
      return;
    }

    const formValue = this.scheduleForm.value;
    this.submittedSummary = {
      name: formValue.name,
      email: formValue.email,
      phone: formValue.phone,
      dateLabel: this.selectedDateLabel,
      slot: this.selectedTimeSlot
    };
  }

  isSelectedDay(day: Date): boolean {
    return day.getTime() === this.selectedDate.getTime();
  }

  isSelectedSlot(slot: string): boolean {
    return this.selectedTimeSlot === slot;
  }

  private ensureSelectedDateWithinView(): void {
    const lastVisibleDay = this.addDays(this.visibleStartDate, 6);
    if (this.selectedDate < this.visibleStartDate) {
      this.selectedDate = this.toDateOnly(this.visibleStartDate);
    } else if (this.selectedDate > lastVisibleDay) {
      this.selectedDate = this.toDateOnly(lastVisibleDay);
    }
  }

  private getStartOfWeek(date: Date): Date {
    const base = this.toDateOnly(date);
    const dayOfWeek = base.getDay();
    const offset = (dayOfWeek + 6) % 7; // Monday as start of the week
    return this.addDays(base, -offset);
  }

  private addDays(date: Date, days: number): Date {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return this.toDateOnly(result);
  }

  private toDateOnly(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  private getSlotsByPeriod(period: TimePeriod): TimeSlot[] {
    return this.timeSlots.filter(slot => slot.period === period);
  }
}
