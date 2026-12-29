import { Component, OnInit } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-admin-org-settings',
  template: `
    <div class="row g-3">
      <div class="col-12 col-lg-6">
        <div class="sa-card mb-3">
          <h6 class="fw-bold mb-2">Departments</h6>
          <div class="input-group mb-2">
            <input class="form-control form-control-sm" [(ngModel)]="newDept" placeholder="New department name">
            <button class="btn btn-sm btn-primary" (click)="addDept()">Add</button>
          </div>
          <ul class="list-group list-group-flush">
            <li class="list-group-item d-flex justify-content-between align-items-center" *ngFor="let d of departments">
              <span>{{ d.departmentName }}</span>
              <button class="btn btn-sm btn-outline-danger" (click)="removeDept(d.id)">Delete</button>
            </li>
          </ul>
        </div>

        <div class="sa-card">
          <h6 class="fw-bold mb-2">Holidays</h6>
          <div class="row g-2 mb-2">
            <div class="col-6"><input class="form-control form-control-sm" [(ngModel)]="newHolidayName" placeholder="Holiday name"></div>
            <div class="col-4"><input type="date" class="form-control form-control-sm" [(ngModel)]="newHolidayDate"></div>
            <div class="col-2"><button class="btn btn-sm btn-primary w-100" (click)="addHoliday()">Add</button></div>
          </div>
          <ul class="list-group list-group-flush">
            <li class="list-group-item d-flex justify-content-between" *ngFor="let h of holidays">
              <span>{{ h.holidayName }}</span>
              <span class="text-muted small">{{ h.holidayDate }}</span>
            </li>
          </ul>
        </div>
      </div>

      <div class="col-12 col-lg-6">
        <div class="sa-card">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h6 class="fw-bold mb-0">System Settings</h6>
            <button mat-raised-button color="primary" (click)="saveSettings()">Save Settings</button>
          </div>
          <div class="mb-2" *ngFor="let s of settings">
            <label class="form-label small fw-bold mb-0">{{ s.settingKey }}</label>
            <div class="small text-muted mb-1">{{ s.description }}</div>
            <input class="form-control form-control-sm" [(ngModel)]="s.settingValue">
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AdminOrgSettingsComponent implements OnInit {
  departments: any[] = [];
  holidays: any[] = [];
  settings: any[] = [];
  newDept = '';
  newHolidayName = '';
  newHolidayDate = '';

  constructor(private api: ApiService, private snack: MatSnackBar) {}

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.api.getDepartments().subscribe((r) => (this.departments = r));
    this.api.getHolidays().subscribe((r) => (this.holidays = r));
    this.api.getSettings().subscribe((r) => (this.settings = r));
  }

  addDept(): void {
    if (!this.newDept.trim()) return;
    this.api.createDepartment({ departmentName: this.newDept.trim() }).subscribe(() => {
      this.newDept = '';
      this.loadAll();
    });
  }

  removeDept(id: number): void {
    this.api.deleteDepartment(id).subscribe(() => this.loadAll());
  }

  addHoliday(): void {
    if (!this.newHolidayName || !this.newHolidayDate) return;
    this.api.createHoliday({ holidayName: this.newHolidayName, holidayDate: this.newHolidayDate }).subscribe(() => {
      this.newHolidayName = '';
      this.newHolidayDate = '';
      this.loadAll();
    });
  }

  saveSettings(): void {
    const payload = this.settings.map((s) => ({
      settingKey: s.settingKey,
      settingValue: s.settingValue,
      description: s.description,
    }));
    this.api.updateSettings(payload).subscribe(() => {
      this.snack.open('System settings saved!', 'Close', { duration: 3000 });
    });
  }
}
