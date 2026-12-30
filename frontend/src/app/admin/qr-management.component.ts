import { Component, OnInit, OnDestroy } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-qr-management',
  template: `
    <div class="row g-3">
      <div class="col-12 col-lg-5">
        <div class="sa-card text-center">
          <h5 class="fw-bold mb-1">Fixed Company Attendance QR</h5>
          <p class="small text-muted mb-3">Permanent QR code — does not change or expire.</p>
          <div class="p-3 border rounded bg-light mb-3">
            <img src="assets/fixed-attendance-qr.png" alt="Fixed Attendance QR Code" class="img-fluid mb-2 rounded shadow-sm" style="max-width:260px;">
            <div class="small fw-bold">HQ Main Entrance</div>
            <div class="small text-success">Status: Active &amp; Permanent</div>
            <div class="mt-2">
              <a href="assets/fixed-attendance-qr.png" download="SmartAttend-Fixed-QR.png" mat-raised-button color="primary">
                <mat-icon>download</mat-icon> Download Fixed QR
              </a>
            </div>
          </div>

          <mat-divider class="my-3"></mat-divider>
          <p class="small text-muted mb-2">Optional: Generate an extra temporary QR code:</p>
          <div class="text-start mb-2">
            <label class="form-label small">Location Name</label>
            <input class="form-control" [(ngModel)]="locationName" placeholder="HQ Main Entrance">
          </div>
          <div class="text-start mb-3">
            <label class="form-label small">Expiry (minutes)</label>
            <input type="number" class="form-control" [(ngModel)]="expiryMinutes" min="1" max="1440">
          </div>
          <div class="d-flex gap-2 mb-3">
            <button mat-stroked-button color="primary" class="flex-fill" (click)="generate()">
              <mat-icon>qr_code_2</mat-icon> Generate Extra QR
            </button>
          </div>

          <div *ngIf="generated" class="p-3 border rounded bg-light">
            <img [src]="generated.qrDataUrl" alt="Attendance QR Code" class="img-fluid mb-2 rounded shadow-sm" style="max-width:220px;">
            <div class="small fw-bold">{{ generated.locationName }}</div>
            <div class="small text-muted">Valid until: {{ generated.validUntil | date:'medium' }}</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-lg-7">
        <div class="sa-card">
          <h5 class="fw-bold mb-3">Recent QR Codes</h5>
          <div class="table-responsive">
            <table class="table table-sm align-middle">
              <thead class="table-light">
                <tr><th>ID</th><th>Location</th><th>Valid Until</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                <tr *ngFor="let q of qrList">
                  <td>#{{ q.id }}</td>
                  <td>{{ q.locationName }}</td>
                  <td>{{ q.validUntil | date:'short' }}</td>
                  <td><span class="status-badge" [ngClass]="q.isActive ? 'status-ACTIVE' : 'status-INACTIVE'">{{ q.isActive ? 'ACTIVE' : 'INACTIVE' }}</span></td>
                  <td>
                    <button mat-button color="warn" *ngIf="q.isActive" (click)="deactivate(q.id)">Deactivate</button>
                    <button mat-button color="primary" *ngIf="!q.isActive" (click)="activate(q.id)">Activate</button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class QrManagementComponent implements OnInit, OnDestroy {
  locationName = 'HQ Main Entrance';
  expiryMinutes = 15;
  generated: any = null;
  qrList: any[] = [];
  autoRotate = false;
  private rotateTimer?: any;

  constructor(private api: ApiService, private snack: MatSnackBar) {}

  ngOnInit(): void {
    this.loadList();
  }

  loadList(): void {
    this.api.getAllQr().subscribe((r) => (this.qrList = r));
  }

  generate(): void {
    this.api.generateQr({ locationName: this.locationName, expiryMinutes: this.expiryMinutes }).subscribe({
      next: (res) => {
        this.generated = res;
        this.loadList();
        this.snack.open('Signed QR code generated!', 'Close', { duration: 3000 });
      },
      error: (err) => this.snack.open(err.error?.message || 'Failed to generate QR', 'Close', { duration: 4000 }),
    });
  }

  toggleAutoRotate(): void {
    this.autoRotate = !this.autoRotate;
    if (this.autoRotate) {
      this.generate();
      this.rotateTimer = setInterval(() => this.generate(), 60000);
    } else if (this.rotateTimer) {
      clearInterval(this.rotateTimer);
    }
  }

  activate(id: number): void {
    this.api.activateQr(id).subscribe(() => this.loadList());
  }

  deactivate(id: number): void {
    this.api.deactivateQr(id).subscribe(() => this.loadList());
  }

  ngOnDestroy(): void {
    if (this.rotateTimer) clearInterval(this.rotateTimer);
  }
}
