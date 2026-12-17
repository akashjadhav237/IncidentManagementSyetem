import { Pipe, PipeTransform } from '@angular/core';
import { formatDate } from '@angular/common';

/** API timestamps are UTC (ISO 8601 with "Z"); shows them in the browser's local time, e.g. "24 Nov 2026, 14:05". */
@Pipe({ name: 'localDate' })
export class LocalDatePipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return value ? formatDate(value, 'd MMM y, HH:mm', 'en-US') : '—';
  }
}
