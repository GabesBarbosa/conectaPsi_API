import { CommonModule, registerLocaleData } from '@angular/common';
import { HttpClient, HttpClientModule, HttpErrorResponse } from '@angular/common/http';
import { Component, LOCALE_ID } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import Swal from 'sweetalert2';
import { finalize } from 'rxjs/operators';
import ptBr from '@angular/common/locales/pt';

type TimePeriod = 'manha' | 'tarde';

interface TimeSlot {
  label: string;
  startTime: string;
  endTime: string;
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
  imports: [CommonModule, ReactiveFormsModule, HttpClientModule],
  providers: [{ provide: LOCALE_ID, useValue: 'pt-BR' }],
  templateUrl: './scheduling.component.html',
  styleUrls: ['./scheduling.component.scss']
})
export class SchedulingComponent {
  static {
    registerLocaleData(ptBr);
  }

  readonly timezoneLabel = '(GMT-03:00) America - Sao Paulo';
  private readonly apiUrl = 'http://localhost:3000/api/scheduling';
  readonly timeSlots: TimeSlot[] = [
    { label: '09:00 - 09:30', startTime: '09:00:00', endTime: '09:30:00', period: 'manha' },
    { label: '09:30 - 10:00', startTime: '09:30:00', endTime: '10:00:00', period: 'manha' },
    { label: '10:00 - 10:30', startTime: '10:00:00', endTime: '10:30:00', period: 'manha' },
    { label: '10:30 - 11:00', startTime: '10:30:00', endTime: '11:00:00', period: 'manha' },
    { label: '11:00 - 11:30', startTime: '11:00:00', endTime: '11:30:00', period: 'manha' },
    { label: '11:30 - 12:00', startTime: '11:30:00', endTime: '12:00:00', period: 'manha' },
    { label: '12:00 - 12:30', startTime: '12:00:00', endTime: '12:30:00', period: 'tarde' },
    { label: '12:30 - 13:00', startTime: '12:30:00', endTime: '13:00:00', period: 'tarde' },
    { label: '13:00 - 13:30', startTime: '13:00:00', endTime: '13:30:00', period: 'tarde' },
    { label: '13:30 - 14:00', startTime: '13:30:00', endTime: '14:00:00', period: 'tarde' },
    { label: '14:00 - 14:30', startTime: '14:00:00', endTime: '14:30:00', period: 'tarde' },
    { label: '14:30 - 15:00', startTime: '14:30:00', endTime: '15:00:00', period: 'tarde' },
    { label: '15:00 - 15:30', startTime: '15:00:00', endTime: '15:30:00', period: 'tarde' },
    { label: '15:30 - 16:00', startTime: '15:30:00', endTime: '16:00:00', period: 'tarde' },
    { label: '16:00 - 16:30', startTime: '16:00:00', endTime: '16:30:00', period: 'tarde' },
    { label: '16:30 - 17:00', startTime: '16:30:00', endTime: '17:00:00', period: 'tarde' }
  ];

  scheduleForm: FormGroup;
  selectedDate: Date;
  visibleStartDate: Date;
  selectedTimeSlot: string | null = null;
  submittedSummary: SubmissionSummary | null = null;
  submitError: string | null = null;
  isSubmitting = false;

  private readonly monthFormatter = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric'
  });

  private readonly fullDateFormatter = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly http: HttpClient
  ) {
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
    return this.getSlotsByPeriod('manha');
  }

  get afternoonSlots(): TimeSlot[] {
    return this.getSlotsByPeriod('tarde');
  }

  get isSubmitDisabled(): boolean {
    return this.scheduleForm.invalid || !this.selectedTimeSlot || this.isSubmitting;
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
    this.submitError = null;
    if (this.scheduleForm.invalid || !this.selectedTimeSlot) {
      this.scheduleForm.markAllAsTouched();
      return;
    }

    const selectedSlot = this.timeSlots.find(slot => slot.label === this.selectedTimeSlot);
    if (!selectedSlot) {
      this.submitError = 'Selecione um horário válido.';
      return;
    }

    const formValue = this.scheduleForm.value;
    const payload = {
      customerName: formValue.name?.trim(),
      customerEmail: formValue.email?.trim(),
      customerPhone: formValue.phone?.trim(),
      appointmentDate: this.formatDateForApi(this.selectedDate),
      slotLabel: selectedSlot.label,
      slotStartTime: selectedSlot.startTime,
      slotEndTime: selectedSlot.endTime,
      timezoneLabel: this.timezoneLabel,
      notes: null
    };

    this.isSubmitting = true;
    this.http
      .post<{ message: string }>(this.apiUrl, payload)
      .pipe(finalize(() => (this.isSubmitting = false)))
      .subscribe({
        next: () => {
          this.submittedSummary = {
            name: formValue.name,
            email: formValue.email,
            phone: formValue.phone,
            dateLabel: this.selectedDateLabel,
            slot: this.selectedTimeSlot as string
          };
        },
        error: (error: HttpErrorResponse) => {
          if (error.status === 409) {
            Swal.fire({
              icon: 'error',
              title: 'Horário indisponível',
              text: 'Esse horário já foi reservado. Escolha outro slot.',
              confirmButtonColor: '#d33'
            });
          } else {
            this.submitError = 'Não foi possível enviar o agendamento. Tente novamente.';
          }
        }
      });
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

  private formatDateForApi(date: Date): string {
    return [
      date.getFullYear(),
      this.padWithZero(date.getMonth() + 1),
      this.padWithZero(date.getDate())
    ].join('-');
  }

  private padWithZero(value: number): string {
    return value.toString().padStart(2, '0');
  }
}
