import { Component, OnInit, AfterViewInit, ViewChild, ElementRef } from '@angular/core';
import { Chart, registerables } from 'chart.js';
import { ApiService } from '../services/api.service';

Chart.register(...registerables);

@Component({
  selector: 'app-hr-dashboard',
  template: `
    <h4 class="fw-bold mb-3">HR Dashboard</h4>
    <div class="row g-3 mb-4" *ngIf="data">
      <div class="col-6 col-lg-3">
        <div class="sa-kpi-card">
          <div class="text-muted small">Total Employees</div>
          <div class="sa-kpi-value">{{ data.totalEmployees }}</div>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="sa-kpi-card" style="border-left-color:#16a34a;">
          <div class="text-muted small">Present Today</div>
          <div class="sa-kpi-value">{{ data.presentToday }}</div>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="sa-kpi-card" style="border-left-color:#dc2626;">
          <div class="text-muted small">Absent Today</div>
          <div class="sa-kpi-value">{{ data.absentToday }}</div>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="sa-kpi-card" style="border-left-color:#d97706;">
          <div class="text-muted small">Late / Pending Leaves</div>
          <div class="sa-kpi-value">{{ data.lateArrivals }} / {{ data.pendingLeaves }}</div>
        </div>
      </div>
    </div>

    <div class="sa-card">
      <h6 class="fw-bold mb-3">Department-Wise Attendance Today</h6>
      <div style="max-height: 300px;">
        <canvas #deptChart></canvas>
      </div>
    </div>
  `,
})
export class HrDashboardComponent implements OnInit, AfterViewInit {
  @ViewChild('deptChart') deptChart!: ElementRef<HTMLCanvasElement>;
  data: any;
  private chart?: Chart;

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api.getHrDashboard().subscribe((res) => {
      this.data = res;
      setTimeout(() => this.renderChart(), 50);
    });
  }

  ngAfterViewInit(): void {
    if (this.data) this.renderChart();
  }

  private renderChart(): void {
    if (!this.deptChart || !this.data?.departmentWise) return;
    if (this.chart) this.chart.destroy();
    const labels = this.data.departmentWise.map((d: any) => d.department);
    const total = this.data.departmentWise.map((d: any) => d.total);
    const present = this.data.departmentWise.map((d: any) => d.present);
    this.chart = new Chart(this.deptChart.nativeElement, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          { label: 'Total', data: total, backgroundColor: '#c7d2fe' },
          { label: 'Present', data: present, backgroundColor: '#3f51b5' },
        ],
      },
      options: { responsive: true, maintainAspectRatio: false },
    });
  }
}
