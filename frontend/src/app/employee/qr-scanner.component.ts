import { Component, OnInit, OnDestroy } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Html5Qrcode } from 'html5-qrcode';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-qr-scanner',
  template: `
    <div class="row justify-content-center">
      <div class="col-12 col-md-8 col-lg-6">
        <div class="sa-card">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h5 class="fw-bold mb-0">Scan Company QR Code</h5>
            <span class="badge bg-primary" *ngIf="nextScanType">Next: {{ nextScanType }}</span>
          </div>

          <div id="qr-reader" class="w-100 rounded overflow-hidden mb-3" style="min-height: 260px; background:#111827;"></div>

          <div class="d-flex gap-2 mb-3">
            <button mat-raised-button color="primary" class="flex-fill" (click)="startScanner()" [disabled]="scanning">
              <mat-icon>camera_alt</mat-icon> Start Camera
            </button>
            <button mat-stroked-button class="flex-fill" (click)="stopScanner()" [disabled]="!scanning">
              Stop
            </button>
          </div>

          <mat-divider class="my-3"></mat-divider>
          <p class="small text-muted mb-2">Or paste a QR token (testing/desktop fallback):</p>
          <div class="input-group">
            <input class="form-control" [(ngModel)]="manualToken" placeholder="Paste signed QR token">
            <button class="btn btn-outline-primary" (click)="submitScan(manualToken)" [disabled]="!manualToken || processing">
              Submit
            </button>
          </div>

          <div class="alert alert-success mt-3" *ngIf="lastResult">
            <strong>{{ lastResult.scanType }} marked successfully!</strong><br>
            Time: {{ lastResult.scanTimestamp | date:'medium' }}<br>
            Location: {{ lastResult.location }}<br>
            Status: {{ lastResult.attendance?.attendanceStatus }} ({{ lastResult.attendance?.totalWorkingHours }}h)
          </div>
          <div class="alert alert-danger mt-3" *ngIf="errorMsg">{{ errorMsg }}</div>
        </div>
      </div>
    </div>
  `,
})
export class QrScannerComponent implements OnInit, OnDestroy {
  scanner: Html5Qrcode | null = null;
  scanning = false;
  processing = false;
  manualToken = '';
  nextScanType = '';
  lastResult: any = null;
  errorMsg = '';

  constructor(private api: ApiService, private snack: MatSnackBar) {}

  ngOnInit(): void {
    this.loadTodayStatus();
  }

  loadTodayStatus(): void {
    this.api.getTodayAttendance().subscribe((res) => (this.nextScanType = res.nextScanType));
  }

  async startScanner(): Promise<void> {
    this.errorMsg = '';
    this.lastResult = null;
    try {
      this.scanner = new Html5Qrcode('qr-reader');
      this.scanning = true;
      await this.scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          this.stopScanner();
          this.submitScan(decodedText);
        },
        () => {},
      );
    } catch (err: any) {
      this.scanning = false;
      this.errorMsg = 'Camera access denied or unavailable. Use manual token fallback.';
    }
  }

  async stopScanner(): Promise<void> {
    if (this.scanner && this.scanning) {
      try {
        await this.scanner.stop();
        await this.scanner.clear();
      } catch {}
    }
    this.scanning = false;
  }

  submitScan(token: string): void {
    if (!token || this.processing) return;
    this.processing = true;
    this.errorMsg = '';
    const deviceInfo = navigator.userAgent.slice(0, 120);

    const send = (latitude?: number, longitude?: number) => {
      this.api.scanAttendance({ qrToken: token, deviceInfo, latitude, longitude }).subscribe({
        next: (res) => {
          this.processing = false;
          this.lastResult = res;
          this.manualToken = '';
          this.loadTodayStatus();
          this.snack.open(`Attendance ${res.scanType} recorded!`, 'Close', { duration: 4000 });
        },
        error: (err) => {
          this.processing = false;
          this.errorMsg = err.error?.message || 'Failed to record attendance';
          this.snack.open(this.errorMsg, 'Close', { duration: 5000 });
        },
      });
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => send(pos.coords.latitude, pos.coords.longitude),
        () => send(),
        { timeout: 3000 },
      );
    } else {
      send();
    }
  }

  ngOnDestroy(): void {
    this.stopScanner();
  }
}
