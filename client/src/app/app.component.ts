import { DecimalPipe } from '@angular/common';
import { Component, OnDestroy, signal } from '@angular/core';

interface ProgressEvent {
  status: string;
  percentage: number;
}

@Component({
  selector: 'app-root',
  imports: [DecimalPipe],
  templateUrl: './app.component.html',
})
export class AppComponent implements OnDestroy {
  protected readonly progress = signal<ProgressEvent | undefined>(undefined);
  protected readonly message = signal('Waiting for server events...');
  protected readonly connectionState = signal('connecting');

  protected readonly reconnections = signal(0);
  protected readonly paused = signal(false);
  private latestProgress?: ProgressEvent;
  private hasConnected = false;

  protected togglePause(): void {
    this.paused.update(value => !value);
    if (!this.paused()) this.progress.set(this.latestProgress);
  }

  private readonly eventSource = new EventSource('http://localhost:8080/register/client1');

  public constructor() {
    this.eventSource.onopen = () => {
      if (this.hasConnected) this.reconnections.update(count => count + 1);
      this.hasConnected = true;
      this.connectionState.set('connected');
    };
    this.eventSource.onerror = () => {
      this.connectionState.set('reconnecting');
    };
    this.eventSource.addEventListener('progress', (event) => {
      this.latestProgress = JSON.parse(event.data) as ProgressEvent;
      if (!this.paused()) this.progress.set(this.latestProgress);
    });
    this.eventSource.addEventListener('event', (event) => {
      this.message.set(event.data);
    });
  }

  public ngOnDestroy(): void {
    this.eventSource.close();
  }
}
